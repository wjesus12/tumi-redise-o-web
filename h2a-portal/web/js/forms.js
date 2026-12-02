/* Formularios generados desde schema.json, con reglas especiales por módulo. */
import R from './reglas.js';
import { api } from './api.js';
import { S, filas, porId, tituloDe, opcionesLista, guardarLocal } from './store.js';
import { esc, h, modal, toast, soles, hoyISO, icon } from './ui.js';

const NUMERICOS = ['money', 'number', 'percent', 'calc'];

function opcionesCampo(f, rec) {
  if (f.options) return f.options;
  if (f.optionsFrom === 'categorias_gasto') {
    return opcionesLista(rec.ambito === 'Operativo' ? 'categorias_operativas' : 'categorias_obra');
  }
  if (f.optionsFrom) return opcionesLista(f.optionsFrom);
  return [];
}

function opcionesRef(f, rec) {
  let lista = filas(f.ref);
  if (f.ref === 'Trabajadores') lista = lista.filter(t => R.esVerdad(t.activo) || t.id === rec[f.key]);
  if (f.ref === 'Facturas' && rec.obra_id) lista = lista.filter(x => x.obra_id === rec.obra_id);
  if (f.ref === 'CajaChica') lista = lista.filter(c => c.estado !== 'Rendida' || c.id === rec[f.key]);
  if (f.ref === 'Obras') lista = lista.slice().sort((a, b) => (a.estado === 'Liquidada') - (b.estado === 'Liquidada'));
  return lista.map(r => ({ v: r.id, t: f.ref === 'Facturas' ? `${r.serie_numero} · ${soles(r.total)}` : `${tituloDe(f.ref, r.id)}${f.ref === 'Obras' ? '' : ''}` }));
}

function control(f, rec) {
  const v = rec[f.key] ?? '';
  const req = f.required ? 'required' : '';
  const ph = f.placeholder ? `placeholder="${esc(f.placeholder)}"` : '';
  const id = `f_${f.key}`;
  switch (f.type) {
    case 'textarea': return `<textarea id="${id}" name="${f.key}" rows="2" ${req} ${ph}>${esc(v)}</textarea>`;
    case 'money': return `<div class="con-prefijo"><span>S/</span><input id="${id}" name="${f.key}" type="number" step="0.01" inputmode="decimal" value="${esc(v)}" ${req} ${ph}></div>`;
    case 'percent': return `<div class="con-sufijo"><input id="${id}" name="${f.key}" type="number" step="0.01" inputmode="decimal" value="${esc(v)}" ${req}><span>%</span></div>`;
    case 'number': return `<input id="${id}" name="${f.key}" type="number" step="any" inputmode="decimal" value="${esc(v)}" ${req}>`;
    case 'date': return `<input id="${id}" name="${f.key}" type="date" value="${esc(String(v).slice(0, 10))}" ${req}>`;
    case 'email': return `<input id="${id}" name="${f.key}" type="email" value="${esc(v)}" ${req} ${ph}>`;
    case 'tel': return `<input id="${id}" name="${f.key}" type="tel" value="${esc(v)}" ${req} ${ph}>`;
    case 'bool': return `<label class="switch"><input id="${id}" name="${f.key}" type="checkbox" ${R.esVerdad(v) ? 'checked' : ''}><span></span></label>`;
    case 'select': {
      const ops = opcionesCampo(f, rec);
      const extra = v && !ops.includes(v) ? [v] : [];
      return `<select id="${id}" name="${f.key}" ${req}><option value="">— Elegir —</option>${[...ops, ...extra].map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    }
    case 'ref': {
      const ops = opcionesRef(f, rec);
      return `<select id="${id}" name="${f.key}" ${req}><option value="">— ${f.required ? 'Elegir' : 'Ninguno'} —</option>${ops.map(o => `<option value="${esc(o.v)}" ${o.v === v ? 'selected' : ''}>${esc(o.t)}</option>`).join('')}</select>`;
    }
    case 'file': return `<div class="archivo">${v ? `<a href="${esc(v)}" target="_blank" rel="noopener">${icon('clip')} Ver archivo actual</a>` : ''}
        <input id="${id}" name="${f.key}" type="file" accept="image/*,application/pdf,.xml"><small class="muted">PDF, XML o foto. Se guarda en el Drive de la empresa.</small></div>`;
    case 'calc': return `<output id="${id}" name="${f.key}" class="calc">${esc(v === '' ? '—' : soles(v))}</output>`;
    default: return `<input id="${id}" name="${f.key}" type="text" value="${esc(v)}" ${req} ${ph}>`;
  }
}

function leerForm(form, campos, base) {
  const rec = { ...base };
  campos.forEach(f => {
    const el = form.elements[f.key];
    if (!el || f.type === 'calc' || f.type === 'file' || f.type === 'id') return;
    if (f.type === 'bool') rec[f.key] = el.checked;
    else if (NUMERICOS.includes(f.type)) rec[f.key] = el.value === '' ? '' : +el.value;
    else rec[f.key] = el.value.trim();
  });
  return rec;
}

/* Panel de cálculo de factura: muestra a dónde va cada sol. */
function panelFactura(rec) {
  const c = R.calcFactura(rec, S.P);
  const total = R.num(rec.total);
  const pctG = R.num(rec.tasa_garantia), pctD = R.num(rec.tasa_detraccion);
  return `<div class="desglose">
    <div class="d-fila d-total"><span>Total de la factura</span><b>${soles(total)}</b></div>
    <div class="d-fila sub"><span>Base imponible</span><span>${soles(c.base_imponible)}</span></div>
    <div class="d-fila sub"><span>IGV (${R.num(S.P.igv || 18)} %)</span><span>${soles(c.igv)}</span></div>
    <div class="d-fila menos"><span>− Detracción ${pctD} % <small>→ cuenta Banco de la Nación</small></span><span>${soles(c.monto_detraccion)}</span></div>
    <div class="d-fila menos"><span>− Garantía ${pctG} % <small>→ queda retenida por el cliente</small></span><span>${soles(c.monto_garantia)}</span></div>
    <div class="d-fila d-neto"><span>Neto que debe llegar a la cuenta</span><b>${soles(c.neto_esperado)}</b></div>
    ${total > 0 && total <= R.num(S.P.detraccion_monto_minimo || 700) ? '<p class="nota">Monto menor o igual a S/ 700: no aplica detracción.</p>' : ''}
    ${(S.P.garantia_base || 'total') === 'total' ? '<p class="nota">Garantía calculada sobre el total de la factura (pendiente de confirmar con el club).</p>' : ''}
  </div>`;
}

const AYUDA_TITULO = {
  Facturas: 'Registra la factura apenas la emitas en SUNAT. El portal calcula la detracción, la garantía y el neto, y te avisa si no llega el pago.',
  Gastos: 'Todo gasto con su comprobante. Si lo pagó alguien con caja chica, elige la caja para descontarla de su saldo.',
  CajaChica: 'Registra el dinero que entregas. El responsable lo rinde luego con gastos y comprobantes.',
  Cobros: 'Registra cada abono el día que llega: el neto al banco, la detracción al Banco de la Nación y la garantía cuando la devuelvan.'
};

export function abrirFormulario(hoja, registro = null, opciones = {}) {
  const conf = S.schema.sheets[hoja];
  const editando = !!registro;
  let rec = { ...(registro || {}) };
  if (!editando) {
    conf.fields.forEach(f => { if (f.default !== undefined && rec[f.key] === undefined) rec[f.key] = f.default; });
    conf.fields.forEach(f => { if (f.type === 'date' && f.required && !rec[f.key]) rec[f.key] = hoyISO(); });
    Object.assign(rec, opciones.preset || {});
    if (hoja === 'Facturas' && rec.obra_id) aplicarObraEnFactura(rec);
    if (hoja === 'CajaChica' && !rec.fecha_limite) rec.fecha_limite = sumarDias(hoyISO(), R.num(S.P.dias_rendicion_caja_chica || 7));
    if (hoja === 'Facturas' && rec.fecha_emision && !rec.fecha_vencimiento) rec.fecha_vencimiento = sumarDias(rec.fecha_emision, R.num(S.P.credito_dias || 7));
    if (hoja === 'Financiamiento' && rec.tasa_anual === undefined) rec.tasa_anual = R.num(S.P.interes_prestamo_anual || 12);
  }
  const ocultos = new Set(opciones.ocultar || []);
  if (S.usuario.rol === 'residente') ['monto_contrato', 'presupuesto_costo'].forEach(k => ocultos.add(k));
  const campos = conf.fields.filter(f => f.type !== 'id' && !ocultos.has(f.key));
  const visibles = campos.filter(f => !(hoja === 'Facturas' && f.type === 'calc'));

  const form = h('<form class="form-grid" novalidate></form>');
  const pintar = () => {
    form.innerHTML = (AYUDA_TITULO[hoja] && !editando ? `<p class="ayuda-form">${esc(AYUDA_TITULO[hoja])}</p>` : '') +
      visibles.map(f => `<label class="campo ${f.type === 'textarea' || f.type === 'file' ? 'ancho' : ''} ${f.type === 'bool' ? 'campo-bool' : ''}" data-k="${f.key}">
        <span>${esc(f.label)}${f.required ? ' <b class="req">*</b>' : ''}</span>${control(f, rec)}${f.help ? `<small class="muted">${esc(f.help)}</small>` : ''}</label>` +
        (hoja === 'Facturas' && f.key === 'tasa_garantia' ? `<div class="ancho" id="panel-calc">${panelFactura(rec)}</div>` : '')).join('') +
      (editando ? `<label class="campo ancho"><span>Motivo de la corrección (queda en la auditoría)</span><input name="__motivo" type="text" placeholder="Ej.: monto mal digitado"></label>` : '');
    if (hoja === 'Gastos') {
      const o = form.querySelector('[data-k=obra_id]');
      if (o) o.style.display = rec.ambito === 'Operativo' ? 'none' : '';
    }
  };
  pintar();

  form.addEventListener('input', e => {
    const k = e.target.name;
    if (!k || k === '__motivo') return;
    const antes = { ...rec };
    rec = leerForm(form, campos, rec);
    let repintar = false;
    if (hoja === 'Facturas') {
      if (k === 'obra_id') { aplicarObraEnFactura(rec); repintar = true; }
      if (k === 'porcentaje' && rec.obra_id && R.num(rec.porcentaje) > 0) {
        const o = porId('Obras', rec.obra_id);
        if (o) { rec.total = R.r2(R.num(o.monto_contrato) * R.num(rec.porcentaje) / 100); form.elements.total.value = rec.total; }
      }
      if (k === 'fecha_emision' && rec.fecha_emision) {
        const auto = antes.fecha_emision ? sumarDias(antes.fecha_emision, R.num(S.P.credito_dias || 7)) : '';
        if (!antes.fecha_vencimiento || antes.fecha_vencimiento === auto) {
          rec.fecha_vencimiento = sumarDias(rec.fecha_emision, R.num(S.P.credito_dias || 7));
          if (form.elements.fecha_vencimiento) form.elements.fecha_vencimiento.value = rec.fecha_vencimiento;
        }
      }
      form.querySelector('#panel-calc').innerHTML = panelFactura(rec);
    }
    if (hoja === 'Financiamiento') {
      const out = form.querySelector('[name=interes_calculado]');
      if (out) out.textContent = soles(R.calcFinanciamiento(rec, hoyISO()).interes_calculado);
    }
    if (hoja === 'Obras' && k === 'tipo_servicio') {
      rec.tasa_detraccion = R.tasaDetraccionSugerida(rec.tipo_servicio, S.P);
      form.elements.tasa_detraccion.value = rec.tasa_detraccion;
    }
    if (hoja === 'Gastos' && k === 'ambito') { if (rec.ambito === 'Operativo') rec.obra_id = ''; rec.categoria = ''; repintar = true; }
    if (hoja === 'Gastos' && k === 'caja_chica_id' && rec.caja_chica_id) {
      const c = porId('CajaChica', rec.caja_chica_id);
      if (c && c.obra_id) { rec.obra_id = c.obra_id; rec.medio_pago = 'Caja chica'; repintar = true; }
    }
    if (hoja === 'Cobros' && k === 'obra_id') repintar = true;
    if (hoja === 'Planilla' && k === 'trabajador_id') {
      const t = porId('Trabajadores', rec.trabajador_id);
      if (t) { if (t.obra_id) rec.obra_id = t.obra_id; repintar = true; }
    }
    if (hoja === 'Planilla' && (k === 'dias' || k === 'trabajador_id')) {
      const t = porId('Trabajadores', rec.trabajador_id);
      if (t && t.modalidad === 'Jornal / destajo' && R.num(rec.dias) > 0) { rec.monto_bruto = R.r2(R.num(t.tarifa) * R.num(rec.dias)); repintar = true; }
    }
    if (hoja === 'Planilla') { const out = form.querySelector('[name=monto_neto]'); if (out) out.textContent = soles(R.calcPlanilla(rec).monto_neto); }
    if (repintar && JSON.stringify(antes) !== JSON.stringify(rec)) {
      pintar();
      const el = form.elements[k]; if (el && el.focus) el.focus();
    }
  });

  const nombre = conf.singular;
  const m = modal({
    titulo: opciones.titulo || (editando ? `Corregir ${nombre}` : `Registrar ${nombre}`),
    cuerpo: form,
    ancho: hoja === 'Facturas' || visibles.length > 9 ? 'ancho' : '',
    pie: `<button type="button" class="btn" data-a="cancelar">Cancelar</button>
          <button type="button" class="btn primario" data-a="guardar">${editando ? 'Guardar corrección' : 'Guardar'}</button>`
  });
  m.el.querySelector('[data-a=cancelar]').onclick = m.cerrar;
  const btn = m.el.querySelector('[data-a=guardar]');
  btn.onclick = async () => {
    rec = leerForm(form, campos, rec);
    const faltan = campos.filter(f => f.required && f.type !== 'calc' && (rec[f.key] === '' || rec[f.key] === undefined) && !(hoja === 'Obras' && ocultos.has(f.key)));
    if (hoja === 'Gastos' && rec.ambito === 'Obra' && !rec.obra_id) faltan.push({ label: 'Obra' });
    if (faltan.length) { toast('Completa: ' + faltan.map(f => f.label).join(', '), 'error'); return; }
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      const fileF = campos.find(f => f.type === 'file');
      const input = fileF && form.elements[fileF.key];
      if (input && input.files && input.files[0]) {
        const file = input.files[0];
        if (file.size > 15 * 1024 * 1024) throw new Error('El archivo supera 15 MB');
        const up = await api.subir(hoja, rec.id || '', file);
        if (up.url) rec[fileF.key] = up.url;
        else if (up.local) { rec.notas = [rec.notas, `Adjunto pendiente de subir: ${up.nombre}`].filter(Boolean).join(' · '); }
      }
      const motivo = form.elements.__motivo ? form.elements.__motivo.value.trim() : '';
      const guardado = await api.guardar(hoja, rec, motivo);
      guardarLocal(hoja, guardado);
      m.cerrar();
      toast(editando ? 'Corrección guardada' : `${nombre[0].toUpperCase() + nombre.slice(1)} registrado(a)`);
      opciones.onGuardado && opciones.onGuardado(guardado);
      window.dispatchEvent(new CustomEvent('h2a:datos'));
    } catch (err) {
      toast(err.message, 'error');
      if (err.expirada) location.reload();
      btn.disabled = false; btn.textContent = editando ? 'Guardar corrección' : 'Guardar';
    }
  };
  return m;
}

function aplicarObraEnFactura(rec) {
  const o = porId('Obras', rec.obra_id);
  if (!o) return;
  rec.tasa_detraccion = R.num(o.tasa_detraccion) || R.tasaDetraccionSugerida(o.tipo_servicio, S.P);
  rec.tasa_garantia = o.tasa_garantia === '' || o.tasa_garantia === undefined ? R.num(S.P.garantia_tasa || 10) : R.num(o.tasa_garantia);
  if (R.num(rec.porcentaje) > 0) rec.total = R.r2(R.num(o.monto_contrato) * R.num(rec.porcentaje) / 100);
}

function sumarDias(iso, n) {
  const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n);
  const p = x => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
