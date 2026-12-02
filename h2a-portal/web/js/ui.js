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
    sol: '<path d="M12 7a5 5 0 110 10 5 5 0 010-10zm0-5h1v3h-2V2h1zm0 17h1v3h-2v-3h1zM2 11h3v2H2v-2zm17 0h3v2h-3v-2zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zm12.1 12.1l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1-1.4-1.4zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1-1.4-1.4z"/>',
    luna: '<path d="M14 2a9 9 0 100 18 9 9 0 007.9-4.7A8 8 0 0114 2z"/>',
    sistema: '<path d="M3 4h18v12H3V4zm2 2v8h14V6H5zm3 12h8v2H8v-2z"/>',
    ia: '<path d="M9 2l1.6 4.4L15 8l-4.4 1.6L9 14l-1.6-4.4L3 8l4.4-1.6L9 2zm8 9l.9 2.6 2.6.9-2.6.9L17 18l-.9-2.6-2.6-.9 2.6-.9L17 11zm-4 6l.6 1.4 1.4.6-1.4.6L13 21l-.6-1.4L11 19l1.4-.6L13 17z"/>',
    enviar: '<path d="M3 20l18-8L3 4v6l12 2-12 2v6z"/>',
    copiar: '<path d="M8 3h11v13h-2V5H8V3zM5 7h11v14H5V7zm2 2v10h7V9H7z"/>',
    subir: '<path d="M11 4l-5 5 1.4 1.4L10 7.8V16h2V7.8l2.6 2.6L16 9l-5-5zM4 18h16v2H4v-2z"/>',
    refrescar: '<path d="M17.7 6.3A8 8 0 104 12h2a6 6 0 1110.3-4.2L13 11h8V3l-3.3 3.3z"/>',
    prestamo: '<path d="M12 2l10 5v2H2V7l10-5zM4 11h2v7H4v-7zm4.7 0h2v7h-2v-7zm4.6 0h2v7h-2v-7zM18 11h2v7h-2v-7zM2 20h20v2H2v-2z"/>',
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
    'Devuelto': 'ok',
    'Emitida': 'info', 'Vigente': 'info', 'En ejecución': 'info', 'Cotización enviada': 'info', 'Activa': 'info', 'Facturado': 'info',
    'Cobrada parcial': 'warn', 'Devuelto parcial': 'warn', 'Pendiente': 'warn', 'Abierta': 'warn', 'Por validar': 'warn', 'Negociación': 'warn', 'Paralizada': 'warn', 'Propuesto': 'warn', 'Entregada': 'warn', 'Fraccionado': 'warn',
    'Anulada en SUNAT': 'bad', 'Observado': 'bad', 'Observada': 'bad', 'Perdido': 'bad', 'Rechazado': 'bad', 'Cancelada': 'bad', 'Inactivo': 'bad'
  })[e] || '';
}

/* ---------------- Gráficos SVG interactivos ----------------
   Reglas: un solo eje, marcas finas, rejilla tenue, tooltip por columna,
   leyenda siempre que haya 2+ series y tabla alternativa para accesibilidad. */

const REG = new Map();
let SEQ = 0;
const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)'];

export function formateador(formato) {
  if (formato === 'numero') return v => new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(+v || 0);
  if (formato === 'porcentaje') return v => (+v || 0).toFixed(1).replace('.', ',') + ' %';
  return soles;
}
function ejeFmt(formato) {
  if (formato === 'porcentaje') return v => Math.round(v) + ' %';
  if (formato === 'numero') return v => new Intl.NumberFormat('es-PE', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
  return v => solesK(v).replace('S/ ', '');
}
function escala(valores) {
  const max = Math.max(0, ...valores), min = Math.min(0, ...valores);
  const paso = niceStep(Math.max(Math.abs(max), Math.abs(min)) || 1);
  return { tope: Math.ceil(max / paso) * paso || paso, piso: Math.floor(min / paso) * paso, paso };
}

function leyendaHTML(series, tipo) {
  if (series.length < 2) return '';
  return `<div class="leyenda">${series.map(s => `<span><i class="${tipo === 'linea' ? 'ln' : ''}" style="background:${s.color}"></i>${esc(s.nombre)}</span>`).join('')}</div>`;
}

export function tablaDatos(etiquetas, series, formato) {
  const f = formateador(formato);
  return `<details class="vista-tabla"><summary>Ver como tabla</summary><div class="tabla-wrap"><table><thead><tr><th></th>${series.map(s => `<th class="num">${esc(s.nombre)}</th>`).join('')}</tr></thead>
    <tbody>${etiquetas.map((e, i) => `<tr><td data-label="">${esc(e)}</td>${series.map(s => `<td class="num" data-label="${esc(s.nombre)}">${f(s.valores[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

function colorear(series) { return series.map((s, i) => ({ ...s, color: s.color || SERIES[i % SERIES.length] })); }

/* Barras verticales agrupadas (p. ej. ingresos vs egresos por mes). */
export function barrasAgrupadas({ etiquetas, series, alto = 250, formato = 'soles', titulosTooltip, neto = false, tabla: conTabla = true }) {
  series = colorear(series);
  const W = 760, H = alto, m = { t: 14, r: 8, b: 28, l: 58 };
  const { tope, piso, paso } = escala(series.flatMap(s => s.valores));
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const y = v => m.t + ih - ((v - piso) / (tope - piso)) * ih;
  const g = iw / etiquetas.length;
  const gap = 2, bw = Math.max(4, Math.min(26, (g * 0.7 - gap * (series.length - 1)) / series.length));
  const fe = ejeFmt(formato);
  const id = 'g' + (++SEQ);
  REG.set(id, { etiquetas: titulosTooltip || etiquetas, series, formato, neto });
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="${esc(series.map(s => s.nombre).join(' y '))}">`;
  for (let v = piso; v <= tope + 1e-9; v += paso) svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${m.l - 8}" y="${y(v) + 4}" class="eje" text-anchor="end">${fe(v)}</text>`;
  etiquetas.forEach((et, i) => {
    const x0 = m.l + i * g;
    svg += `<rect class="hit" x="${x0}" y="${m.t}" width="${g}" height="${ih}" data-i="${i}" tabindex="0" aria-label="${esc(et)}"></rect><rect class="col-hover" x="${x0}" y="${m.t}" width="${g}" height="${ih}"></rect>`;
    const ancho = bw * series.length + gap * (series.length - 1);
    series.forEach((s, j) => {
      const v = +s.valores[i] || 0;
      if (!v) return;
      const x = x0 + (g - ancho) / 2 + j * (bw + gap), y0 = y(0), y1 = y(v), h0 = Math.abs(y1 - y0), r = Math.min(2, h0);
      const top = Math.min(y0, y1);
      svg += v > 0
        ? `<path class="barra" pointer-events="none" d="M${x},${y0}V${top + r}q0,-${r} ${r},-${r}h${bw - 2 * r}q${r},0 ${r},${r}V${y0}Z" fill="${s.color}"/>`
        : `<path class="barra" pointer-events="none" d="M${x},${y0}V${y1 - r}q0,${r} ${r},${r}h${bw - 2 * r}q${r},0 ${r},-${r}V${y0}Z" fill="${s.color}"/>`;
    });
    svg += `<text x="${x0 + g / 2}" y="${H - 8}" class="eje" text-anchor="middle">${esc(et)}</text>`;
  });
  svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" class="base"/></svg>`;
  return `${leyendaHTML(series, 'barras')}<div class="grafico-wrap" data-g="${id}">${svg}<div class="tooltip" role="status"></div></div>${conTabla ? tablaDatos(titulosTooltip || etiquetas, series, formato) : ''}`;
}

/* Línea (tendencias, flujo acumulado) con cruz que sigue al puntero. */
export function linea({ etiquetas, series, alto = 220, formato = 'soles', titulosTooltip, area = true, tabla: conTabla = true }) {
  series = colorear(series);
  const W = 760, H = alto, m = { t: 14, r: 12, b: 28, l: 58 };
  const { tope, piso, paso } = escala(series.flatMap(s => s.valores));
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const n = etiquetas.length;
  const x = i => m.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
  const y = v => m.t + ih - ((v - piso) / (tope - piso)) * ih;
  const fe = ejeFmt(formato);
  const id = 'g' + (++SEQ);
  REG.set(id, { etiquetas: titulosTooltip || etiquetas, series, formato, linea: true });
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="${esc(series.map(s => s.nombre).join(' y '))}">`;
  for (let v = piso; v <= tope + 1e-9; v += paso) svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${m.l - 8}" y="${y(v) + 4}" class="eje" text-anchor="end">${fe(v)}</text>`;
  svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" class="base"/>`;
  series.forEach(s => {
    const pts = s.valores.map((v, i) => `${x(i)},${y(+v || 0)}`).join(' ');
    if (area && series.length === 1) svg += `<polygon class="area" points="${x(0)},${y(0)} ${pts} ${x(n - 1)},${y(0)}" fill="${s.color}"/>`;
    svg += `<polyline class="linea" points="${pts}" stroke="${s.color}"/>`;
  });
  const paso2 = Math.max(1, Math.ceil(n / 12));
  etiquetas.forEach((et, i) => { if (i % paso2 === 0 || i === n - 1) svg += `<text x="${x(i)}" y="${H - 8}" class="eje" text-anchor="middle">${esc(et)}</text>`; });
  svg += `<line class="cruz" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}"/>`;
  series.forEach((s, j) => { svg += `<circle class="punto" data-s="${j}" r="4.5" cx="-20" cy="-20" fill="${s.color}" opacity="0"/>`; });
  etiquetas.forEach((et, i) => {
    const w = n === 1 ? iw : iw / (n - 1);
    svg += `<rect class="hit" x="${x(i) - w / 2}" y="${m.t}" width="${w}" height="${ih}" data-i="${i}" data-x="${x(i)}" data-y="${series.map(s => y(+s.valores[i] || 0)).join(',')}" tabindex="0" aria-label="${esc(et)}"></rect>`;
  });
  svg += '</svg>';
  // Último valor rotulado directamente (etiqueta selectiva)
  return `${leyendaHTML(series, 'linea')}<div class="grafico-wrap" data-g="${id}">${svg}<div class="tooltip" role="status"></div></div>${conTabla ? tablaDatos(titulosTooltip || etiquetas, series, formato) : ''}`;
}

/* Barras horizontales: rankings. items: [{etiqueta, valor, meta?, color?}] */
export function barrasH(items, { color = 'var(--s1)', formato = soles, total, conPct = false } = {}) {
  if (!items.length) return '<div class="vacio">Sin datos para este periodo.</div>';
  const max = Math.max(...items.map(i => Math.max(i.valor, i.meta || 0)), 1);
  const suma = total || items.reduce((s, i) => s + i.valor, 0);
  return `<ul class="barras-h">${items.map(i => `<li tabindex="0" title="${esc(i.etiqueta)}: ${esc(formato(i.valor))}${i.meta ? ' de ' + esc(formato(i.meta)) + ' presupuestado' : ''}"><span class="bh-et">${esc(i.etiqueta)}</span>
    <span class="bh-pista"><span class="bh-barra" style="width:${Math.max(0.5, i.valor / max * 100)}%;background:${i.color || color}"></span>${i.meta ? `<span class="bh-marca" style="left:calc(${Math.min(100, i.meta / max * 100)}% - 1px)" title="Presupuesto"></span>` : ''}</span>
    <span class="bh-val">${formato(i.valor)}${conPct && suma ? `<span class="bh-pct">${(i.valor / suma * 100).toFixed(0)} %</span>` : ''}</span></li>`).join('')}</ul>`;
}

/* Gráfico genérico desde una especificación (la usa la IA). */
export function graficoDesdeSpec(spec) {
  const series = (spec.series || []).slice(0, 4).map(s => ({ nombre: String(s.nombre || ''), valores: (s.valores || []).map(v => +v || 0) }));
  const etiquetas = (spec.etiquetas || []).map(String);
  if (!series.length || !etiquetas.length) return '';
  const fmt = formateador(spec.formato);
  let cuerpo;
  if (spec.tipo === 'linea') cuerpo = linea({ etiquetas, series, formato: spec.formato });
  else if (spec.tipo === 'barras_h') cuerpo = barrasH(etiquetas.map((e, i) => ({ etiqueta: e, valor: series[0].valores[i] || 0 })), { formato: fmt, conPct: spec.formato !== 'porcentaje' }) + tablaDatos(etiquetas, series, spec.formato);
  else cuerpo = barrasAgrupadas({ etiquetas, series, formato: spec.formato });
  return `<div class="grafico-ia">${spec.titulo ? `<h4>${esc(spec.titulo)}</h4>` : ''}${cuerpo}</div>`;
}

/* Capa de interacción (delegada, una sola vez para toda la app). */
function mostrarTooltip(hit) {
  const wrap = hit.closest('.grafico-wrap');
  const d = REG.get(wrap?.dataset.g);
  if (!d) return;
  const i = +hit.dataset.i;
  const tt = wrap.querySelector('.tooltip');
  const f = formateador(d.formato);
  tt.replaceChildren();
  const t = document.createElement('div'); t.className = 'tt-t'; t.textContent = d.etiquetas[i]; tt.append(t);
  d.series.forEach(s => {
    const fila = document.createElement('div'); fila.className = 'tt-f';
    const nom = document.createElement('span'); const k = document.createElement('i'); k.style.background = s.color; nom.append(k, document.createTextNode(s.nombre));
    const val = document.createElement('b'); val.textContent = f(s.valores[i]);
    fila.append(nom, val); tt.append(fila);
  });
  if (d.neto && d.series.length === 2) {
    const fila = document.createElement('div'); fila.className = 'tt-f tt-sep';
    const nom = document.createElement('span'); nom.textContent = 'Diferencia';
    const val = document.createElement('b'); const dif = (+d.series[0].valores[i] || 0) - (+d.series[1].valores[i] || 0);
    val.textContent = f(dif); val.className = dif < 0 ? 'txt-bad' : 'txt-ok';
    fila.append(nom, val); tt.append(fila);
  }
  const svg = wrap.querySelector('svg');
  wrap.querySelectorAll('.col-hover.on').forEach(e => e.classList.remove('on'));
  if (d.linea) {
    const cx = +hit.dataset.x, ys = hit.dataset.y.split(',').map(Number);
    const cruz = svg.querySelector('.cruz'); cruz.setAttribute('x1', cx); cruz.setAttribute('x2', cx); cruz.classList.add('on');
    svg.querySelectorAll('.punto').forEach(p => { p.setAttribute('cx', cx); p.setAttribute('cy', ys[+p.dataset.s]); p.setAttribute('opacity', 1); });
  } else hit.nextElementSibling?.classList.add('on');
  const r = hit.getBoundingClientRect(), w = wrap.getBoundingClientRect();
  tt.classList.add('on');
  let left = r.left - w.left + r.width / 2 + 12;
  if (left + tt.offsetWidth > w.width) left = r.left - w.left + r.width / 2 - tt.offsetWidth - 12;
  tt.style.left = Math.max(0, left) + 'px';
  tt.style.top = '8px';
}
function ocultarTooltip(wrap) {
  wrap.querySelector('.tooltip')?.classList.remove('on');
  wrap.querySelectorAll('.col-hover.on').forEach(e => e.classList.remove('on'));
  wrap.querySelector('.cruz')?.classList.remove('on');
  wrap.querySelectorAll('.punto').forEach(p => p.setAttribute('opacity', 0));
}
if (typeof document !== 'undefined' && !window.__h2aGraficos) {
  window.__h2aGraficos = true;
  document.addEventListener('pointerover', e => { const hit = e.target.closest?.('.grafico .hit'); if (hit) mostrarTooltip(hit); });
  document.addEventListener('focusin', e => { const hit = e.target.closest?.('.grafico .hit'); if (hit) mostrarTooltip(hit); });
  document.addEventListener('pointerout', e => { const w = e.target.closest?.('.grafico-wrap'); if (w && !w.contains(e.relatedTarget)) ocultarTooltip(w); });
  document.addEventListener('focusout', e => { const w = e.target.closest?.('.grafico-wrap'); if (w) ocultarTooltip(w); });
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
