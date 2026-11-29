/* Pestaña "Inteligencia artificial": chat con el analista de H2A y biblioteca legal. */
import R from './reglas.js';
import IA from './ia_herramientas.js';
import { api } from './api.js';
import { S, filas, puede, esRol, guardarLocal } from './store.js';
import { esc, soles, fecha, hoyISO, chip, icon, toast, modal, graficoDesdeSpec } from './ui.js';

const LS_CONV = 'h2a_ia_conversacion_v1';
let BIBLIO_SEED = null;

async function seedBiblioteca() {
  if (BIBLIO_SEED) return BIBLIO_SEED;
  try { BIBLIO_SEED = await (await fetch('biblioteca.json', { cache: 'no-store' })).json(); } catch (e) { BIBLIO_SEED = { documentos: [] }; }
  return BIBLIO_SEED;
}

function leerConv() { try { return JSON.parse(sessionStorage.getItem(LS_CONV) || '[]'); } catch (e) { return []; } }
function guardarConv(c) { try { sessionStorage.setItem(LS_CONV, JSON.stringify(c.slice(-30))); } catch (e) { /* sin almacenamiento */ } }

const SUGERENCIAS = [
  ['Rentabilidad', '¿Cuánto ganamos en la obra del Club El Tumi y en qué partidas se fue más dinero?'],
  ['Facturación', 'Si facturo S/ 1,000,000 con 25 % de adelanto, ¿cuánto llega a mi cuenta?'],
  ['Riesgo tributario', '¿Qué gastos no tienen comprobante y qué riesgo implica para SUNAT?'],
  ['Normativa', '¿Qué porcentaje de detracción aplica a un contrato de construcción y cuándo se deposita?'],
  ['Planilla', '¿Cuál es el jornal de un operario de construcción civil en 2026 y qué seguro es obligatorio?'],
  ['Tendencias', 'Muéstrame en un gráfico el gasto por mes de todas las obras.']
];

const NOMBRE_HERR = {
  resumen_empresa: 'Resumen de la empresa', consultar_obra: 'Detalle de obra', buscar_registros: 'Registros',
  agregar_datos: 'Totales agrupados', buscar_documentos: 'Biblioteca legal', calcular_factura: 'Cálculo de factura'
};

/* ---------------- Markdown seguro + gráficos + citas ---------------- */

function inline(t, citas) {
  return t
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, txt, url) => `<a href="${url}" target="_blank" rel="noopener">${txt}</a>`)
    .replace(/\[D:([A-Z]{3}-\d{4})\]/g, (m, id) => {
      if (!citas.includes(id)) citas.push(id);
      return `<a href="#" class="cita" data-doc="${id}" title="Ver documento ${id}">${citas.indexOf(id) + 1}</a>`;
    });
}

export function renderMD(texto) {
  const graficos = [], citas = [];
  let src = String(texto || '').replace(/```grafico\s*([\s\S]*?)```/g, (m, json) => {
    try { graficos.push(JSON.parse(json)); return `\n§G${graficos.length - 1}§\n`; } catch (e) { return ''; }
  });
  const codigos = [];
  src = src.replace(/```[a-z]*\n?([\s\S]*?)```/g, (m, c) => { codigos.push(c); return `\n§C${codigos.length - 1}§\n`; });
  const lineas = esc(src).split('\n');
  let html = '', lista = null, tabla = [];
  const cerrarLista = () => { if (lista) { html += `</${lista}>`; lista = null; } };
  const esSep = l => /^\|?(\s*:?-{3,}:?\s*\|)+\s*(:?-{3,}:?)?\s*\|?$/.test(l);
  const cerrarTabla = () => {
    if (!tabla.length) return;
    const sepIdx = tabla.findIndex(esSep);
    const filasT = tabla.filter(l => !esSep(l)).map(l => l.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim(), citas)));
    const cab = sepIdx === 1 ? filasT.shift() : null;
    const esNum = c => /^-?(S\/\s?)?-?[\d.,]+\s?%?$/.test(c.replace(/<[^>]+>/g, '').trim());
    html += `<div class="tabla-wrap"><table>${cab ? `<thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${filasT.map(f => `<tr>${f.map((c, j) => `<td class="${esNum(c) ? 'num' : ''}" data-label="${cab ? cab[j].replace(/<[^>]+>/g, '').replace(/"/g, '') : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    tabla = [];
  };
  lineas.forEach(l => {
    const t = l.trim();
    if (t.startsWith('|')) { cerrarLista(); tabla.push(t); return; }
    cerrarTabla();
    let m;
    if ((m = t.match(/^§G(\d+)§$/))) { cerrarLista(); html += `§G${m[1]}§`; return; }
    if ((m = t.match(/^§C(\d+)§$/))) { cerrarLista(); html += `<pre class="doc-texto">${esc(codigos[+m[1]])}</pre>`; return; }
    if ((m = t.match(/^#{1,4}\s+(.*)$/))) { cerrarLista(); html += `<h3>${inline(m[1], citas)}</h3>`; return; }
    if ((m = t.match(/^[-*•]\s+(.*)$/))) { if (lista !== 'ul') { cerrarLista(); html += '<ul>'; lista = 'ul'; } html += `<li>${inline(m[1], citas)}</li>`; return; }
    if ((m = t.match(/^\d+[.)]\s+(.*)$/))) { if (lista !== 'ol') { cerrarLista(); html += '<ol>'; lista = 'ol'; } html += `<li>${inline(m[1], citas)}</li>`; return; }
    cerrarLista();
    if (t) html += `<p>${inline(t, citas)}</p>`;
  });
  cerrarLista(); cerrarTabla();
  html = html.replace(/§G(\d+)§/g, (m, i) => graficoDesdeSpec(graficos[+i]));
  return { html, citas };
}

/* ---------------- Vista previa sin IA (modo local) ---------------- */

function fragmentosLocales(seed) {
  const out = [];
  (seed.documentos || []).forEach(d => IA.fragmentar(`${d.titulo}\n${d.numero_norma}\n\n${d.texto}`, 1200).forEach(t =>
    out.push({ doc_id: d.id, titulo: d.titulo, categoria: d.categoria, url: d.url_fuente, fecha: d.fecha_verificacion, texto: t })));
  return out;
}

function numeroEn(texto) {
  const t = texto.toLowerCase().replace(/(\d)[\s,](?=\d{3}\b)/g, '$1');
  const mill = t.match(/(\d+(?:[.,]\d+)?)\s*(millon|millón|millones)/);
  if (mill) return parseFloat(mill[1].replace(',', '.')) * 1e6;
  const nums = (t.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(n => n >= 100);
  return nums.length ? Math.max(...nums) : 0;
}

function respuestaLocal(pregunta, ctx) {
  const q = IA.normalizar(pregunta);
  const herr = [];
  const run = (n, a) => { herr.push(n); return IA.ejecutar(n, a, ctx); };
  const partes = [];
  const legal = /detracc|igv|sunat|norma|ley|decreto|regimen|mype|uit|rmv|sueldo minimo|jornal|sctr|construccion civil|planilla|garantia|comprobante|factura falsa|licencia|cronograma|vence|penal|tributar/.test(q);

  if (/factur|adelanto/.test(q) && numeroEn(pregunta) && /%|adelanto|cuanto llega|neto/.test(q)) {
    let total = numeroEn(pregunta);
    const pctM = pregunta.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (pctM && /adelanto|%/.test(q) && total > 0) total = total * parseFloat(pctM[1].replace(',', '.')) / 100;
    const tasa = /remodel|pint|manten/.test(q) ? R.num(S.P.detraccion_servicios || 12) : R.num(S.P.detraccion_construccion || 4);
    const c = run('calcular_factura', { total, tasa_detraccion: tasa, tasa_garantia: R.num(S.P.garantia_tasa || 10) });
    partes.push(`Llegan **${soles(c.neto_esperado)}** a tu cuenta.\n\n| Concepto | Monto |\n|---|---|\n| Total factura (con IGV) | ${soles(c.total)} |\n| Base imponible | ${soles(c.base_imponible)} |\n| IGV 18 % | ${soles(c.igv)} |\n| Detracción ${tasa} % (Banco de la Nación) | ${soles(c.monto_detraccion)} |\n| Garantía ${R.num(S.P.garantia_tasa || 10)} % (retenida) | ${soles(c.monto_garantia)} |\n| **Neto en cuenta** | **${soles(c.neto_esperado)}** |\n\nLa detracción se calcula sobre el total con IGV [D:BIB-0001]. La garantía se calcula sobre el total (pendiente de confirmar con el club).`);
  }
  if (/gast|egres|costo/.test(q) && /mes|mensual|tendencia|grafico|evolucion/.test(q)) {
    const r = run('agregar_datos', { modulo: 'Gastos', agrupar_por: 'mes', obra: null, desde: null, hasta: null });
    partes.push(`Gasto total registrado: **${soles(r.total)}** en ${r.grupos.length} meses.\n\n\`\`\`grafico\n${JSON.stringify({ tipo: 'barras', titulo: 'Gasto por mes', etiquetas: r.grupos.map(g => g.grupo), series: [{ nombre: 'Gasto', valores: r.grupos.map(g => g.monto) }], formato: 'soles' })}\n\`\`\``);
  }
  const esRentab = /rentab|margen|ganamos|ganancia|utilidad|garantia|presupuesto/.test(q);
  if (!esRentab && /gast|partida|categor/.test(q) && /categor|partida|en que|donde|mas dinero|rubro/.test(q)) {
    const r = run('agregar_datos', { modulo: 'Gastos', agrupar_por: 'categoria', obra: null, desde: null, hasta: null });
    partes.push(`Las partidas con más gasto son **${r.grupos.slice(0, 3).map(g => g.grupo).join('**, **')}**.\n\n\`\`\`grafico\n${JSON.stringify({ tipo: 'barras_h', titulo: 'Gasto por partida', etiquetas: r.grupos.slice(0, 10).map(g => g.grupo), series: [{ nombre: 'Gasto', valores: r.grupos.slice(0, 10).map(g => g.monto) }], formato: 'soles' })}\n\`\`\``);
  }
  if (/comprobante|sin factura|regulariz|sustento/.test(q)) {
    const r = run('agregar_datos', { modulo: 'Gastos', agrupar_por: 'tipo_comprobante', obra: null, desde: null, hasta: null });
    const sin = r.grupos.filter(g => /Sin comprobante|Por regularizar/.test(g.grupo));
    partes.push(`### Gastos sin sustento\n${sin.map(g => `- ${g.grupo}: **${soles(g.monto)}** (${g.registros} registros)`).join('\n') || '- No hay gastos sin comprobante.'}\n\nSin comprobante válido, SUNAT puede rechazar el gasto y el crédito fiscal del IGV [D:BIB-0004]. Usar comprobantes que no corresponden a operaciones reales es delito tributario [D:BIB-0008].`);
  }
  const obra = IA.buscarObra(ctx.D, pregunta);
  if (esRentab || (obra && !partes.length)) {
    const lista = obra ? [obra] : (ctx.D.Obras || []).filter(R.vivo);
    lista.slice(0, 3).forEach(o => {
      const r = run('consultar_obra', { obra: o.id });
      if (r.error) return;
      const x = r.resumen;
      if (!x) { partes.push(`**${o.nombre}**: ${r.partidas.length} partidas con gasto registrado.`); return; }
      partes.push(`### ${o.nombre}\nMargen estimado **${soles(x.margen)}** (${(x.margen_pct * 100).toFixed(1)} % del valor sin IGV).\n\n- Contrato + adicionales: ${soles(x.valor_total)} (sin IGV ${soles(x.valor_sin_igv)})\n- Costo registrado: ${soles(x.costo)} · ${(x.avance_presupuesto * 100).toFixed(0)} % del presupuesto\n- Garantía por cobrar (estimada): ${soles(x.facturado ? x.garantia_retenida : x.garantia_estimada - x.garantia_devuelta)}\n\n\`\`\`grafico\n${JSON.stringify({ tipo: 'barras_h', titulo: 'Partidas con más gasto', etiquetas: r.partidas.slice(0, 8).map(p => p.partida), series: [{ nombre: 'Gastado', valores: r.partidas.slice(0, 8).map(p => p.gastado) }], formato: 'soles' })}\n\`\`\``);
    });
  }
  if (legal || !partes.length) {
    const r = run('buscar_documentos', { consulta: pregunta, categoria: null });
    if (r.resultados.length) {
      const vistos = new Set();
      const unicos = r.resultados.filter(f => !vistos.has(f.doc_id) && vistos.add(f.doc_id)).slice(0, 3);
      partes.push(`### Lo que dice la biblioteca\n${unicos.map(f => `- **${f.titulo}** [D:${f.doc_id}]: ${f.texto.replace(f.titulo, '').replace(/\s+/g, ' ').trim().slice(0, 420)}…`).join('\n')}`);
    } else partes.push('No encontré información sobre eso en la biblioteca ni en los datos de la empresa.');
  }
  return { texto: partes.join('\n\n'), herramientas: herr, local: true };
}

/* ---------------- Vista ---------------- */

function documentosMapa(extra) {
  const m = {};
  (S.data.Biblioteca || []).forEach(b => { m[b.id] = { titulo: b.titulo, url: b.url_fuente || b.drive_url, fecha: b.fecha_verificacion }; });
  return Object.assign(m, extra || {});
}

function mensajeHTML(msg, i) {
  if (msg.role === 'user') return `<div class="msg usuario"><div class="burbuja">${esc(msg.content)}</div></div>`;
  const { html, citas } = renderMD(msg.content);
  const docs = documentosMapa(msg.documentos);
  const fuentes = citas.length ? `<div class="fuentes"><b class="muted" style="font-size:11px;text-transform:uppercase;letter-spacing:.05em">Fuentes</b>${citas.map((id, n) => {
    const d = docs[id] || { titulo: id };
    return `<a href="#" data-doc="${esc(id)}"><span class="cita">${n + 1}</span><span>${esc(d.titulo)}${d.fecha ? ` <small class="muted">· verificado ${fecha(d.fecha)}</small>` : ''}</span></a>`;
  }).join('')}</div>` : '';
  const herr = (msg.herramientas || []).length ? `<div class="ia-herr">Consultó: ${[...new Set(msg.herramientas)].map(n => `<span>${esc(NOMBRE_HERR[n] || n)}</span>`).join('')}</div>` : '';
  return `<div class="msg ia">
    <div class="meta"><img src="assets/iso-h2a-${document.documentElement.dataset.temaEfectivo === 'oscuro' ? 'claro' : 'oscuro'}.png" alt="">Analista H2A${msg.local ? ' · vista previa sin IA' : ''}
      <span class="ia-acc"><button class="btn-icono" data-copiar="${i}" title="Copiar respuesta">${icon('copiar')}</button></span></div>
    <div class="md">${html}</div>${fuentes}${herr}</div>`;
}

export async function vistaIA(c) {
  const seed = await seedBiblioteca();
  if (!(S.data.Biblioteca || []).length && api.modoLocal) {
    S.data.Biblioteca = seed.documentos.map(d => ({ id: d.id, titulo: d.titulo, categoria: d.categoria, entidad: d.entidad, numero_norma: d.numero_norma,
      url_fuente: d.url_fuente, tipo_fuente: d.tipo_fuente, fecha_verificacion: d.fecha_verificacion, estado: 'Vigente', resumen: d.resumen, actualizar_auto: d.tipo_fuente !== 'manual', anulado: false }));
  }
  const conv = leerConv();
  const ultima = S.P.ia_ultima_actualizacion;
  const proxima = ultima ? R.sumarPeriodo(String(ultima).slice(0, 10), 'No', 0) : '';
  const dias = R.num(S.P.ia_frecuencia_dias || 5);
  const proximaFecha = proxima ? (() => { const d = new Date(proxima + 'T00:00:00'); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10); })() : '';
  c.innerHTML = `<div class="vista-cab"><div><h1>Inteligencia artificial</h1>
      <p class="muted">Tu analista financiero, de facturación y de normativa. Responde con los datos de H2A (según tu rol) y con la biblioteca legal, que se actualiza cada ${dias} días.</p></div>
      <div class="cab-botones"><button class="btn" id="ia-nueva">${icon('mas')} Nueva conversación</button></div></div>
    ${api.modoLocal ? `<p class="aviso-legal ia-modo">${icon('ia')} Modo local: vista previa sin IA. Responde con cálculos y búsquedas reales sobre tus datos y la biblioteca, pero sin redactar como la IA. Al conectar el portal (README, paso 9) responde Claude.</p>` : ''}
    <div class="ia">
      <section class="card ia-chat">
        <div class="ia-mensajes" id="ia-mensajes" aria-live="polite"></div>
        <form class="ia-entrada" id="ia-form">
          <label class="sr" for="ia-texto">Escribe tu pregunta</label>
          <textarea id="ia-texto" rows="1" placeholder="Pregunta sobre obras, facturas, gastos, impuestos o normas…"></textarea>
          <button class="btn primario" type="submit" id="ia-enviar">${icon('enviar')} Enviar</button>
        </form>
        <div class="ia-pie">Enter para enviar · Shift + Enter para nueva línea · La IA puede equivocarse: confirma lo legal con tu contador o abogado.</div>
      </section>
      <aside class="card biblio">
        <header><h2>Biblioteca legal</h2><input type="search" id="biblio-q" placeholder="Buscar norma o documento"></header>
        <ul id="biblio-lista"></ul>
        <footer>
          <span>${api.modoLocal ? 'La actualización automática funciona en modo conectado.' : `Última actualización: <b>${ultima ? esc(String(ultima)) : 'pendiente'}</b>${proximaFecha ? ` · próxima: ${fecha(proximaFecha)}` : ''}`}</span>
          <div class="cab-botones">
            ${puede('editar', 'Biblioteca') ? `<button class="btn chico" id="biblio-subir">${icon('subir')} Subir PDF</button><button class="btn chico" id="biblio-fuente">${icon('mas')} Fuente web</button>` : ''}
            ${esRol('gerente') ? `<button class="btn chico" id="biblio-act">${icon('refrescar')} Actualizar</button>` : ''}
          </div>
        </footer>
      </aside>
    </div>`;

  const cont = c.querySelector('#ia-mensajes');
  const pintar = () => {
    cont.innerHTML = conv.length ? conv.map(mensajeHTML).join('')
      : `<div class="ia-vacio"><h3>¿En qué te ayudo hoy?</h3><p class="muted" style="margin:0">Ejemplos de lo que puedes preguntar:</p>
         <div class="ia-sugerencias">${SUGERENCIAS.map(([t, p]) => `<button type="button" data-sug="${esc(p)}"><span><b>${esc(t)}</b>${esc(p)}</span></button>`).join('')}</div></div>`;
    cont.scrollTop = cont.scrollHeight;
  };
  pintar();

  const lista = c.querySelector('#biblio-lista');
  const pintarBiblio = (f = '') => {
    const n = IA.normalizar(f);
    const docs = filas('Biblioteca').filter(d => !n || IA.normalizar(`${d.titulo} ${d.numero_norma} ${d.entidad} ${d.categoria}`).includes(n))
      .sort((a, b) => (a.estado === 'Por revisar' ? -1 : 0) - (b.estado === 'Por revisar' ? -1 : 0) || a.categoria.localeCompare(b.categoria));
    lista.innerHTML = docs.map(d => `<li><button type="button" data-doc="${esc(d.id)}"><b>${esc(d.titulo)}</b>
      <span class="b-meta">${chip(d.categoria, d.categoria === 'Novedad' ? 'warn' : '')}${chip(d.estado, { Vigente: 'ok', Actualizado: 'info', 'Por revisar': 'warn', Error: 'bad', Derogado: 'bad' }[d.estado] || '')}<span>${esc(d.entidad || '')} · ${fecha(d.fecha_verificacion)}</span></span></button></li>`).join('')
      || '<li><div class="vacio" style="margin:12px">Sin documentos.</div></li>';
  };
  pintarBiblio();
  c.querySelector('#biblio-q').oninput = e => pintarBiblio(e.target.value);

  const ta = c.querySelector('#ia-texto');
  const ajustar = () => { ta.style.height = 'auto'; ta.style.height = Math.min(180, ta.scrollHeight) + 'px'; };
  ta.addEventListener('input', ajustar);
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); c.querySelector('#ia-form').requestSubmit(); } });

  let ocupado = false;
  const enviar = async texto => {
    texto = texto.trim();
    if (!texto || ocupado) return;
    ocupado = true;
    conv.push({ role: 'user', content: texto });
    guardarConv(conv); pintar();
    cont.insertAdjacentHTML('beforeend', '<div class="msg ia" id="ia-espera"><div class="pensando"><i></i><i></i><i></i> Analizando datos y normas…</div></div>');
    cont.scrollTop = cont.scrollHeight;
    const btn = c.querySelector('#ia-enviar'); btn.disabled = true;
    try {
      let r;
      if (api.modoLocal) {
        await new Promise(ok => setTimeout(ok, 350));
        r = respuestaLocal(texto, { D: S.data, P: S.P, fragmentos: fragmentosLocales(seed), hoy: hoyISO(), finanzas: S.permisos.finanzas });
      } else {
        r = await api.ia(conv.map(m => ({ role: m.role, content: m.content })));
      }
      conv.push({ role: 'assistant', content: r.texto, herramientas: r.herramientas, documentos: r.documentos, local: !!r.local });
    } catch (e) {
      conv.push({ role: 'assistant', content: `⚠ ${e.message}`, herramientas: [] });
      if (e.expirada) setTimeout(() => location.reload(), 1500);
    }
    guardarConv(conv); pintar();
    btn.disabled = false; ocupado = false; ta.value = ''; ajustar(); ta.focus();
  };
  c.querySelector('#ia-form').onsubmit = e => { e.preventDefault(); enviar(ta.value); };
  c.querySelector('#ia-nueva').onclick = () => { conv.length = 0; guardarConv(conv); pintar(); ta.focus(); };

  c.addEventListener('click', e => {
    const sug = e.target.closest('[data-sug]');
    if (sug) { enviar(sug.dataset.sug); return; }
    const doc = e.target.closest('[data-doc]');
    if (doc) { e.preventDefault(); abrirDocumento(doc.dataset.doc, seed); return; }
    const cp = e.target.closest('[data-copiar]');
    if (cp) { navigator.clipboard?.writeText(conv[+cp.dataset.copiar]?.content || '').then(() => toast('Respuesta copiada')); }
  });

  const subir = c.querySelector('#biblio-subir');
  if (subir) subir.onclick = () => formularioDocumento();
  const fuente = c.querySelector('#biblio-fuente');
  if (fuente) fuente.onclick = () => formularioFuente();
  const act = c.querySelector('#biblio-act');
  if (act) act.onclick = async () => {
    if (api.modoLocal) { toast('Disponible en modo conectado', 'error'); return; }
    act.disabled = true; act.textContent = 'Actualizando…';
    try { const r = await api.iaActualizar(); toast(r.length ? `${r.length} novedad(es) en la biblioteca` : 'Biblioteca al día'); window.dispatchEvent(new CustomEvent('h2a:recargar')); }
    catch (e) { toast(e.message, 'error'); act.disabled = false; act.textContent = 'Actualizar'; }
  };
  if (!conv.length) ta.focus();
}

function abrirDocumento(id, seed) {
  const d = (S.data.Biblioteca || []).find(x => x.id === id);
  const s = (seed.documentos || []).find(x => x.id === id);
  if (!d && !s) { toast('Documento no encontrado', 'error'); return; }
  const x = d || s;
  const texto = s && s.texto;
  modal({
    titulo: x.titulo, ancho: 'ancho',
    cuerpo: `<dl class="ficha"><dt>Norma / referencia</dt><dd>${esc(x.numero_norma || '—')}</dd><dt>Entidad</dt><dd>${esc(x.entidad || '—')}</dd>
      <dt>Categoría</dt><dd>${chip(x.categoria)}</dd><dt>Estado</dt><dd>${chip(x.estado || 'Vigente')}</dd>
      <dt>Verificado</dt><dd>${fecha(x.fecha_verificacion)}</dd>
      <dt>Fuente oficial</dt><dd>${x.url_fuente ? `<a href="${esc(x.url_fuente)}" target="_blank" rel="noopener">${esc(x.url_fuente)}</a>` : '—'}</dd>
      ${x.drive_url ? `<dt>Copia en Drive</dt><dd><a href="${esc(x.drive_url)}" target="_blank" rel="noopener">Abrir archivo guardado</a></dd>` : ''}
      <dt>Resumen</dt><dd>${esc(x.resumen || '—')}</dd>${x.notas ? `<dt>Notas</dt><dd>${esc(x.notas)}</dd>` : ''}</dl>
      ${texto ? `<h3 style="margin:16px 0 8px">Ficha</h3><div class="doc-texto">${esc(texto)}</div>` : ''}`,
    pie: d && puede('editar', 'Biblioteca') ? `<button class="btn" data-editar="Biblioteca" data-id="${esc(id)}">${icon('editar')} Editar</button>` : ''
  });
}

function formularioDocumento() {
  const m = modal({
    titulo: 'Subir documento a la biblioteca',
    cuerpo: `<form class="form-grid" id="fd">
      <p class="ayuda-form">Sube un PDF (contrato, norma, informe del contador). Se guarda en el Drive de la empresa, se extrae su texto y la IA lo usará para responder.</p>
      <label class="campo ancho"><span>Título *</span><input name="titulo" required placeholder="Ej.: Contrato con Club El Tumi – Torre 1 y 6"></label>
      <label class="campo"><span>Categoría</span><select name="categoria">${['Contratos', 'Interno', 'Tributario', 'Laboral', 'Construcción'].map(o => `<option>${o}</option>`).join('')}</select></label>
      <label class="campo"><span>Entidad / origen</span><input name="entidad" placeholder="H2A, SUNAT, Club…"></label>
      <label class="campo ancho"><span>Resumen (opcional)</span><textarea name="resumen" rows="2"></textarea></label>
      <label class="campo ancho"><span>Archivo PDF o TXT *</span><input name="archivo" type="file" accept="application/pdf,.txt,.md,.csv" required></label></form>`,
    pie: '<button class="btn" data-a="no">Cancelar</button><button class="btn primario" data-a="si">Subir y procesar</button>'
  });
  m.el.querySelector('[data-a=no]').onclick = m.cerrar;
  m.el.querySelector('[data-a=si]').onclick = async ev => {
    const f = m.el.querySelector('#fd');
    const file = f.archivo.files[0];
    if (!f.titulo.value.trim() || !file) { toast('Completa el título y elige el archivo', 'error'); return; }
    if (api.modoLocal) { toast('La subida de documentos funciona en modo conectado (se guarda en el Drive de la empresa).', 'error'); return; }
    ev.target.disabled = true; ev.target.textContent = 'Procesando…';
    try {
      const r = await api.iaSubir(file, { titulo: f.titulo.value.trim(), categoria: f.categoria.value, entidad: f.entidad.value, resumen: f.resumen.value });
      guardarLocal('Biblioteca', r.documento);
      toast(`Documento agregado (${r.fragmentos} fragmentos indexados)`);
      m.cerrar(); window.dispatchEvent(new CustomEvent('h2a:datos'));
    } catch (e) { toast(e.message, 'error'); ev.target.disabled = false; ev.target.textContent = 'Subir y procesar'; }
  };
}

function formularioFuente() {
  const m = modal({
    titulo: 'Agregar fuente oficial',
    cuerpo: `<form class="form-grid" id="ff">
      <p class="ayuda-form">Pega el enlace a una norma o página oficial (SUNAT, El Peruano, gob.pe). El sistema la descargará ahora y la volverá a revisar cada 5 días para detectar cambios.</p>
      <label class="campo ancho"><span>Título *</span><input name="titulo" required></label>
      <label class="campo ancho"><span>URL (https://) *</span><input name="url" type="url" required placeholder="https://www.sunat.gob.pe/…"></label>
      <label class="campo"><span>Categoría</span><select name="categoria">${['Tributario', 'Laboral', 'Construcción', 'Contratos'].map(o => `<option>${o}</option>`).join('')}</select></label>
      <label class="campo"><span>Norma / referencia</span><input name="numero_norma" placeholder="D.S. N.° …"></label>
      <label class="campo ancho"><span>Entidad</span><input name="entidad" placeholder="SUNAT, MEF, MTPE…"></label></form>`,
    pie: '<button class="btn" data-a="no">Cancelar</button><button class="btn primario" data-a="si">Agregar</button>'
  });
  m.el.querySelector('[data-a=no]').onclick = m.cerrar;
  m.el.querySelector('[data-a=si]').onclick = async ev => {
    const f = m.el.querySelector('#ff');
    if (!f.titulo.value.trim() || !/^https:\/\//.test(f.url.value)) { toast('Completa el título y una URL que empiece con https://', 'error'); return; }
    const datos = { titulo: f.titulo.value.trim(), url: f.url.value.trim(), categoria: f.categoria.value, numero_norma: f.numero_norma.value, entidad: f.entidad.value };
    ev.target.disabled = true;
    try {
      let doc;
      if (api.modoLocal) {
        doc = await api.guardar('Biblioteca', { titulo: datos.titulo, url_fuente: datos.url, categoria: datos.categoria, numero_norma: datos.numero_norma, entidad: datos.entidad,
          tipo_fuente: /\.pdf/i.test(datos.url) ? 'pdf' : 'html', estado: 'Por revisar', actualizar_auto: true, fecha_verificacion: hoyISO(), notas: 'Se descargará al conectar el portal.' });
      } else doc = await api.iaFuente(datos);
      guardarLocal('Biblioteca', doc);
      toast('Fuente agregada');
      m.cerrar(); window.dispatchEvent(new CustomEvent('h2a:datos'));
    } catch (e) { toast(e.message, 'error'); ev.target.disabled = false; }
  };
}
