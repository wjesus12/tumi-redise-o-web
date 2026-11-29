/* Estado global del portal y utilidades de consulta. */
import R from './reglas.js';

export const S = {
  schema: null,
  usuario: null,
  permisos: null,
  data: {},
  P: {},
  verAnulados: false
};

export function cargar(boot) {
  S.usuario = boot.usuario;
  S.permisos = boot.permisos;
  S.data = boot.data;
  Object.keys(S.schema.sheets).forEach(h => { if (!S.data[h]) S.data[h] = []; });
  S.P = R.paramMap(S.data.Parametros);
}

export const filas = hoja => (S.data[hoja] || []).filter(R.vivo);
export const anulados = hoja => (S.data[hoja] || []).filter(r => !R.vivo(r));
export const porId = (hoja, id) => (S.data[hoja] || []).find(r => String(r.id) === String(id));
export const puede = (accion, hoja) => R.puede(S.usuario?.rol, accion, hoja);
export const esRol = (...roles) => roles.includes(S.usuario?.rol);

export function tituloDe(hoja, id) {
  if (!id) return '';
  const r = porId(hoja, id);
  if (!r) return id;
  const campo = S.schema.sheets[hoja].title;
  if (hoja === 'Facturas') return r.serie_numero;
  if (hoja === 'CajaChica') return `${r.responsable} · ${r.fecha_entrega}`;
  return r[campo] || id;
}

export function opcionesLista(lista) {
  return filas('Listas').filter(l => l.lista === lista)
    .sort((a, b) => (+a.orden || 0) - (+b.orden || 0)).map(l => l.valor);
}

export function guardarLocal(hoja, rec) {
  const key = S.schema.sheets[hoja].keyField || 'id';
  const lista = S.data[hoja] || (S.data[hoja] = []);
  const i = lista.findIndex(r => String(r[key]) === String(rec[key]));
  if (i >= 0) lista[i] = rec; else lista.push(rec);
  if (hoja === 'Parametros') S.P = R.paramMap(S.data.Parametros);
}
