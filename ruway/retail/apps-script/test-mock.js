// Prueba local del Apps Script con un simulador mínimo de los servicios de Google.
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
const E = require('../engine/engine.js');

function Sheet(name, values) {
  this.name = name; this.v = values || [[]];
}
Sheet.prototype = {
  getName() { return this.name; }, setName(n) { this.name = n; return this; },
  getDataRange() { const s = this; return { getValues: () => s.v.map(r => r.slice()) }; },
  appendRow(r) { this.v.push(r); }, clearContents() { this.v = [[]]; },
  getMaxRows() { return Math.max(1000, this.v.length); }, getMaxColumns() { return 30; },
  insertRowsAfter() {}, insertColumnsAfter() {}, getLastRow() { return this.v.length; },
  getRange(r, c, nr, nc) {
    const s = this;
    return {
      setValues(vals) { for (let i = 0; i < vals.length; i++) s.v[r - 1 + i] = vals[i].slice(); return this; },
      setFontWeight() { return this; }, setBackground() { return this; }, setFontColor() { return this; }
    };
  },
  setFrozenRows() {}, setTabColor() {}, copyTo(ss) { const c = new Sheet('Copia de ' + this.name, this.v.map(r => r.slice())); ss.sheets.push(c); return c; }
};
function SS(sheets) { this.sheets = sheets; }
SS.prototype = {
  getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; },
  setSpreadsheetTimeZone() {}, setActiveSheet(s) { this.active = s; }, moveActiveSheet(i) { const k = this.sheets.indexOf(this.active); this.sheets.splice(k, 1); this.sheets.splice(i - 1, 0, this.active); }
};

// hoja maestra simulada (sin pedidos ni detalle) + temporales
const g = E.generate({ seed: 20261231 });
const mk = (name) => new Sheet(name, [g.tables[name].headers].concat(g.tables[name].rows.map(r => r.slice())));
const master = new SS(E.TABS.map(t => t[0]).filter(n => n !== 'RET_20_PEDIDOS' && n !== 'RET_21_DETALLE')
  .map(n => g.tables[n] ? mk(n) : new Sheet(n, [['col']])));
const tmp = { 'tmp · RUWAY Retail pedidos': new SS([mk('RET_20_PEDIDOS')]), 'tmp · RUWAY Retail detalle': new SS([mk('RET_21_DETALLE')]) };
const files = {}; let trashed = [];
const props = {}; const cache = {};
const bytes = (buf) => Array.from(buf).map(b => (b > 127 ? b - 256 : b));
const ctx = {
  console, JSON, Math, Date, Number, String, Array, Object, Error,
  Logger: { log: (x) => console.log('  [Logger]', String(x).slice(0, 80)) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
  SpreadsheetApp: { openById: () => master, open: (f) => (f.name in tmp ? tmp[f.name] : master) },
  DriveApp: {
    getFilesByName: (n) => { const ok = n === 'RUWAY Retail · Hoja maestra (demo)' || (n in tmp && !trashed.includes(n)); let done = !ok; return { hasNext: () => !done, next: () => { done = true; return { name: n, getId: () => 'id-' + n, setTrashed: () => trashed.push(n) }; } }; },
    getFoldersByName: () => ({ hasNext: () => true, next: () => ({ createFile: (n, txt) => { files[n] = txt; return { getId: () => n }; } }) }),
    getFileById: (id) => ({ setContent: (t) => { files[id] = t; }, getBlob: () => ({ getDataAsString: () => files[id] }) })
  },
  ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => {} }) }) }), deleteTrigger() {} },
  MimeType: { PLAIN_TEXT: 'text/plain' },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) },
  Utilities: {
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    getUuid: () => crypto.randomUUID(),
    computeDigest: (alg, s) => bytes(crypto.createHash('sha256').update(s, 'utf8').digest()),
    computeHmacSha256Signature: (msg, key) => bytes(crypto.createHmac('sha256', key).update(msg, 'utf8').digest()),
    formatDate: (d, tz, f) => f === 'yyyy-MM-dd' ? d.toISOString().slice(0, 10) : d.toISOString()
  }
};
vm.createContext(ctx);
const src = fs.readFileSync(path.join(__dirname, 'dist', 'Codigo.gs'), 'utf8');
vm.runInContext(src, ctx);

const t0 = Date.now();
ctx.instalarRuway();
console.log('instalación OK en', Date.now() - t0, 'ms · pestañas:', master.sheets.map(s => s.name).join(', '));
console.log('temporales enviados a la papelera:', trashed);
const key = props.API_KEY;
const sign = (method, body) => {
  const ts = Math.floor(Date.now() / 1000), nonce = crypto.randomBytes(12).toString('hex');
  const bh = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
  const sig = crypto.createHmac('sha256', key).update(`${ts}\n${nonce}\n${method}\n${bh}`, 'utf8').digest('hex');
  return { ts: String(ts), nonce, sig };
};
let r = ctx.doGet({ parameter: sign('GET', '') });
const parsed = JSON.parse(r.t); console.log('doGet firmado:', parsed.ok, 'pedidos en paquete:', parsed.data.orders.reduce((a, x) => a + x[3], 0));
const p1 = sign('GET', ''); ctx.doGet({ parameter: p1 }); r = ctx.doGet({ parameter: p1 }); console.log('repetición bloqueada:', JSON.parse(r.t));
r = ctx.doGet({ parameter: { ...sign('GET', ''), sig: 'a'.repeat(64) } }); console.log('firma falsa:', JSON.parse(r.t));
r = ctx.doGet({ parameter: { ...sign('GET', ''), ts: '1000' } }); console.log('fecha vencida:', JSON.parse(r.t));
const body = JSON.stringify({ action: 'cargar_pedidos', usuario: 'prueba', registros: [
  { fecha: '2026-12-01', canal_id: 'C1', ubicacion_id: 'T01', sku: 'P09', cantidad: 1, precio_unit: 3999, medio_pago: 'Yape' },
  { fecha: '2026-12-01', canal_id: 'C1', ubicacion_id: 'T01', sku: 'P09', cantidad: 1, precio_unit: 3999, medio_pago: 'Yape', departamento: '=IMPORTXML("https://x";"//a")' },
  { fecha: '2030-01-01', canal_id: 'C9', ubicacion_id: 'T01', sku: 'X', cantidad: 0, precio_unit: -1, medio_pago: '<script>' }] });
r = ctx.doPost({ parameter: sign('POST', body), postData: { contents: body } }); console.log('carga:', r.t);
r = ctx.doPost({ parameter: sign('POST', 'otro'), postData: { contents: body } }); console.log('cuerpo alterado:', JSON.parse(r.t));
console.log('DIRTY =', props.DIRTY); ctx.actualizacionProgramada(); console.log('tras actualización DIRTY =', props.DIRTY);

// Puente Cloudflare → Apps Script: el cliente firmado real (functions/_lib/gas.ts, compilado) contra doGet/doPost.
if (process.env.GAS_CJS) (async () => {
  const { gasGet, gasPost } = require(process.env.GAS_CJS);
  const env = { APPS_SCRIPT_URL: 'https://script.google.com/macros/s/DEMO/exec', RUWAY_API_KEY: key };
  const param = (u) => Object.fromEntries(new URL(u).searchParams);
  globalThis.fetch = async (u, o = {}) => {
    if (String(u).startsWith('https://script.googleusercontent.com/echo/')) return new Response(echo);
    if ((o.method || 'GET') === 'GET') return new Response(ctx.doGet({ parameter: param(u) }).t);
    echo = ctx.doPost({ parameter: param(u), postData: { contents: o.body } }).t;
    return new Response(null, { status: 302, headers: { location: 'https://script.googleusercontent.com/echo/1' } });
  };
  let echo = '';
  const g = await gasGet(env); console.log('Cloudflare → doGet:', g.ok, 'meses:', g.data.months.length);
  const p = await gasPost(env, { action: 'cargar_pedidos', usuario: 'cf@test', registros: [{ fecha: '2026-12-02', canal_id: 'C2', ubicacion_id: 'T00', sku: 'P12', cantidad: 2, precio_unit: 1099, medio_pago: 'Plin' }] });
  console.log('Cloudflare → doPost:', p.ok, 'aplicados:', p.aplicados);
  const bad = await gasGet({ ...env, RUWAY_API_KEY: 'x'.repeat(64) }); console.log('clave incorrecta:', bad);
  try { await gasGet({ ...env, RUWAY_API_KEY: 'corta' }); } catch (e) { console.log('clave débil rechazada:', e.message); }
  try { await gasGet({ ...env, APPS_SCRIPT_URL: 'https://evil.example.com/exec' }); } catch (e) { console.log('URL ajena bloqueada:', e.message); }
  if (!(g.ok && p.ok && p.aplicados === 1 && bad.error === 'bad_signature')) process.exit(1);
})();
