/*
 * Capa de datos: misma interfaz para el modo conectado (Apps Script + Google Sheets)
 * y el modo local (localStorage del navegador).
 */
import { CONFIG, MODO_LOCAL } from './config.js';
import R from './reglas.js';
import SEED from './seed.js';

const LS_DATOS = 'h2a_portal_datos_v1';
const LS_SESION = 'h2a_portal_sesion_v1';

let SCHEMA = null;
let token = null;

export function setSchema(s) { SCHEMA = s; }

function leerLS(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
function escribirLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

/* ---------------- Modo conectado ---------------- */

async function llamar(accion, cuerpo = {}) {
  const res = await fetch(CONFIG.API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ accion, token, ...cuerpo })
  });
  const j = await res.json();
  if (!j.ok) {
    if (j.error === 'SESION_EXPIRADA') {
      sessionStorage.removeItem(LS_SESION);
      throw Object.assign(new Error('Tu sesión expiró. Vuelve a ingresar.'), { expirada: true });
    }
    throw new Error(j.error || 'Error del servidor');
  }
  return j.data;
}

/* ---------------- Modo local ---------------- */

function ahora() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function baseVacia() {
  const data = {};
  Object.keys(SCHEMA.sheets).forEach(h => { data[h] = []; });
  data.Parametros = SEED.parametros.map(([clave, valor, descripcion]) => ({ clave, valor, descripcion }));
  let n = 0;
  Object.entries(SEED.listas).forEach(([lista, vals]) => vals.forEach((valor, i) => {
    data.Listas.push({ id: 'LIS-' + String(++n).padStart(4, '0'), lista, valor, orden: i + 1, anulado: false });
  }));
  data.Pendientes = SEED.pendientes.map(([tema, detalle, responsable], i) => ({
    id: 'PEN-' + String(i + 1).padStart(4, '0'), tema, detalle, responsable, estado: 'Pendiente', respuesta: '', anulado: false
  }));
  data.Usuarios = [{ id: 'USR-0001', email: 'gerente@local', nombre: 'Luis Ángel (local)', rol: 'gerente', activo: true, anulado: false }];
  return data;
}

async function datosLocales() {
  let d = leerLS(LS_DATOS);
  if (!d) {
    // Si existe la migración privada junto al portal (solo en la computadora de desarrollo), se usa como datos iniciales.
    try {
      const r = await fetch('../data-privada/migracion.json', { cache: 'no-store' });
      if (r.ok) { d = (await r.json()).data; }
    } catch (e) { /* no existe: base vacía */ }
    d = d || baseVacia();
  }
  Object.keys(SCHEMA.sheets).forEach(h => { if (!d[h]) d[h] = []; });
  if (!d.Biblioteca.length) {
    try {
      const b = await (await fetch('biblioteca.json', { cache: 'no-store' })).json();
      d.Biblioteca = b.documentos.map(x => ({ id: x.id, titulo: x.titulo, categoria: x.categoria, entidad: x.entidad, numero_norma: x.numero_norma,
        url_fuente: x.url_fuente, tipo_fuente: x.tipo_fuente, fecha_verificacion: x.fecha_verificacion, estado: 'Vigente', resumen: x.resumen,
        actualizar_auto: x.tipo_fuente !== 'manual', notas: 'Ficha inicial del portal', anulado: false }));
    } catch (e) { /* sin biblioteca */ }
  }
  escribirLS(LS_DATOS, d);
  return d;
}

let LOCAL = null;
let usuarioLocal = null;

function auditarLocal(accion, hoja, id, cambios, motivo) {
  const n = LOCAL.Auditoria.length + 1;
  LOCAL.Auditoria.push({ id: 'AUD-' + String(n).padStart(6, '0'), fecha_hora: ahora(), usuario: usuarioLocal.email,
    accion, hoja, registro_id: id, cambios: cambios || '', motivo: motivo || '' });
}

function siguienteId(hoja) {
  const pref = SCHEMA.sheets[hoja].prefix + '-';
  let max = 0;
  LOCAL[hoja].forEach(r => { const m = String(r.id || '').match(/-(\d+)$/); if (m) max = Math.max(max, +m[1]); });
  return pref + String(max + 1).padStart(4, '0');
}

/* ---------------- Interfaz pública ---------------- */

export const api = {
  modoLocal: MODO_LOCAL,

  sesionGuardada() { return MODO_LOCAL ? null : JSON.parse(sessionStorage.getItem(LS_SESION) || 'null'); },

  async loginGoogle(idToken) {
    const r = await llamar('login', { idToken });
    token = r.token;
    sessionStorage.setItem(LS_SESION, JSON.stringify(r));
    return r.usuario;
  },

  usarSesion(s) { token = s.token; return s.usuario; },

  async loginLocal(rol) {
    LOCAL = await datosLocales();
    const nombres = { gerente: 'Luis Ángel (gerente)', secretaria: 'Secretaria (prueba)', contador: 'Contador (prueba)', residente: 'Residente (prueba)' };
    const obras = LOCAL.Obras.filter(R.vivo).map(o => o.id);
    usuarioLocal = { email: rol + '@local', nombre: nombres[rol], rol, obras: rol === 'residente' ? obras.slice(0, 1) : [] };
    return usuarioLocal;
  },

  async logout() {
    if (!MODO_LOCAL && token) { try { await llamar('logout'); } catch (e) { /* ya expirada */ } }
    sessionStorage.removeItem(LS_SESION);
    token = null;
  },

  async bootstrap() {
    if (!MODO_LOCAL) return llamar('bootstrap');
    const s = usuarioLocal;
    const p = R.PERMISOS[s.rol];
    const data = {};
    Object.keys(SCHEMA.sheets).forEach(h => {
      if (h === 'Auditoria' && s.rol !== 'gerente') return;
      if (!R.puede(s.rol, 'ver', h)) return;
      let filas = JSON.parse(JSON.stringify(LOCAL[h] || []));
      if (s.rol !== 'gerente') filas = filas.filter(R.vivo);
      if (p.soloObrasAsignadas) {
        if (h === 'Obras') filas = filas.filter(r => s.obras.includes(r.id)).map(r => ({ ...r, monto_contrato: '' }));
        else if (filas.length && 'obra_id' in filas[0]) filas = filas.filter(r => s.obras.includes(r.obra_id));
      }
      data[h] = filas;
    });
    return { usuario: s, data, permisos: p };
  },

  async guardar(hoja, registro, motivo) {
    if (!MODO_LOCAL) return llamar('guardar', { hoja, registro, motivo });
    const s = usuarioLocal;
    if (!R.puede(s.rol, 'editar', hoja)) throw new Error('Tu rol no puede registrar en ' + hoja);
    const conf = SCHEMA.sheets[hoja];
    const key = conf.keyField || 'id';
    const P = R.paramMap(LOCAL.Parametros);
    const lista = LOCAL[hoja];
    const i = registro[key] ? lista.findIndex(r => String(r[key]) === String(registro[key])) : -1;
    const anterior = i >= 0 ? lista[i] : null;
    if (R.PERMISOS[s.rol].soloObrasAsignadas) {
      if (registro.obra_id && !s.obras.includes(registro.obra_id)) throw new Error('No tienes asignada esa obra');
      if (anterior && anterior.creado_por !== s.email) throw new Error('Solo puedes corregir tus propios registros');
    }
    const rec = { ...(anterior || {}), ...registro };
    R.aplicarCalculos(hoja, rec, P);
    conf.fields.forEach(f => {
      if (f.required && f.type !== 'id' && (rec[f.key] === undefined || String(rec[f.key]).trim() === '')) throw new Error('Falta el campo obligatorio: ' + f.label);
    });
    if (hoja === 'Gastos' && rec.ambito === 'Obra' && !rec.obra_id) throw new Error('Elige la obra del gasto');
    if (anterior) {
      const cambios = {};
      Object.keys(rec).forEach(k => { if (String(anterior[k] ?? '') !== String(rec[k] ?? '')) cambios[k] = [anterior[k], rec[k]]; });
      rec.actualizado_por = s.email; rec.actualizado_en = ahora();
      lista[i] = rec;
      auditarLocal('EDITAR', hoja, rec[key], JSON.stringify(cambios), motivo);
    } else {
      if (key === 'id') rec.id = siguienteId(hoja);
      rec.creado_por = s.email; rec.creado_en = ahora(); rec.anulado = false;
      lista.push(rec);
      auditarLocal('CREAR', hoja, rec[key], '', motivo);
    }
    escribirLS(LS_DATOS, LOCAL);
    return rec;
  },

  async anular(hoja, id, motivo) {
    if (!MODO_LOCAL) return llamar('anular', { hoja, id, motivo });
    if (!R.puede(usuarioLocal.rol, 'anular', hoja)) throw new Error('Tu rol no puede eliminar registros de ' + hoja);
    const r = LOCAL[hoja].find(x => x.id === id);
    if (!r) throw new Error('Registro no encontrado');
    Object.assign(r, { anulado: true, motivo_anulacion: motivo, actualizado_por: usuarioLocal.email, actualizado_en: ahora() });
    auditarLocal('ANULAR', hoja, id, '', motivo);
    escribirLS(LS_DATOS, LOCAL);
    return true;
  },

  async restaurar(hoja, id) {
    if (!MODO_LOCAL) return llamar('restaurar', { hoja, id });
    if (usuarioLocal.rol !== 'gerente') throw new Error('Solo el gerente puede restaurar');
    const r = LOCAL[hoja].find(x => x.id === id);
    Object.assign(r, { anulado: false, motivo_anulacion: '', actualizado_por: usuarioLocal.email, actualizado_en: ahora() });
    auditarLocal('RESTAURAR', hoja, id, '', '');
    escribirLS(LS_DATOS, LOCAL);
    return true;
  },

  async subir(hoja, ref, file) {
    if (MODO_LOCAL) return { url: '', nombre: file.name, local: true };
    const base64 = await new Promise((ok, mal) => {
      const fr = new FileReader();
      fr.onload = () => ok(String(fr.result).split(',')[1]);
      fr.onerror = mal;
      fr.readAsDataURL(file);
    });
    return llamar('subir', { hoja, ref, nombre: file.name, mime: file.type, base64 });
  },

  async ia(mensajes) { return llamar('ia', { mensajes }); },
  async iaEstado() { return MODO_LOCAL ? null : llamar('iaEstado'); },
  async iaFuente(datos) { return llamar('iaFuente', datos); },
  async iaActualizar() { return llamar('iaActualizar'); },
  async iaSubir(file, meta) {
    const base64 = await new Promise((ok, mal) => {
      const fr = new FileReader();
      fr.onload = () => ok(String(fr.result).split(',')[1]);
      fr.onerror = mal;
      fr.readAsDataURL(file);
    });
    return llamar('iaSubir', { ...meta, nombre: file.name, mime: file.type || 'application/pdf', base64 });
  },

  respaldoLocal() { return LOCAL; },
  restablecerLocal() { localStorage.removeItem(LS_DATOS); },
  importarLocal(data) { escribirLS(LS_DATOS, data); }
};
