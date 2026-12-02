/**
 * Verificación del token de Cloudflare Access (JWT RS256 en la cabecera Cf-Access-Jwt-Assertion).
 * Falla cerrado: si Access no está configurado, la ruta privada responde 403.
 */
import type { Env } from "./env";

type Jwk = JsonWebKey & { kid: string };
let certs: { at: number; keys: Jwk[] } | null = null;

const b64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

async function getKeys(team: string, force = false) {
  if (!force && certs && Date.now() - certs.at < 3600_000) return certs.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("certs_unavailable");
  const j = (await r.json()) as { keys: Jwk[] };
  certs = { at: Date.now(), keys: j.keys || [] };
  return certs.keys;
}

export type AccessUser = { email: string; sub: string };

export async function requireAccess(req: Request, env: Env): Promise<AccessUser | null> {
  const team = (env.ACCESS_TEAM_DOMAIN || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const aud = (env.ACCESS_AUD || "").trim();
  if (!team || !aud || !/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(team)) return null;
  const token = req.headers.get("cf-access-jwt-assertion");
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64u(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(b64u(parts[1])));
    if (header.alg !== "RS256" || !header.kid) return null;
    let key = (await getKeys(team)).find((k) => k.kid === header.kid);
    if (!key) key = (await getKeys(team, true)).find((k) => k.kid === header.kid);
    if (!key) return null;
    const ck = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", ck, b64u(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
    const now = Math.floor(Date.now() / 1000);
    const auds: string[] = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!auds.includes(aud)) return null;
    if (claims.iss !== `https://${team}`) return null;
    if (typeof claims.exp !== "number" || claims.exp < now - 30) return null;
    if (typeof claims.nbf === "number" && claims.nbf > now + 30) return null;
    if (!claims.email) return null;
    return { email: String(claims.email).slice(0, 120), sub: String(claims.sub || "") };
  } catch {
    return null;
  }
}
