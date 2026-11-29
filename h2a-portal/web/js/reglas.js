/*
 * Reglas de negocio de H2A — compartidas por el portal (navegador) y el backend (Apps Script).
 * Este archivo se copia tal cual a apps-script/Generado.gs con tools/build_gs.py,
 * así que debe ser JavaScript simple: sin import, y con un único "export" al final.
 */

var PERMISOS = {
  gerente: {
    nombre: 'Gerente general',
    ver: '*', editar: '*', anular: '*', admin: true, finanzas: true
  },
  secretaria: {
    nombre: 'Secretaria / asistente',
    ver: ['Obras', 'Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Impuestos', 'Clientes', 'Leads', 'Alertas', 'Pendientes', 'Listas', 'Parametros', 'Biblioteca'],
    editar: ['Obras', 'Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Impuestos', 'Clientes', 'Leads', 'Alertas', 'Pendientes', 'Biblioteca'],
    anular: ['Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Impuestos', 'Clientes', 'Leads', 'Alertas'],
    admin: false, finanzas: true
  },
  contador: {
    nombre: 'Contador',
    ver: ['Obras', 'Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Impuestos', 'Clientes', 'Alertas', 'Pendientes', 'Listas', 'Parametros', 'Biblioteca'],
    editar: ['Impuestos', 'Planilla', 'Alertas', 'Pendientes'],
    anular: ['Impuestos', 'Planilla'],
    admin: false, finanzas: true
  },
  residente: {
    nombre: 'Residente de obra',
    ver: ['Obras', 'Presupuesto', 'Gastos', 'CajaChica', 'Trabajadores', 'Listas', 'Parametros', 'Biblioteca'],
    editar: ['Gastos', 'CajaChica'],
    anular: [],
    admin: false, finanzas: false, soloObrasAsignadas: true
  }
};

function puede(rol, accion, hoja) {
  var p = PERMISOS[rol];
  if (!p) return false;
  var lista = p[accion];
  if (lista === '*') return true;
  return Array.isArray(lista) && lista.indexOf(hoja) >= 0;
}

function num(v) {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
  return isFinite(n) ? n : 0;
}

function fmtS(v) {
  var n = Math.round(num(v) * 100) / 100, neg = n < 0;
  var p = Math.abs(n).toFixed(2).split('.');
  return (neg ? '-' : '') + 'S/ ' + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + p[1];
}

function r2(v) { return Math.round(num(v) * 100) / 100; }

function esVerdad(v) {
  return v === true || v === 'TRUE' || v === 'true' || v === 'Sí' || v === 'Si' || v === 1 || v === '1';
}

function vivo(r) { return r && !esVerdad(r.anulado); }

function paramMap(parametros) {
  var m = {};
  (parametros || []).forEach(function (p) { m[p.clave] = p.valor; });
  return m;
}

function tasaDetraccionSugerida(tipoServicio, P) {
  if (tipoServicio === 'Construcción') return num(P.detraccion_construccion || 4);
  if (tipoServicio === 'Diseño y planos' || tipoServicio === 'Supervisión') return num(P.detraccion_servicios || 12);
  return num(P.detraccion_servicios || 12);
}

/* Cálculo de una factura: total con IGV → base, IGV, detracción, garantía y neto a recibir. */
function calcFactura(f, P) {
  P = P || {};
  var igvPct = num(P.igv || 18);
  var total = r2(f.total);
  var base = r2(total / (1 + igvPct / 100));
  var minimo = num(P.detraccion_monto_minimo || 700);
  var det = total > minimo ? total * num(f.tasa_detraccion) / 100 : 0;
  det = (P.detraccion_redondeo || 'entero') === 'entero' ? Math.round(det) : r2(det);
  var baseGar = (P.garantia_base || 'total') === 'neto' ? total - det : total;
  var gar = r2(baseGar * num(f.tasa_garantia) / 100);
  return {
    base_imponible: base,
    igv: r2(total - base),
    monto_detraccion: det,
    monto_garantia: gar,
    neto_esperado: r2(total - det - gar)
  };
}

function calcPlanilla(p) {
  return { monto_neto: r2(num(p.monto_bruto) - num(p.descuentos)) };
}

/* Campos calculados por hoja (se aplican al guardar, en el navegador y en el servidor). */
function aplicarCalculos(hoja, rec, P) {
  var extra = {};
  if (hoja === 'Facturas') extra = calcFactura(rec, P);
  if (hoja === 'Planilla') extra = calcPlanilla(rec);
  for (var k in extra) rec[k] = extra[k];
  return rec;
}

function diasEntre(a, b) {
  if (!a || !b) return null;
  var da = new Date(String(a).slice(0, 10) + 'T00:00:00');
  var db = new Date(String(b).slice(0, 10) + 'T00:00:00');
  return Math.round((db - da) / 86400000);
}

function sumar(arr, campo) {
  return arr.reduce(function (s, r) { return s + num(r[campo]); }, 0);
}

function porObra(lista, obraId) {
  return (lista || []).filter(function (r) { return vivo(r) && r.obra_id === obraId; });
}

/* Estado de cobro de cada factura: cuánto neto, detracción y garantía falta recibir. */
function estadoFactura(f, cobros) {
  var cs = (cobros || []).filter(function (c) { return vivo(c) && c.factura_id === f.id; });
  var neto = sumar(cs.filter(function (c) { return c.tipo === 'Neto en cuenta'; }), 'monto');
  var det = sumar(cs.filter(function (c) { return c.tipo === 'Detracción (Banco de la Nación)'; }), 'monto');
  var gar = sumar(cs.filter(function (c) { return c.tipo === 'Devolución de garantía'; }), 'monto');
  return {
    neto_cobrado: r2(neto), detraccion_cobrada: r2(det), garantia_cobrada: r2(gar),
    neto_pendiente: r2(Math.max(0, num(f.neto_esperado) - neto)),
    detraccion_pendiente: r2(Math.max(0, num(f.monto_detraccion) - det)),
    garantia_pendiente: r2(Math.max(0, num(f.monto_garantia) - gar))
  };
}

function facturaValida(f) {
  return vivo(f) && f.estado !== 'Por validar' && f.estado !== 'Anulada en SUNAT';
}

/* Resumen financiero de una obra. */
function resumenObra(D, obra, P) {
  P = P || {};
  var igvPct = num(P.igv || 18);
  var adic = porObra(D.Adicionales, obra.id).filter(function (a) { return a.estado === 'Aprobado' || a.estado === 'Facturado'; });
  var facturas = porObra(D.Facturas, obra.id);
  var validas = facturas.filter(facturaValida);
  var cobros = porObra(D.Cobros, obra.id);
  var gastos = porObra(D.Gastos, obra.id);
  var planilla = porObra(D.Planilla, obra.id);
  var cajas = porObra(D.CajaChica, obra.id);

  var contrato = num(obra.monto_contrato);
  var adicionales = sumar(adic, 'monto');
  var valorTotal = contrato + adicionales;
  var valorSinIgv = valorTotal / (1 + igvPct / 100);

  var porCobrar = 0, detPend = 0, garRet = 0;
  validas.forEach(function (f) {
    var e = estadoFactura(f, cobros);
    porCobrar += e.neto_pendiente; detPend += e.detraccion_pendiente; garRet += e.garantia_pendiente;
  });
  var garDevueltaSinFactura = sumar(cobros.filter(function (c) { return c.tipo === 'Devolución de garantía' && !c.factura_id; }), 'monto');
  garRet = Math.max(0, garRet - garDevueltaSinFactura);
  var garantiaEstimada = valorTotal * num(obra.tasa_garantia) / 100;

  var cobrado = sumar(cobros, 'monto');
  var gastosTotal = sumar(gastos, 'monto');
  var planillaTotal = sumar(planilla, 'monto_bruto');
  var rendidoPorCaja = {};
  gastos.forEach(function (g) { if (g.caja_chica_id) rendidoPorCaja[g.caja_chica_id] = (rendidoPorCaja[g.caja_chica_id] || 0) + num(g.monto); });
  var porRendir = 0;
  cajas.forEach(function (c) {
    if (c.estado !== 'Rendida') porRendir += Math.max(0, num(c.monto_entregado) - (rendidoPorCaja[c.id] || 0));
  });
  var costo = gastosTotal + planillaTotal + porRendir;
  var presupuesto = num(obra.presupuesto_costo);
  return {
    obra: obra,
    contrato: r2(contrato), adicionales: r2(adicionales), valor_total: r2(valorTotal), valor_sin_igv: r2(valorSinIgv),
    facturado: r2(sumar(validas, 'total')),
    facturas_por_validar: facturas.filter(function (f) { return f.estado === 'Por validar'; }).length,
    cobrado: r2(cobrado),
    cobros_no_validados: cobros.filter(function (c) { return !esVerdad(c.validado); }).length,
    por_cobrar: r2(porCobrar), detraccion_pendiente: r2(detPend),
    garantia_retenida: r2(garRet), garantia_estimada: r2(garantiaEstimada),
    garantia_devuelta: r2(sumar(cobros.filter(function (c) { return c.tipo === 'Devolución de garantía'; }), 'monto')),
    gastos: r2(gastosTotal), planilla: r2(planillaTotal), por_rendir: r2(porRendir), costo: r2(costo),
    presupuesto: r2(presupuesto),
    avance_presupuesto: presupuesto ? costo / presupuesto : 0,
    margen: r2(valorSinIgv - costo),
    margen_pct: valorSinIgv ? (valorSinIgv - costo) / valorSinIgv : 0
  };
}

function sumarPeriodo(fecha, recurrencia, veces) {
  var d = new Date(String(fecha).slice(0, 10) + 'T00:00:00');
  for (var i = 0; i < veces; i++) {
    if (recurrencia === 'Semanal') d.setDate(d.getDate() + 7);
    else if (recurrencia === 'Quincenal') d.setDate(d.getDate() + 15);
    else if (recurrencia === 'Mensual') d.setMonth(d.getMonth() + 1);
    else if (recurrencia === 'Anual') d.setFullYear(d.getFullYear() + 1);
  }
  var mm = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
  return d.getFullYear() + '-' + mm + '-' + dd;
}

/* Próxima fecha de una alarma manual (para las recurrentes avanza hasta hoy). */
function proximaFecha(a, hoy) {
  if (!a.fecha) return null;
  var f = String(a.fecha).slice(0, 10);
  if (!a.recurrencia || a.recurrencia === 'No') return f;
  var n = 0;
  while (diasEntre(hoy, f) < 0 && n < 600) { n++; f = sumarPeriodo(a.fecha, a.recurrencia, n); }
  return f;
}

/*
 * Motor de alarmas: devuelve la lista de avisos activos (automáticos + creados a mano).
 * nivel: 'alto' | 'medio' | 'bajo'
 */
function generarAlertas(D, P, hoy) {
  P = P || {};
  var out = [];
  var nombreObra = {};
  (D.Obras || []).forEach(function (o) { nombreObra[o.id] = o.nombre; });
  function add(nivel, tipo, titulo, detalle, fecha, ref, obraId, monto) {
    out.push({ nivel: nivel, tipo: tipo, titulo: titulo, detalle: detalle || '', fecha: fecha || hoy,
      ref: ref || '', obra_id: obraId || '', obra: nombreObra[obraId] || '', monto: monto || 0, auto: true });
  }
  var diasCobro = num(P.dias_alerta_cobro || 30), diasDet = num(P.dias_alerta_detraccion || 15);

  (D.Facturas || []).filter(facturaValida).forEach(function (f) {
    var e = estadoFactura(f, D.Cobros);
    var dias = diasEntre(f.fecha_emision, hoy);
    var vence = f.fecha_vencimiento ? diasEntre(hoy, f.fecha_vencimiento) : null;
    if (e.neto_pendiente > 0 && ((vence !== null && vence <= 3) || (vence === null && dias >= diasCobro))) {
      add(vence !== null && vence < 0 ? 'alto' : 'medio', 'Cobro de factura', 'Cobrar factura ' + f.serie_numero,
        'Falta recibir el neto. Emitida hace ' + dias + ' días.', f.fecha_vencimiento || f.fecha_emision, f.id, f.obra_id, e.neto_pendiente);
    }
    if (e.detraccion_pendiente > 0 && dias >= diasDet) {
      add('medio', 'Detracción', 'Verificar detracción de ' + f.serie_numero,
        'Confirmar el depósito en la cuenta del Banco de la Nación.', f.fecha_emision, f.id, f.obra_id, e.detraccion_pendiente);
    }
  });

  var porValidar = (D.Facturas || []).filter(function (f) { return vivo(f) && f.estado === 'Por validar'; });
  if (porValidar.length) {
    add('medio', 'Validación', 'Validar ' + porValidar.length + ' factura(s) migradas',
      'Completar serie, número y fecha reales para que cuenten en el por cobrar.', hoy, 'Facturas', '', sumar(porValidar, 'total'));
  }
  var cobrosNoVal = (D.Cobros || []).filter(function (c) { return vivo(c) && !esVerdad(c.validado); });
  if (cobrosNoVal.length) {
    add('medio', 'Validación', 'Validar ' + cobrosNoVal.length + ' cobro(s) con el estado de cuenta',
      'Hay ingresos registrados sin confirmar contra el banco.', hoy, 'Cobros', '', sumar(cobrosNoVal, 'monto'));
  }

  (D.Obras || []).filter(vivo).forEach(function (o) {
    var R = resumenObra(D, o, P);
    var terminada = o.estado === 'Entregada' || o.estado === 'Liquidada';
    var garPend = Math.max(R.garantia_retenida, R.facturado ? 0 : R.garantia_estimada - R.garantia_devuelta);
    if (terminada && garPend > 0) {
      if (!o.garantia_fecha_cobro) {
        add('alto', 'Cobro de garantía', 'Definir fecha de cobro de garantía – ' + o.nombre,
          'La obra está ' + o.estado.toLowerCase() + ' y la garantía sigue retenida. Fijar la fecha y cobrarla para evitar malentendidos con el cliente.',
          hoy, o.id, o.id, garPend);
      } else {
        var d = diasEntre(hoy, o.garantia_fecha_cobro);
        if (d <= 15) {
          add(d < 0 ? 'alto' : 'medio', 'Cobro de garantía', (d < 0 ? 'Garantía vencida – ' : 'Cobrar garantía – ') + o.nombre,
            d < 0 ? 'Se pasó la fecha hace ' + (-d) + ' días.' : 'Faltan ' + d + ' días.', o.garantia_fecha_cobro, o.id, o.id, garPend);
        }
      }
    }
    var pct = num(P.presupuesto_alerta_pct || 90) / 100;
    if (R.presupuesto && R.avance_presupuesto >= pct && o.estado !== 'Liquidada') {
      add(R.avance_presupuesto >= 1 ? 'alto' : 'medio', 'Presupuesto',
        (R.avance_presupuesto >= 1 ? 'Presupuesto superado – ' : 'Presupuesto al ' + Math.round(R.avance_presupuesto * 100) + ' % – ') + o.nombre,
        'Costo ' + fmtS(R.costo) + ' de ' + fmtS(R.presupuesto) + ' (' + Math.round(R.avance_presupuesto * 100) + ' %).', hoy, o.id, o.id, R.costo - R.presupuesto);
    }
  });

  var rendido = {};
  (D.Gastos || []).filter(vivo).forEach(function (g) { if (g.caja_chica_id) rendido[g.caja_chica_id] = (rendido[g.caja_chica_id] || 0) + num(g.monto); });
  (D.CajaChica || []).filter(vivo).forEach(function (c) {
    if (c.estado === 'Rendida') return;
    var saldo = num(c.monto_entregado) - (rendido[c.id] || 0);
    var lim = c.fecha_limite || sumarPeriodo(c.fecha_entrega, 'No', 0);
    var d = c.fecha_limite ? diasEntre(hoy, c.fecha_limite) : diasEntre(c.fecha_entrega, hoy) * -1 + num(P.dias_rendicion_caja_chica || 7);
    if (saldo > 0 && d <= 1) {
      add(d < 0 ? 'alto' : 'medio', 'Rendición de caja chica', 'Rendir caja chica de ' + c.responsable,
        'Saldo sin sustentar: ' + fmtS(saldo), lim, c.id, c.obra_id, saldo);
    }
  });

  (D.Impuestos || []).filter(vivo).forEach(function (t) {
    if (t.estado !== 'Pendiente' || !t.fecha_vencimiento) return;
    var d = diasEntre(hoy, t.fecha_vencimiento);
    if (d <= 5) add(d < 0 ? 'alto' : 'medio', 'Impuesto', t.tributo + ' – periodo ' + t.periodo,
      d < 0 ? 'Vencido hace ' + (-d) + ' días (genera intereses y multas).' : 'Vence en ' + d + ' días.', t.fecha_vencimiento, t.id, '', num(t.monto));
  });

  (D.Leads || []).filter(vivo).forEach(function (l) {
    if (!l.proximo_contacto || l.etapa === 'Ganado' || l.etapa === 'Perdido') return;
    if (diasEntre(hoy, l.proximo_contacto) <= 0) add('bajo', 'Seguimiento de lead', 'Contactar a ' + l.nombre,
      (l.empresa ? l.empresa + ' · ' : '') + 'Etapa: ' + l.etapa, l.proximo_contacto, l.id, '', num(l.monto_estimado));
  });

  (D.Trabajadores || []).filter(vivo).forEach(function (t) {
    if (esVerdad(t.activo) && t.obra_id && !esVerdad(t.sctr) && t.modalidad !== 'Recibo por honorarios') {
      add('medio', 'SCTR', 'Trabajador sin SCTR: ' + t.nombre, 'El SCTR es obligatorio para trabajadores de construcción.', hoy, t.id, t.obra_id, 0);
    }
  });

  (D.Alertas || []).filter(vivo).forEach(function (a) {
    if (a.estado !== 'Activa') return;
    var f = proximaFecha(a, hoy);
    if (!f) return;
    var d = diasEntre(hoy, f);
    if (d <= num(a.anticipacion_dias)) {
      out.push({ nivel: d < 0 ? 'alto' : (d === 0 ? 'medio' : 'bajo'), tipo: a.tipo, titulo: a.titulo,
        detalle: (d < 0 ? 'Vencida hace ' + (-d) + ' días. ' : d === 0 ? 'Es hoy. ' : 'En ' + d + ' días. ') + (a.notas || ''),
        fecha: f, ref: a.id, obra_id: a.obra_id || '', obra: nombreObra[a.obra_id] || '', monto: num(a.monto),
        auto: false, whatsapp: esVerdad(a.whatsapp) });
    }
  });

  var peso = { alto: 0, medio: 1, bajo: 2 };
  out.sort(function (x, y) { return peso[x.nivel] - peso[y.nivel] || String(x.fecha).localeCompare(String(y.fecha)); });
  return out;
}

var REGLAS = {
  PERMISOS: PERMISOS, puede: puede, num: num, fmtS: fmtS, r2: r2, esVerdad: esVerdad, vivo: vivo, paramMap: paramMap,
  tasaDetraccionSugerida: tasaDetraccionSugerida, calcFactura: calcFactura, calcPlanilla: calcPlanilla,
  aplicarCalculos: aplicarCalculos, diasEntre: diasEntre, sumar: sumar, porObra: porObra, estadoFactura: estadoFactura,
  facturaValida: facturaValida, resumenObra: resumenObra, proximaFecha: proximaFecha, sumarPeriodo: sumarPeriodo,
  generarAlertas: generarAlertas
};

/* En el navegador, expone las reglas como globales para ia_herramientas.js (en Apps Script ya lo son). */
if (typeof window !== 'undefined') Object.assign(window, REGLAS);

export default REGLAS;
