/* Vistas del portal H2A. Cada vista recibe el contenedor y los parámetros de la ruta. */
import R from './reglas.js';
import { S, filas, anulados, porId, puede, esRol, tituloDe } from './store.js';
import {
  esc, soles, solesK, pct, fecha, hoyISO, MESES, MESES_L, chip, tonoEstado, tabla, barrasAgrupadas, barrasH, linea, progreso, icon, toast
} from './ui.js';

const C = { ingreso: 'var(--c-ingreso)', egreso: 'var(--c-egreso)', c1: 'var(--c1)' };

/* ---------------- utilidades de vista ---------------- */

export function acciones(hoja, r, extra = '') {
  let b = extra;
  if (r.archivo_url) b += `<a class="btn-icono" href="${esc(r.archivo_url)}" target="_blank" rel="noopener" title="Ver comprobante">${icon('clip')}</a>`;
  if (!R.vivo(r)) return b + (esRol('gerente') ? `<button class="btn chico" data-restaurar="${hoja}" data-id="${esc(r.id)}">Restaurar</button>` : '');
  if (puede('editar', hoja)) b += `<button class="btn-icono" data-editar="${hoja}" data-id="${esc(r.id ?? r.clave)}" title="Corregir">${icon('editar')}</button>`;
  if (puede('anular', hoja)) b += `<button class="btn-icono peligro" data-anular="${hoja}" data-id="${esc(r.id)}" title="Eliminar">${icon('borrar')}</button>`;
  return b;
}

function cabecera(titulo, sub = '', botones = '') {
  return `<div class="vista-cab"><div><h1>${esc(titulo)}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="cab-botones">${botones}</div></div>`;
}

const btnNuevo = (hoja, texto, preset) => puede('editar', hoja)
  ? `<button class="btn primario" data-nuevo="${hoja}" ${preset ? `data-preset='${esc(JSON.stringify(preset))}'` : ''}>${icon('mas')} ${esc(texto)}</button>` : '';

const btnExcel = (id) => `<button class="btn" data-excel="${id}">${icon('excel')} Excel</button>`;

function tile(etiqueta, valor, nota = '', tono = '') {
  return `<div class="tile ${tono}"><span class="t-et">${esc(etiqueta)}</span><span class="t-val">${valor}</span>${nota ? `<span class="t-nota">${nota}</span>` : ''}</div>`;
}

function tabs(id, items, activo) {
  return `<div class="tabs" role="tablist" data-tabs="${id}">${items.map(([k, t]) => `<button role="tab" class="${k === activo ? 'activo' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>`;
}

const mes = f => String(f || '').slice(0, 7);
const anio = f => String(f || '').slice(0, 4);

function aniosConDatos() {
  const s = new Set();
  ['Cobros', 'Gastos', 'Planilla', 'Facturas'].forEach(hj => filas(hj).forEach(r => {
    const f = r.fecha || r.fecha_pago || r.fecha_emision; if (f) s.add(anio(f));
  }));
  s.add(hoyISO().slice(0, 4));
  return [...s].filter(Boolean).sort();
}

function anioPorDefecto() {
  const actual = hoyISO().slice(0, 4);
  const conDatos = aniosConDatos().filter(a => filas('Gastos').some(g => anio(g.fecha) === a) || filas('Cobros').some(c => anio(c.fecha) === a));
  return conDatos.includes(actual) || !conDatos.length ? actual : conDatos[conDatos.length - 1];
}

/* Flujo de caja mensual: lo que entró y salió de las cuentas. */
function flujoAnual(a) {
  const ing = Array(12).fill(0), egr = Array(12).fill(0);
  const sum = (arr, i, v) => { if (i >= 0 && i < 12) arr[i] += R.num(v); };
  filas('Cobros').forEach(c => { if (anio(c.fecha) === a) sum(ing, +mes(c.fecha).slice(5) - 1, c.monto); });
  filas('Gastos').forEach(g => { if (anio(g.fecha) === a && !g.caja_chica_id) sum(egr, +mes(g.fecha).slice(5) - 1, g.monto); });
  filas('CajaChica').forEach(c => { if (anio(c.fecha_entrega) === a) sum(egr, +mes(c.fecha_entrega).slice(5) - 1, c.monto_entregado); });
  filas('Planilla').forEach(p => { if (anio(p.fecha_pago) === a) sum(egr, +mes(p.fecha_pago).slice(5) - 1, p.monto_bruto); });
  filas('Impuestos').forEach(t => { if (t.estado === 'Pagado' && anio(t.fecha_pago) === a && !R.esVerdad(t.pagado_con_detracciones)) sum(egr, +mes(t.fecha_pago).slice(5) - 1, t.monto); });
  return { ing, egr };
}

function acumulado(ing, egr) {
  let s = 0;
  return ing.map((v, i) => (s += v - egr[i]));
}

function totalesGlobales() {
  const t = { por_cobrar: 0, detraccion: 0, garantia: 0, por_rendir: 0 };
  filas('Obras').forEach(o => {
    const r = R.resumenObra(S.data, o, S.P);
    t.por_cobrar += r.por_cobrar; t.detraccion += r.detraccion_pendiente; t.por_rendir += r.por_rendir;
    t.garantia += r.facturado ? r.garantia_retenida : Math.max(0, r.garantia_estimada - r.garantia_devuelta);
  });
  return t;
}

export function alertasActivas() {
  return R.generarAlertas(S.data, S.P, hoyISO());
}

function itemAlerta(a) {
  const destino = a.obra_id ? `#/obras/${a.obra_id}` : ({ 'Cobro de factura': '#/facturas', 'Detracción': '#/facturas', 'Impuesto': '#/impuestos', 'Rendición de caja chica': '#/caja', 'Seguimiento de lead': '#/leads', 'Validación': a.ref === 'Cobros' ? '#/facturas/cobros' : '#/facturas' })[a.tipo] || '#/alarmas';
  return `<li class="alerta ${a.nivel}"><a href="${destino}">
    <span class="a-punto" aria-hidden="true"></span>
    <span class="a-txt"><span class="a-nivel">${a.nivel === 'alto' ? 'Urgente' : a.nivel === 'medio' ? 'Atención' : 'Recordatorio'} · ${esc(a.tipo)}</span><b>${esc(a.titulo)}</b><small>${fecha(a.fecha)}${a.detalle ? ' · ' + esc(a.detalle) : ''}</small></span>
    ${a.monto ? `<span class="a-monto">${soles(a.monto)}</span>` : ''}</a></li>`;
}

/* ================================ PANEL ================================ */

export function vistaPanel(c, q) {
  const fin = S.permisos.finanzas;
  const nombre = S.usuario.nombre.split(' ')[0];
  if (!fin) return vistaPanelResidente(c);
  const a = q.anio || anioPorDefecto();
  const { ing, egr } = flujoAnual(a);
  const ti = ing.reduce((x, y) => x + y, 0), te = egr.reduce((x, y) => x + y, 0);
  const G = totalesGlobales();
  const alertas = alertasActivas();
  const obras = filas('Obras').map(o => R.resumenObra(S.data, o, S.P));
  const cat = {};
  filas('Gastos').filter(g => anio(g.fecha) === a).forEach(g => { cat[g.categoria] = (cat[g.categoria] || 0) + R.num(g.monto); });
  const catsTodas = Object.entries(cat).map(([etiqueta, valor]) => ({ etiqueta, valor })).sort((x, y) => y.valor - x.valor);
  const totalCat = catsTodas.reduce((t, x) => t + x.valor, 0);
  const cats = catsTodas.slice(0, 8);

  c.innerHTML = cabecera(`Hola, ${nombre}`, `Resumen de ${esc(S.P.razon_social || 'H2A Arquitectos')} · ${fecha(hoyISO())}`,
    `<div class="selector-anio">${aniosConDatos().map(x => `<a class="chip-btn ${x === a ? 'activo' : ''}" href="#/panel?anio=${x}">${x}</a>`).join('')}</div>`) +
    `<section class="tiles tres">
      ${tile('Cobrado en ' + a, soles(ti), 'Ingresos que llegaron a las cuentas')}
      ${tile('Gastado en ' + a, soles(te), 'Gastos, planilla, cajas chicas e impuestos')}
      ${tile('Flujo de caja ' + a, soles(ti - te), '', ti - te < 0 ? 'bad' : 'ok')}
      ${tile('Por cobrar (neto)', soles(G.por_cobrar), 'Facturas validadas pendientes')}
      ${tile('Garantías retenidas', soles(G.garantia), 'Incluye estimadas por contrato', G.garantia > 0 ? 'warn' : '')}
      ${tile('Detracciones por verificar', soles(G.detraccion), 'En cuenta del Banco de la Nación')}
    </section>
    <section class="grid-2">
      <div class="card"><div class="card-cab"><h2>Flujo de caja mensual · ${a}</h2><span class="muted">Pasa el cursor sobre un mes</span></div>
        ${barrasAgrupadas({ etiquetas: MESES, titulosTooltip: MESES_L.map(m => m[0].toUpperCase() + m.slice(1) + ' ' + a), neto: true, series: [{ nombre: 'Ingresos', color: C.ingreso, valores: ing }, { nombre: 'Egresos', color: C.egreso, valores: egr }] })}
        <h2 style="margin:22px 0 10px">Caja acumulada · ${a}</h2>
        ${linea({ etiquetas: MESES, titulosTooltip: MESES_L.map(m => m[0].toUpperCase() + m.slice(1) + ' ' + a), alto: 180, series: [{ nombre: 'Caja acumulada', color: 'var(--c-acum)', valores: acumulado(ing, egr) }] })}
      </div>
      <div class="card"><div class="card-cab"><h2>Avisos</h2><a href="#/alarmas" class="link">Ver todos (${alertas.length})</a></div>
        ${alertas.length ? `<ul class="lista-alertas">${alertas.slice(0, 6).map(itemAlerta).join('')}</ul>` : '<div class="vacio">Todo en orden. No hay avisos para hoy.</div>'}
      </div>
    </section>
    <section class="card"><div class="card-cab"><h2>Rentabilidad por obra</h2><span class="muted">Margen estimado = valor sin IGV − costos registrados</span></div>
      <div id="t-rent"></div></section>
    <section class="card"><div class="card-cab"><h2>¿En qué se gastó? · ${a}</h2><span class="muted">Top 8 categorías · % del gasto del año</span></div>${barrasH(cats, { conPct: true, total: totalCat })}</section>
    ${G.por_rendir ? `<p class="muted">Caja chica por rendir: <b>${soles(G.por_rendir)}</b></p>` : ''}`;

  c.querySelector('#t-rent').append(tabla({
    filas: obras,
    vacio: 'Aún no hay obras registradas.',
    columnas: [
      { label: 'Obra', render: r => `<a href="#/obras/${esc(r.obra.id)}">${esc(r.obra.nombre)}</a><br><small class="muted">${esc(tituloDe('Clientes', r.obra.cliente_id))}</small>` },
      { label: 'Estado', render: r => chip(r.obra.estado, tonoEstado(r.obra.estado)) },
      { label: 'Valor (con IGV)', num: true, render: r => soles(r.valor_total) },
      { label: 'Costo', num: true, render: r => soles(r.costo) },
      { label: 'Margen', num: true, render: r => `<b class="${r.margen < 0 ? 'txt-bad' : ''}">${soles(r.margen)}</b><br><small class="muted">${pct(r.margen_pct)}</small>` },
      { label: 'Presupuesto usado', render: r => r.presupuesto ? progreso(r.avance_presupuesto, { alerta: R.num(S.P.presupuesto_alerta_pct || 90) / 100 }) : '<span class="muted">—</span>' }
    ]
  }));
}

function vistaPanelResidente(c) {
  const obras = filas('Obras');
  const misGastos = filas('Gastos').filter(g => g.creado_por === S.usuario.email).sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  const cajas = filas('CajaChica').filter(x => x.estado !== 'Rendida');
  c.innerHTML = cabecera(`Hola, ${S.usuario.nombre.split(' ')[0]}`, 'Registra los gastos y rinde tu caja chica con sus comprobantes.',
    btnNuevo('Gastos', 'Registrar gasto', { ambito: 'Obra', obra_id: obras[0]?.id || '' })) +
    `<section class="tiles">${obras.map(o => tile(o.nombre, chip(o.estado, tonoEstado(o.estado)), esc(o.ubicacion || ''))).join('')}
      ${tile('Cajas chicas abiertas', String(cajas.length))}</section>
    <section class="card"><div class="card-cab"><h2>Mis últimos gastos</h2></div><div id="t"></div></section>`;
  c.querySelector('#t').append(tablaGastos(misGastos.slice(0, 30)));
}

/* ================================ OBRAS ================================ */

export function vistaObras(c) {
  const obras = filas('Obras');
  const fin = S.permisos.finanzas;
  c.innerHTML = cabecera('Obras', 'Cada obra se controla como una partida: contrato, facturas, cobros, gastos y rentabilidad.', btnNuevo('Obras', 'Nueva obra')) +
    (obras.length > 1 ? `<div class="tabs-obras">${obras.map(o => `<a class="chip-btn" href="#/obras/${esc(o.id)}">${esc(o.nombre)}</a>`).join('')}</div>` : '') +
    `<div class="grid-cards">${obras.map(o => {
      const r = R.resumenObra(S.data, o, S.P);
      return `<a class="card obra-card" href="#/obras/${esc(o.id)}">
        <div class="oc-top">${chip(o.estado, tonoEstado(o.estado))}<span class="muted">${esc(o.id)}</span></div>
        <h3>${esc(o.nombre)}</h3>
        <p class="muted">${esc(tituloDe('Clientes', o.cliente_id))}${o.departamento ? ' · ' + esc(o.departamento) : ''}</p>
        ${fin ? `<dl class="oc-datos">
          <div><dt>Valor</dt><dd>${solesK(r.valor_total)}</dd></div>
          <div><dt>Costo</dt><dd>${solesK(r.costo)}</dd></div>
          <div><dt>Margen</dt><dd class="${r.margen < 0 ? 'txt-bad' : ''}">${pct(r.margen_pct)}</dd></div>
        </dl>
        ${r.presupuesto ? `<div class="oc-prog"><small class="muted">Presupuesto usado</small>${progreso(r.avance_presupuesto)}</div>` : ''}` : ''}
      </a>`;
    }).join('') || '<div class="vacio">Registra tu primera obra para empezar.</div>'}</div>`;
}

export function vistaObra(c, q, id) {
  const o = porId('Obras', id);
  if (!o) { c.innerHTML = '<div class="vacio">Obra no encontrada.</div>'; return; }
  const fin = S.permisos.finanzas;
  const r = R.resumenObra(S.data, o, S.P);
  const tab = q.tab || (fin ? 'resumen' : 'gastos');
  const garPend = r.facturado ? r.garantia_retenida : Math.max(0, r.garantia_estimada - r.garantia_devuelta);
  const otras = filas('Obras');
  c.innerHTML = `<a href="#/obras" class="volver">← Todas las obras</a>` +
    (otras.length > 1 ? `<div class="tabs-obras">${otras.map(x => `<a class="chip-btn ${x.id === id ? 'activo' : ''}" href="#/obras/${esc(x.id)}">${esc(x.nombre)}</a>`).join('')}</div>` : '') +
    cabecera(o.nombre, `${chip(o.estado, tonoEstado(o.estado))} ${esc(tituloDe('Clientes', o.cliente_id))} · ${esc(o.tipo_servicio || '')} · detracción ${R.num(o.tasa_detraccion)} % · garantía ${R.num(o.tasa_garantia)} %`,
      (puede('editar', 'Obras') ? `<button class="btn" data-editar="Obras" data-id="${esc(o.id)}">${icon('editar')} Editar obra</button>` : '') +
      (fin ? btnNuevo('Facturas', 'Factura', { obra_id: o.id }) : '') + btnNuevo('Gastos', 'Gasto', { ambito: 'Obra', obra_id: o.id }) +
      (fin ? btnExcel('obra:' + o.id) : '')) +
    (fin ? `<section class="tiles cuatro">
      ${tile('Contrato + adicionales', soles(r.valor_total), `Contrato ${solesK(r.contrato)} · adicionales ${solesK(r.adicionales)} · sin IGV ${solesK(r.valor_sin_igv)}`)}
      ${tile('Facturado', soles(r.facturado), r.facturas_por_validar ? `${r.facturas_por_validar} factura(s) por validar` : 'Facturas validadas', r.facturas_por_validar ? 'warn' : '')}
      ${tile('Cobrado', soles(r.cobrado), r.cobros_no_validados ? `${r.cobros_no_validados} cobro(s) sin validar` : '', r.cobros_no_validados ? 'warn' : '')}
      ${tile('Por cobrar', soles(r.por_cobrar))}
      ${tile('Garantía pendiente', soles(garPend), o.garantia_fecha_cobro ? 'Cobrar el ' + fecha(o.garantia_fecha_cobro) : 'Sin fecha de cobro definida', garPend > 0 && !o.garantia_fecha_cobro ? 'bad' : '')}
      ${tile('Costo total', soles(r.costo), r.presupuesto ? `${pct(r.avance_presupuesto)} del presupuesto (${solesK(r.presupuesto)})` : '', r.avance_presupuesto >= 1 ? 'bad' : '')}
      ${tile('Margen estimado', soles(r.margen), pct(r.margen_pct) + ' del valor sin IGV', (r.margen < 0 ? 'bad' : 'ok') + ' destacado')}
    </section>` : '') +
    tabs('obra', (fin ? [['resumen', 'Resumen'], ['facturas', 'Facturas y cobros'], ['gastos', 'Gastos'], ['presupuesto', 'Presupuesto vs real'], ['adicionales', 'Adicionales'], ['planilla', 'Planilla'], ['garantia', 'Garantía']]
      : [['gastos', 'Gastos'], ['presupuesto', 'Partidas']]), tab) + '<div id="obra-tab"></div>';

  c.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = `#/obras/${id}?tab=${b.dataset.tab}`; });
  const t = c.querySelector('#obra-tab');
  const gastos = R.porObra(S.data.Gastos, id).sort((a, b) => String(b.fecha).localeCompare(a.fecha));

  if (tab === 'resumen') {
    const porMes = {};
    gastos.forEach(g => { porMes[mes(g.fecha)] = (porMes[mes(g.fecha)] || 0) + R.num(g.monto); });
    R.porObra(S.data.Planilla, id).forEach(p => { porMes[mes(p.fecha_pago)] = (porMes[mes(p.fecha_pago)] || 0) + R.num(p.monto_bruto); });
    const meses = Object.keys(porMes).sort();
    const presu = {};
    R.porObra(S.data.Presupuesto, id).forEach(p => { presu[p.partida] = (presu[p.partida] || 0) + R.num(p.monto); });
    const realCat = {};
    gastos.forEach(g => { realCat[g.categoria] = (realCat[g.categoria] || 0) + R.num(g.monto); });
    const partidas = [...new Set([...Object.keys(presu), ...Object.keys(realCat)])]
      .map(p => ({ etiqueta: p, valor: realCat[p] || 0, meta: presu[p] || 0, color: presu[p] && (realCat[p] || 0) > presu[p] ? 'var(--bad)' : 'var(--s1)' }))
      .sort((x, y) => y.valor - x.valor).slice(0, 10);
    t.innerHTML = `<div class="grid-2">
      <div class="card"><h2>Costo por mes</h2>${meses.length ? barrasAgrupadas({ etiquetas: meses.map(m => MESES[+m.slice(5) - 1] + ' ' + m.slice(2, 4)), alto: 220, series: [{ nombre: 'Costo', color: C.egreso, valores: meses.map(m => porMes[m]) }] }) : '<div class="vacio">Sin gastos todavía.</div>'}
        <h2 style="margin:22px 0 10px">Gastado vs presupuesto por partida</h2>
        <p class="muted" style="margin:-4px 0 10px;font-size:12.5px">Barra = gastado · línea vertical = presupuesto · en rojo las partidas que lo superan</p>
        ${barrasH(partidas)}</div>
      <div class="card"><h2>Datos de la obra</h2><dl class="ficha">
        <dt>Ubicación</dt><dd>${esc(o.ubicacion || '—')} ${o.departamento ? '(' + esc(o.departamento) + ')' : ''}</dd>
        <dt>Inicio</dt><dd>${fecha(o.fecha_inicio)}</dd><dt>Fin previsto</dt><dd>${fecha(o.fecha_fin_prevista)}</dd>
        <dt>Entrega</dt><dd>${fecha(o.fecha_entrega)}</dd><dt>Responsable</dt><dd>${esc(o.responsable || '—')}</dd>
        <dt>Monto contrato</dt><dd>${soles(o.monto_contrato)} <small class="muted">(base ${soles(R.num(o.monto_contrato) / (1 + R.num(S.P.igv || 18) / 100))} + IGV)</small></dd>
        <dt>Notas</dt><dd>${esc(o.notas || '—')}</dd></dl></div></div>`;
  }
  if (tab === 'facturas') {
    t.innerHTML = '<div class="card"><h2>Facturas</h2><div id="tf"></div></div><div class="card"><div class="card-cab"><h2>Cobros recibidos</h2>' + btnNuevo('Cobros', 'Registrar cobro', { obra_id: id }) + '</div><div id="tc"></div></div>';
    t.querySelector('#tf').append(tablaFacturas(R.porObra(S.data.Facturas, id)));
    t.querySelector('#tc').append(tablaCobros(R.porObra(S.data.Cobros, id)));
  }
  if (tab === 'gastos') {
    t.innerHTML = `<div class="card"><div class="card-cab"><h2>Gastos (${gastos.length})</h2><b>${soles(R.sumar(gastos, 'monto'))}</b></div><div id="tg"></div></div>`;
    t.querySelector('#tg').append(tablaGastos(gastos, { sinObra: true }));
  }
  if (tab === 'presupuesto') {
    const pres = R.porObra(S.data.Presupuesto, id);
    const real = {};
    gastos.forEach(g => { real[g.categoria] = (real[g.categoria] || 0) + R.num(g.monto); });
    const parts = [...new Set([...pres.map(p => p.partida), ...Object.keys(real)])];
    const filasP = parts.map(p => {
      const pp = pres.filter(x => x.partida === p);
      const presu = R.sumar(pp, 'monto'), gas = real[p] || 0;
      return { id: pp[0]?.id, partida: p, presu, gas, dif: presu - gas, av: presu ? gas / presu : (gas ? 9 : 0), reg: pp[0] };
    }).sort((a, b) => b.gas - a.gas);
    t.innerHTML = `<div class="card"><div class="card-cab"><h2>Presupuesto vs real por partida</h2>${btnNuevo('Presupuesto', 'Partida', { obra_id: id })}</div><div id="tp"></div></div>`;
    t.querySelector('#tp').append(tabla({
      filas: filasP,
      columnas: [
        { label: 'Partida', render: f => esc(f.partida) },
        { label: 'Presupuesto', num: true, render: f => fin ? soles(f.presu) : '—' },
        { label: 'Gastado', key: 'gas', num: true, render: f => soles(f.gas) },
        { label: 'Diferencia', num: true, render: f => fin ? `<span class="${f.dif < 0 ? 'txt-bad' : 'txt-ok'}">${soles(f.dif)}</span>` : '—' },
        { label: 'Avance', render: f => f.presu ? progreso(f.av) : '<span class="muted">Sin presupuesto</span>' }
      ],
      acciones: f => f.reg ? acciones('Presupuesto', f.reg) : '',
      total: { gas: soles(R.sumar(gastos, 'monto')) }
    }));
  }
  if (tab === 'adicionales') {
    const ad = R.porObra(S.data.Adicionales, id);
    t.innerHTML = `<div class="card"><div class="card-cab"><h2>Adicionales</h2>${btnNuevo('Adicionales', 'Adicional', { obra_id: id, tasa_detraccion: R.num(o.tasa_detraccion) })}</div><div id="ta"></div></div>`;
    t.querySelector('#ta').append(tabla({
      filas: ad,
      columnas: [
        { label: 'Descripción', render: a => `${esc(a.descripcion)}${a.notas ? `<br><small class="muted">${esc(a.notas)}</small>` : ''}` },
        { label: 'Aprobado', render: a => fecha(a.fecha_aprobacion) },
        { label: 'Monto (con IGV)', key: 'monto', num: true, render: a => soles(a.monto) },
        { label: 'Detracción', num: true, render: a => R.num(a.tasa_detraccion) + ' %' },
        { label: 'Neto estimado', num: true, render: a => soles(R.calcFactura({ total: a.monto, tasa_detraccion: a.tasa_detraccion, tasa_garantia: o.tasa_garantia }, S.P).neto_esperado) },
        { label: 'Estado', render: a => chip(a.estado, tonoEstado(a.estado)) }
      ],
      acciones: a => acciones('Adicionales', a, a.estado === 'Aprobado' && puede('editar', 'Facturas') ? `<button class="btn chico" data-nuevo="Facturas" data-preset='${esc(JSON.stringify({ obra_id: id, concepto: 'Adicional', descripcion: a.descripcion, total: R.num(a.monto), tasa_detraccion: R.num(a.tasa_detraccion), tasa_garantia: R.num(o.tasa_garantia) }))}'>Facturar</button>` : ''),
      total: { monto: soles(R.sumar(ad, 'monto')) }
    }));
  }
  if (tab === 'planilla') {
    const pl = R.porObra(S.data.Planilla, id);
    t.innerHTML = `<div class="card"><div class="card-cab"><h2>Pagos de planilla de la obra</h2>${btnNuevo('Planilla', 'Registrar pago', { obra_id: id })}</div><div id="tpl"></div></div>`;
    t.querySelector('#tpl').append(tablaPlanilla(pl));
  }
  if (tab === 'garantia') {
    const devol = R.porObra(S.data.Cobros, id).filter(x => x.tipo === 'Devolución de garantía');
    t.innerHTML = `<div class="card garantia">
      <h2>Garantía del ${R.num(o.tasa_garantia)} %</h2>
      <div class="tiles mini">
        ${tile('Estimada según contrato', soles(r.garantia_estimada), 'Contrato + adicionales × ' + R.num(o.tasa_garantia) + ' %')}
        ${tile('Retenida en facturas validadas', soles(r.facturado ? r.garantia_retenida + r.garantia_devuelta : 0))}
        ${tile('Ya devuelta', soles(r.garantia_devuelta), '', 'ok')}
        ${tile('Pendiente de cobro', soles(garPend), '', garPend > 0 ? 'warn' : 'ok')}
      </div>
      <dl class="ficha"><dt>Condición de devolución</dt><dd>${esc(o.garantia_condicion || 'No registrada')}</dd>
      <dt>Fecha para cobrar</dt><dd>${o.garantia_fecha_cobro ? fecha(o.garantia_fecha_cobro) : '<b class="txt-bad">Sin definir: el portal te avisará hasta que la registres.</b>'}</dd></dl>
      <p class="muted">Consejo: cobra la garantía por escrito (carta o correo al club, con el detalle de facturas y montos) apenas se cumpla la condición. Así evitas malentendidos como dejarla sin cobrar.</p>
      <div class="cab-botones">${puede('editar', 'Obras') ? `<button class="btn" data-editar="Obras" data-id="${esc(o.id)}">Definir condición y fecha</button>` : ''}
      ${btnNuevo('Cobros', 'Registrar devolución de garantía', { obra_id: id, tipo: 'Devolución de garantía', monto: R.r2(garPend), validado: true })}</div>
      <h3 style="margin-top:18px">Devoluciones registradas</h3><div id="tdev"></div></div>`;
    t.querySelector('#tdev').append(tablaCobros(devol));
  }
}

/* ============================ FACTURACIÓN ============================ */

function tablaFacturas(lista) {
  lista = lista.slice().sort((a, b) => String(b.fecha_emision).localeCompare(a.fecha_emision));
  return tabla({
    filas: lista, vacio: 'No hay facturas registradas.',
    columnas: [
      { label: 'Factura', render: f => `<b>${esc(f.serie_numero)}</b><br><small class="muted">${esc(f.concepto)}${f.descripcion ? ' · ' + esc(f.descripcion) : ''}</small>` },
      { label: 'Obra', render: f => `<a href="#/obras/${esc(f.obra_id)}">${esc(tituloDe('Obras', f.obra_id))}</a>` },
      { label: 'Emisión', render: f => `${fecha(f.fecha_emision)}${f.fecha_deposito ? `<br><small class="txt-ok">depósito ${fecha(f.fecha_deposito)}</small>` : f.fecha_vencimiento ? `<br><small class="muted">vence ${fecha(f.fecha_vencimiento)}</small>` : ''}` },
      { label: 'Total', key: 'total', num: true, render: f => soles(f.total) },
      { label: 'Neto', key: 'neto_esperado', num: true, render: f => { if (!R.facturaValida(f)) return `${soles(f.neto_esperado)}<br><small class="muted">por validar</small>`; const e = R.estadoFactura(f, S.data.Cobros); return `${soles(f.neto_esperado)}<br>${e.neto_pendiente > 0 ? `<small class="txt-warn">falta ${soles(e.neto_pendiente)}</small>` : '<small class="txt-ok">recibido</small>'}`; } },
      { label: 'Detracción', num: true, render: f => { if (!R.facturaValida(f)) return soles(f.monto_detraccion); const e = R.estadoFactura(f, S.data.Cobros); return `${soles(f.monto_detraccion)}<br>${e.detraccion_pendiente > 0 ? '<small class="txt-warn">por verificar</small>' : '<small class="txt-ok">depositada</small>'}`; } },
      { label: 'Garantía', num: true, render: f => { if (!R.facturaValida(f)) return soles(f.monto_garantia); const e = R.estadoFactura(f, S.data.Cobros); return `${soles(f.monto_garantia)}<br>${e.garantia_pendiente > 0 ? '<small class="txt-warn">retenida</small>' : '<small class="txt-ok">devuelta</small>'}`; } },
      { label: 'Estado', render: f => chip(f.estado, tonoEstado(f.estado)) }
    ],
    acciones: f => {
      if (!R.vivo(f) || !puede('editar', 'Cobros') || !R.facturaValida(f)) return acciones('Facturas', f);
      const e = R.estadoFactura(f, S.data.Cobros);
      const b = (tipo, txt, monto, medio) => monto > 0 ? `<button class="btn chico" data-nuevo="Cobros" data-preset='${esc(JSON.stringify({ factura_id: f.id, obra_id: f.obra_id, tipo, monto, medio, validado: true }))}'>${txt}</button>` : '';
      return `<div class="cobro-rapido">${b('Neto en cuenta', '+ Neto', e.neto_pendiente, 'BCP')}${b('Detracción (Banco de la Nación)', '+ Detrac.', e.detraccion_pendiente, 'Banco de la Nación (detracciones)')}${b('Devolución de garantía', '+ Garantía', e.garantia_pendiente, 'BCP')}</div>` + acciones('Facturas', f);
    },
    total: { total: soles(R.sumar(lista, 'total')), neto_esperado: soles(R.sumar(lista, 'neto_esperado')) }
  });
}

function tablaCobros(lista) {
  lista = lista.slice().sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  return tabla({
    filas: lista, vacio: 'No hay cobros registrados.',
    columnas: [
      { label: 'Fecha', render: x => fecha(x.fecha) },
      { label: 'Tipo', render: x => esc(x.tipo) },
      { label: 'Obra', render: x => esc(tituloDe('Obras', x.obra_id)) },
      { label: 'Factura', render: x => esc(tituloDe('Facturas', x.factura_id) || '—') },
      { label: 'Cuenta', render: x => esc(x.medio || '') },
      { label: 'Monto', key: 'monto', num: true, render: x => `<b>${soles(x.monto)}</b>` },
      { label: 'Validado', render: x => R.esVerdad(x.validado) ? chip('Sí', 'ok') : chip('Por validar', 'warn') }
    ],
    acciones: x => acciones('Cobros', x),
    total: { monto: soles(R.sumar(lista, 'monto')) }
  });
}

export function vistaFacturas(c, q, sub) {
  const tab = sub || 'facturas';
  c.innerHTML = cabecera('Facturación', 'Registra cada factura y cada abono con su fecha. El portal sabe cuánto falta cobrar del neto, la detracción y la garantía.',
    btnNuevo('Facturas', 'Nueva factura') + btnNuevo('Cobros', 'Registrar cobro') + btnExcel('facturacion')) +
    `<section class="card calculadora"><h2>Calculadora rápida</h2>
      <div class="calc-fila"><label class="campo"><span>Total factura (con IGV)</span><div class="con-prefijo"><span>S/</span><input id="cq-total" type="number" value="250000" step="0.01"></div></label>
      <label class="campo"><span>Tipo de trabajo</span><select id="cq-tipo"><option value="${R.num(S.P.detraccion_construccion || 4)}">Construcción (${R.num(S.P.detraccion_construccion || 4)} %)</option><option value="${R.num(S.P.detraccion_servicios || 12)}">Remodelación / pintura (${R.num(S.P.detraccion_servicios || 12)} %)</option></select></label>
      <label class="campo"><span>Garantía</span><div class="con-sufijo"><input id="cq-gar" type="number" value="${R.num(S.P.garantia_tasa || 10)}"><span>%</span></div></label></div>
      <div id="cq-res"></div></section>` +
    tabs('fact', [['facturas', 'Facturas'], ['cobros', 'Cobros']], tab) + '<div class="card" id="ft"></div>';
  const calc = () => {
    const f = { total: +c.querySelector('#cq-total').value, tasa_detraccion: +c.querySelector('#cq-tipo').value, tasa_garantia: +c.querySelector('#cq-gar').value };
    const x = R.calcFactura(f, S.P);
    c.querySelector('#cq-res').innerHTML = `<div class="flujo-calc">
      <div><small>Banco de la Nación</small><b>${soles(x.monto_detraccion)}</b></div>
      <div><small>Garantía retenida</small><b>${soles(x.monto_garantia)}</b></div>
      <div class="destacado"><small>Llega a tu cuenta</small><b>${soles(x.neto_esperado)}</b></div></div>`;
  };
  c.querySelectorAll('.calculadora input, .calculadora select').forEach(i => i.oninput = calc);
  calc();
  c.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = '#/facturas/' + b.dataset.tab; });
  const ft = c.querySelector('#ft');
  if (tab === 'facturas') ft.append(tablaFacturas(filas('Facturas')));
  else ft.append(tablaCobros(filas('Cobros')));
}

/* ================================ GASTOS ================================ */

function tablaGastos(lista, { sinObra = false } = {}) {
  const cols = [
    { label: 'Fecha', render: g => fecha(g.fecha) },
    ...(sinObra ? [] : [{ label: 'Obra', render: g => g.ambito === 'Operativo' ? '<span class="muted">Operativo</span>' : esc(tituloDe('Obras', g.obra_id)) }]),
    { label: 'Categoría', render: g => esc(g.categoria) },
    { label: 'Descripción', clase: 'desc', render: g => `${esc(g.descripcion)}${g.proveedor ? `<br><small class="muted">${esc(g.proveedor)}</small>` : ''}${g.notas && g.notas.includes('⚠') ? `<br><small class="txt-bad">${esc(g.notas)}</small>` : ''}` },
    { label: 'Comprobante', render: g => chip(g.tipo_comprobante || '—', ['Sin comprobante', 'Por regularizar'].includes(g.tipo_comprobante) ? 'warn' : 'ok') + (g.nro_comprobante ? `<br><small class="muted">${esc(g.nro_comprobante)}</small>` : '') },
    { label: 'Monto', key: 'monto', num: true, render: g => `<b>${soles(g.monto)}</b>` }
  ];
  return tabla({ filas: lista, columnas: cols, acciones: g => acciones('Gastos', g), total: { monto: soles(R.sumar(lista, 'monto')) } });
}

export function vistaGastos(c, q) {
  const todos = filas('Gastos');
  const f = { obra: q.obra || '', mes: q.mes || '', cat: q.cat || '', comp: q.comp || '', txt: q.txt || '' };
  const meses = [...new Set(todos.map(g => mes(g.fecha)))].sort().reverse();
  const cats = [...new Set(todos.map(g => g.categoria))].sort();
  c.innerHTML = cabecera('Gastos', 'Gastos de obra y operativos, con su comprobante. Filtra por obra, mes o categoría y exporta a Excel.',
    btnNuevo('Gastos', 'Registrar gasto', { ambito: 'Obra' }) + btnNuevo('Gastos', 'Gasto operativo', { ambito: 'Operativo' }) + btnExcel('gastos')) +
    `<form class="filtros" id="fg">
      <select name="obra"><option value="">Todas las obras</option><option value="__op" ${f.obra === '__op' ? 'selected' : ''}>Solo operativos</option>${filas('Obras').map(o => `<option value="${esc(o.id)}" ${o.id === f.obra ? 'selected' : ''}>${esc(o.nombre)}</option>`).join('')}</select>
      <select name="mes"><option value="">Todos los meses</option>${meses.map(m => `<option value="${m}" ${m === f.mes ? 'selected' : ''}>${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}</option>`).join('')}</select>
      <select name="cat"><option value="">Todas las categorías</option>${cats.map(x => `<option ${x === f.cat ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <select name="comp"><option value="">Todo comprobante</option>${['Factura', 'Boleta', 'Recibo por honorarios', 'Ticket', 'Sin comprobante', 'Por regularizar'].map(x => `<option ${x === f.comp ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <input name="txt" type="search" placeholder="Buscar descripción o proveedor" value="${esc(f.txt)}">
    </form><div id="resumen-g" class="muted"></div><div class="card" id="tg"></div>`;
  const lista = todos.filter(g =>
    (!f.obra || (f.obra === '__op' ? g.ambito === 'Operativo' : g.obra_id === f.obra)) &&
    (!f.mes || mes(g.fecha) === f.mes) && (!f.cat || g.categoria === f.cat) && (!f.comp || g.tipo_comprobante === f.comp) &&
    (!f.txt || (g.descripcion + ' ' + (g.proveedor || '')).toLowerCase().includes(f.txt.toLowerCase()))
  ).sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  const sinComp = lista.filter(g => ['Sin comprobante', 'Por regularizar'].includes(g.tipo_comprobante));
  c.querySelector('#resumen-g').innerHTML = `${lista.length} gastos · <b>${soles(R.sumar(lista, 'monto'))}</b>` +
    (sinComp.length ? ` · <span class="txt-warn">${sinComp.length} sin comprobante o por regularizar (${soles(R.sumar(sinComp, 'monto'))})</span>` : '');
  c.querySelector('#tg').append(tablaGastos(lista));
  const form = c.querySelector('#fg');
  let tm;
  form.oninput = () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      const p = new URLSearchParams([...new FormData(form)].filter(([, v]) => v));
      location.hash = '#/gastos' + (p.toString() ? '?' + p : '');
    }, 250);
  };
  window.__exportGastos = lista;
}

/* ============================== CAJA CHICA ============================== */

export function vistaCaja(c) {
  const cajas = filas('CajaChica').sort((a, b) => String(b.fecha_entrega).localeCompare(a.fecha_entrega));
  const rend = {};
  filas('Gastos').forEach(g => { if (g.caja_chica_id) rend[g.caja_chica_id] = (rend[g.caja_chica_id] || 0) + R.num(g.monto); });
  const abiertas = cajas.filter(x => x.estado !== 'Rendida');
  const saldoTotal = abiertas.reduce((s, x) => s + Math.max(0, R.num(x.monto_entregado) - (rend[x.id] || 0)), 0);
  c.innerHTML = cabecera('Caja chica', 'Entrega → gastos con comprobante → rendición. El saldo sin sustentar queda a la vista hasta que se rinda.',
    btnNuevo('CajaChica', 'Entregar caja chica')) +
    `<section class="tiles">${tile('Cajas abiertas', String(abiertas.length))}${tile('Saldo por rendir', soles(saldoTotal), '', saldoTotal > 0 ? 'warn' : 'ok')}</section>
    <div class="card" id="tresp"><div class="card-cab"><h2>Por responsable</h2></div></div>
    <div class="card" id="tcc"></div>`;
  const porResp = {};
  cajas.forEach(x => {
    const k = x.responsable || 'Sin responsable';
    const g = porResp[k] = porResp[k] || { resp: k, n: 0, entregado: 0, rendido: 0, abiertas: 0 };
    g.n++; g.entregado += R.num(x.monto_entregado); g.rendido += rend[x.id] || 0; if (x.estado !== 'Rendida') g.abiertas++;
  });
  c.querySelector('#tresp').append(tabla({
    filas: Object.values(porResp).sort((a, b) => b.entregado - a.entregado), vacio: 'Sin entregas.',
    columnas: [
      { label: 'Responsable', render: g => `<b>${esc(g.resp)}</b>` },
      { label: 'Entregas', num: true, render: g => `${g.n}${g.abiertas ? ` <small class="muted">(${g.abiertas} abiertas)</small>` : ''}` },
      { label: 'Entregado', num: true, render: g => soles(g.entregado) },
      { label: 'Rendido', num: true, render: g => soles(g.rendido) },
      { label: 'Saldo por rendir', num: true, render: g => { const s = g.entregado - g.rendido; return `<b class="${s > 0 ? 'txt-warn' : 'txt-ok'}">${soles(s)}</b>`; } }
    ]
  }));
  c.querySelector('#tcc').append(tabla({
    filas: cajas, vacio: 'No hay entregas de caja chica todavía.',
    columnas: [
      { label: 'Entrega', render: x => fecha(x.fecha_entrega) },
      { label: 'Responsable', render: x => `<b>${esc(x.responsable)}</b>` },
      { label: 'Obra', render: x => esc(tituloDe('Obras', x.obra_id) || '—') },
      { label: 'Entregado', num: true, render: x => soles(x.monto_entregado) },
      { label: 'Rendido', num: true, render: x => soles(rend[x.id] || 0) },
      { label: 'Saldo', num: true, render: x => { const s = R.num(x.monto_entregado) - (rend[x.id] || 0); return `<b class="${s > 0 ? 'txt-warn' : s < 0 ? 'txt-bad' : 'txt-ok'}">${soles(s)}</b>`; } },
      { label: 'Rendir hasta', render: x => fecha(x.fecha_limite) },
      { label: 'Estado', render: x => chip(x.estado, tonoEstado(x.estado)) }
    ],
    acciones: x => acciones('CajaChica', x, x.estado !== 'Rendida' && puede('editar', 'Gastos')
      ? `<button class="btn chico" data-nuevo="Gastos" data-preset='${esc(JSON.stringify({ ambito: x.obra_id ? 'Obra' : 'Operativo', obra_id: x.obra_id || '', caja_chica_id: x.id, medio_pago: 'Caja chica', proveedor: '' }))}'>+ Rendir gasto</button>` : '')
  }));
}

/* ================================ PLANILLA ================================ */

function tablaPlanilla(lista) {
  lista = lista.slice().sort((a, b) => String(b.fecha_pago).localeCompare(a.fecha_pago));
  return tabla({
    filas: lista, vacio: 'No hay pagos registrados.',
    columnas: [
      { label: 'Fecha', render: p => fecha(p.fecha_pago) },
      { label: 'Trabajador', render: p => `<b>${esc(tituloDe('Trabajadores', p.trabajador_id))}</b>` },
      { label: 'Obra', render: p => esc(tituloDe('Obras', p.obra_id) || 'Administrativo') },
      { label: 'Periodo', render: p => esc(p.periodo) },
      { label: 'Días', num: true, render: p => esc(p.dias || '') },
      { label: 'Bruto', key: 'monto_bruto', num: true, render: p => soles(p.monto_bruto) },
      { label: 'Descuentos', num: true, render: p => soles(p.descuentos || 0) },
      { label: 'Neto pagado', key: 'monto_neto', num: true, render: p => `<b>${soles(p.monto_neto)}</b>` }
    ],
    acciones: p => acciones('Planilla', p),
    total: { monto_bruto: soles(R.sumar(lista, 'monto_bruto')), monto_neto: soles(R.sumar(lista, 'monto_neto')) }
  });
}

export function vistaPlanilla(c, q, sub) {
  const tab = sub || 'pagos';
  c.innerHTML = cabecera('Planilla', 'Pagos a trabajadores en planilla y por jornal/destajo, por obra y por periodo.',
    btnNuevo('Planilla', 'Registrar pago') + btnNuevo('Trabajadores', 'Nuevo trabajador') + btnExcel('planilla')) +
    `<p class="aviso-legal">Construcción civil: el personal de obra debe tener <b>SCTR</b> vigente y se aporta a <b>CONAFOVICER</b>. RMV vigente: ${soles(S.P.rmv)} (desde 01/10/2026).</p>` +
    tabs('pla', [['pagos', 'Pagos'], ['trabajadores', 'Trabajadores'], ['resumen', 'Resumen por mes']], tab) + '<div class="card" id="tpl"></div>';
  c.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = '#/planilla/' + b.dataset.tab; });
  const t = c.querySelector('#tpl');
  if (tab === 'pagos') t.append(tablaPlanilla(filas('Planilla')));
  if (tab === 'trabajadores') t.append(tabla({
    filas: filas('Trabajadores'), vacio: 'Registra a tus trabajadores para pagar su planilla desde aquí.',
    columnas: [
      { label: 'Nombre', render: x => `<b>${esc(x.nombre)}</b>${x.alias && x.alias !== x.nombre ? ` <small class="muted">(${esc(x.alias)})</small>` : ''}<br>${x.dni ? `<small class="muted">DNI ${esc(x.dni)}</small>` : x.cargo === 'Cuadrilla' ? '<small class="muted">Grupo de trabajadores</small>' : '<small class="txt-warn">Falta nombre completo y DNI</small>'}` },
      { label: 'Cargo', render: x => esc(x.cargo || '') },
      { label: 'Modalidad', render: x => esc(x.modalidad) },
      { label: 'Jornal / sueldo', num: true, render: x => soles(x.tarifa) },
      { label: 'Obra', render: x => esc(tituloDe('Obras', x.obra_id) || '—') },
      { label: 'SCTR', render: x => R.esVerdad(x.sctr) ? chip('Sí', 'ok') : chip('No', 'bad') },
      { label: 'Estado', render: x => R.esVerdad(x.activo) ? chip('Activo', 'ok') : chip('Inactivo', '') }
    ],
    acciones: x => acciones('Trabajadores', x, puede('editar', 'Planilla') ? `<button class="btn chico" data-nuevo="Planilla" data-preset='${esc(JSON.stringify({ trabajador_id: x.id, obra_id: x.obra_id || '' }))}'>Pagar</button>` : '')
  }));
  if (tab === 'resumen') {
    const m = {};
    filas('Planilla').forEach(p => {
      const k = mes(p.fecha_pago) + '|' + (p.obra_id || '');
      m[k] = m[k] || { mes: mes(p.fecha_pago), obra: tituloDe('Obras', p.obra_id) || 'Administrativo', bruto: 0, neto: 0, n: 0 };
      m[k].bruto += R.num(p.monto_bruto); m[k].neto += R.num(p.monto_neto); m[k].n++;
    });
    const lista = Object.values(m).sort((a, b) => b.mes.localeCompare(a.mes));
    t.append(tabla({
      filas: lista, vacio: 'Sin pagos todavía.',
      columnas: [
        { label: 'Mes', render: x => `${MESES[+x.mes.slice(5) - 1] || ''} ${x.mes.slice(0, 4)}` },
        { label: 'Obra', render: x => esc(x.obra) },
        { label: 'Pagos', num: true, render: x => x.n },
        { label: 'Bruto', num: true, render: x => soles(x.bruto) },
        { label: 'Neto', num: true, render: x => `<b>${soles(x.neto)}</b>` }
      ]
    }));
  }
}

/* ============================= FINANCIAMIENTO ============================= */

export function vistaFinanciamiento(c) {
  const hoy = hoyISO();
  const lista = filas('Financiamiento').sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  const calc = x => R.calcFinanciamiento(x, hoy);
  const vigentes = lista.filter(x => x.estado !== 'Devuelto');
  const capital = vigentes.reduce((s, x) => s + calc(x).capital_pendiente, 0);
  const interes = vigentes.reduce((s, x) => s + Math.max(0, calc(x).interes_calculado - R.num(x.intereses_pagados)), 0);
  c.innerHTML = cabecera('Financiamiento', 'Préstamos y aportes de capital que entran cuando a una obra le falta dinero. No son ingresos ni gastos de la obra: el capital se devuelve y solo los intereses son gasto.',
    btnNuevo('Financiamiento', 'Registrar préstamo o aporte')) +
    `<section class="tiles">${tile('Préstamos vigentes', String(vigentes.length))}${tile('Capital por devolver', soles(capital), '', capital > 0 ? 'warn' : 'ok')}${tile('Interés a la fecha', soles(interes), `Tasa por defecto: ${R.num(S.P.interes_prestamo_anual || 12)} % anual`)}</section>
    <div class="card" id="tfin"></div>`;
  c.querySelector('#tfin').append(tabla({
    filas: lista, vacio: 'No hay préstamos ni aportes registrados.',
    columnas: [
      { label: 'Fecha', render: x => fecha(x.fecha) },
      { label: 'Prestamista', render: x => `<b>${esc(x.prestamista)}</b><br><small class="muted">${esc(x.tipo || '')}</small>` },
      { label: 'Obra', render: x => esc(tituloDe('Obras', x.obra_id) || 'Empresa') },
      { label: 'Monto', key: 'monto', num: true, render: x => soles(x.monto) },
      { label: 'Interés', num: true, render: x => R.num(x.tasa_anual) ? `${soles(calc(x).interes_calculado)}<br><small class="muted">${R.num(x.tasa_anual)} % anual · ${calc(x).dias} días</small>` : '<small class="muted">Sin intereses</small>' },
      { label: 'Devolución', render: x => x.fecha_devolucion ? `${fecha(x.fecha_devolucion)}<br><small class="txt-ok">devuelto</small>` : x.estado === 'Devuelto' ? '<small class="txt-ok">devuelto</small><br><small class="muted">fecha no indicada</small>' : x.fecha_devolucion_prevista ? `${fecha(x.fecha_devolucion_prevista)}<br><small class="muted">prevista</small>` : '<small class="txt-warn">sin fecha</small>' },
      { label: 'Estado', render: x => chip(x.estado, tonoEstado(x.estado)) }
    ],
    acciones: x => acciones('Financiamiento', x),
    total: { monto: soles(R.sumar(lista, 'monto')) }
  }));
}

/* =============================== IMPUESTOS =============================== */

export function vistaImpuestos(c) {
  const lista = filas('Impuestos').sort((a, b) => String(a.fecha_vencimiento).localeCompare(b.fecha_vencimiento));
  const pend = lista.filter(t => t.estado === 'Pendiente');
  const hoy = hoyISO();
  c.innerHTML = cabecera('Impuestos y tributos', `RUC ${esc(S.P.ruc_empresa || '')} · último dígito ${esc(S.P.ultimo_digito_ruc || '')} · régimen: <b>${esc(S.P.regimen_tributario || 'por confirmar')}</b>`,
    btnNuevo('Impuestos', 'Registrar tributo') + btnExcel('impuestos')) +
    `<section class="tiles">${tile('Pendientes', String(pend.length))}${tile('Monto pendiente', soles(R.sumar(pend, 'monto')))}
      ${tile('Vencidos', String(pend.filter(t => t.fecha_vencimiento < hoy).length), 'Generan intereses y multas', pend.some(t => t.fecha_vencimiento < hoy) ? 'bad' : 'ok')}</section>
    <p class="aviso-legal">Las fechas de vencimiento dependen del último dígito del RUC (cronograma mensual de SUNAT). Los fondos de la cuenta de detracciones del Banco de la Nación sirven para pagar tributos: marca la casilla cuando los uses.</p>
    <div class="card" id="ti"></div>`;
  c.querySelector('#ti').append(tabla({
    filas: lista, vacio: 'Registra los tributos del mes (IGV, renta, ESSALUD, AFP/ONP…) con su fecha de vencimiento.',
    columnas: [
      { label: 'Periodo', render: t => esc(t.periodo) },
      { label: 'Tributo', render: t => `<b>${esc(t.tributo)}</b>` },
      { label: 'Vence', render: t => `${fecha(t.fecha_vencimiento)}${t.estado === 'Pendiente' && t.fecha_vencimiento < hoy ? '<br><small class="txt-bad">vencido</small>' : ''}` },
      { label: 'Monto', key: 'monto', num: true, render: t => soles(t.monto) },
      { label: 'Pagado', render: t => fecha(t.fecha_pago) },
      { label: 'Estado', render: t => chip(t.estado, tonoEstado(t.estado)) }
    ],
    acciones: t => acciones('Impuestos', t, t.estado === 'Pendiente' && puede('editar', 'Impuestos') ? `<button class="btn chico" data-pagar-imp="${esc(t.id)}">Marcar pagado</button>` : ''),
    total: { monto: soles(R.sumar(lista, 'monto')) }
  }));
}

/* =============================== CLIENTES =============================== */

export function vistaClientes(c) {
  const lista = filas('Clientes');
  const fin = S.permisos.finanzas;
  const datos = lista.map(cl => {
    const obras = filas('Obras').filter(o => o.cliente_id === cl.id).map(o => R.resumenObra(S.data, o, S.P));
    return { ...cl, n: obras.length, valor: obras.reduce((s, r) => s + r.valor_total, 0), margen: obras.reduce((s, r) => s + r.margen, 0) };
  });
  c.innerHTML = cabecera('Cartera de clientes', 'Datos de cada cliente, las obras que hicieron juntos y cuánto dejó cada una.',
    btnNuevo('Clientes', 'Nuevo cliente') + btnExcel('clientes')) + '<div class="card" id="tcl"></div>';
  c.querySelector('#tcl').append(tabla({
    filas: datos, vacio: 'Aún no hay clientes.',
    columnas: [
      { label: 'Cliente', render: x => `<a href="#/clientes/${esc(x.id)}"><b>${esc(x.razon_social)}</b></a><br><small class="muted">${esc(x.tipo || '')} ${x.ruc_dni ? '· ' + esc(x.ruc_dni) : ''}</small>` },
      { label: 'Contacto', render: x => `${esc(x.contacto || '—')}${x.telefono ? `<br><a href="https://wa.me/${esc(String(x.telefono).replace(/\D/g, '').replace(/^9/, '519'))}" target="_blank" rel="noopener" class="muted">${esc(x.telefono)}</a>` : ''}` },
      { label: 'Obras', num: true, render: x => x.n },
      ...(fin ? [{ label: 'Valor contratado', num: true, render: x => soles(x.valor) }, { label: 'Margen estimado', num: true, render: x => `<b class="${x.margen < 0 ? 'txt-bad' : ''}">${soles(x.margen)}</b>` }] : []),
      { label: 'Estado', render: x => chip(x.estado || 'Activo', tonoEstado(x.estado || 'Activo')) }
    ],
    acciones: x => acciones('Clientes', x)
  }));
}

export function vistaCliente(c, q, id) {
  const cl = porId('Clientes', id);
  if (!cl) { c.innerHTML = '<div class="vacio">Cliente no encontrado.</div>'; return; }
  const obras = filas('Obras').filter(o => o.cliente_id === id).map(o => R.resumenObra(S.data, o, S.P));
  c.innerHTML = '<a href="#/clientes" class="volver">← Cartera de clientes</a>' +
    cabecera(cl.razon_social, `${esc(cl.tipo || '')} ${cl.ruc_dni ? '· RUC/DNI ' + esc(cl.ruc_dni) : ''}`,
      (puede('editar', 'Clientes') ? `<button class="btn" data-editar="Clientes" data-id="${esc(cl.id)}">${icon('editar')} Editar</button>` : '') + btnNuevo('Obras', 'Nueva obra', { cliente_id: id })) +
    `<div class="grid-2"><div class="card"><h2>Datos</h2><dl class="ficha">
      <dt>Contacto</dt><dd>${esc(cl.contacto || '—')} ${cl.cargo ? '(' + esc(cl.cargo) + ')' : ''}</dd>
      <dt>Celular</dt><dd>${esc(cl.telefono || '—')}</dd><dt>Correo</dt><dd>${esc(cl.email || '—')}</dd>
      <dt>Dirección</dt><dd>${esc(cl.direccion || '—')} ${cl.departamento ? '· ' + esc(cl.departamento) : ''}</dd>
      <dt>Origen</dt><dd>${esc(cl.origen || '—')}</dd><dt>Notas</dt><dd>${esc(cl.notas || '—')}</dd></dl></div>
      <div class="card"><h2>Obras con este cliente</h2><div id="to"></div></div></div>`;
  c.querySelector('#to').append(tabla({
    filas: obras, vacio: 'Sin obras todavía.',
    columnas: [
      { label: 'Obra', render: r => `<a href="#/obras/${esc(r.obra.id)}">${esc(r.obra.nombre)}</a>` },
      { label: 'Valor', num: true, render: r => S.permisos.finanzas ? soles(r.valor_total) : '—' },
      { label: 'Margen', num: true, render: r => S.permisos.finanzas ? `${soles(r.margen)}<br><small class="muted">${pct(r.margen_pct)}</small>` : '—' },
      { label: 'Estado', render: r => chip(r.obra.estado, tonoEstado(r.obra.estado)) }
    ]
  }));
}

/* ================================= LEADS ================================= */

const ETAPAS = ['Nuevo', 'Contactado', 'Visita técnica', 'Cotización enviada', 'Negociación', 'Ganado', 'Perdido'];

export function vistaLeads(c) {
  const lista = filas('Leads');
  const hoy = hoyISO();
  const abiertos = lista.filter(l => !['Ganado', 'Perdido'].includes(l.etapa));
  c.innerHTML = cabecera('Leads y prospectos', `${abiertos.length} oportunidades abiertas · ${soles(R.sumar(abiertos, 'monto_estimado'))} en juego`,
    btnNuevo('Leads', 'Nuevo lead') + btnExcel('leads')) +
    `<div class="kanban">${ETAPAS.map(et => {
      const items = lista.filter(l => (l.etapa || 'Nuevo') === et);
      return `<section class="k-col"><header><b>${et}</b><span>${items.length}</span></header>
        ${items.map(l => `<article class="k-card">
          <b>${esc(l.nombre)}</b>${l.empresa ? `<small>${esc(l.empresa)}</small>` : ''}
          <small>${esc(l.servicio || '')} ${l.monto_estimado ? '· ' + solesK(l.monto_estimado) : ''}</small>
          ${l.proximo_contacto ? `<small class="${l.proximo_contacto <= hoy && !['Ganado', 'Perdido'].includes(et) ? 'txt-bad' : 'muted'}">Contactar: ${fecha(l.proximo_contacto)}</small>` : ''}
          <div class="k-acc">
            ${puede('editar', 'Leads') ? `<select data-etapa="${esc(l.id)}" aria-label="Mover a etapa">${ETAPAS.map(e => `<option ${e === et ? 'selected' : ''}>${e}</option>`).join('')}</select>` : ''}
            ${et === 'Ganado' && !l.cliente_id && puede('editar', 'Clientes') ? `<button class="btn chico" data-convertir="${esc(l.id)}">Crear cliente</button>` : ''}
            ${acciones('Leads', l)}
          </div></article>`).join('')}</section>`;
    }).join('')}</div>`;
}

/* ================================ ALARMAS ================================ */

export function vistaAlarmas(c) {
  const avisos = alertasActivas();
  const manuales = filas('Alertas').sort((a, b) => String(a.fecha).localeCompare(b.fecha));
  c.innerHTML = cabecera('Alarmas', 'Avisos automáticos (cobros, garantías, detracciones, presupuesto, impuestos) y alarmas que tú programas.',
    btnNuevo('Alertas', 'Nueva alarma')) +
    `<p class="aviso-legal">${icon('whatsapp')} El envío por WhatsApp se activará al conectar la API. Mientras tanto, el resumen diario llega por correo al gerente a las 7:00 a. m.</p>
    <section class="card"><div class="card-cab"><h2>Avisos de hoy (${avisos.length})</h2></div>
      ${avisos.length ? `<ul class="lista-alertas">${avisos.map(itemAlerta).join('')}</ul>` : '<div class="vacio">No hay avisos. Todo en orden.</div>'}</section>
    <section class="card"><div class="card-cab"><h2>Alarmas programadas</h2></div><div id="tal"></div></section>`;
  c.querySelector('#tal').append(tabla({
    filas: manuales, vacio: 'Crea alarmas para pagos de planilla, impuestos, cobros o lo que necesites.',
    columnas: [
      { label: 'Alarma', render: a => `<b>${esc(a.titulo)}</b><br><small class="muted">${esc(a.tipo)}${a.obra_id ? ' · ' + esc(tituloDe('Obras', a.obra_id)) : ''}</small>` },
      { label: 'Próxima fecha', render: a => fecha(R.proximaFecha(a, hoyISO())) },
      { label: 'Se repite', render: a => esc(a.recurrencia || 'No') },
      { label: 'Aviso previo', render: a => `${R.num(a.anticipacion_dias)} días` },
      { label: 'WhatsApp', render: a => R.esVerdad(a.whatsapp) ? chip('Sí', 'ok') : chip('No', '') },
      { label: 'Estado', render: a => chip(a.estado, tonoEstado(a.estado)) }
    ],
    acciones: a => acciones('Alertas', a, a.estado === 'Activa' && puede('editar', 'Alertas') && (!a.recurrencia || a.recurrencia === 'No') ? `<button class="btn chico" data-completar="${esc(a.id)}">${icon('check')} Hecho</button>` : '')
  }));
}

/* =============================== PENDIENTES =============================== */

export function vistaPendientes(c) {
  const lista = filas('Pendientes');
  const abiertos = lista.filter(p => p.estado !== 'Resuelto');
  c.innerHTML = cabecera('Pendientes por confirmar', `${abiertos.length} temas que faltan definir para cerrar la configuración del portal.`, btnNuevo('Pendientes', 'Agregar pendiente')) +
    `<div class="pendientes">${lista.sort((a, b) => (a.estado === 'Resuelto') - (b.estado === 'Resuelto')).map(p => `
      <article class="card pend ${p.estado === 'Resuelto' ? 'resuelto' : ''}">
        <div class="pend-cab">${chip(p.estado, tonoEstado(p.estado))}<small class="muted">Confirma: ${esc(p.responsable || '—')}</small></div>
        <h3>${esc(p.tema)}</h3><p>${esc(p.detalle)}</p>
        ${p.respuesta ? `<p class="respuesta"><b>Respuesta:</b> ${esc(p.respuesta)}</p>` : ''}
        <div class="cab-botones">${p.estado !== 'Resuelto' && puede('editar', 'Pendientes') ? `<button class="btn chico" data-editar="Pendientes" data-id="${esc(p.id)}">Responder</button>` : ''}</div>
      </article>`).join('')}</div>`;
}

/* ============================ ADMINISTRACIÓN ============================ */

export function vistaUsuarios(c) {
  c.innerHTML = cabecera('Usuarios y permisos', 'Solo las personas registradas aquí pueden entrar, con su cuenta de Google.', btnNuevo('Usuarios', 'Nuevo usuario')) +
    '<div class="card" id="tu"></div><div class="card"><h2>¿Qué puede hacer cada rol?</h2><div id="tr"></div><p class="muted">Propuesta inicial: se ajusta cuando Luis Ángel confirme los permisos.</p></div>';
  c.querySelector('#tu').append(tabla({
    filas: filas('Usuarios'),
    columnas: [
      { label: 'Nombre', render: u => `<b>${esc(u.nombre)}</b>` },
      { label: 'Correo', render: u => esc(u.email) },
      { label: 'Rol', render: u => esc(R.PERMISOS[u.rol]?.nombre || u.rol) },
      { label: 'Obras', render: u => esc(u.obras_asignadas || (u.rol === 'residente' ? '—' : 'Todas')) },
      { label: 'WhatsApp', render: u => esc(u.whatsapp || '—') },
      { label: 'Estado', render: u => R.esVerdad(u.activo) ? chip('Activo', 'ok') : chip('Inactivo', '') }
    ],
    acciones: u => acciones('Usuarios', u)
  }));
  const mods = ['Obras', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Planilla', 'Impuestos', 'Clientes', 'Leads', 'Alertas', 'Usuarios'];
  const celda = (rol, m) => R.puede(rol, 'anular', m) ? 'Todo' : R.puede(rol, 'editar', m) ? 'Registrar' : R.puede(rol, 'ver', m) ? 'Ver' : '—';
  c.querySelector('#tr').innerHTML = `<div class="tabla-wrap"><table class="matriz"><thead><tr><th>Módulo</th>${Object.values(R.PERMISOS).map(p => `<th>${p.nombre}</th>`).join('')}</tr></thead>
    <tbody>${mods.map(m => `<tr><td>${S.schema.sheets[m].label}</td>${Object.keys(R.PERMISOS).map(r => `<td>${celda(r, m)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function vistaParametros(c) {
  c.innerHTML = cabecera('Parámetros', 'Tasas, plazos y datos de la empresa. Si sale una norma nueva, se actualiza aquí sin tocar el código.') +
    '<div class="card" id="tp"></div><div class="card"><div class="card-cab"><h2>Listas desplegables</h2>' + btnNuevo('Listas', 'Agregar opción') + '</div><div id="tl"></div></div>';
  c.querySelector('#tp').append(tabla({
    filas: S.data.Parametros || [],
    columnas: [
      { label: 'Parámetro', render: p => `<code>${esc(p.clave)}</code>` },
      { label: 'Valor', render: p => `<b>${esc(p.valor)}</b>` },
      { label: 'Descripción / base legal', clase: 'desc', render: p => `<small>${esc(p.descripcion)}</small>` }
    ],
    acciones: p => puede('editar', 'Parametros') ? `<button class="btn-icono" data-editar="Parametros" data-id="${esc(p.clave)}" title="Editar">${icon('editar')}</button>` : ''
  }));
  const lis = filas('Listas').sort((a, b) => a.lista.localeCompare(b.lista) || (+a.orden - +b.orden));
  c.querySelector('#tl').append(tabla({
    filas: lis, limite: 40,
    columnas: [{ label: 'Lista', render: l => `<code>${esc(l.lista)}</code>` }, { label: 'Opción', render: l => esc(l.valor) }],
    acciones: l => acciones('Listas', l)
  }));
}

export function vistaAuditoria(c, q) {
  const lista = (S.data.Auditoria || []).slice().reverse();
  const f = (q.txt || '').toLowerCase();
  const fil = f ? lista.filter(a => JSON.stringify(a).toLowerCase().includes(f)) : lista;
  c.innerHTML = cabecera('Auditoría', 'Quién creó, corrigió o eliminó cada registro, y cuándo.') +
    `<form class="filtros" onsubmit="return false"><input type="search" id="fa" placeholder="Buscar usuario, módulo o registro" value="${esc(q.txt || '')}"></form><div class="card" id="ta"></div>`;
  c.querySelector('#ta').append(tabla({
    filas: fil, limite: 100,
    columnas: [
      { label: 'Fecha', render: a => esc(a.fecha_hora) },
      { label: 'Usuario', render: a => esc(a.usuario) },
      { label: 'Acción', render: a => chip(a.accion, a.accion === 'ANULAR' ? 'bad' : a.accion === 'EDITAR' ? 'warn' : a.accion === 'CREAR' ? 'ok' : '') },
      { label: 'Módulo', render: a => esc(a.hoja) },
      { label: 'Registro', render: a => esc(a.registro_id) },
      { label: 'Detalle', clase: 'desc', render: a => `<small>${esc(String(a.cambios || '').slice(0, 220))}${a.motivo ? `<br><b>Motivo:</b> ${esc(a.motivo)}` : ''}</small>` }
    ]
  }));
  c.querySelector('#fa').onchange = e => { location.hash = '#/auditoria?txt=' + encodeURIComponent(e.target.value); };
}

export function vistaPapelera(c) {
  const hojas = Object.keys(S.schema.sheets).filter(h => !['Parametros', 'Auditoria'].includes(h));
  const items = hojas.flatMap(hj => anulados(hj).map(r => ({ ...r, __hoja: hj })));
  c.innerHTML = cabecera('Papelera', 'Registros eliminados. Nada se borra de verdad: el gerente puede restaurarlos.') + '<div class="card" id="tpp"></div>';
  c.querySelector('#tpp').append(tabla({
    filas: items, vacio: 'La papelera está vacía.',
    columnas: [
      { label: 'Módulo', render: r => esc(S.schema.sheets[r.__hoja].label) },
      { label: 'Registro', render: r => `<b>${esc(r.id)}</b> · ${esc(tituloDe(r.__hoja, r.id))}` },
      { label: 'Eliminado por', render: r => `${esc(r.actualizado_por || '')}<br><small class="muted">${esc(r.actualizado_en || '')}</small>` },
      { label: 'Motivo', render: r => esc(r.motivo_anulacion || '') }
    ],
    acciones: r => `<button class="btn chico" data-restaurar="${r.__hoja}" data-id="${esc(r.id)}">Restaurar</button>`
  }));
}

/* ================================ EXPORTAR ================================ */

function filasExport(hoja, lista) {
  const conf = S.schema.sheets[hoja];
  return lista.map(r => {
    const o = {};
    conf.fields.forEach(f => {
      let v = r[f.key];
      if (f.type === 'ref') v = tituloDe(f.ref, v);
      if (f.type === 'bool') v = R.esVerdad(v) ? 'Sí' : 'No';
      if (['money', 'calc', 'number', 'percent'].includes(f.type) && v !== '' && v !== undefined) v = +v;
      o[f.label] = v ?? '';
    });
    return o;
  });
}

export function exportar(id) {
  if (!window.XLSX) { toast('No se pudo cargar el generador de Excel. Revisa tu conexión.', 'error'); return; }
  const hojas = [];
  let nombre = 'H2A';
  if (id === 'gastos') { hojas.push(['Gastos', filasExport('Gastos', window.__exportGastos || filas('Gastos'))]); nombre += '_Gastos'; }
  if (id === 'facturacion') { hojas.push(['Facturas', filasExport('Facturas', filas('Facturas'))], ['Cobros', filasExport('Cobros', filas('Cobros'))]); nombre += '_Facturacion'; }
  if (id === 'planilla') {
    hojas.push(['Pagos', filasExport('Planilla', filas('Planilla'))], ['Trabajadores', filasExport('Trabajadores', filas('Trabajadores'))]);
    nombre += '_Planilla';
  }
  if (id === 'impuestos') { hojas.push(['Impuestos', filasExport('Impuestos', filas('Impuestos'))]); nombre += '_Impuestos'; }
  if (id === 'clientes') { hojas.push(['Clientes', filasExport('Clientes', filas('Clientes'))]); nombre += '_Clientes'; }
  if (id === 'leads') { hojas.push(['Leads', filasExport('Leads', filas('Leads'))]); nombre += '_Leads'; }
  if (id.startsWith('obra:')) {
    const oid = id.slice(5); const o = porId('Obras', oid); const r = R.resumenObra(S.data, o, S.P);
    hojas.push(['Resumen', [
      ['Obra', o.nombre], ['Cliente', tituloDe('Clientes', o.cliente_id)], ['Estado', o.estado],
      ['Contrato (con IGV)', r.contrato], ['Adicionales', r.adicionales], ['Valor total (con IGV)', r.valor_total], ['Valor sin IGV', r.valor_sin_igv],
      ['Facturado (validado)', r.facturado], ['Cobrado', r.cobrado], ['Por cobrar', r.por_cobrar], ['Detracción por verificar', r.detraccion_pendiente],
      ['Garantía estimada', r.garantia_estimada], ['Garantía devuelta', r.garantia_devuelta],
      ['Gastos', r.gastos], ['Planilla', r.planilla], ['Caja chica por rendir', r.por_rendir], ['Costo total', r.costo],
      ['Presupuesto', r.presupuesto], ['Margen estimado', r.margen], ['Margen %', r.margen_pct]
    ].map(([k, v]) => ({ Concepto: k, Valor: v }))]);
    ['Facturas', 'Cobros', 'Adicionales', 'Gastos', 'Planilla', 'Presupuesto'].forEach(hj => hojas.push([hj, filasExport(hj, R.porObra(S.data[hj], oid))]));
    nombre += '_' + o.nombre.replace(/[^\w]+/g, '_').slice(0, 30);
  }
  const wb = window.XLSX.utils.book_new();
  hojas.forEach(([n, f]) => window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(f.length ? f : [{ '': 'Sin datos' }]), n));
  window.XLSX.writeFile(wb, `${nombre}_${hoyISO()}.xlsx`);
}
