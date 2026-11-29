/* Componentes de interfaz reutilizables (sin dependencias). */

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const nf = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 });
export const soles = v => (v === '' || v === null || v === undefined || isNaN(+v)) ? '—' : 'S/ ' + nf.format(+v);
export const solesK = v => {
  const n = +v || 0, a = Math.abs(n);
  if (a >= 1e6) return 'S/ ' + (n / 1e6).toFixed(2).replace('.', ',').replace(/,00$/, '') + ' M';
  if (a >= 1e4) return 'S/ ' + nf0.format(Math.round(n / 1000)) + ' mil';
  return 'S/ ' + nf0.format(n);
};
export const pct = v => (isFinite(v) ? (v * 100).toFixed(1).replace('.', ',') + ' %' : '—');
export const fecha = v => {
  if (!v) return '—';
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}${m[4] || ''}` : String(v);
};
export const hoyISO = () => {
  const d = new Date(); const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
export const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];

export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function icon(name) {
  const P = {
    panel: '<path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>',
    obra: '<path d="M4 21V9l6-4v4l6-4v16H4zm12 0V10h4v11h-4zM7 12v2h2v-2H7zm0 4v2h2v-2H7zm4-4v2h2v-2h-2zm0 4v2h2v-2h-2z"/>',
    factura: '<path d="M6 2h9l5 5v15H6V2zm8 1.5V8h4.5L14 3.5zM8 12h8v1.5H8V12zm0 3h8v1.5H8V15zm0 3h5v1.5H8V18z"/>',
    gasto: '<path d="M3 6h18v12H3V6zm2 2v8h14V8H5zm7 1.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5z"/>',
    caja: '<path d="M4 7h16v13H4V7zm4-3h8v3H8V4zm2 8v2h4v-2h-4z"/>',
    planilla: '<path d="M9 11a4 4 0 110-8 4 4 0 010 8zm-7 9a7 7 0 0114 0H2zm15-9a3 3 0 100-6v6zm1 2a6 6 0 014 6v1h-4"/>',
    impuesto: '<path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21V3zm4 5v2h6V8H9zm0 4v2h6v-2H9z"/>',
    cliente: '<path d="M12 12a5 5 0 110-10 5 5 0 010 10zm-9 10a9 9 0 0118 0H3z"/>',
    lead: '<path d="M3 4h18l-7 8v6l-4 2v-8L3 4z"/>',
    alarma: '<path d="M12 22a2.5 2.5 0 002.5-2.5h-5A2.5 2.5 0 0012 22zm7-6V11a7 7 0 00-5.5-6.8V3a1.5 1.5 0 00-3 0v1.2A7 7 0 005 11v5l-2 2v1h18v-1l-2-2z"/>',
    pendiente: '<path d="M4 4h16v16H4V4zm3 4v2h2V8H7zm4 0v2h6V8h-6zm-4 4v2h2v-2H7zm4 0v2h6v-2h-6z"/>',
    usuarios: '<path d="M12 1l9 4v6c0 5.5-3.8 10.7-9 12-5.2-1.3-9-6.5-9-12V5l9-4zm0 6a3 3 0 100 6 3 3 0 000-6zm-5 10.5c1.2-1.8 3-2.5 5-2.5s3.8.7 5 2.5"/>',
    ajustes: '<path d="M12 8a4 4 0 100 8 4 4 0 000-8zm9 4l-2.2-.7-.5-1.3 1-2.1-1.4-1.4-2.1 1-1.3-.5L13.8 3h-2l-.7 2.2-1.3.5-2.1-1-1.4 1.4 1 2.1-.5 1.3L3 11.2v2l2.2.7.5 1.3-1 2.1 1.4 1.4 2.1-1 1.3.5.7 2.2h2l.7-2.2 1.3-.5 2.1 1 1.4-1.4-1-2.1.5-1.3 2.2-.7v-2z"/>',
    auditoria: '<path d="M10 2a8 8 0 016.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1110 2zm0 2a6 6 0 100 12 6 6 0 000-12z"/>',
    papelera: '<path d="M6 7h12l-1 14H7L6 7zm3-4h6l1 2h4v2H4V5h4l1-2z"/>',
    mas: '<path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z"/>',
    menu: '<path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z"/>',
    salir: '<path d="M10 3h9v18h-9v-2h7V5h-7V3zm-1 5l1.4 1.4L8.8 11H15v2H8.8l1.6 1.6L9 16l-4-4 4-4z"/>',
    editar: '<path d="M4 17.2V20h2.8l8.3-8.3-2.8-2.8L4 17.2zM19.7 7a1 1 0 000-1.4l-1.3-1.3a1 1 0 00-1.4 0l-1.6 1.6 2.8 2.8L19.7 7z"/>',
    borrar: '<path d="M6 7h12l-1 14H7L6 7zm3-4h6l1 2h4v2H4V5h4l1-2z"/>',
    excel: '<path d="M4 3h11l5 5v13H4V3zm4.2 6L10 12l-1.8 3h1.7l1-1.8 1 1.8h1.8L12 12l1.7-3H12l-1 1.8L10 9H8.2z"/>',
    clip: '<path d="M16.5 6.5v10a4.5 4.5 0 01-9 0V5a3 3 0 016 0v10.5a1.5 1.5 0 01-3 0V6.5H9v9a3 3 0 006 0V5a4.5 4.5 0 00-9 0v11.5a6 6 0 0012 0v-10h-1.5z"/>',
    check: '<path d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.5-1.5L9 16.2z"/>',
    whatsapp: '<path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.2.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/>'
  };
  return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;
}

/* ---------------- Toast ---------------- */
export function toast(msg, tipo = 'ok') {
  let zona = document.getElementById('toasts');
  if (!zona) { zona = h('<div id="toasts" role="status" aria-live="polite"></div>'); document.body.append(zona); }
  const t = h(`<div class="toast ${tipo}">${esc(msg)}</div>`);
  zona.append(t);
  setTimeout(() => { t.classList.add('fuera'); setTimeout(() => t.remove(), 300); }, tipo === 'error' ? 6000 : 3200);
}

/* ---------------- Modal ---------------- */
export function modal({ titulo, cuerpo, pie = '', ancho = '' }) {
  const m = h(`<div class="modal-fondo" role="dialog" aria-modal="true">
    <div class="modal ${ancho}">
      <header><h3>${esc(titulo)}</h3><button class="btn-icono cerrar" aria-label="Cerrar">✕</button></header>
      <div class="modal-cuerpo"></div>
      <footer>${pie}</footer>
    </div></div>`);
  const c = m.querySelector('.modal-cuerpo');
  if (typeof cuerpo === 'string') c.innerHTML = cuerpo; else c.append(cuerpo);
  const cerrar = () => { m.classList.add('fuera'); setTimeout(() => m.remove(), 180); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') cerrar(); };
  m.querySelector('.cerrar').onclick = cerrar;
  m.addEventListener('mousedown', e => { if (e.target === m) cerrar(); });
  document.addEventListener('keydown', onKey);
  document.body.append(m);
  setTimeout(() => { const f = m.querySelector('input:not([type=hidden]):not([readonly]),select,textarea'); if (f) f.focus(); }, 60);
  return { el: m, cerrar };
}

export function pedirMotivo({ titulo, mensaje, boton = 'Eliminar', peligro = true }) {
  return new Promise(ok => {
    const m = modal({
      titulo,
      cuerpo: `<p class="muted">${esc(mensaje)}</p>
        <label class="campo"><span>Motivo (obligatorio)</span><textarea id="motivo" rows="3" placeholder="Ej.: registro duplicado, monto equivocado…"></textarea></label>`,
      pie: `<button class="btn" data-a="no">Cancelar</button><button class="btn ${peligro ? 'peligro' : 'primario'}" data-a="si">${esc(boton)}</button>`
    });
    m.el.querySelector('[data-a=no]').onclick = () => { m.cerrar(); ok(null); };
    m.el.querySelector('[data-a=si]').onclick = () => {
      const v = m.el.querySelector('#motivo').value.trim();
      if (v.length < 4) { toast('Escribe el motivo', 'error'); return; }
      m.cerrar(); ok(v);
    };
  });
}

/* ---------------- Tabla ---------------- */
export function tabla({ filas, columnas, acciones, vacio = 'Sin registros todavía.', limite = 150, total }) {
  const wrap = h('<div class="tabla-wrap"></div>');
  let mostrar = limite;
  const pintar = () => {
    if (!filas.length) { wrap.innerHTML = `<div class="vacio">${esc(vacio)}</div>`; return; }
    const head = columnas.map(c => `<th class="${c.num ? 'num' : ''}">${esc(c.label)}</th>`).join('') + (acciones ? '<th class="acc"><span class="sr">Acciones</span></th>' : '');
    const body = filas.slice(0, mostrar).map(f => '<tr' + (f.anulado === true || f.anulado === 'TRUE' ? ' class="anulada"' : '') + ` data-id="${esc(f.id ?? f.clave)}">` +
      columnas.map(c => `<td class="${c.num ? 'num' : ''} ${c.clase || ''}" data-label="${esc(c.label)}">${c.render ? c.render(f) : esc(f[c.key])}</td>`).join('') +
      (acciones ? `<td class="acc">${acciones(f)}</td>` : '') + '</tr>').join('');
    const pie = total ? `<tfoot><tr>${columnas.map((c, i) => `<td class="${c.num ? 'num' : ''}">${i === 0 ? 'Total' : (total[c.key] !== undefined ? total[c.key] : '')}</td>`).join('')}${acciones ? '<td></td>' : ''}</tr></tfoot>` : '';
    wrap.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${pie}</table>` +
      (filas.length > mostrar ? `<button class="btn ver-mas">Ver ${Math.min(limite, filas.length - mostrar)} más (de ${filas.length})</button>` : '');
    const vm = wrap.querySelector('.ver-mas');
    if (vm) vm.onclick = () => { mostrar += limite; pintar(); };
  };
  pintar();
  return wrap;
}

export function chip(texto, tono = '') { return `<span class="chip ${tono}">${esc(texto)}</span>`; }

export function tonoEstado(e) {
  return ({
    'Cobrada': 'ok', 'Pagado': 'ok', 'Rendida': 'ok', 'Ganado': 'ok', 'Resuelto': 'ok', 'Completada': 'ok', 'Activo': 'ok', 'Liquidada': 'ok', 'Aprobado': 'ok',
    'Emitida': 'info', 'En ejecución': 'info', 'Cotización enviada': 'info', 'Activa': 'info', 'Facturado': 'info',
    'Cobrada parcial': 'warn', 'Pendiente': 'warn', 'Abierta': 'warn', 'Por validar': 'warn', 'Negociación': 'warn', 'Paralizada': 'warn', 'Propuesto': 'warn', 'Entregada': 'warn', 'Fraccionado': 'warn',
    'Anulada en SUNAT': 'bad', 'Observado': 'bad', 'Observada': 'bad', 'Perdido': 'bad', 'Rechazado': 'bad', 'Cancelada': 'bad', 'Inactivo': 'bad'
  })[e] || '';
}

/* ---------------- Gráficos SVG ---------------- */
export function barrasAgrupadas({ etiquetas, series, alto = 240 }) {
  const W = 720, H = alto, m = { t: 16, r: 8, b: 28, l: 64 };
  const max = Math.max(1, ...series.flatMap(s => s.valores.map(v => Math.abs(v))));
  const paso = niceStep(max);
  const tope = Math.ceil(max / paso) * paso;
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const g = iw / etiquetas.length, bw = Math.min(22, (g - 10) / series.length);
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="${esc(series.map(s => s.nombre).join(' y '))} por mes">`;
  for (let v = 0; v <= tope; v += paso) {
    const y = m.t + ih - (v / tope) * ih;
    svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" class="grid"/><text x="${m.l - 8}" y="${y + 4}" class="eje" text-anchor="end">${solesK(v).replace('S/ ', '')}</text>`;
  }
  etiquetas.forEach((et, i) => {
    const x0 = m.l + i * g + (g - bw * series.length - 2 * (series.length - 1)) / 2;
    series.forEach((s, j) => {
      const v = Math.max(0, s.valores[i]);
      const hh = (v / tope) * ih;
      const x = x0 + j * (bw + 2), y = m.t + ih - hh;
      if (v > 0) svg += `<path d="M${x},${y + ih * 0 + hh} V${y + Math.min(3, hh)} q0,-3 3,-3 h${bw - 6} q3,0 3,3 V${y + hh} Z" fill="${s.color}"><title>${esc(s.nombre)} ${esc(MESES_L[i] || et)}: ${soles(s.valores[i])}</title></path>`;
    });
    svg += `<text x="${m.l + i * g + g / 2}" y="${H - 8}" class="eje" text-anchor="middle">${esc(et)}</text>`;
  });
  svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${m.t + ih}" y2="${m.t + ih}" class="base"/></svg>`;
  const ley = `<div class="leyenda">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.nombre)}</span>`).join('')}</div>`;
  return ley + svg;
}

export function barrasH(items, { color = 'var(--c1)', formato = soles } = {}) {
  if (!items.length) return '<div class="vacio">Sin datos para este periodo.</div>';
  const max = Math.max(...items.map(i => i.valor), 1);
  return `<ul class="barras-h">${items.map(i => `<li><span class="bh-et" title="${esc(i.etiqueta)}">${esc(i.etiqueta)}</span>
    <span class="bh-pista"><span class="bh-barra" style="width:${Math.max(1, i.valor / max * 100)}%;background:${i.color || color}"></span></span>
    <span class="bh-val">${formato(i.valor)}</span></li>`).join('')}</ul>`;
}

export function progreso(v, { alerta = 0.9 } = {}) {
  const p = Math.max(0, v) * 100;
  const tono = v >= 1 ? 'bad' : v >= alerta ? 'warn' : 'ok';
  return `<span class="prog ${tono}" title="${p.toFixed(0)} %"><span style="width:${Math.min(100, p)}%"></span></span><span class="prog-n">${p.toFixed(0)} %</span>`;
}

function niceStep(max) {
  const raw = max / 4;
  const pot = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pot;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pot;
}
