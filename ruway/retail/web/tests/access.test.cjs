const crypto = require('crypto');
const { requireAccess } = require(process.argv[2]);
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const team = 'demo.cloudflareaccess.com', aud = 'AUD123';
globalThis.fetch = async (u) => { if (String(u) === `https://${team}/cdn-cgi/access/certs`) return new Response(JSON.stringify({ keys: [jwk] })); throw new Error('unexpected ' + u); };
const b64u = (b) => Buffer.from(b).toString('base64url');
const mk = (claims, kid = 'k1', alg = 'RS256') => { const h = b64u(JSON.stringify({ alg, kid })), p = b64u(JSON.stringify(claims)); const s = crypto.sign('sha256', Buffer.from(h + '.' + p), privateKey); return `${h}.${p}.${b64u(s)}`; };
const now = Math.floor(Date.now() / 1000);
const good = { aud: [aud], iss: `https://${team}`, exp: now + 600, iat: now, email: 'admin@example.com', sub: 'u1' };
const env = { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: aud };
const req = (t) => new Request('https://x.pages.dev/api/retail/upload', { headers: t ? { 'cf-access-jwt-assertion': t } : {} });
(async () => {
  const cases = [
    ['válido', req(mk(good)), env, true],
    ['sin token', req(null), env, false],
    ['aud distinto', req(mk({ ...good, aud: ['OTRO'] })), env, false],
    ['emisor distinto', req(mk({ ...good, iss: 'https://evil.cloudflareaccess.com' })), env, false],
    ['vencido', req(mk({ ...good, exp: now - 120 })), env, false],
    ['alg none', req(mk(good, 'k1', 'none')), env, false],
    ['kid desconocido', req(mk(good, 'k9')), env, false],
    ['firma alterada', req(mk(good).replace(/\.[^.]+$/, (s) => s.slice(0, -4) + 'AAAA')), env, false],
    ['payload alterado', req((() => { const [h, p, s] = mk(good).split('.'); return [h, b64u(JSON.stringify({ ...good, email: 'otro@example.com' })), s].join('.'); })()), env, false],
    ['Access no configurado', req(mk(good)), {}, false],
  ];
  let fail = 0;
  for (const [n, r, e, exp] of cases) { const u = await requireAccess(r, e); const ok = !!u === exp; if (!ok) fail++; console.log(ok ? 'OK ' : 'FALLA', n, u ? u.email : null); }
  process.exit(fail ? 1 : 0);
})();
