import './reglas.js';

/*
 * Herramientas del asistente de IA de H2A.
 * Se usan en el backend (Apps Script, con Claude) y en el modo local (vista previa sin IA).
 * Igual que reglas.js: JavaScript simple, sin import; se copia a Generado.gs con tools/build_gs.py.
 * Depende de las funciones de reglas.js (num, r2, vivo, resumenObra, estadoFactura, generarAlertas, calcFactura…).
 */

var IA_STOP = ('a al algo ante antes como con contra cual cuales cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta este esto estos fue ha hay la las le les lo los mas me mi muy no nos o para pero por que se si sin sobre su sus te tiene tu un una uno unos y ya cuanto cuanta cuantos cuantas debo puedo hace hacer tengo').split(' ');

function iaNormalizar(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%.\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function iaTokens(t) {
  return iaNormalizar(t).split(' ').filter(function (w) { return w.length > 1 && IA_STOP.indexOf(w) < 0; })
    .map(function (w) { return w.replace(/\.$/, '').replace(/(es|s)$/, ''); });
}

/* Divide un texto en fragmentos de ~tam caracteres respetando párrafos. */
function iaFragmentar(texto, tam) {
  tam = tam || 1200;
  var partes = String(texto || '').split(/\n\s*\n/);
  var out = [], actual = '';
  partes.forEach(function (p) {
    p = p.trim();
    if (!p) return;
    if ((actual + '\n\n' + p).length > tam && actual) { out.push(actual); actual = ''; }
    if (p.length > tam) {
      for (var i = 0; i < p.length; i += tam - 150) out.push(p.slice(i, i + tam));
    } else actual = actual ? actual + '\n\n' + p : p;
  });
  if (actual) out.push(actual);
  return out;
}

/* Búsqueda BM25 sobre fragmentos {doc_id, titulo, url, fecha, categoria, texto}. */
function iaBuscar(fragmentos, consulta, categoria, k) {
  k = k || 6;
  var q = iaTokens(consulta);
  if (!q.length) return [];
  var docs = fragmentos.filter(function (f) { return !categoria || f.categoria === categoria; });
  var N = docs.length || 1, df = {}, toks = [], largo = 0;
  docs.forEach(function (f, i) {
    var t = iaTokens(f.titulo + ' ' + f.texto);
    toks[i] = t; largo += t.length;
    var vistos = {};
    t.forEach(function (w) { if (!vistos[w]) { vistos[w] = 1; df[w] = (df[w] || 0) + 1; } });
  });
  var prom = largo / N, k1 = 1.4, b = 0.75;
  var res = docs.map(function (f, i) {
    var tf = {};
    toks[i].forEach(function (w) { tf[w] = (tf[w] || 0) + 1; });
    var s = 0;
    q.forEach(function (w) {
      if (!tf[w]) return;
      var idf = Math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5));
      s += idf * (tf[w] * (k1 + 1)) / (tf[w] + k1 * (1 - b + b * toks[i].length / prom));
    });
    if (iaNormalizar(f.titulo).indexOf(iaNormalizar(consulta)) >= 0) s += 2;
    return { f: f, s: s };
  }).filter(function (x) { return x.s > 0; }).sort(function (a, b2) { return b2.s - a.s; });
  return res.slice(0, k).map(function (x) {
    return { doc_id: x.f.doc_id, titulo: x.f.titulo, categoria: x.f.categoria, url: x.f.url, fecha: x.f.fecha, texto: x.f.texto, relevancia: Math.round(x.s * 100) / 100 };
  });
}

/* Definición de herramientas para la API de Claude (formato JSON Schema estricto). */
var IA_MODULOS = ['Facturas', 'Cobros', 'Gastos', 'Planilla', 'Financiamiento', 'Impuestos', 'Clientes', 'Leads', 'CajaChica', 'Adicionales', 'Trabajadores', 'Obras', 'Presupuesto'];

function iaDefinicionHerramientas() {
  function obj(props, req) { return { type: 'object', properties: props, required: req, additionalProperties: false }; }
  return [
    { name: 'resumen_empresa', strict: true,
      description: 'Panorama financiero actual de H2A: totales cobrados y gastados por año, por cobrar, garantías retenidas, detracciones por verificar, resumen de cada obra (valor, costo, margen, avance de presupuesto) y avisos activos. Úsala primero para preguntas generales del negocio.',
      input_schema: obj({}, []) },
    { name: 'consultar_obra', strict: true,
      description: 'Detalle de una obra: contrato, adicionales, facturas con su estado de cobro, presupuesto vs real por partida, garantía y margen. Acepta el ID (OBR-0001) o parte del nombre.',
      input_schema: obj({ obra: { type: 'string', description: 'ID o nombre de la obra' } }, ['obra']) },
    { name: 'buscar_registros', strict: true,
      description: 'Lista registros de un módulo con filtros opcionales. Devuelve hasta "limite" filas (las más recientes primero) y el total del monto filtrado.',
      input_schema: obj({
        modulo: { type: 'string', enum: IA_MODULOS },
        texto: { type: ['string', 'null'], description: 'Texto a buscar en descripción, proveedor, nombre, etc.' },
        obra: { type: ['string', 'null'], description: 'ID o nombre de obra' },
        desde: { type: ['string', 'null'], description: 'Fecha inicial AAAA-MM-DD' },
        hasta: { type: ['string', 'null'], description: 'Fecha final AAAA-MM-DD' },
        limite: { type: ['integer', 'null'], description: 'Máximo de filas (por defecto 25, máximo 100)' }
      }, ['modulo', 'texto', 'obra', 'desde', 'hasta', 'limite']) },
    { name: 'agregar_datos', strict: true,
      description: 'Suma montos de un módulo agrupados por una dimensión (mes, categoría, obra, proveedor, tipo o comprobante). Ideal para rankings, tendencias y gráficos.',
      input_schema: obj({
        modulo: { type: 'string', enum: ['Gastos', 'Cobros', 'Facturas', 'Planilla', 'Impuestos'] },
        agrupar_por: { type: 'string', enum: ['mes', 'categoria', 'obra', 'proveedor', 'tipo', 'tipo_comprobante', 'trabajador'] },
        obra: { type: ['string', 'null'] },
        desde: { type: ['string', 'null'] },
        hasta: { type: ['string', 'null'] }
      }, ['modulo', 'agrupar_por', 'obra', 'desde', 'hasta']) },
    { name: 'buscar_documentos', strict: true,
      description: 'Busca en la biblioteca legal y documental de H2A (normas tributarias, laborales, de construcción, contratos y documentos subidos por la empresa). Devuelve fragmentos con su ID de documento, título, fuente y fecha de verificación. Úsala para cualquier pregunta legal, tributaria o laboral, y cita los documentos.',
      input_schema: obj({
        consulta: { type: 'string', description: 'Palabras clave de la búsqueda' },
        categoria: { type: ['string', 'null'], description: 'Opcional: Tributario, Laboral, Construcción, Contratos, Interno o Novedad. Usa null para buscar en todo.' }
      }, ['consulta', 'categoria']) },
    { name: 'calcular_factura', strict: true,
      description: 'Calcula el desglose de una factura con IGV incluido: base, IGV, detracción, garantía retenida y neto que llega a la cuenta, con los parámetros vigentes de la empresa.',
      input_schema: obj({
        total: { type: 'number', description: 'Total de la factura con IGV' },
        tasa_detraccion: { type: 'number', description: 'Porcentaje de detracción (4 construcción, 12 servicios)' },
        tasa_garantia: { type: 'number', description: 'Porcentaje de garantía retenida' }
      }, ['total', 'tasa_detraccion', 'tasa_garantia']) }
  ];
}

function iaBuscarObra(D, q) {
  if (!q) return null;
  var obras = (D.Obras || []).filter(vivo);
  var exacta = obras.filter(function (o) { return String(o.id).toLowerCase() === String(q).toLowerCase(); })[0];
  if (exacta) return exacta;
  var cli = {};
  (D.Clientes || []).forEach(function (c) { cli[c.id] = c.razon_social; });
  var qt = iaTokens(q), mejor = null, max = 0;
  obras.forEach(function (o) {
    var heno = iaNormalizar([o.nombre, o.ubicacion, cli[o.cliente_id], o.departamento].join(' '));
    var pts = qt.filter(function (w) { return heno.indexOf(w) >= 0; }).length + (iaNormalizar(o.nombre).indexOf(iaNormalizar(q)) >= 0 ? 3 : 0);
    if (pts > max) { max = pts; mejor = o; }
  });
  return mejor;
}

function iaFechaDe(r) { return String(r.fecha || r.fecha_emision || r.fecha_pago || r.fecha_entrega || r.fecha_vencimiento || r.fecha_aprobacion || r.creado_en || '').slice(0, 10); }
function iaMontoDe(r) {
  if (r.monto !== undefined && r.monto !== '') return num(r.monto);
  if (r.total !== undefined && r.total !== '') return num(r.total);
  if (r.monto_bruto !== undefined) return num(r.monto_bruto);
  if (r.monto_entregado !== undefined) return num(r.monto_entregado);
  if (r.monto_contrato !== undefined) return num(r.monto_contrato);
  return 0;
}

var IA_CAMPOS_OCULTOS = ['creado_por', 'creado_en', 'actualizado_por', 'actualizado_en', 'anulado', 'motivo_anulacion', 'archivo_url'];

function iaLimpiar(r) {
  var o = {};
  for (var k in r) if (IA_CAMPOS_OCULTOS.indexOf(k) < 0 && r[k] !== '' && r[k] !== null && r[k] !== undefined) o[k] = r[k];
  return o;
}

/* Ejecuta una herramienta. ctx = { D, P, fragmentos, hoy, finanzas } */
function iaEjecutar(nombre, args, ctx) {
  var D = ctx.D, P = ctx.P;
  args = args || {};
  var nomObra = {};
  (D.Obras || []).forEach(function (o) { nomObra[o.id] = o.nombre; });

  if (nombre === 'resumen_empresa') {
    var obras = (D.Obras || []).filter(vivo).map(function (o) {
      var r = resumenObra(D, o, P);
      return { id: o.id, nombre: o.nombre, cliente_id: o.cliente_id, estado: o.estado, valor_con_igv: r.valor_total, valor_sin_igv: r.valor_sin_igv,
        facturado_validado: r.facturado, facturas_por_validar: r.facturas_por_validar, cobrado: r.cobrado, por_cobrar: r.por_cobrar,
        detraccion_por_verificar: r.detraccion_pendiente, garantia_pendiente: r.facturado ? r.garantia_retenida : r2(Math.max(0, r.garantia_estimada - r.garantia_devuelta)),
        costo: r.costo, presupuesto: r.presupuesto, avance_presupuesto_pct: Math.round(r.avance_presupuesto * 1000) / 10, margen: r.margen, margen_pct: Math.round(r.margen_pct * 1000) / 10 };
    });
    var porAnio = {};
    function acum(fecha, campo, v) { var a = String(fecha || '').slice(0, 4); if (!a) return; porAnio[a] = porAnio[a] || { cobrado: 0, gastos: 0, planilla: 0 }; porAnio[a][campo] += num(v); }
    (D.Cobros || []).filter(vivo).forEach(function (c) { acum(c.fecha, 'cobrado', c.monto); });
    (D.Gastos || []).filter(vivo).forEach(function (g) { acum(g.fecha, 'gastos', g.monto); });
    (D.Planilla || []).filter(vivo).forEach(function (p) { acum(p.fecha_pago, 'planilla', p.monto_bruto); });
    for (var a in porAnio) for (var c2 in porAnio[a]) porAnio[a][c2] = r2(porAnio[a][c2]);
    var alertas = generarAlertas(D, P, ctx.hoy).slice(0, 15).map(function (x) { return { nivel: x.nivel, tipo: x.tipo, titulo: x.titulo, detalle: x.detalle, monto: x.monto, fecha: x.fecha }; });
    var out = { fecha_hoy: ctx.hoy, empresa: P.razon_social, ruc: P.ruc_empresa, regimen_tributario: P.regimen_tributario, obras: obras, por_anio: porAnio, avisos: alertas,
      pendientes_por_confirmar: (D.Pendientes || []).filter(function (p) { return vivo(p) && p.estado !== 'Resuelto'; }).map(function (p) { return p.tema; }) };
    if (!ctx.finanzas) { out.obras = out.obras.map(function (o) { return { id: o.id, nombre: o.nombre, estado: o.estado }; }); delete out.por_anio; }
    return out;
  }

  if (nombre === 'consultar_obra') {
    var o = iaBuscarObra(D, args.obra);
    if (!o) return { error: 'No encontré la obra "' + args.obra + '". Obras disponibles: ' + (D.Obras || []).filter(vivo).map(function (x) { return x.id + ' ' + x.nombre; }).join('; ') };
    var R = resumenObra(D, o, P);
    delete R.obra;
    var facturas = porObra(D.Facturas, o.id).map(function (f) {
      var e = estadoFactura(f, D.Cobros);
      return { id: f.id, serie_numero: f.serie_numero, fecha_emision: f.fecha_emision, concepto: f.concepto, total: f.total, detraccion: f.monto_detraccion,
        garantia: f.monto_garantia, neto_esperado: f.neto_esperado, estado: f.estado, neto_pendiente: e.neto_pendiente, detraccion_pendiente: e.detraccion_pendiente, garantia_pendiente: e.garantia_pendiente };
    });
    var real = {};
    porObra(D.Gastos, o.id).forEach(function (g) { real[g.categoria] = (real[g.categoria] || 0) + num(g.monto); });
    var pres = {};
    porObra(D.Presupuesto, o.id).forEach(function (p) { pres[p.partida] = (pres[p.partida] || 0) + num(p.monto); });
    var partidas = Object.keys(Object.assign({}, real, pres)).map(function (k) { return { partida: k, presupuesto: r2(pres[k] || 0), gastado: r2(real[k] || 0), diferencia: r2((pres[k] || 0) - (real[k] || 0)) }; })
      .sort(function (x, y) { return y.gastado - x.gastado; });
    var res = { obra: iaLimpiar(o), resumen: R, facturas: facturas, adicionales: porObra(D.Adicionales, o.id).map(iaLimpiar), partidas: partidas };
    if (!ctx.finanzas) return { obra: { id: o.id, nombre: o.nombre, estado: o.estado, ubicacion: o.ubicacion }, partidas: partidas.map(function (p) { return { partida: p.partida, gastado: p.gastado }; }) };
    return res;
  }

  if (nombre === 'buscar_registros' || nombre === 'agregar_datos') {
    var mod = args.modulo;
    if (!D[mod]) return { error: 'No tienes acceso al módulo ' + mod + ' o no existe.' };
    var filas = D[mod].filter(vivo);
    var ob = args.obra ? iaBuscarObra(D, args.obra) : null;
    if (args.obra && !ob) return { error: 'Obra no encontrada: ' + args.obra };
    if (ob) filas = filas.filter(function (r) { return r.obra_id === ob.id || r.id === ob.id; });
    if (args.desde) filas = filas.filter(function (r) { return iaFechaDe(r) >= args.desde; });
    if (args.hasta) filas = filas.filter(function (r) { return iaFechaDe(r) && iaFechaDe(r) <= args.hasta; });
    if (args.texto) {
      var t = iaNormalizar(args.texto);
      filas = filas.filter(function (r) { return iaNormalizar(JSON.stringify(iaLimpiar(r))).indexOf(t) >= 0; });
    }
    if (nombre === 'buscar_registros') {
      var lim = Math.min(100, args.limite || 25);
      filas = filas.slice().sort(function (x, y) { return iaFechaDe(y).localeCompare(iaFechaDe(x)); });
      return { modulo: mod, coincidencias: filas.length, monto_total: r2(filas.reduce(function (s, r) { return s + iaMontoDe(r); }, 0)),
        filas: filas.slice(0, lim).map(function (r) { var x = iaLimpiar(r); if (x.obra_id) x.obra = nomObra[x.obra_id]; return x; }) };
    }
    var g = {}, cnt = {};
    filas.forEach(function (r) {
      var k;
      switch (args.agrupar_por) {
        case 'mes': k = iaFechaDe(r).slice(0, 7); break;
        case 'obra': k = nomObra[r.obra_id] || (r.ambito === 'Operativo' ? 'Gastos operativos' : 'Sin obra'); break;
        case 'trabajador': k = r.trabajador_id ? (((D.Trabajadores || []).filter(function (x) { return x.id === r.trabajador_id; })[0] || {}).nombre || r.trabajador_id) : 'Sin trabajador'; break;
        default: k = r[args.agrupar_por] || 'Sin dato';
      }
      g[k] = (g[k] || 0) + iaMontoDe(r); cnt[k] = (cnt[k] || 0) + 1;
    });
    var grupos = Object.keys(g).map(function (k) { return { grupo: k, monto: r2(g[k]), registros: cnt[k] }; });
    grupos.sort(function (x, y) { return args.agrupar_por === 'mes' ? x.grupo.localeCompare(y.grupo) : y.monto - x.monto; });
    return { modulo: mod, agrupado_por: args.agrupar_por, total: r2(grupos.reduce(function (s, x) { return s + x.monto; }, 0)), grupos: grupos.slice(0, 40) };
  }

  if (nombre === 'buscar_documentos') {
    var r3 = iaBuscar(ctx.fragmentos || [], args.consulta, args.categoria || null, 6);
    return { resultados: r3.length ? r3 : [], nota: r3.length ? 'Cita cada dato con [D:ID] usando el doc_id.' : 'Sin resultados en la biblioteca. Dilo con claridad y sugiere agregar el documento.' };
  }

  if (nombre === 'calcular_factura') {
    var c = calcFactura({ total: args.total, tasa_detraccion: args.tasa_detraccion, tasa_garantia: args.tasa_garantia }, P);
    c.total = r2(args.total);
    c.base_garantia = P.garantia_base || 'total';
    return c;
  }
  return { error: 'Herramienta desconocida: ' + nombre };
}

var IA = {
  normalizar: iaNormalizar, fragmentar: iaFragmentar, buscar: iaBuscar, definicion: iaDefinicionHerramientas,
  ejecutar: iaEjecutar, buscarObra: iaBuscarObra
};

export default IA;
