/**
 * RUWAY Retail · Puente Google Sheets ↔ Centro de control (Google Apps Script)
 * ------------------------------------------------------------------
 * Se ejecuta en TU cuenta de Google, con tus permisos. Nadie más puede leer la hoja.
 *  - instalarRuway():       une pestañas, ordena, crea la clave API, recalcula y programa la actualización.
 *  - recalcularTablero():   recalcula RET_00_RESUMEN, RET_90_CUBO y el paquete que lee la web.
 *  - doGet / doPost:        API para el Worker de Cloudflare. Solo responde a pedidos firmados (HMAC-SHA256).
 *  - rotarClave():          genera una clave nueva (luego actualízala en Cloudflare).
 * Requiere el motor RUWAY_RETAIL (incluido arriba en este mismo archivo).
 */
var CFG = {
  MASTER_NAME: 'RUWAY Retail · Hoja maestra (demo)',
  FOLDER: 'RUWAY',
  PAYLOAD_FILE: 'ruway-retail-paquete.json',
  TMP: [['tmp · RUWAY Retail pedidos', 'RET_20_PEDIDOS'], ['tmp · RUWAY Retail detalle', 'RET_21_DETALLE']],
  TZ: 'America/Lima',
  MAX_SKEW_S: 300,
  MAX_RECORDS: 200
};
var COLORS = { Sistema: '#1d1d1f', Resumen: '#0a66ff', Maestro: '#14b8a6', Hechos: '#a3a3a3' };

// ------------------------------------------------------------------ utilidades
function props_() { return PropertiesService.getScriptProperties(); }
function master_() {
  var id = props_().getProperty('MASTER_ID');
  if (id) return SpreadsheetApp.openById(id);
  var it = DriveApp.getFilesByName(CFG.MASTER_NAME);
  if (!it.hasNext()) throw new Error('No encuentro la hoja "' + CFG.MASTER_NAME + '" en tu Drive.');
  var f = it.next();
  props_().setProperty('MASTER_ID', f.getId());
  return SpreadsheetApp.open(f);
}
function folder_() {
  var it = DriveApp.getFoldersByName(CFG.FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CFG.FOLDER);
}
function log_(ss, proceso, detalle) {
  var sh = ss.getSheetByName('06_BITACORA');
  if (sh) sh.appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), proceso, celda_(String(detalle).slice(0, 500))]);
}
/** Listas blancas de la carga: todo valor de texto que llega a la hoja es conocido o se neutraliza. */
var DEPARTAMENTOS_ = ['Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca', 'Callao', 'Cusco', 'Huancavelica', 'Huánuco', 'Ica', 'Junín', 'La Libertad', 'Lambayeque', 'Lima', 'Loreto', 'Madre de Dios', 'Moquegua', 'Pasco', 'Piura', 'Puno', 'San Martín', 'Tacna', 'Tumbes', 'Ucayali'];
var ENTREGAS_ = ['Lleva en tienda', 'Despacho a domicilio', 'Recojo en tienda'];
/** Evita la inyección de fórmulas: un texto que empieza con = + - @ se guarda como texto literal. */
function celda_(v) { var t = String(v); return /^[=+\-@\t\r]/.test(t) ? "'" + t : t; }
function hex_(bytes) {
  return bytes.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? '0' + v : v; }).join('');
}
function newKey_() {
  var raw = Utilities.getUuid() + Utilities.getUuid() + new Date().getTime() + Math.random();
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8));
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
// comparación en tiempo constante (evita ataques de temporización)
function safeEqual_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
/** firma = HMAC_SHA256(clave, ts + "\n" + nonce + "\n" + metodo + "\n" + sha256(cuerpo)) en hexadecimal */
function verificar_(p, metodo, cuerpo) {
  var key = props_().getProperty('API_KEY');
  if (!key || key.length < 32) return { ok: false, error: 'not_installed' };
  var ts = Number(p.ts);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > CFG.MAX_SKEW_S) return { ok: false, error: 'expired' };
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(String(p.nonce || ''))) return { ok: false, error: 'bad_nonce' };
  var cache = CacheService.getScriptCache();
  if (cache.get('n_' + p.nonce)) return { ok: false, error: 'replay' };
  var bodyHash = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, cuerpo || '', Utilities.Charset.UTF_8));
  var msg = ts + '\n' + p.nonce + '\n' + metodo + '\n' + bodyHash;
  var sig = hex_(Utilities.computeHmacSha256Signature(msg, key, Utilities.Charset.UTF_8));
  if (!safeEqual_(sig, p.sig)) return { ok: false, error: 'bad_signature' };
  cache.put('n_' + p.nonce, '1', 600);
  return { ok: true };
}

// ------------------------------------------------------------------ instalación
function instalarRuway() {
  var ss = master_();
  ss.setSpreadsheetTimeZone(CFG.TZ);
  unirPestanas_(ss);
  ordenarPestanas_(ss);
  if (!props_().getProperty('API_KEY')) props_().setProperty('API_KEY', newKey_());
  recalcularTablero();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'actualizacionProgramada') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('actualizacionProgramada').timeBased().everyMinutes(30).create();
  log_(ss, 'Instalación', 'Pestañas unidas y ordenadas, clave creada, actualización cada 30 min.');
  Logger.log('Instalación completa. Copia esta CLAVE API y guárdala como secreto en Cloudflare (no la compartas):');
  Logger.log(props_().getProperty('API_KEY'));
}

function unirPestanas_(ss) {
  CFG.TMP.forEach(function (pair) {
    if (ss.getSheetByName(pair[1])) return;
    var it = DriveApp.getFilesByName(pair[0]);
    if (!it.hasNext()) throw new Error('Falta el archivo temporal "' + pair[0] + '".');
    var file = it.next();
    var src = SpreadsheetApp.open(file).getSheetByName(pair[1]);
    var copy = src.copyTo(ss);
    copy.setName(pair[1]);
    copy.setTabColor(COLORS.Hechos);
    copy.setFrozenRows(1);
    file.setTrashed(true);
  });
}

function ordenarPestanas_(ss) {
  RUWAY_RETAIL.TABS.forEach(function (t, i) {
    var sh = ss.getSheetByName(t[0]);
    if (!sh) return;
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(i + 1);
    sh.setTabColor(COLORS[t[1]]);
  });
  ss.setActiveSheet(ss.getSheetByName('00_LEEME'));
}

// ------------------------------------------------------------------ ETL
function leerTablas_(ss) {
  var tables = {};
  RUWAY_RETAIL.TABS.forEach(function (t) {
    var name = t[0];
    if (name.indexOf('RET_') !== 0 || name === 'RET_00_RESUMEN' || name === 'RET_90_CUBO') return;
    var sh = ss.getSheetByName(name);
    if (!sh) throw new Error('Falta la pestaña ' + name);
    var v = sh.getDataRange().getValues();
    tables[name] = { headers: v[0].map(String), rows: v.slice(1).filter(function (r) { return r[0] !== '' && r[0] !== null; }) };
  });
  return tables;
}

function recalcularTablero() {
  var ss = master_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    var t0 = Date.now();
    var payload = RUWAY_RETAIL.buildPayload(leerTablas_(ss));
    escribir_(ss, 'RET_00_RESUMEN', RUWAY_RETAIL.monthlySummary(payload));
    escribir_(ss, 'RET_90_CUBO', RUWAY_RETAIL.cubeRows(payload));
    var txt = JSON.stringify(payload);
    var fid = props_().getProperty('PAYLOAD_ID');
    var file = null;
    if (fid) { try { file = DriveApp.getFileById(fid); file.setContent(txt); } catch (e) { file = null; } }
    if (!file) {
      file = folder_().createFile(CFG.PAYLOAD_FILE, txt, MimeType.PLAIN_TEXT);
      props_().setProperty('PAYLOAD_ID', file.getId());
    }
    props_().setProperty('DIRTY', '0');
    props_().setProperty('UPDATED_AT', new Date().toISOString());
    log_(ss, 'Recálculo', 'Tablero actualizado en ' + Math.round((Date.now() - t0) / 1000) + ' s (' + Math.round(txt.length / 1024) + ' KB).');
  } finally {
    lock.releaseLock();
  }
}

function escribir_(ss, name, rows) {
  var sh = ss.getSheetByName(name);
  sh.clearContents();
  if (sh.getMaxRows() < rows.length) sh.insertRowsAfter(sh.getMaxRows(), rows.length - sh.getMaxRows());
  if (sh.getMaxColumns() < rows[0].length) sh.insertColumnsAfter(sh.getMaxColumns(), rows[0].length - sh.getMaxColumns());
  sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  sh.getRange(1, 1, 1, rows[0].length).setFontWeight('bold').setBackground('#0b1220').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

function actualizacionProgramada() {
  if (props_().getProperty('DIRTY') === '1') recalcularTablero();
}

function rotarClave() {
  props_().setProperty('API_KEY', newKey_());
  Logger.log('Nueva CLAVE API (actualízala en Cloudflare):');
  Logger.log(props_().getProperty('API_KEY'));
}

// ------------------------------------------------------------------ alertas por Telegram
/**
 * Envía cada mañana un resumen al chat de Telegram. Requiere dos propiedades del script
 * (Configuración del proyecto → Propiedades del script): TELEGRAM_TOKEN y TELEGRAM_CHAT_ID.
 */
function alertaDiariaTelegram() {
  var token = props_().getProperty('TELEGRAM_TOKEN'), chat = props_().getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chat) throw new Error('Falta TELEGRAM_TOKEN o TELEGRAM_CHAT_ID en las propiedades del script.');
  var ss = master_();
  var v = ss.getSheetByName('RET_00_RESUMEN').getDataRange().getValues();
  var rows = v.slice(1).filter(function (r) { return r[0]; });
  if (!rows.length) return;
  var last = rows[rows.length - 1], ly = rows.length > 12 ? rows[rows.length - 13] : null;
  var m = function (x) { return 'S/ ' + (Number(x) / 1e6).toFixed(2) + ' M'; };
  var g = ly && ly[2] ? (last[2] / ly[2] - 1) : null;
  var txt = '<b>RUWAY Retail · ' + last[0] + '</b>\n' +
    'Venta neta: <b>' + m(last[2]) + '</b>' + (g === null ? '' : ' (' + (g >= 0 ? '+' : '') + (g * 100).toFixed(1) + '% vs año anterior)') + '\n' +
    'Margen bruto: ' + (Number(last[4]) * 100).toFixed(1) + '% · Pedidos: ' + last[1] + '\n' +
    'Venta perdida por quiebre: ' + m(last[9]) + '\n\nEscribe /alertas al bot para ver los hallazgos.';
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chat, text: txt, parse_mode: 'HTML', disable_web_page_preview: true })
  });
  log_(ss, 'Telegram', 'Resumen diario enviado (HTTP ' + res.getResponseCode() + ')');
}

/** Programa el resumen diario a las 8:00 (hora de Lima). Ejecutar una sola vez. */
function activarAlertaDiaria() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'alertaDiariaTelegram') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('alertaDiariaTelegram').timeBased().everyDays(1).atHour(8).inTimezone(CFG.TZ).create();
  Logger.log('Listo: resumen diario por Telegram a las 8:00.');
}

// ------------------------------------------------------------------ API web
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'ping') return json_({ ok: true, producto: 'RUWAY Retail', version: RUWAY_RETAIL.VERSION });
  var auth = verificar_(p, 'GET', '');
  if (!auth.ok) return json_({ ok: false, error: auth.error });
  var fid = props_().getProperty('PAYLOAD_ID');
  if (!fid) return json_({ ok: false, error: 'no_payload' });
  var txt = DriveApp.getFileById(fid).getBlob().getDataAsString();
  return ContentService.createTextOutput('{"ok":true,"updated":' + JSON.stringify(props_().getProperty('UPDATED_AT')) + ',"data":' + txt + '}')
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  var body = (e && e.postData && e.postData.contents) || '';
  if (body.length > 200000) return json_({ ok: false, error: 'too_large' });
  var auth = verificar_(p, 'POST', body);
  if (!auth.ok) return json_({ ok: false, error: auth.error });
  var req;
  try { req = JSON.parse(body); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  if (req.action !== 'cargar_pedidos') return json_({ ok: false, error: 'unknown_action' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
  try {
    return json_(cargarPedidos_(master_(), req.registros || [], String(req.usuario || 'formulario').slice(0, 120)));
  } finally {
    lock.releaseLock();
  }
}

/** Valida y registra pedidos enviados desde el formulario del centro de control. */
function cargarPedidos_(ss, registros, usuario) {
  if (!Array.isArray(registros) || !registros.length) return { ok: false, error: 'sin_registros' };
  if (registros.length > CFG.MAX_RECORDS) return { ok: false, error: 'max_' + CFG.MAX_RECORDS };
  var cat = function (name, col) { return ss.getSheetByName(name).getDataRange().getValues().slice(1).map(function (r) { return String(r[col]); }); };
  var skus = {}; ss.getSheetByName('RET_11_PRODUCTOS').getDataRange().getValues().slice(1).forEach(function (r) { skus[r[0]] = { costo: Number(r[5]) || 0, nombre: r[1] }; });
  var canales = cat('RET_12_CANALES', 0), ubic = cat('RET_10_TIENDAS', 0);
  var medios = ['Tarjeta de crédito', 'Tarjeta de débito', 'Efectivo', 'Yape', 'Plin', 'Transferencia', 'PagoEfectivo', 'Pasarela marketplace', 'Crédito empresa'];
  var hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
  var okRows = [], detRows = [], staging = [], errores = [];
  registros.forEach(function (r, i) {
    var err = [];
    var fecha = String(r.fecha || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < '2025-01-01' || fecha > hoy) err.push('fecha inválida');
    var hora = /^\d{2}:\d{2}$/.test(String(r.hora || '')) ? String(r.hora) : '12:00';
    if (canales.indexOf(String(r.canal_id)) < 0) err.push('canal inválido');
    if (ubic.indexOf(String(r.ubicacion_id)) < 0) err.push('ubicación inválida');
    var sku = skus[String(r.sku)]; if (!sku) err.push('producto inválido');
    var q = Number(r.cantidad); if (!(q >= 1 && q <= 50 && Math.floor(q) === q)) err.push('cantidad 1–50');
    var pu = Number(r.precio_unit); if (!(pu > 0 && pu <= 20000)) err.push('precio inválido');
    var dpct = Number(r.descuento_pct || 0); if (!(dpct >= 0 && dpct <= 0.5)) err.push('descuento 0–50%');
    var medio = String(r.medio_pago || ''); if (medios.indexOf(medio) < 0) err.push('medio de pago inválido');
    var cli = String(r.cliente_id || 'C-FORM').replace(/[^A-Za-z0-9-]/g, '').slice(0, 20) || 'C-FORM';
    var dep = String(r.departamento || 'Lima'); if (DEPARTAMENTOS_.indexOf(dep) < 0) err.push('departamento inválido');
    var vend = /^V\d{3}$/.test(String(r.vendedor_id || '')) ? String(r.vendedor_id) : '';
    var entrega = ENTREGAS_.indexOf(String(r.entrega || '')) >= 0 ? String(r.entrega) : 'Lleva en tienda';
    staging.push([new Date().toISOString(), celda_(usuario), 'pedido', celda_(JSON.stringify(r).slice(0, 4000)), err.length ? 'Rechazado' : 'Aplicado', err.join('; ')]);
    if (err.length) { errores.push({ fila: i + 1, errores: err }); return; }
    var pid = 'PD-F' + Utilities.formatDate(new Date(), CFG.TZ, 'yyMMddHHmmss') + i;
    var bruto = pu * q, desc = Math.round(bruto * dpct * 100) / 100, total = Math.round((bruto - desc) * 100) / 100;
    var neta = Math.round(total / 1.18 * 100) / 100, costo = Math.round(sku.costo * q * 100) / 100;
    okRows.push([pid, fecha, hora, r.canal_id, r.ubicacion_id, cli, vend, 'Boleta', '', medio, 1,
      entrega, dep, 0, bruto, desc, total, neta, Math.round((total - neta) * 100) / 100, costo, 0, 0, 0, 'Entregado', 0]);
    detRows.push([pid, 1, r.sku, q, pu, dpct, desc, total, neta, costo, 0, '']);
  });
  var append = function (name, rows) { if (!rows.length) return; var sh = ss.getSheetByName(name); sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows); };
  append('05_CARGAS', staging);
  append('RET_20_PEDIDOS', okRows);
  append('RET_21_DETALLE', detRows);
  if (okRows.length) props_().setProperty('DIRTY', '1');
  log_(ss, 'Carga', okRows.length + ' aplicados, ' + errores.length + ' rechazados (' + usuario + ')');
  return { ok: true, aplicados: okRows.length, rechazados: errores };
}
