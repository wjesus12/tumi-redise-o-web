/**
 * H2A ARQUITECTOS — Backend del portal (Google Apps Script vinculado a la Hoja Maestra).
 *
 * - La Hoja Maestra NO se comparte con nadie: solo el dueño (correo de la empresa) la abre.
 * - El portal habla con este script (Web App, "Ejecutar como: yo", "Acceso: cualquier usuario").
 * - Cada usuario entra con su cuenta de Google; aquí se verifica su identidad y su rol
 *   (hoja Usuarios) antes de leer o escribir cualquier dato.
 * - Nada se borra: "eliminar" = anular con motivo. Todo cambio queda en la hoja Auditoria.
 *
 * SCHEMA, SEED y las reglas de negocio (PERMISOS, calcFactura, generarAlertas...) vienen de
 * Generado.gs, que se crea con tools/build_gs.py a partir de web/schema.json y web/js/reglas.js.
 */

var SESION_HORAS = 6;

/* ============================ Entrada HTTP ============================ */

function doGet() {
  return json_({ ok: true, app: 'H2A Portal', version: SCHEMA.version });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents || '{}');
    var accion = req.accion;
    if (accion === 'login') return json_({ ok: true, data: login_(req.idToken) });
    if (accion === 'leadPublico') return json_({ ok: true, data: leadPublico_(req) });
    var s = sesion_(req.token);
    var data;
    switch (accion) {
      case 'bootstrap': data = bootstrap_(s); break;
      case 'guardar': data = guardar_(s, req.hoja, req.registro, req.motivo); break;
      case 'anular': data = anular_(s, req.hoja, req.id, req.motivo); break;
      case 'restaurar': data = restaurar_(s, req.hoja, req.id); break;
      case 'subir': data = subirArchivo_(s, req); break;
      case 'probarAlertas': data = revisarAlertas(true); break;
      case 'ia': data = iaConsultar_(s, req.mensajes); break;
      case 'iaEstado': data = iaEstado_(); break;
      case 'iaSubir': data = iaSubirDocumento_(s, req); break;
      case 'iaFuente': data = iaAgregarFuente_(s, req); break;
      case 'iaActualizar': data = iaActualizarAhora_(s); break;
      case 'logout': CacheService.getScriptCache().remove('s_' + req.token); data = true; break;
      default: throw new Error('Acción no válida');
    }
    return json_({ ok: true, data: data });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ============================ Autenticación ============================ */

function login_(idToken) {
  if (!idToken) throw new Error('Falta el inicio de sesión de Google');
  var clientId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID');
  if (!clientId) throw new Error('Configura GOOGLE_CLIENT_ID en las propiedades del script');
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('No se pudo verificar la cuenta de Google');
  var info = JSON.parse(res.getContentText());
  if (info.aud !== clientId) throw new Error('Token emitido para otra aplicación');
  if (String(info.email_verified) !== 'true') throw new Error('Correo de Google no verificado');
  var email = String(info.email).toLowerCase();
  var u = leer_('Usuarios').filter(function (r) {
    return String(r.email).toLowerCase() === email && esVerdad(r.activo) && !esVerdad(r.anulado);
  })[0];
  if (!u) {
    auditar_(email, 'LOGIN_RECHAZADO', 'Usuarios', '', '', 'Correo no registrado');
    throw new Error('Tu correo (' + email + ') no tiene acceso. Pide al gerente que te registre.');
  }
  var token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  var sesion = {
    email: email, nombre: u.nombre, rol: u.rol, id: u.id,
    obras: String(u.obras_asignadas || '').split(/[,;\s]+/).filter(String)
  };
  CacheService.getScriptCache().put('s_' + token, JSON.stringify(sesion), SESION_HORAS * 3600);
  auditar_(email, 'LOGIN', 'Usuarios', u.id, '', '');
  return { token: token, usuario: sesion };
}

function sesion_(token) {
  if (!token) throw new Error('SESION_EXPIRADA');
  var raw = CacheService.getScriptCache().get('s_' + token);
  if (!raw) throw new Error('SESION_EXPIRADA');
  return JSON.parse(raw);
}

/* ============================ Web pública ============================ */

/**
 * Recibe las solicitudes de la web pública (agenda y cotización). Solo puede CREAR un lead y su alarma
 * de seguimiento: no lee ni devuelve datos. Tiene trampa anti-spam y límite por teléfono.
 */
function leadPublico_(req) {
  if (req.web) return true; // trampa: los bots llenan el campo oculto
  var d = req.datos || {};
  var limpio = function (v, n) { return String(v == null ? '' : v).replace(/[<>]/g, '').trim().slice(0, n || 300); };
  var nombre = limpio(d.nombre, 120), tel = limpio(d.telefono, 30).replace(/[^\d+ ]/g, '');
  if (!nombre || tel.replace(/\D/g, '').length < 9) throw new Error('Faltan nombre o celular válidos');
  if (!d.acepto) throw new Error('Falta aceptar el uso de datos');
  var cache = CacheService.getScriptCache();
  var clave = 'lp_' + tel.replace(/\D/g, '');
  var n = parseInt(cache.get(clave) || '0', 10);
  if (n >= 3) throw new Error('Ya recibimos tus solicitudes. Te contactaremos pronto.');
  cache.put(clave, String(n + 1), 21600);
  var sistema = { email: 'web-publica', rol: 'gerente', nombre: 'Web pública', obras: [] };
  var hoy = hoyLima_();
  var esAgenda = req.tipo === 'agenda';
  var notas = esAgenda
    ? ['Reunión solicitada desde la web', 'Con: ' + limpio(d.con_quien), 'Modalidad: ' + limpio(d.modalidad), 'Fecha: ' + limpio(d.fecha, 10) + ' ' + limpio(d.hora, 5), 'Obra: ' + limpio(d.mensaje, 1500)]
    : ['Cotización solicitada desde la web', 'Servicio: ' + limpio(d.servicio) + ' · ' + limpio(d.inmueble), 'Lugar: ' + limpio(d.ubicacion) + (d.area ? ' · ' + limpio(d.area, 10) + ' m²' : ''),
       'Plazo: ' + limpio(d.plazo), 'Presupuesto: ' + limpio(d.presupuesto), 'Detalle: ' + limpio(d.descripcion, 2000)];
  var fechaReunion = /^\d{4}-\d{2}-\d{2}$/.test(d.fecha || '') ? d.fecha : hoy;
  var lead = guardar_(sistema, 'Leads', {
    nombre: nombre, empresa: '', telefono: tel, email: limpio(d.email, 120), origen: 'Página web',
    servicio: limpio(d.servicio || '', 60), monto_estimado: '', etapa: 'Nuevo',
    proximo_contacto: esAgenda ? fechaReunion : hoy, notas: notas.join('\n')
  }, 'Formulario web');
  guardar_(sistema, 'Alertas', {
    titulo: esAgenda ? 'Reunión solicitada: ' + nombre + ' (' + fechaReunion + ' ' + limpio(d.hora, 5) + ')' : 'Responder cotización web: ' + nombre,
    tipo: 'Seguimiento de lead', fecha: esAgenda ? fechaReunion : hoy, recurrencia: 'No', anticipacion_dias: 1,
    whatsapp: true, estado: 'Activa', notas: 'Lead ' + lead.id + ' · ' + tel
  }, 'Formulario web');
  return true;
}

/* ============================ Lectura ============================ */

function hoja_(nombre) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nombre);
  if (!sh) throw new Error('No existe la hoja ' + nombre + '. Ejecuta configurarBase().');
  return sh;
}

function encabezados_(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
}

function leer_(nombre) {
  var sh = hoja_(nombre);
  var n = sh.getLastRow();
  if (n < 2) return [];
  var head = encabezados_(sh);
  var tz = Session.getScriptTimeZone();
  return sh.getRange(2, 1, n - 1, head.length).getValues().map(function (fila) {
    var o = {};
    head.forEach(function (h, i) {
      var v = fila[i];
      if (v instanceof Date) v = Utilities.formatDate(v, tz, h.slice(-3) === '_en' || h === 'fecha_hora' ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
      o[h] = v;
    });
    return o;
  }).filter(function (o) { return o.id !== '' || o.clave; });
}

function filtrarPorRol_(s, nombre, filas) {
  var p = PERMISOS[s.rol];
  if (s.rol !== 'gerente') filas = filas.filter(function (r) { return !esVerdad(r.anulado); });
  if (p.soloObrasAsignadas) {
    var asig = s.obras;
    if (nombre === 'Obras') filas = filas.filter(function (r) { return asig.indexOf(r.id) >= 0; });
    else if (filas.length && 'obra_id' in filas[0]) filas = filas.filter(function (r) { return asig.indexOf(r.obra_id) >= 0; });
    if (nombre === 'Obras') filas = filas.map(function (r) { var c = {}; for (var k in r) c[k] = r[k]; c.monto_contrato = ''; return c; });
  }
  return filas;
}

function bootstrap_(s) {
  var data = {};
  Object.keys(SCHEMA.sheets).forEach(function (nombre) {
    if (nombre === 'Auditoria' && s.rol !== 'gerente') return;
    if (!puede(s.rol, 'ver', nombre)) return;
    var filas = leer_(nombre);
    if (nombre === 'Auditoria') filas = filas.slice(-1500);
    data[nombre] = filtrarPorRol_(s, nombre, filas);
  });
  return { usuario: s, data: data, permisos: PERMISOS[s.rol] };
}

/* ============================ Escritura ============================ */

function campos_(nombre) { return SCHEMA.sheets[nombre].fields; }

function validar_(nombre, rec) {
  campos_(nombre).forEach(function (f) {
    if (f.required && f.type !== 'id' && (rec[f.key] === undefined || rec[f.key] === null || String(rec[f.key]).trim() === '')) {
      throw new Error('Falta el campo obligatorio: ' + f.label);
    }
  });
  if (nombre === 'Gastos' && rec.ambito === 'Obra' && !rec.obra_id) throw new Error('Elige la obra del gasto');
}

function siguienteId_(nombre, filas) {
  var pref = SCHEMA.sheets[nombre].prefix + '-';
  var max = 0;
  filas.forEach(function (r) {
    var m = String(r.id || '').match(/-(\d+)$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return pref + ('000' + (max + 1)).slice(-4);
}

function ahora_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'); }

function guardar_(s, nombre, registro, motivo) {
  if (!SCHEMA.sheets[nombre] || SCHEMA.sheets[nombre].readonly) throw new Error('Módulo no válido');
  if (!puede(s.rol, 'editar', nombre)) throw new Error('Tu rol no puede registrar en ' + nombre);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = hoja_(nombre);
    var head = encabezados_(sh);
    var filas = leer_(nombre);
    var keyField = SCHEMA.sheets[nombre].keyField || 'id';
    var rec = {};
    campos_(nombre).forEach(function (f) { if (f.key in registro) rec[f.key] = registro[f.key]; });
    var P = paramMap(leer_('Parametros'));
    var idx = -1, anterior = null;
    if (rec[keyField]) {
      for (var i = 0; i < filas.length; i++) if (String(filas[i][keyField]) === String(rec[keyField])) { idx = i; anterior = filas[i]; break; }
    }
    if (PERMISOS[s.rol].soloObrasAsignadas) {
      if (rec.obra_id && s.obras.indexOf(rec.obra_id) < 0) throw new Error('No tienes asignada esa obra');
      if (anterior && anterior.creado_por !== s.email) throw new Error('Solo puedes corregir tus propios registros');
    }
    if (anterior && esVerdad(anterior.anulado)) throw new Error('El registro está anulado. Restáuralo primero.');
    var completo = {};
    if (anterior) for (var k in anterior) completo[k] = anterior[k];
    for (var k2 in rec) completo[k2] = rec[k2];
    aplicarCalculos(nombre, completo, P);
    validar_(nombre, completo);
    var ahora = ahora_();
    if (anterior) {
      completo.actualizado_por = s.email;
      completo.actualizado_en = ahora;
      var cambios = {};
      head.forEach(function (h) {
        if (['actualizado_por', 'actualizado_en'].indexOf(h) < 0 && String(anterior[h]) !== String(completo[h] === undefined ? '' : completo[h])) {
          cambios[h] = [anterior[h], completo[h]];
        }
      });
      sh.getRange(idx + 2, 1, 1, head.length).setValues([head.map(function (h) { return valorCelda_(completo[h]); })]);
      auditar_(s.email, 'EDITAR', nombre, completo[keyField], JSON.stringify(cambios), motivo || '');
    } else {
      if (keyField === 'id') completo.id = siguienteId_(nombre, filas);
      completo.creado_por = s.email;
      completo.creado_en = ahora;
      completo.anulado = false;
      sh.appendRow(head.map(function (h) { return valorCelda_(completo[h]); }));
      auditar_(s.email, 'CREAR', nombre, completo[keyField], '', motivo || '');
    }
    return completo;
  } finally {
    lock.releaseLock();
  }
}

function valorCelda_(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'boolean') return v;
  return v;
}

function cambiarAnulado_(s, nombre, id, anular, motivo) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = hoja_(nombre);
    var head = encabezados_(sh);
    var ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(function (r) { return String(r[0]); });
    var i = ids.indexOf(String(id));
    if (i < 0) throw new Error('Registro no encontrado');
    var fila = i + 2;
    if (PERMISOS[s.rol].soloObrasAsignadas) throw new Error('Pide al gerente que anule este registro');
    sh.getRange(fila, head.indexOf('anulado') + 1).setValue(anular);
    sh.getRange(fila, head.indexOf('motivo_anulacion') + 1).setValue(anular ? motivo : '');
    sh.getRange(fila, head.indexOf('actualizado_por') + 1).setValue(s.email);
    sh.getRange(fila, head.indexOf('actualizado_en') + 1).setValue(ahora_());
    auditar_(s.email, anular ? 'ANULAR' : 'RESTAURAR', nombre, id, '', motivo || '');
    return true;
  } finally {
    lock.releaseLock();
  }
}

function anular_(s, nombre, id, motivo) {
  if (!puede(s.rol, 'anular', nombre)) throw new Error('Tu rol no puede eliminar registros de ' + nombre);
  if (!motivo || String(motivo).trim().length < 4) throw new Error('Escribe el motivo de la eliminación');
  return cambiarAnulado_(s, nombre, id, true, motivo);
}

function restaurar_(s, nombre, id) {
  if (s.rol !== 'gerente') throw new Error('Solo el gerente puede restaurar registros');
  return cambiarAnulado_(s, nombre, id, false, '');
}

function auditar_(usuario, accion, hojaNombre, id, cambios, motivo) {
  try {
    var sh = hoja_('Auditoria');
    var n = sh.getLastRow();
    sh.appendRow(['AUD-' + ('00000' + n).slice(-6), ahora_(), usuario, accion, hojaNombre, id || '', cambios || '', motivo || '']);
  } catch (e) { /* nunca bloquear por la auditoría */ }
}

/* ============================ Archivos (Drive) ============================ */

function subirArchivo_(s, req) {
  if (!puede(s.rol, 'editar', req.hoja)) throw new Error('Sin permiso para adjuntar en ' + req.hoja);
  var P = paramMap(leer_('Parametros'));
  if (!P.drive_carpeta_id) throw new Error('Falta configurar drive_carpeta_id en Parámetros');
  var bytes = Utilities.base64Decode(req.base64);
  if (bytes.length > 15 * 1024 * 1024) throw new Error('El archivo supera 15 MB');
  var raiz = DriveApp.getFolderById(P.drive_carpeta_id);
  var anio = new Date().getFullYear() + '';
  var carpeta = subcarpeta_(subcarpeta_(raiz, req.hoja), anio);
  var nombre = [req.hoja, req.ref || 'nuevo', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmm'), req.nombre].join('_');
  var file = carpeta.createFile(Utilities.newBlob(bytes, req.mime || 'application/octet-stream', nombre));
  file.setDescription('Subido por ' + s.email + ' desde el portal H2A');
  auditar_(s.email, 'SUBIR_ARCHIVO', req.hoja, req.ref || '', file.getUrl(), '');
  return { url: file.getUrl(), id: file.getId(), nombre: nombre };
}

function subcarpeta_(padre, nombre) {
  var it = padre.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : padre.createFolder(nombre);
}

/* ============================ Alarmas ============================ */

function hoyLima_() { return Utilities.formatDate(new Date(), 'America/Lima', 'yyyy-MM-dd'); }

/** Se ejecuta cada mañana (instalarDisparadores). También se puede correr a mano. */
function revisarAlertas(soloDevolver) {
  var D = {};
  Object.keys(SCHEMA.sheets).forEach(function (n) { if (n !== 'Auditoria') D[n] = leer_(n).filter(vivo); });
  var P = paramMap(D.Parametros);
  var alertas = generarAlertas(D, P, hoyLima_());
  if (soloDevolver === true) return alertas;
  if (!alertas.length) return alertas;

  var texto = alertas.map(function (a) {
    return (a.nivel === 'alto' ? '🔴 ' : a.nivel === 'medio' ? '🟠 ' : '🔵 ') + a.titulo +
      (a.monto ? ' — S/ ' + Number(a.monto).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '') +
      (a.detalle ? '\n   ' + a.detalle : '');
  }).join('\n');
  var gerentes = D.Usuarios.filter(function (u) { return u.rol === 'gerente' && esVerdad(u.activo); });

  if (esVerdad(P.notificar_email)) {
    gerentes.forEach(function (g) {
      if (String(g.email).indexOf('@') > 0) {
        MailApp.sendEmail(g.email, 'H2A · ' + alertas.length + ' alarma(s) para hoy', 'Alarmas del portal H2A (' + hoyLima_() + '):\n\n' + texto);
      }
    });
  }
  if (esVerdad(P.whatsapp_activo)) {
    gerentes.forEach(function (g) { if (g.whatsapp) enviarWhatsApp_(g.whatsapp, 'H2A · Alarmas de hoy\n\n' + texto); });
  }
  marcarNotificadas_(alertas);
  return alertas;
}

function marcarNotificadas_(alertas) {
  var sh = hoja_('Alertas');
  var head = encabezados_(sh);
  var col = head.indexOf('ultima_notificacion') + 1;
  if (col < 1 || sh.getLastRow() < 2) return;
  var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); });
  alertas.filter(function (a) { return !a.auto; }).forEach(function (a) {
    var i = ids.indexOf(a.ref);
    if (i >= 0) sh.getRange(i + 2, col).setValue(ahora_());
  });
}

/**
 * Envío por WhatsApp — se completará cuando se elija el proveedor (p. ej. WhatsApp Cloud API de Meta).
 * Las credenciales irán en Propiedades del script (WHATSAPP_TOKEN, WHATSAPP_PHONE_ID), nunca en la hoja.
 */
function enviarWhatsApp_(numero, mensaje) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('WHATSAPP_TOKEN');
  var phoneId = props.getProperty('WHATSAPP_PHONE_ID');
  if (!token || !phoneId) { console.log('WhatsApp no configurado. Mensaje para ' + numero + ':\n' + mensaje); return false; }
  // Pendiente: implementar con la plantilla aprobada por Meta.
  return false;
}

/* ============================ Instalación ============================ */

/** 1) Ejecutar una vez: crea las hojas que falten, con sus encabezados y datos semilla. */
function configurarBase() {
  var ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone('America/Lima');
  Object.keys(SCHEMA.sheets).forEach(function (nombre) {
    var conf = SCHEMA.sheets[nombre];
    var cols = conf.fields.map(function (f) { return f.key; });
    if (nombre !== 'Parametros' && nombre !== 'Auditoria') cols = cols.concat(SCHEMA.meta);
    var sh = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    } else {
      var head = encabezados_(sh);
      var faltan = cols.filter(function (c) { return head.indexOf(c) < 0; });
      if (faltan.length) sh.getRange(1, head.length + 1, 1, faltan.length).setValues([faltan]);
    }
    sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setFontColor('#ffffff').setBackground('#25444a');
    sh.setFrozenRows(1);
  });
  sembrar_('Parametros', SEED.parametros.map(function (p) { return { clave: p[0], valor: p[1], descripcion: p[2] }; }));
  var listas = [];
  Object.keys(SEED.listas).forEach(function (l) {
    SEED.listas[l].forEach(function (v, i) { listas.push({ lista: l, valor: v, orden: i + 1 }); });
  });
  sembrar_('Listas', listas);
  sembrar_('Pendientes', SEED.pendientes.map(function (p) { return { tema: p[0], detalle: p[1], responsable: p[2], estado: 'Pendiente' }; }));
  var yo = Session.getEffectiveUser().getEmail();
  var usuarios = leer_('Usuarios');
  if (!usuarios.some(function (u) { return String(u.email).indexOf('@') > 0 && u.rol === 'gerente'; })) {
    sembrar_('Usuarios', [{ email: yo, nombre: 'Gerente general', rol: 'gerente', activo: true }], true);
  }
  sembrarBiblioteca_();
  return 'Base configurada';
}

function sembrar_(nombre, filas, forzar) {
  var sh = hoja_(nombre);
  if (sh.getLastRow() > 1 && !forzar) return;
  var head = encabezados_(sh);
  var pref = SCHEMA.sheets[nombre].prefix;
  var base = sh.getLastRow() - 1;
  var ahora = ahora_();
  var valores = filas.map(function (f, i) {
    var o = {};
    for (var k in f) o[k] = f[k];
    if (head.indexOf('id') >= 0) o.id = pref + '-' + ('000' + (base + i + 1)).slice(-4);
    o.creado_por = 'configurarBase'; o.creado_en = ahora; o.anulado = false;
    return head.map(function (h) { return valorCelda_(o[h]); });
  });
  if (valores.length) sh.getRange(sh.getLastRow() + 1, 1, valores.length, head.length).setValues(valores);
}

/** 2) Ejecutar una vez: programa las alarmas diarias y la actualización de la biblioteca legal cada 5 días. */
function instalarDisparadores() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['revisarAlertas', 'actualizarBiblioteca'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('revisarAlertas').timeBased().everyDays(1).atHour(7).inTimezone('America/Lima').create();
  ScriptApp.newTrigger('actualizarBiblioteca').timeBased().everyDays(5).atHour(5).inTimezone('America/Lima').create();
  return 'Disparadores instalados: alarmas diarias (7 a. m.) y biblioteca legal cada 5 días (5 a. m.)';
}
