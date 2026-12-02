// RUWAY Retail · Código generado. No edites aquí: edita engine/engine.js y apps-script/main.js.

/**
 * RUWAY Retail · Motor de datos (generador + ETL)
 * ------------------------------------------------------------------
 * Un solo archivo JavaScript compatible con Google Apps Script (V8) y Node.
 *  - generate(): simula 2025-01-01 → 2026-12-31 de "RUWAY Store – Technology Demo" (empresa ficticia).
 *  - buildPayload(): resume las tablas en el paquete que consume el centro de control.
 * Determinístico: misma semilla → mismos datos en la hoja de Google y en la demo offline.
 * Sin módulos, sin encadenamiento opcional (?.) para máxima compatibilidad con Apps Script.
 */
var RUWAY_RETAIL = (function () {
  'use strict';

  var VERSION = '1.0.0';
  var START = Date.UTC(2025, 0, 1);
  var END = Date.UTC(2026, 11, 31);
  var DAY = 86400000;
  var IGV = 0.18;

  // ------------------------------------------------------------------ utilidades
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function r2(x) { return Math.round(x * 100) / 100; }
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function iso(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1, 2) + '-' + pad(d.getUTCDate(), 2); }
  function ym(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1, 2); }
  function between(t, a, b) { return t >= Date.UTC.apply(null, a) && t <= Date.UTC.apply(null, b); }

  function Rand(seed) {
    var u = mulberry32(seed);
    var R = {
      u: u,
      int: function (a, b) { return a + Math.floor(u() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(u() * arr.length)]; },
      chance: function (p) { return u() < p; },
      normal: function (m, s) { var x = 0; for (var i = 0; i < 6; i++) x += u(); return m + (x - 3) * s * 1.414; },
      poisson: function (l) {
        if (l <= 0) return 0;
        if (l > 40) return Math.max(0, Math.round(R.normal(l, Math.sqrt(l))));
        var L = Math.exp(-l), k = 0, p = 1;
        do { k++; p *= u(); } while (p > L);
        return k - 1;
      },
      binom: function (n, p) {
        if (n <= 0) return 0;
        if (n > 60) return Math.max(0, Math.min(n, Math.round(R.normal(n * p, Math.sqrt(n * p * (1 - p))))));
        var k = 0; for (var i = 0; i < n; i++) if (u() < p) k++; return k;
      },
      weighted: function (items, weights) {
        var s = 0, i; for (i = 0; i < weights.length; i++) s += weights[i];
        var x = u() * s; for (i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) return items[i]; }
        return items[items.length - 1];
      }
    };
    return R;
  }

  // ------------------------------------------------------------------ catálogos
  var EMPRESA = {
    nombre: 'RUWAY Store – Technology Demo',
    rubro: 'Retail · Tecnología y línea blanca',
    moneda: 'PEN (S/)',
    pais: 'Perú',
    corte: '2026-12-31',
    nota: 'Empresa y datos 100% ficticios generados por RUWAY para demostración.'
  };

  // tiendas (T00 = centro de distribución que atiende los canales online)
  var TIENDAS = [
    ['T00', 'CD Lurín (canales online)', 'Centro de distribución', 'Lurín', 'Lima', 'Lima', 'Lima', -12.2740, -76.8700, '2019-03-01', 4200, 0],
    ['T01', 'RUWAY Miraflores', 'Tienda', 'Miraflores', 'Lima', 'Lima', 'Lima', -12.1211, -77.0297, '2019-06-15', 520, 440000],
    ['T02', 'RUWAY San Isidro', 'Tienda', 'San Isidro', 'Lima', 'Lima', 'Lima', -12.0977, -77.0365, '2020-02-01', 480, 400000],
    ['T03', 'RUWAY Surco', 'Tienda', 'Santiago de Surco', 'Lima', 'Lima', 'Lima', -12.0860, -76.9760, '2020-11-20', 610, 460000],
    ['T04', 'RUWAY Los Olivos', 'Tienda', 'Los Olivos', 'Lima', 'Lima', 'Lima', -11.9900, -77.0700, '2021-05-10', 560, 360000],
    ['T05', 'RUWAY San Miguel', 'Tienda', 'San Miguel', 'Lima', 'Lima', 'Lima', -12.0770, -77.0890, '2022-03-04', 450, 340000],
    ['T06', 'RUWAY Arequipa', 'Tienda', 'Cayma', 'Arequipa', 'Arequipa', 'Sur', -16.3989, -71.5350, '2022-09-01', 500, 330000],
    ['T07', 'RUWAY Trujillo', 'Tienda', 'Trujillo', 'Trujillo', 'La Libertad', 'Norte', -8.1116, -79.0288, '2023-04-15', 470, 300000],
    ['T08', 'RUWAY Piura', 'Tienda', 'Piura', 'Piura', 'Piura', 'Norte', -5.1945, -80.6328, '2024-02-20', 420, 600000]
  ];
  var T_HEAD = ['tienda_id', 'nombre', 'tipo', 'distrito', 'provincia', 'departamento', 'region', 'lat', 'lon', 'apertura', 'area_m2', 'meta_mensual_s'];

  // productos: sku, nombre, línea, marca, precio (con IGV), margen bruto, instalación, garantía, peso logístico, es_servicio
  var PRODUCTOS = [
    ['P01', 'Refrigeradora No Frost 400 L', 'Línea blanca', 'Multimarca', 2599, 0.22, 0, 1, 'pesado', 0],
    ['P02', 'Refrigeradora Side by Side 600 L', 'Línea blanca', 'Multimarca', 4899, 0.21, 0, 1, 'pesado', 0],
    ['P03', 'Lavadora carga frontal 12 kg', 'Línea blanca', 'Multimarca', 2199, 0.22, 1, 1, 'pesado', 0],
    ['P04', 'Cocina a gas 5 hornillas', 'Línea blanca', 'Multimarca', 1299, 0.24, 1, 1, 'pesado', 0],
    ['P05', 'Microondas 30 L', 'Línea blanca', 'Multimarca', 449, 0.26, 0, 1, 'medio', 0],
    ['P06', 'Televisor LED 55" 4K', 'TV y audio', 'Multimarca', 1899, 0.18, 0, 1, 'pesado', 0],
    ['P07', 'Televisor OLED 65"', 'TV y audio', 'Multimarca', 5499, 0.17, 0, 1, 'pesado', 0],
    ['P08', 'Barra de sonido 3.1', 'TV y audio', 'Multimarca', 899, 0.28, 0, 1, 'medio', 0],
    ['P09', 'iPhone 16 128 GB', 'Telefonía y wearables', 'Apple', 4299, 0.11, 0, 1, 'liviano', 0],
    ['P10', 'iPhone 16 Pro 256 GB', 'Telefonía y wearables', 'Apple', 5999, 0.10, 0, 1, 'liviano', 0],
    ['P11', 'Smartphone Android 256 GB', 'Telefonía y wearables', 'Multimarca', 1299, 0.16, 0, 1, 'liviano', 0],
    ['P12', 'AirPods Pro (2.ª generación)', 'Telefonía y wearables', 'Apple', 1099, 0.18, 0, 1, 'liviano', 0],
    ['P13', 'Apple Watch SE', 'Telefonía y wearables', 'Apple', 1399, 0.16, 0, 1, 'liviano', 0],
    ['P14', 'iPad 10.9" 128 GB', 'Cómputo', 'Apple', 1999, 0.13, 0, 1, 'liviano', 0],
    ['P15', 'Laptop 14" 16 GB / 512 GB', 'Cómputo', 'Multimarca', 3299, 0.14, 0, 1, 'medio', 0],
    ['P16', 'Cargador USB-C 20 W', 'Accesorios y servicios', 'Multimarca', 99, 0.55, 0, 0, 'liviano', 0],
    ['P17', 'Funda MagSafe', 'Accesorios y servicios', 'Multimarca', 199, 0.60, 0, 0, 'liviano', 0],
    ['P18', 'Power bank 10,000 mAh', 'Accesorios y servicios', 'Multimarca', 149, 0.50, 0, 0, 'liviano', 0],
    ['P19', 'Instalación de línea blanca', 'Accesorios y servicios', 'RUWAY Servicios', 129, 0.55, 0, 0, 'servicio', 1],
    ['P20', 'Garantía extendida 2 años', 'Accesorios y servicios', 'RUWAY Servicios', 0, 0.70, 0, 0, 'servicio', 1]
  ];
  var P_HEAD = ['sku', 'producto', 'linea', 'marca', 'precio_lista_s', 'costo_unit_s', 'requiere_instalacion', 'admite_garantia', 'tipo_logistico', 'es_servicio'];
  var LINEAS = ['Línea blanca', 'TV y audio', 'Telefonía y wearables', 'Cómputo', 'Accesorios y servicios'];

  var CANALES = [
    // id, nombre, tipo, comisión 2025, comisión desde jul-2026, costo operativo por pedido
    ['C1', 'Tienda física', 'Presencial', 0, 0, 0],
    ['C2', 'Página web', 'Digital', 0.032, 0.032, 4],
    ['C3', 'Call center', 'Asistido remoto', 0, 0, 18],
    ['C4', 'WhatsApp', 'Asistido remoto', 0, 0, 6],
    ['C5', 'Marketplace', 'Digital de terceros', 0.12, 0.16, 2]
  ];
  var C_HEAD = ['canal_id', 'canal', 'tipo', 'comision_2025', 'comision_desde_jul2026', 'costo_operativo_pedido_s'];

  var PROVEEDORES = [
    ['PR1', 'Andes Tech Distribución S.A.C.', 'Telefonía, wearables y cómputo Apple', 10, 30],
    ['PR2', 'Línea Hogar Perú S.A.', 'Línea blanca', 12, 45],
    ['PR3', 'Pantallas del Pacífico S.A.C.', 'TV y audio', 14, 45],
    ['PR4', 'Global Devices Perú S.A.C.', 'Android y cómputo', 9, 30],
    ['PR5', 'Accesorios Lima E.I.R.L.', 'Accesorios', 5, 15],
    ['PR6', 'ServiHogar Instalaciones S.A.C.', 'Servicios de instalación', 0, 15]
  ];
  var PR_HEAD = ['proveedor_id', 'proveedor', 'categoria', 'lead_time_dias', 'plazo_pago_dias'];
  var SKU_PROV = { P01: 'PR2', P02: 'PR2', P03: 'PR2', P04: 'PR2', P05: 'PR2', P06: 'PR3', P07: 'PR3', P08: 'PR3', P09: 'PR1', P10: 'PR1', P11: 'PR4', P12: 'PR1', P13: 'PR1', P14: 'PR1', P15: 'PR4', P16: 'PR5', P17: 'PR5', P18: 'PR5', P19: 'PR6', P20: 'PR6' };

  var DEPARTAMENTOS = [
    ['Lima', 0.50], ['Callao', 0.04], ['Arequipa', 0.07], ['La Libertad', 0.06], ['Piura', 0.05], ['Lambayeque', 0.045],
    ['Cusco', 0.04], ['Junín', 0.035], ['Ica', 0.03], ['Áncash', 0.025], ['Cajamarca', 0.02], ['Puno', 0.015],
    ['Tacna', 0.015], ['San Martín', 0.015], ['Loreto', 0.01], ['Ucayali', 0.01], ['Huánuco', 0.01], ['Ayacucho', 0.01],
    ['Moquegua', 0.006], ['Tumbes', 0.006], ['Amazonas', 0.005], ['Huancavelica', 0.004], ['Apurímac', 0.005], ['Pasco', 0.004], ['Madre de Dios', 0.004]
  ];

  // campañas comerciales
  var EVENTOS = [
    // id, nombre, inicio, fin, tipo, multiplicador online, multiplicador tienda, descuento extra
    ['E01', 'Regreso a clases 2025', '2025-02-24', '2025-03-23', 'Campaña', 1.15, 1.10, 0.05],
    ['E02', 'CyberWow abril 2025', '2025-04-07', '2025-04-10', 'Cyber', 2.3, 1.25, 0.12],
    ['E03', 'Día de la Madre 2025', '2025-04-28', '2025-05-11', 'Campaña', 1.25, 1.25, 0.06],
    ['E04', 'Día del Padre 2025', '2025-06-02', '2025-06-15', 'Campaña', 1.2, 1.2, 0.06],
    ['E05', 'CyberWow julio 2025', '2025-07-14', '2025-07-17', 'Cyber', 2.4, 1.3, 0.13],
    ['E06', 'Fiestas Patrias 2025', '2025-07-18', '2025-07-29', 'Campaña', 1.2, 1.25, 0.05],
    ['E07', 'CyberWow noviembre 2025', '2025-11-03', '2025-11-06', 'Cyber', 2.4, 1.3, 0.13],
    ['E08', 'Black Friday 2025', '2025-11-28', '2025-12-01', 'Cyber', 2.6, 1.6, 0.15],
    ['E09', 'Navidad 2025', '2025-12-10', '2025-12-24', 'Campaña', 1.3, 1.45, 0.05],
    ['E10', 'Regreso a clases 2026', '2026-02-23', '2026-03-22', 'Campaña', 1.15, 1.10, 0.05],
    ['E11', 'CyberWow abril 2026', '2026-04-06', '2026-04-09', 'Cyber', 2.4, 1.25, 0.12],
    ['E12', 'Día de la Madre 2026', '2026-04-27', '2026-05-10', 'Campaña', 1.25, 1.25, 0.06],
    ['E13', 'Mundial de fútbol 2026: televisores', '2026-05-15', '2026-07-05', 'Campaña', 1.15, 1.15, 0.07],
    ['E14', 'Día del Padre 2026', '2026-06-01', '2026-06-21', 'Campaña', 1.2, 1.2, 0.06],
    ['E15', 'CyberWow julio 2026', '2026-07-13', '2026-07-16', 'Cyber', 2.5, 1.3, 0.13],
    ['E16', 'Fiestas Patrias 2026', '2026-07-17', '2026-07-29', 'Campaña', 1.2, 1.25, 0.05],
    ['E17', 'CyberWow noviembre 2026', '2026-11-02', '2026-11-05', 'Cyber', 2.5, 1.3, 0.13],
    ['E18', 'Black Friday 2026', '2026-11-27', '2026-11-30', 'Cyber', 2.7, 1.6, 0.15],
    ['E19', 'Navidad 2026', '2026-12-10', '2026-12-24', 'Campaña', 1.35, 1.5, 0.05]
  ];
  var E_HEAD = ['promo_id', 'campana', 'inicio', 'fin', 'tipo', 'mult_online', 'mult_tienda', 'descuento_extra'];

  var NOMBRES = ['Lucía', 'Mateo', 'Valeria', 'Santiago', 'Camila', 'Diego', 'Sofía', 'Sebastián', 'Daniela', 'Gabriel', 'Mariana', 'Adrián', 'Fernanda', 'Rodrigo',
    'Alejandra', 'Joaquín', 'Ximena', 'Andrés', 'Paula', 'Nicolás', 'Carla', 'Renato', 'Andrea', 'Bruno', 'Natalia', 'Gonzalo', 'Rosa', 'Jorge', 'Milagros', 'Luis',
    'Patricia', 'Carlos', 'Karina', 'Miguel', 'Fiorella', 'Óscar', 'Claudia', 'Raúl', 'Gisela', 'Víctor', 'Elena', 'Hugo', 'Mónica', 'Walter', 'Silvia', 'César'];
  var APELLIDOS = ['Quispe', 'Flores', 'Huamán', 'Rojas', 'Mamani', 'Torres', 'Chávez', 'Ramírez', 'Vargas', 'Castillo', 'Mendoza', 'Salazar', 'Paredes', 'Gutiérrez',
    'Ccori', 'Apaza', 'Condori', 'Ríos', 'Medina', 'Cárdenas', 'Ponce', 'Saavedra', 'Inga', 'Tello', 'Alvarado', 'Ticona', 'Llanos', 'Puma', 'Yupanqui', 'Soto',
    'Vilca', 'Cueva', 'Navarro', 'Zapata', 'Córdova', 'Benites', 'Arias', 'Sánchez', 'Ramos', 'Ugarte'];
  var EMPRESAS_B2B = ['Corporación Andina de Servicios S.A.C.', 'Clínica Sol del Pacífico S.A.', 'Colegio Nuevo Horizonte S.A.C.', 'Inmobiliaria Altamar S.A.C.',
    'Estudio Contable Ríos & Asociados', 'Hotel Mirador del Valle S.A.C.', 'Constructora Pukara S.A.C.', 'Agroexportadora Valle Verde S.A.', 'Transportes Qhapaq S.A.C.',
    'Universidad Privada Inti (ficticia)', 'Minera Cordillera Blanca S.A.', 'Restaurantes Sabor Norteño S.A.C.', 'Farmacias Salud Total S.A.C.', 'Coworking Nodo Lima S.A.C.',
    'Courier Express Andino S.A.C.', 'Gimnasios Fuerza Viva S.A.C.', 'Textil Alpaca Fina S.A.', 'Óptica Visión Clara E.I.R.L.', 'Laboratorio BioAndes S.A.C.',
    'Consultora Datos y Procesos S.A.C.', 'Agencia Creativa Totora S.A.C.', 'Hospedajes Ruta Inca S.A.C.', 'Seguridad Integral Perú S.A.C.', 'Distribuidora Norte Chico S.A.C.',
    'Instituto Técnico Futuro (ficticio)', 'Clínica Veterinaria Patitas S.A.C.', 'Panificadora La Espiga S.A.C.', 'Estudio de Arquitectura Qosqo S.A.C.',
    'Centro Médico Familia Sana S.A.C.', 'Logística Pachacámac S.A.C.', 'Cafetería Grano de Oro E.I.R.L.', 'Imprenta Rápida Lima S.A.C.', 'Bodegas Valle de Ica S.A.',
    'Cooperativa Ahorro Futuro (ficticia)', 'Notaría Central (ficticia)', 'Colegio San Gabriel del Sur (ficticio)', 'Eventos Fiesta Andina S.A.C.',
    'Taller Automotriz Turbo S.A.C.', 'Pesquera Mar Azul S.A.', 'Clínica Dental Sonrisa (ficticia)'];

  // pesos de producto por canal (primer ítem del pedido)
  var MIX = {
    C1: [9, 3, 8, 7, 9, 11, 3, 4, 9, 5, 10, 6, 3, 4, 5, 3, 2, 2],
    C2: [6, 2, 6, 4, 7, 10, 3, 4, 12, 8, 9, 9, 4, 5, 7, 4, 3, 3],
    C3: [12, 4, 11, 10, 8, 12, 3, 3, 5, 2, 8, 3, 2, 2, 3, 1, 1, 1],
    C4: [4, 1, 4, 3, 5, 6, 2, 3, 12, 7, 12, 10, 4, 4, 4, 6, 5, 5],
    C5: [2, 1, 2, 2, 6, 6, 1, 5, 6, 3, 12, 10, 3, 3, 4, 10, 9, 10]
  };
  var MES_GENERAL = [0.85, 0.8, 0.95, 0.9, 1.05, 1.0, 1.12, 0.92, 0.95, 1.0, 1.2, 1.45];
  var DOW = [1.05, 0.9, 0.92, 0.95, 1.05, 1.25, 1.15]; // dom..sáb (UTC getUTCDay)

  // ------------------------------------------------------------------ definiciones de pestañas (para la hoja maestra)
  var TABS = [
    ['00_LEEME', 'Sistema', 'Guía de la hoja maestra y reglas de uso'],
    ['01_EMPRESA', 'Sistema', 'Datos de la empresa demo y fecha de corte'],
    ['02_DICCIONARIO', 'Sistema', 'Significado de cada pestaña y columna'],
    ['03_CONFIG', 'Sistema', 'Metas, umbrales de alertas y parámetros'],
    ['04_USUARIOS', 'Sistema', 'Administradores autorizados (sin contraseñas)'],
    ['05_CARGAS', 'Sistema', 'Datos enviados por el formulario, antes de validarse'],
    ['06_BITACORA', 'Sistema', 'Registro de procesos y cambios'],
    ['RET_00_RESUMEN', 'Resumen', 'Indicadores mensuales listos para el tablero'],
    ['RET_10_TIENDAS', 'Maestro', 'Tiendas y centro de distribución'],
    ['RET_11_PRODUCTOS', 'Maestro', 'Catálogo de 20 productos'],
    ['RET_12_CANALES', 'Maestro', 'Canales de venta y sus costos'],
    ['RET_13_VENDEDORES', 'Maestro', 'Equipo comercial'],
    ['RET_14_PROVEEDORES', 'Maestro', 'Proveedores y plazos'],
    ['RET_15_CLIENTES', 'Maestro', 'Clientes personas y empresas'],
    ['RET_16_CAMPANAS', 'Maestro', 'Campañas comerciales y promociones'],
    ['RET_20_PEDIDOS', 'Hechos', 'Cabecera de pedidos con comprobante y pago'],
    ['RET_21_DETALLE', 'Hechos', 'Productos de cada pedido y devoluciones'],
    ['RET_30_INVENTARIO', 'Hechos', 'Inventario mensual por ubicación y producto'],
    ['RET_40_COMPRAS', 'Hechos', 'Órdenes de compra y pagos a proveedores'],
    ['RET_50_WEB', 'Hechos', 'Embudo diario de la página web'],
    ['RET_51_CALLCENTER', 'Hechos', 'Llamadas diarias del call center'],
    ['RET_52_WHATSAPP', 'Hechos', 'Conversaciones diarias de WhatsApp'],
    ['RET_53_TRAFICO_TIENDAS', 'Hechos', 'Visitantes y tickets por tienda'],
    ['RET_60_CUENTAS_COBRAR', 'Hechos', 'Facturas a crédito de clientes empresa'],
    ['RET_90_CUBO', 'Resumen', 'Cubo mensual tienda × canal × producto']
  ];

  // ------------------------------------------------------------------ generador
  function generate(opts) {
    opts = opts || {};
    var R = Rand(opts.seed || 20261231);
    var t, i, j;

    var skuIdx = {}; PRODUCTOS.forEach(function (p, k) { skuIdx[p[0]] = k; });
    var price = function (sku, tms) {
      var p = PRODUCTOS[skuIdx[sku]][4];
      if (sku === 'P09' && tms >= Date.UTC(2025, 8, 20)) p = Math.round(p * 0.92); // baja tras lanzamiento de nueva generación
      if (sku === 'P10' && tms >= Date.UTC(2025, 8, 20)) p = Math.round(p * 0.90);
      if (tms >= Date.UTC(2026, 0, 15) && PRODUCTOS[skuIdx[sku]][2] === 'Línea blanca') p = Math.round(p * 1.03);
      return p;
    };
    var costUnit = function (sku, tms) {
      var p = PRODUCTOS[skuIdx[sku]];
      var base = p[4] / (1 + IGV) * (1 - p[5]);
      if (sku === 'P09' && tms >= Date.UTC(2025, 8, 20)) base *= 0.925; // el distribuidor también baja el costo
      if (sku === 'P10' && tms >= Date.UTC(2025, 8, 20)) base *= 0.905;
      if (tms >= Date.UTC(2026, 0, 1) && (p[2] === 'Línea blanca' || p[2] === 'TV y audio')) base *= 1.035; // alza de costos 2026
      return base;
    };

    // ---- equipo comercial
    var vendedores = []; var vByLoc = {}; var vid = 0;
    function addSeller(loc, canal, n) {
      for (var k = 0; k < n; k++) {
        vid++;
        var id = 'V' + pad(vid, 3);
        var nombre = R.pick(NOMBRES) + ' ' + R.pick(APELLIDOS);
        var ingreso = iso(Date.UTC(2019 + R.int(0, 5), R.int(0, 11), R.int(1, 28)));
        var meta = canal === 'C1' ? 85000 + R.int(0, 6) * 5000 : (canal === 'C4' ? 160000 : 55000);
        vendedores.push([id, nombre, loc, canal, ingreso, meta]);
        (vByLoc[loc + canal] = vByLoc[loc + canal] || []).push(id);
      }
    }
    TIENDAS.forEach(function (s) { if (s[0] !== 'T00') addSeller(s[0], 'C1', 4); });
    addSeller('T00', 'C3', 8); addSeller('T00', 'C4', 5);
    var LEAKY = vByLoc.T06C1[1]; // vendedor con descuentos fuera de política (Arequipa, desde sep-2026)

    // ---- clientes
    var clientes = []; var cliPool = []; var b2b = [];
    EMPRESAS_B2B.forEach(function (n, k) {
      var id = 'E' + pad(k + 1, 4);
      var dep = R.weighted(['Lima', 'Arequipa', 'La Libertad', 'Piura'], [0.7, 0.1, 0.1, 0.1]);
      clientes.push([id, 'Empresa', n, dep, '2024-' + pad(R.int(1, 12), 2) + '-' + pad(R.int(1, 28), 2), 'Tienda física', 'No', 'Crédito ' + (R.chance(0.6) ? 30 : 45) + ' días']);
      b2b.push({ id: id, nombre: n, plazo: clientes[clientes.length - 1][7].indexOf('45') > 0 ? 45 : 30, late: n.indexOf('Corporación Andina') === 0 });
    });
    function newPerson(tms, canal, dep) {
      var id = 'C' + pad(cliPool.length + 1, 6);
      var row = [id, 'Persona', R.pick(NOMBRES) + ' ' + R.pick(APELLIDOS) + ' ' + R.pick(APELLIDOS).charAt(0) + '.', dep, iso(tms), canal, R.chance(0.42) ? 'Sí' : 'No', 'Contado'];
      clientes.push(row); cliPool.push(id);
      return id;
    }

    // ---- inventario (simulación diaria por ubicación × producto)
    var LOCS = TIENDAS.map(function (s) { return s[0]; });
    var NS = PRODUCTOS.length;
    var stock = {}, onOrder = {}, demand28 = {}, arrivals = {}, invMonth = {};
    var baseDaily = {}; // demanda diaria estimada inicial por loc|sku
    LOCS.forEach(function (l) {
      PRODUCTOS.forEach(function (p) {
        var k = l + '|' + p[0];
        var est = p[9] ? 0 : (l === 'T00' ? 0.9 : 0.35) * (MIX.C1[skuIdx[p[0]]] || 2) / 6;
        baseDaily[k] = est; stock[k] = Math.round(est * 30) + 2; onOrder[k] = 0; demand28[k] = [];
      });
    });
    var compras = []; var ocN = 0;
    function leadTime(sku, loc, tms) {
      var pr = PROVEEDORES.filter(function (x) { return x[0] === SKU_PROV[sku]; })[0];
      var lt = pr[3] + (loc === 'T06' || loc === 'T07' || loc === 'T08' ? 3 : 0);
      if (sku === 'P10' && loc === 'T00' && between(tms, [2026, 5, 22], [2026, 6, 20])) lt = 26; // P1: asignación limitada del distribuidor
      return lt;
    }
    function replenish(tms) {
      LOCS.forEach(function (l) {
        PRODUCTOS.forEach(function (p) {
          if (p[9]) return;
          var k = l + '|' + p[0];
          var h = demand28[k];
          var avg = h.length ? h.reduce(function (a, b) { return a + b; }, 0) / Math.max(h.length, 14) : baseDaily[k];
          var lt = leadTime(p[0], l, tms);
          var cover = 21;
          if (p[0] === 'P05' && (l === 'T06' || l === 'T07' || l === 'T08') && tms >= Date.UTC(2026, 2, 1)) cover = 80; // P9: sobre-stock
          var target = Math.ceil(avg * (lt + cover) * 1.1) + 1;
          var q = target - stock[k] - onOrder[k];
          if (q >= 2) {
            ocN++;
            var arr = tms + lt * DAY;
            (arrivals[arr] = arrivals[arr] || []).push([k, q]);
            onOrder[k] += q;
            var cu = costUnit(p[0], tms);
            var plazo = PROVEEDORES.filter(function (x) { return x[0] === SKU_PROV[p[0]]; })[0][4];
            var venc = arr + plazo * DAY;
            var pago = venc + R.int(-5, 6) * DAY;
            compras.push(['OC-' + pad(ocN, 6), iso(tms), SKU_PROV[p[0]], l, p[0], q, r2(cu), r2(q * cu), iso(arr), iso(venc), pago <= END ? iso(pago) : '', pago <= END ? 'Pagada' : 'Pendiente']);
          }
        });
      });
    }

    // ---- tablas de salida
    var pedidos = [], detalle = [], web = [], cc = [], wa = [], trafico = [], cxc = [];
    var serie = { B: {}, F: {} };
    function comprobante(tipo, loc) {
      var s = (tipo === 'Factura' ? 'F' : 'B') + (loc === 'T00' ? '100' : pad(+loc.slice(1), 3));
      serie[tipo === 'Factura' ? 'F' : 'B'][s] = (serie[tipo === 'Factura' ? 'F' : 'B'][s] || 0) + 1;
      return s + '-' + pad(serie[tipo === 'Factura' ? 'F' : 'B'][s], 8);
    }
    var pedN = 0, lostOrders = 0;

    function trendFactor(canal, tms) {
      var yrs = (tms - START) / (365 * DAY);
      var g = { C1: 0.03, C2: 0.27, C3: -0.12, C4: 0.40, C5: 0.10 }[canal];
      return Math.pow(1 + g, yrs);
    }
    function seasonFactor(sku, tms) {
      var d = new Date(tms), m = d.getUTCMonth(), y = d.getUTCFullYear();
      var line = PRODUCTOS[skuIdx[sku]][2], f = 1;
      if (line === 'TV y audio' && m === 5) f *= 1.25;
      if ((sku === 'P06' || sku === 'P07') && y === 2026 && (m === 4 || m === 5)) f *= 1.55; // Mundial 2026
      if (line === 'Línea blanca' && m === 4) f *= 1.22;
      if (line === 'Cómputo' && (m === 1 || m === 2)) f *= 1.5;
      if ((sku === 'P09' || sku === 'P10') && (m === 9 || m === 10)) f *= 1.2;
      return f;
    }
    function eventFor(tms) {
      for (var e = 0; e < EVENTOS.length; e++) {
        var a = Date.parse(EVENTOS[e][2] + 'T00:00:00Z'), b = Date.parse(EVENTOS[e][3] + 'T00:00:00Z');
        if (tms >= a && tms <= b) return EVENTOS[e];
      }
      return null;
    }
    function hourFor(canal) {
      var w;
      if (canal === 'C1') w = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 5, 7, 7, 6, 6, 7, 8, 9, 9, 7, 4, 0, 0];
      else if (canal === 'C3') w = [0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 8, 9, 7, 5, 6, 8, 8, 6, 4, 0, 0, 0, 0, 0];
      else if (canal === 'C4') w = [0, 0, 0, 0, 0, 0, 0, 1, 3, 5, 6, 6, 6, 5, 5, 6, 6, 7, 8, 8, 7, 5, 2, 0];
      else w = [2, 1, 1, 0, 0, 0, 1, 2, 3, 4, 5, 5, 6, 6, 5, 5, 5, 6, 7, 8, 9, 9, 7, 4];
      var h = R.weighted([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23], w);
      return pad(h, 2) + ':' + pad(R.int(0, 59), 2);
    }
    function payment(canal, tms, total, isB2B) {
      var y26 = tms >= Date.UTC(2026, 0, 1);
      if (isB2B) return R.chance(0.7) ? 'Crédito empresa' : 'Transferencia';
      if (canal === 'C5') return 'Pasarela marketplace';
      var opts, w;
      if (canal === 'C1') { opts = ['Tarjeta de crédito', 'Tarjeta de débito', 'Efectivo', 'Yape', 'Plin']; w = [42, 20, y26 ? 9 : 15, y26 ? 23 : 16, 6]; }
      else if (canal === 'C2') { opts = ['Tarjeta de crédito', 'Tarjeta de débito', 'Yape', 'PagoEfectivo']; w = [58, 22, y26 ? 16 : 11, 6]; }
      else if (canal === 'C3') { opts = ['Tarjeta de crédito', 'Tarjeta de débito', 'Yape', 'Transferencia']; w = [50, 15, 22, 13]; }
      else { opts = ['Yape', 'Plin', 'Tarjeta de crédito', 'Transferencia']; w = [y26 ? 44 : 36, 12, 34, 8]; }
      if (total > 3000) { w[0] *= 1.3; }
      return R.weighted(opts, w);
    }

    // ---- ciclo diario
    var dayIdx = 0;
    for (t = START; t <= END; t += DAY, dayIdx++) {
      var d = new Date(t), mon = d.getUTCMonth(), dow = d.getUTCDay();
      if (d.getUTCDate() === 1) {
        LOCS.forEach(function (l) { PRODUCTOS.forEach(function (p) { if (p[9]) return; var mk0 = ym(t) + '|' + l + '|' + p[0]; var r0 = invMonth[mk0] = invMonth[mk0] || { lostU: 0 }; r0.ini = stock[l + '|' + p[0]]; }); });
      }
      if (arrivals[t]) arrivals[t].forEach(function (a) { stock[a[0]] += a[1]; onOrder[a[0]] -= a[1]; });
      if (dow === 1) replenish(t);
      var ev = eventFor(t);
      var mm = MES_GENERAL[mon] * DOW[dow];
      var dayDemand = {};

      // --- cuántos pedidos potenciales por canal (embudos)
      var plan = [];
      // tiendas
      TIENDAS.forEach(function (s, si) {
        if (s[0] === 'T00') return;
        var size = [0, 1.15, 1.05, 1.2, 0.95, 0.9, 0.85, 0.8, 0.7][si];
        var lam = 132 * size * mm * trendFactor('C1', t) * (ev ? ev[6] : 1);
        if (mon === 11 && d.getUTCDate() >= 20 && d.getUTCDate() <= 24) lam *= 1.3;
        var visitors = R.poisson(lam);
        var conv = 0.034 * (1 + R.normal(0, 0.05));
        var tickets = R.binom(visitors, Math.max(0.02, conv));
        trafico.push([iso(t), s[0], visitors, tickets]);
        for (j = 0; j < tickets; j++) plan.push(['C1', s[0]]);
      });
      // web
      var sessions = R.poisson(800 * mm * trendFactor('C2', t) * (ev ? ev[5] : 1));
      var carts = R.binom(sessions, 0.052), checkouts = R.binom(carts, 0.46);
      var cvc = between(t, [2026, 2, 9], [2026, 4, 3]) ? 0.37 : 0.6; // P6: rediseño del checkout
      var webOrders = R.binom(checkouts, cvc);
      for (j = 0; j < webOrders; j++) plan.push(['C2', 'T00']);
      // call center
      var calls = R.poisson(100 * mm * trendFactor('C3', t) * (ev ? Math.sqrt(ev[5]) : 1));
      var ansRate = between(t, [2026, 9, 1], [2026, 10, 30]) ? 0.66 : 0.9 + R.normal(0, 0.01); // P2: falta de agentes
      var answered = R.binom(calls, Math.min(0.97, ansRate));
      var aht = between(t, [2026, 9, 1], [2026, 10, 30]) ? 8.4 : 6.5;
      var ccOrders = R.binom(answered, 0.072);
      for (j = 0; j < ccOrders; j++) plan.push(['C3', 'T00']);
      // WhatsApp
      var convs = R.poisson(80 * mm * trendFactor('C4', t) * (ev ? Math.sqrt(ev[5]) : 1));
      var waOrders = R.binom(convs, 0.075);
      for (j = 0; j < waOrders; j++) plan.push(['C4', 'T00']);
      // marketplace
      var mkOrders = R.poisson(5.2 * mm * trendFactor('C5', t) * (ev ? ev[5] : 1));
      for (j = 0; j < mkOrders; j++) plan.push(['C5', 'T00']);

      var created = { C2: 0, C3: 0, C4: 0, C5: 0 }, lostDay = { C2: 0, C3: 0, C4: 0, C5: 0 };
      // --- crear pedidos
      for (var pi = 0; pi < plan.length; pi++) {
        var canal = plan[pi][0], loc = plan[pi][1];
        var isB2B = canal !== 'C5' && R.chance(canal === 'C1' ? 0.025 : 0.035);
        // ítems
        var w = MIX[canal].slice();
        for (i = 0; i < w.length; i++) w[i] *= seasonFactor(PRODUCTOS[i][0], t);
        var first = PRODUCTOS[R.weighted(Array.apply(null, { length: 18 }).map(function (_, k) { return k; }), w)][0];
        var items = [[first, isB2B && PRODUCTOS[skuIdx[first]][9] === 0 && PRODUCTOS[skuIdx[first]][2] !== 'Accesorios y servicios' ? R.int(2, 8) : (PRODUCTOS[skuIdx[first]][2] === 'Accesorios y servicios' && R.chance(0.3) ? 2 : 1)]];
        var line = PRODUCTOS[skuIdx[first]][2];
        var prov = loc === 'T06' || loc === 'T07' || loc === 'T08';
        if (line === 'Telefonía y wearables' && (first === 'P09' || first === 'P10' || first === 'P11')) {
          if (R.chance(0.34)) items.push(['P16', 1]);
          if (R.chance(0.26)) items.push(['P17', 1]);
          if ((first === 'P09' || first === 'P10') && R.chance(0.09)) items.push(['P12', 1]);
        }
        if (PRODUCTOS[skuIdx[first]][6] === 1 && R.chance(0.62)) items.push(['P19', 1]);
        var warrantyP = { C1: 0.27, C2: 0.12, C3: 0.22, C4: 0.15, C5: 0.04 }[canal];
        if (prov && t >= Date.UTC(2026, 7, 1)) warrantyP *= 0.45; // P5: cambio de guion comercial en provincias
        if (PRODUCTOS[skuIdx[first]][7] === 1 && PRODUCTOS[skuIdx[first]][4] >= 900 && R.chance(warrantyP)) items.push(['P20', 1]);

        // stock
        var ok = [], lost = false;
        for (i = 0; i < items.length; i++) {
          var sku = items[i][0], q = items[i][1];
          if (PRODUCTOS[skuIdx[sku]][9]) { ok.push(items[i]); continue; }
          var k = loc + '|' + sku;
          dayDemand[k] = (dayDemand[k] || 0) + q;
          if (stock[k] >= q) { stock[k] -= q; ok.push(items[i]); }
          else {
            invMonth[ym(t) + '|' + k] = invMonth[ym(t) + '|' + k] || { lostU: 0 };
            invMonth[ym(t) + '|' + k].lostU += q;
            if (i === 0) { lost = true; break; }
          }
        }
        if (lost) { if (canal !== 'C1') lostDay[canal]++; lostOrders++; continue; }
        if (canal !== 'C1') created[canal]++;

        // cliente
        var dep = loc === 'T00' ? R.weighted(DEPARTAMENTOS.map(function (x) { return x[0]; }), DEPARTAMENTOS.map(function (x) { return x[1]; })) : TIENDAS.filter(function (s) { return s[0] === loc; })[0][5];
        var cli;
        if (isB2B) cli = R.pick(b2b).id;
        else if (cliPool.length > 200 && R.chance(0.24)) cli = cliPool[Math.floor(Math.pow(R.u(), 0.6) * cliPool.length)];
        else cli = newPerson(t, CANALES.filter(function (c) { return c[0] === canal; })[0][1], dep);

        // precios y descuentos
        var seller = canal === 'C1' ? R.pick(vByLoc[loc + 'C1']) : canal === 'C3' ? R.pick(vByLoc.T00C3) : canal === 'C4' ? R.pick(vByLoc.T00C4) : '';
        var promo = ev ? ev[7] * (R.chance(0.7) ? 1 : 0.5) : 0;
        if ((first === 'P06' || first === 'P07') && between(t, [2026, 4, 15], [2026, 6, 5])) promo = Math.max(promo, 0.07);
        var sellerDisc = canal === 'C1' ? Math.max(0, R.normal(0.012, 0.01)) : canal === 'C3' || canal === 'C4' ? Math.max(0, R.normal(0.008, 0.008)) : 0;
        if (seller === LEAKY && t >= Date.UTC(2026, 8, 1)) sellerDisc += 0.06 + R.u() * 0.05; // P7
        if (isB2B) sellerDisc += 0.04;

        pedN++;
        var pid = 'PD-' + pad(pedN, 7);
        var subtotal = 0, desc = 0, costo = 0, lineN = 0, devueltoMonto = 0, anyRet = false;
        var mainPrice = price(first, t);
        for (i = 0; i < ok.length; i++) {
          var s2 = ok[i][0], q2 = ok[i][1];
          var pu = s2 === 'P20' ? Math.round(mainPrice * (0.08 + R.u() * 0.04)) : price(s2, t);
          var dpct = PRODUCTOS[skuIdx[s2]][9] ? 0 : Math.min(0.3, promo + sellerDisc);
          var bruto = pu * q2, dmonto = r2(bruto * dpct), tot = r2(bruto - dmonto);
          var cu2 = s2 === 'P20' ? pu / (1 + IGV) * 0.3 : costUnit(s2, t);
          var ct = r2(cu2 * q2);
          // devoluciones
          var retP = { 'Línea blanca': 0.015, 'TV y audio': 0.02, 'Telefonía y wearables': 0.01, 'Cómputo': 0.012, 'Accesorios y servicios': 0.02 }[PRODUCTOS[skuIdx[s2]][2]];
          if (PRODUCTOS[skuIdx[s2]][9]) retP = 0;
          var motivo = '';
          if ((s2 === 'P06' || s2 === 'P07') && loc === 'T04' && t >= Date.UTC(2026, 3, 1)) { retP = 0.11; } // P4: daños en traslado
          var devQ = 0;
          if (R.chance(retP)) {
            devQ = q2; anyRet = true;
            motivo = (s2 === 'P06' || s2 === 'P07') && loc === 'T04' && t >= Date.UTC(2026, 3, 1) ? 'Producto dañado en el traslado' :
              R.weighted(['Falla de fábrica', 'No cumplió expectativas', 'Producto dañado en el traslado', 'Error en el pedido'], [35, 30, 15, 20]);
            devueltoMonto += tot;
          }
          lineN++;
          detalle.push([pid, lineN, s2, q2, pu, r2(dpct), dmonto, tot, r2(tot / (1 + IGV)), ct, devQ, motivo]);
          subtotal += bruto; desc += dmonto; costo += ct;
        }
        var total = r2(subtotal - desc);
        var tipoComp = isB2B ? 'Factura' : 'Boleta';
        var entrega = canal === 'C1' ? (PRODUCTOS[skuIdx[first]][8] === 'pesado' && R.chance(0.72) ? 'Despacho a domicilio' : 'Lleva en tienda') : (R.chance(canal === 'C5' ? 0.95 : 0.78) ? 'Despacho a domicilio' : 'Recojo en tienda');
        var envio = entrega === 'Despacho a domicilio' ? (dep === 'Lima' || dep === 'Callao' ? 22 : 42) + (PRODUCTOS[skuIdx[first]][8] === 'pesado' ? 35 : 0) : 0;
        var diasEntrega = entrega === 'Despacho a domicilio' ? Math.max(1, Math.round((dep === 'Lima' || dep === 'Callao' ? 1.6 : 3.4) + R.normal(0, 0.8))) : 0;
        var pago = payment(canal, t, total, isB2B);
        var cuotas = pago === 'Tarjeta de crédito' ? R.weighted([1, 3, 6, 12], total > 3000 ? [30, 20, 25, 25] : [60, 22, 12, 6]) : 1;
        var estado = anyRet && devueltoMonto >= total * 0.99 ? 'Devuelto' : anyRet ? 'Devolución parcial' : 'Entregado';
        var comision = CANALES.filter(function (c) { return c[0] === canal; })[0];
        var comPct = t >= Date.UTC(2026, 6, 1) ? comision[4] : comision[3]; // P3: alza de comisión del marketplace
        pedidos.push([pid, iso(t), hourFor(canal), canal, loc, cli, seller, tipoComp, comprobante(tipoComp, loc), pago, cuotas, entrega, dep, diasEntrega,
          r2(subtotal), r2(desc), total, r2(total / (1 + IGV)), r2(total - total / (1 + IGV)), r2(costo), r2(total * comPct), comision[5], envio, estado, r2(devueltoMonto)]);
        if (pago === 'Crédito empresa') {
          var bb = b2b.filter(function (x) { return x.id === cli; })[0];
          var venc = t + bb.plazo * DAY;
          var delay = bb.late && t >= Date.UTC(2026, 5, 1) ? R.int(25, 70) : R.int(-6, 12);
          var pagoT = venc + delay * DAY;
          cxc.push([pedidos[pedidos.length - 1][8], pid, cli, iso(t), iso(venc), total, pagoT <= END ? iso(pagoT) : '', pagoT <= END ? Math.max(0, delay) : '', pagoT <= END ? 'Pagada' : (venc < END ? 'Vencida' : 'Por vencer')]);
        }
      }
      web.push([iso(t), sessions, carts, checkouts, created.C2, lostDay.C2]);
      cc.push([iso(t), calls, answered, calls - answered, r2(aht + R.normal(0, 0.3)), created.C3, lostDay.C3]);
      wa.push([iso(t), convs, Math.round(convs * (0.86 + R.normal(0, 0.03))), created.C4, lostDay.C4]);
      // actualizar demanda histórica y registro mensual de inventario
      LOCS.forEach(function (l) {
        PRODUCTOS.forEach(function (p) {
          if (p[9]) return;
          var k = l + '|' + p[0];
          var h = demand28[k]; h.push(dayDemand[k] || 0); if (h.length > 28) h.shift();
          var mk = ym(t) + '|' + k;
          var rec = invMonth[mk] = invMonth[mk] || { lostU: 0 };
          rec.fin = stock[k];
          rec.zero = (rec.zero || 0) + (stock[k] <= 0 ? 1 : 0);
        });
      });
    }

    // ---- inventario mensual (cuadra con compras y ventas)
    var soldMap = {};
    var pedLoc = {}; pedidos.forEach(function (p) { pedLoc[p[0]] = [p[4], p[1].slice(0, 7)]; });
    detalle.forEach(function (dline) {
      var pl = pedLoc[dline[0]];
      var k = pl[1] + '|' + pl[0] + '|' + dline[2];
      soldMap[k] = (soldMap[k] || 0) + dline[3];
    });
    var recMap = {};
    compras.forEach(function (c) { var k = c[8].slice(0, 7) + '|' + c[3] + '|' + c[4]; if (c[8] <= iso(END)) recMap[k] = (recMap[k] || 0) + c[5]; });
    var inventario = [];
    Object.keys(invMonth).sort().forEach(function (mk) {
      var rec = invMonth[mk]; if (rec.fin === undefined) return;
      var parts = mk.split('|'); var sku = parts[2];
      var tms = Date.parse(parts[0] + '-15T00:00:00Z');
      var cu = costUnit(sku, tms);
      inventario.push([parts[0], parts[1], sku, rec.ini, recMap[mk] || 0, soldMap[mk] || 0, rec.fin, rec.zero, rec.lostU, r2(rec.lostU * price(sku, tms)), r2(rec.fin * cu)]);
    });

    var tables = {
      RET_10_TIENDAS: { headers: T_HEAD, rows: TIENDAS.map(function (r) { return r.slice(); }) },
      RET_11_PRODUCTOS: { headers: P_HEAD, rows: PRODUCTOS.map(function (p) { return [p[0], p[1], p[2], p[3], p[0] === 'P20' ? 'Variable (8%–12% del producto)' : p[4], p[0] === 'P20' ? 'Variable' : r2(p[4] / (1 + IGV) * (1 - p[5])), p[6] ? 'Sí' : 'No', p[7] ? 'Sí' : 'No', p[8], p[9] ? 'Sí' : 'No']; }) },
      RET_12_CANALES: { headers: C_HEAD, rows: CANALES.map(function (r) { return r.slice(); }) },
      RET_13_VENDEDORES: { headers: ['vendedor_id', 'nombre', 'ubicacion_id', 'canal_id', 'fecha_ingreso', 'meta_mensual_s'], rows: vendedores },
      RET_14_PROVEEDORES: { headers: PR_HEAD, rows: PROVEEDORES.map(function (r) { return r.slice(); }) },
      RET_15_CLIENTES: { headers: ['cliente_id', 'tipo', 'nombre', 'departamento', 'fecha_alta', 'canal_alta', 'ruway_club', 'condicion_pago'], rows: clientes },
      RET_16_CAMPANAS: { headers: E_HEAD, rows: EVENTOS.map(function (r) { return r.slice(); }) },
      RET_20_PEDIDOS: { headers: ['pedido_id', 'fecha', 'hora', 'canal_id', 'ubicacion_id', 'cliente_id', 'vendedor_id', 'comprobante_tipo', 'comprobante_nro', 'medio_pago', 'cuotas', 'entrega', 'departamento_destino', 'dias_entrega', 'subtotal_s', 'descuento_s', 'total_s', 'venta_neta_s', 'igv_s', 'costo_s', 'comision_s', 'costo_operativo_s', 'costo_envio_s', 'estado', 'devuelto_s'], rows: pedidos },
      RET_21_DETALLE: { headers: ['pedido_id', 'linea', 'sku', 'cantidad', 'precio_unit_s', 'descuento_pct', 'descuento_s', 'total_linea_s', 'venta_neta_s', 'costo_s', 'cantidad_devuelta', 'motivo_devolucion'], rows: detalle },
      RET_30_INVENTARIO: { headers: ['periodo', 'ubicacion_id', 'sku', 'stock_inicial', 'ingresos', 'ventas_unid', 'stock_final', 'dias_sin_stock', 'demanda_perdida_unid', 'venta_perdida_s', 'valor_stock_s'], rows: inventario },
      RET_40_COMPRAS: { headers: ['oc_id', 'fecha', 'proveedor_id', 'ubicacion_id', 'sku', 'cantidad', 'costo_unit_s', 'costo_total_s', 'fecha_llegada', 'fecha_vencimiento', 'fecha_pago', 'estado'], rows: compras },
      RET_50_WEB: { headers: ['fecha', 'sesiones', 'carritos', 'checkouts', 'pedidos', 'pedidos_perdidos_stock'], rows: web },
      RET_51_CALLCENTER: { headers: ['fecha', 'llamadas', 'atendidas', 'abandonadas', 'tiempo_medio_min', 'pedidos', 'pedidos_perdidos_stock'], rows: cc },
      RET_52_WHATSAPP: { headers: ['fecha', 'conversaciones', 'respondidas_5min', 'pedidos', 'pedidos_perdidos_stock'], rows: wa },
      RET_53_TRAFICO_TIENDAS: { headers: ['fecha', 'tienda_id', 'visitantes', 'tickets'], rows: trafico },
      RET_60_CUENTAS_COBRAR: { headers: ['comprobante_nro', 'pedido_id', 'cliente_id', 'emision', 'vencimiento', 'monto_s', 'fecha_pago', 'dias_atraso', 'estado'], rows: cxc }
    };
    return { tables: tables, stats: { pedidos: pedidos.length, lineas: detalle.length, perdidos: lostOrders, clientes: clientes.length, compras: compras.length } };
  }

  // ------------------------------------------------------------------ ETL → paquete para el tablero
  function toISO(v) {
    if (v instanceof Date) return iso(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()));
    return String(v).slice(0, 10);
  }
  function num(v) { var n = Number(v); return isNaN(n) ? 0 : n; }

  function buildPayload(tables) {
    var T = function (name) { return tables[name] ? tables[name].rows : []; };
    var H = function (name) { var h = tables[name].headers, m = {}; h.forEach(function (c, i) { m[c] = i; }); return m; };
    var months = []; for (var y = 2025; y <= 2026; y++) for (var m = 1; m <= 12; m++) months.push(y + '-' + pad(m, 2));
    var mIdx = {}; months.forEach(function (x, i) { mIdx[x] = i; });
    var tiendas = T('RET_10_TIENDAS'), productos = T('RET_11_PRODUCTOS'), canales = T('RET_12_CANALES');
    var tI = {}, pI = {}, cI = {};
    tiendas.forEach(function (r, i) { tI[r[0]] = i; }); productos.forEach(function (r, i) { pI[r[0]] = i; }); canales.forEach(function (r, i) { cI[r[0]] = i; });
    var hp = H('RET_20_PEDIDOS'), hd = H('RET_21_DETALLE');
    var ped = T('RET_20_PEDIDOS');
    var pedInfo = {};
    var oc = {}, geo = {}, pay = {}, heat = {}, daily = {}, entrega = {}, team = {}, newRet = {}, firstBuy = {}, cliRev = {};
    var deps = {};
    var dayList = []; for (var t = START; t <= END; t += DAY) dayList.push(iso(t));
    var dI = {}; dayList.forEach(function (x, i) { dI[x] = i; });
    var payList = [], payI = {};
    ped.forEach(function (r) {
      var f = toISO(r[hp.fecha]), mo = f.slice(0, 7), mi = mIdx[mo]; if (mi === undefined) return;
      var ti = tI[r[hp.ubicacion_id]], ci = cI[r[hp.canal_id]];
      var vn = num(r[hp.venta_neta_s]);
      var devN = num(r[hp.devuelto_s]) / (1 + IGV);
      pedInfo[r[hp.pedido_id]] = [mi, ti, ci];
      var k = mi + '|' + ti + '|' + ci;
      var a = oc[k] = oc[k] || [mi, ti, ci, 0, 0, 0, 0, 0, 0, 0, 0];
      a[3] += 1; a[4] += vn; a[5] += num(r[hp.comision_s]) / (1 + IGV); a[6] += num(r[hp.costo_operativo_s]); a[7] += num(r[hp.costo_envio_s]);
      a[8] += devN; a[9] += num(r[hp.dias_entrega]); a[10] += r[hp.entrega] === 'Despacho a domicilio' ? 1 : 0;
      var dep = r[hp.departamento_destino]; deps[dep] = 1;
      var gk = mi + '|' + dep + '|' + ci; var g = geo[gk] = geo[gk] || [mi, dep, ci, 0, 0]; g[3]++; g[4] += vn;
      var pm = r[hp.medio_pago]; if (payI[pm] === undefined) { payI[pm] = payList.length; payList.push(pm); }
      var pk = mi + '|' + ci + '|' + payI[pm]; var pp = pay[pk] = pay[pk] || [mi, ci, payI[pm], 0, 0]; pp[3]++; pp[4] += vn;
      var dt = new Date(Date.parse(f + 'T00:00:00Z')); var dw = (dt.getUTCDay() + 6) % 7; var hv0 = r[hp.hora]; var hh = hv0 instanceof Date ? hv0.getHours() : +String(hv0).slice(0, 2);
      var y2 = f.slice(0, 4);
      var hk = y2 + '|' + ci + '|' + dw + '|' + hh; heat[hk] = (heat[hk] || 0) + 1;
      var dk = dI[f] + '|' + ci; var dd = daily[dk] = daily[dk] || [dI[f], ci, 0, 0]; dd[2]++; dd[3] += vn;
      var sel = r[hp.vendedor_id];
      if (sel) {
        var tk = mi + '|' + sel; var tm = team[tk] = team[tk] || [mi, sel, 0, 0, 0];
        tm[2]++; tm[3] += vn; tm[4] += num(r[hp.descuento_s]) / (1 + IGV);
      }
      var cli = r[hp.cliente_id];
      cliRev[cli] = cliRev[cli] || [0, 0, f, f];
      cliRev[cli][0]++; cliRev[cli][1] += vn; if (f < cliRev[cli][2]) cliRev[cli][2] = f; if (f > cliRev[cli][3]) cliRev[cli][3] = f;
    });
    // cubo de productos
    var cube = {}, attach = {};
    T('RET_21_DETALLE').forEach(function (r) {
      var info = pedInfo[r[hd.pedido_id]]; if (!info) return;
      var si = pI[r[hd.sku]];
      var k = info[0] + '|' + info[1] + '|' + info[2] + '|' + si;
      var c = cube[k] = cube[k] || [info[0], info[1], info[2], si, 0, 0, 0, 0, 0, 0];
      var q = num(r[hd.cantidad]);
      c[4] += q; c[5] += num(r[hd.venta_neta_s]); c[6] += num(r[hd.costo_s]); c[7] += num(r[hd.descuento_s]) / (1 + IGV);
      var dq = num(r[hd.cantidad_devuelta]); c[8] += dq; c[9] += dq ? num(r[hd.venta_neta_s]) : 0;
    });
    // tasa de adjunto (garantía y accesorios) por mes y ubicación
    var bySale = {};
    T('RET_21_DETALLE').forEach(function (r) { (bySale[r[hd.pedido_id]] = bySale[r[hd.pedido_id]] || []).push(r[hd.sku]); });
    Object.keys(bySale).forEach(function (pid) {
      var info = pedInfo[pid]; if (!info) return;
      var skus = bySale[pid];
      var main = skus[0];
      var eligibleW = ['P01', 'P02', 'P03', 'P04', 'P06', 'P07', 'P09', 'P10', 'P11', 'P12', 'P13', 'P14', 'P15'].indexOf(main) >= 0;
      var phone = ['P09', 'P10', 'P11'].indexOf(main) >= 0;
      var k = info[0] + '|' + info[1] + '|' + info[2];
      var a = attach[k] = attach[k] || [info[0], info[1], info[2], 0, 0, 0, 0];
      if (eligibleW) { a[3]++; if (skus.indexOf('P20') >= 0) a[4]++; }
      if (phone) { a[5]++; if (skus.indexOf('P16') >= 0 || skus.indexOf('P17') >= 0 || skus.indexOf('P12') >= 0) a[6]++; }
    });
    // clientes: segmentos RFM simplificados
    var cutoff = Date.parse('2026-12-31T00:00:00Z');
    var seg = {}, cohort = {};
    var hc = H('RET_15_CLIENTES'); var cliType = {};
    T('RET_15_CLIENTES').forEach(function (r) { cliType[r[hc.cliente_id]] = r[hc.tipo]; });
    Object.keys(cliRev).forEach(function (c) {
      var v = cliRev[c]; var rec = (cutoff - Date.parse(v[3] + 'T00:00:00Z')) / DAY;
      var s = cliType[c] === 'Empresa' ? 'Empresas' : v[0] >= 3 ? 'Leales' : v[0] === 2 && rec <= 365 ? 'Recurrentes' : rec <= 120 ? 'Nuevos' : rec <= 365 ? 'Ocasionales' : 'En riesgo';
      var sg = seg[s] = seg[s] || [s, 0, 0, 0]; sg[1]++; sg[2] += v[1]; sg[3] += v[0];
      var q0 = v[2].slice(0, 4) + '-T' + (Math.floor((+v[2].slice(5, 7) - 1) / 3) + 1);
      cohort[q0] = cohort[q0] || [q0, 0, 0]; cohort[q0][1]++; if (v[0] >= 2) cohort[q0][2]++;
    });
    // embudos mensuales
    function monthly(tab, cols) {
      var hh = H(tab), out = {};
      T(tab).forEach(function (r) {
        var mi = mIdx[toISO(r[hh.fecha]).slice(0, 7)]; if (mi === undefined) return;
        var a = out[mi] = out[mi] || [mi].concat(cols.map(function () { return 0; }));
        cols.forEach(function (c, i) { a[i + 1] += num(r[hh[c]]); });
      });
      return Object.keys(out).map(function (k) { return out[k]; }).sort(function (a, b) { return a[0] - b[0]; });
    }
    var hv = H('RET_53_TRAFICO_TIENDAS'), traf = {};
    T('RET_53_TRAFICO_TIENDAS').forEach(function (r) {
      var mi = mIdx[toISO(r[hv.fecha]).slice(0, 7)]; var ti = tI[r[hv.tienda_id]];
      var k = mi + '|' + ti; var a = traf[k] = traf[k] || [mi, ti, 0, 0]; a[2] += num(r[hv.visitantes]); a[3] += num(r[hv.tickets]);
    });
    var hi = H('RET_30_INVENTARIO'), inv = [];
    T('RET_30_INVENTARIO').forEach(function (r) {
      var mi = mIdx[String(r[hi.periodo]).slice(0, 7)]; if (mi === undefined) return;
      inv.push([mi, tI[r[hi.ubicacion_id]], pI[r[hi.sku]], num(r[hi.stock_final]), num(r[hi.valor_stock_s]), num(r[hi.dias_sin_stock]), num(r[hi.demanda_perdida_unid]), num(r[hi.venta_perdida_s]), num(r[hi.ventas_unid])]);
    });
    var hx = H('RET_60_CUENTAS_COBRAR'), cxc = [];
    T('RET_60_CUENTAS_COBRAR').forEach(function (r) {
      cxc.push([r[hx.cliente_id], toISO(r[hx.emision]), toISO(r[hx.vencimiento]), num(r[hx.monto_s]), r[hx.fecha_pago] ? toISO(r[hx.fecha_pago]) : '', r[hx.estado]]);
    });
    var hcp = H('RET_40_COMPRAS'), cxp = {};
    T('RET_40_COMPRAS').forEach(function (r) {
      var mi = mIdx[toISO(r[hcp.fecha]).slice(0, 7)]; var k = mi + '|' + r[hcp.proveedor_id];
      var a = cxp[k] = cxp[k] || [mi, r[hcp.proveedor_id], 0, 0]; a[2] += num(r[hcp.costo_total_s]); a[3] += r[hcp.estado] === 'Pendiente' ? num(r[hcp.costo_total_s]) : 0;
    });
    var R2 = function (arr, idxs) { return arr.map(function (a) { var b = a.slice(); idxs.forEach(function (i) { b[i] = r2(b[i]); }); return b; }); };
    var vals = function (o) { return Object.keys(o).map(function (k) { return o[k]; }); };
    var hv2 = H('RET_13_VENDEDORES');
    return {
      version: VERSION,
      generated: new Date().toISOString(),
      empresa: EMPRESA,
      months: months,
      days: dayList,
      tiendas: tiendas.map(function (r) { return { id: r[0], nombre: r[1], tipo: r[2], distrito: r[3], departamento: r[5], region: r[6], lat: r[7], lon: r[8], meta: r[11] }; }),
      productos: productos.map(function (r) { return { sku: r[0], nombre: r[1], linea: r[2], marca: r[3], precio: r[4] }; }),
      lineas: LINEAS,
      canales: canales.map(function (r) { return { id: r[0], nombre: r[1], tipo: r[2] }; }),
      medios: payList,
      vendedores: T('RET_13_VENDEDORES').map(function (r) { return { id: r[hv2.vendedor_id], nombre: r[hv2.nombre], ubicacion: r[hv2.ubicacion_id], canal: r[hv2.canal_id], meta: r[hv2.meta_mensual_s] }; }),
      campanas: T('RET_16_CAMPANAS').map(function (r) { return { id: r[0], nombre: r[1], inicio: toISO(r[2]), fin: toISO(r[3]), tipo: r[4] }; }),
      proveedores: T('RET_14_PROVEEDORES').map(function (r) { return { id: r[0], nombre: r[1] }; }),
      clientesB2B: (function () { var o = {}; T('RET_15_CLIENTES').forEach(function (r) { if (r[hc.tipo] === 'Empresa') o[r[hc.cliente_id]] = r[hc.nombre]; }); return o; })(),
      departamentos: Object.keys(deps).sort(),
      // columnas documentadas para que el frontend no dependa del orden
      cols: {
        cube: ['m', 't', 'c', 'p', 'unid', 'venta', 'costo', 'desc', 'dev_unid', 'dev_venta'],
        orders: ['m', 't', 'c', 'pedidos', 'venta', 'comision', 'costo_op', 'envio', 'devuelto', 'dias_entrega', 'despachos'],
        geo: ['m', 'departamento', 'c', 'pedidos', 'venta'],
        pay: ['m', 'c', 'medio', 'pedidos', 'venta'],
        daily: ['d', 'c', 'pedidos', 'venta'],
        team: ['m', 'vendedor', 'pedidos', 'venta', 'desc'],
        attach: ['m', 't', 'c', 'elegibles_garantia', 'con_garantia', 'telefonos', 'con_accesorio'],
        inv: ['m', 't', 'p', 'stock_final', 'valor_stock', 'dias_sin_stock', 'demanda_perdida', 'venta_perdida', 'ventas_unid'],
        traffic: ['m', 't', 'visitantes', 'tickets'],
        web: ['m', 'sesiones', 'carritos', 'checkouts', 'pedidos', 'perdidos'],
        cc: ['m', 'llamadas', 'atendidas', 'abandonadas', 'tmo_sum', 'pedidos', 'perdidos'],
        wa: ['m', 'conversaciones', 'respondidas', 'pedidos', 'perdidos'],
        cxc: ['cliente', 'emision', 'vencimiento', 'monto', 'pago', 'estado'],
        cxp: ['m', 'proveedor', 'compras', 'pendiente']
      },
      cube: R2(vals(cube), [5, 6, 7, 9]),
      orders: R2(vals(oc), [4, 5, 6, 7, 8]),
      geo: R2(vals(geo), [4]),
      pay: R2(vals(pay), [4]),
      daily: R2(vals(daily), [3]),
      heat: Object.keys(heat).map(function (k) { var p = k.split('|'); return [+p[0], +p[1], +p[2], +p[3], heat[k]]; }),
      team: R2(vals(team), [3, 4]),
      attach: vals(attach),
      segments: R2(vals(seg), [2]),
      cohorts: vals(cohort).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }),
      inv: R2(inv, [4, 7]),
      traffic: vals(traf),
      web: monthly('RET_50_WEB', ['sesiones', 'carritos', 'checkouts', 'pedidos', 'pedidos_perdidos_stock']),
      cc: R2(monthly('RET_51_CALLCENTER', ['llamadas', 'atendidas', 'abandonadas', 'tiempo_medio_min', 'pedidos', 'pedidos_perdidos_stock']), [4]),
      wa: monthly('RET_52_WHATSAPP', ['conversaciones', 'respondidas_5min', 'pedidos', 'pedidos_perdidos_stock']),
      cxc: cxc,
      cxp: R2(vals(cxp), [2, 3])
    };
  }

  // ------------------------------------------------------------------ resumen mensual (pestaña RET_00_RESUMEN)
  function monthlySummary(payload) {
    var out = [['periodo', 'pedidos', 'venta_neta_s', 'margen_bruto_s', 'margen_pct', 'ticket_promedio_s', 'pedidos_online', 'participacion_online', 'devoluciones_s', 'venta_perdida_stock_s']];
    payload.months.forEach(function (mo, mi) {
      var o = payload.orders.filter(function (r) { return r[0] === mi; });
      var c = payload.cube.filter(function (r) { return r[0] === mi; });
      var ped = o.reduce(function (a, r) { return a + r[3]; }, 0);
      var v = c.reduce(function (a, r) { return a + r[5]; }, 0);
      var co = c.reduce(function (a, r) { return a + r[6]; }, 0);
      var onl = o.filter(function (r) { return r[2] !== 0; }).reduce(function (a, r) { return a + r[3]; }, 0);
      var dev = o.reduce(function (a, r) { return a + r[8]; }, 0);
      var lost = payload.inv.filter(function (r) { return r[0] === mi; }).reduce(function (a, r) { return a + r[7]; }, 0);
      out.push([mo, ped, r2(v), r2(v - co), v ? r2((v - co) / v) : 0, ped ? r2(v * 1.18 / ped) : 0, onl, ped ? r2(onl / ped) : 0, r2(dev), r2(lost)]);
    });
    return out;
  }

  function cubeRows(payload) {
    var head = ['periodo', 'ubicacion_id', 'canal_id', 'sku', 'unidades', 'venta_neta_s', 'costo_s', 'descuento_s', 'unidades_devueltas', 'venta_devuelta_s'];
    return [head].concat(payload.cube.map(function (r) {
      return [payload.months[r[0]], payload.tiendas[r[1]].id, payload.canales[r[2]].id, payload.productos[r[3]].sku, r[4], r[5], r[6], r[7], r[8], r[9]];
    }));
  }

  return { VERSION: VERSION, EMPRESA: EMPRESA, TABS: TABS, generate: generate, buildPayload: buildPayload, monthlySummary: monthlySummary, cubeRows: cubeRows, iso: iso };
})();

if (typeof module !== 'undefined') module.exports = RUWAY_RETAIL;


/**
 * RUWAY Retail · Puente Google Sheets ↔ Centro de control (Google Apps Script)
 * ------------------------------------------------------------------
 * Se ejecuta en TU cuenta de Google, con tus permisos. Nadie más puede leer la hoja.
 *  - instalarRuway():       une pestañas, ordena, crea la clave API, recalcula y programa la actualización.
 *  - recalcularTablero():   recalcula RET_00_RESUMEN, RET_90_CUBO y el paquete que lee la web.
 *  - doGet / doPost:        API para el Worker de Cloudflare. Solo responde a pedidos firmados (HMAC-SHA256).
 *  - rotarClave():          genera una clave nueva (luego actualízala en Cloudflare).
 * Requiere el motor RUWAY_RETAIL (incluido arriba en este mismo archivo).
 */
var CFG = {
  MASTER_NAME: 'RUWAY Retail · Hoja maestra (demo)',
  FOLDER: 'RUWAY',
  PAYLOAD_FILE: 'ruway-retail-paquete.json',
  TMP: [['tmp · RUWAY Retail pedidos', 'RET_20_PEDIDOS'], ['tmp · RUWAY Retail detalle', 'RET_21_DETALLE']],
  TZ: 'America/Lima',
  MAX_SKEW_S: 300,
  MAX_RECORDS: 200
};
var COLORS = { Sistema: '#1d1d1f', Resumen: '#0a66ff', Maestro: '#14b8a6', Hechos: '#a3a3a3' };

// ------------------------------------------------------------------ utilidades
function props_() { return PropertiesService.getScriptProperties(); }
function master_() {
  var id = props_().getProperty('MASTER_ID');
  if (id) return SpreadsheetApp.openById(id);
  var it = DriveApp.getFilesByName(CFG.MASTER_NAME);
  if (!it.hasNext()) throw new Error('No encuentro la hoja "' + CFG.MASTER_NAME + '" en tu Drive.');
  var f = it.next();
  props_().setProperty('MASTER_ID', f.getId());
  return SpreadsheetApp.open(f);
}
function folder_() {
  var it = DriveApp.getFoldersByName(CFG.FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CFG.FOLDER);
}
function log_(ss, proceso, detalle) {
  var sh = ss.getSheetByName('06_BITACORA');
  if (sh) sh.appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), proceso, celda_(String(detalle).slice(0, 500))]);
}
/** Listas blancas de la carga: todo valor de texto que llega a la hoja es conocido o se neutraliza. */
var DEPARTAMENTOS_ = ['Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca', 'Callao', 'Cusco', 'Huancavelica', 'Huánuco', 'Ica', 'Junín', 'La Libertad', 'Lambayeque', 'Lima', 'Loreto', 'Madre de Dios', 'Moquegua', 'Pasco', 'Piura', 'Puno', 'San Martín', 'Tacna', 'Tumbes', 'Ucayali'];
var ENTREGAS_ = ['Lleva en tienda', 'Despacho a domicilio', 'Recojo en tienda'];
/** Evita la inyección de fórmulas: un texto que empieza con = + - @ se guarda como texto literal. */
function celda_(v) { var t = String(v); return /^[=+\-@\t\r]/.test(t) ? "'" + t : t; }
function hex_(bytes) {
  return bytes.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? '0' + v : v; }).join('');
}
function newKey_() {
  var raw = Utilities.getUuid() + Utilities.getUuid() + new Date().getTime() + Math.random();
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8));
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
// comparación en tiempo constante (evita ataques de temporización)
function safeEqual_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
/** firma = HMAC_SHA256(clave, ts + "\n" + nonce + "\n" + metodo + "\n" + sha256(cuerpo)) en hexadecimal */
function verificar_(p, metodo, cuerpo) {
  var key = props_().getProperty('API_KEY');
  if (!key || key.length < 32) return { ok: false, error: 'not_installed' };
  var ts = Number(p.ts);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > CFG.MAX_SKEW_S) return { ok: false, error: 'expired' };
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(String(p.nonce || ''))) return { ok: false, error: 'bad_nonce' };
  var cache = CacheService.getScriptCache();
  if (cache.get('n_' + p.nonce)) return { ok: false, error: 'replay' };
  var bodyHash = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, cuerpo || '', Utilities.Charset.UTF_8));
  var msg = ts + '\n' + p.nonce + '\n' + metodo + '\n' + bodyHash;
  var sig = hex_(Utilities.computeHmacSha256Signature(msg, key, Utilities.Charset.UTF_8));
  if (!safeEqual_(sig, p.sig)) return { ok: false, error: 'bad_signature' };
  cache.put('n_' + p.nonce, '1', 600);
  return { ok: true };
}

// ------------------------------------------------------------------ instalación
function instalarRuway() {
  var ss = master_();
  ss.setSpreadsheetTimeZone(CFG.TZ);
  unirPestanas_(ss);
  ordenarPestanas_(ss);
  if (!props_().getProperty('API_KEY')) props_().setProperty('API_KEY', newKey_());
  recalcularTablero();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'actualizacionProgramada') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('actualizacionProgramada').timeBased().everyMinutes(30).create();
  log_(ss, 'Instalación', 'Pestañas unidas y ordenadas, clave creada, actualización cada 30 min.');
  Logger.log('Instalación completa. Copia esta CLAVE API y guárdala como secreto en Cloudflare (no la compartas):');
  Logger.log(props_().getProperty('API_KEY'));
}

function unirPestanas_(ss) {
  CFG.TMP.forEach(function (pair) {
    if (ss.getSheetByName(pair[1])) return;
    var it = DriveApp.getFilesByName(pair[0]);
    if (!it.hasNext()) throw new Error('Falta el archivo temporal "' + pair[0] + '".');
    var file = it.next();
    var src = SpreadsheetApp.open(file).getSheetByName(pair[1]);
    var copy = src.copyTo(ss);
    copy.setName(pair[1]);
    copy.setTabColor(COLORS.Hechos);
    copy.setFrozenRows(1);
    file.setTrashed(true);
  });
}

function ordenarPestanas_(ss) {
  RUWAY_RETAIL.TABS.forEach(function (t, i) {
    var sh = ss.getSheetByName(t[0]);
    if (!sh) return;
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(i + 1);
    sh.setTabColor(COLORS[t[1]]);
  });
  ss.setActiveSheet(ss.getSheetByName('00_LEEME'));
}

// ------------------------------------------------------------------ ETL
function leerTablas_(ss) {
  var tables = {};
  RUWAY_RETAIL.TABS.forEach(function (t) {
    var name = t[0];
    if (name.indexOf('RET_') !== 0 || name === 'RET_00_RESUMEN' || name === 'RET_90_CUBO') return;
    var sh = ss.getSheetByName(name);
    if (!sh) throw new Error('Falta la pestaña ' + name);
    var v = sh.getDataRange().getValues();
    tables[name] = { headers: v[0].map(String), rows: v.slice(1).filter(function (r) { return r[0] !== '' && r[0] !== null; }) };
  });
  return tables;
}

function recalcularTablero() {
  var ss = master_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    var t0 = Date.now();
    var payload = RUWAY_RETAIL.buildPayload(leerTablas_(ss));
    escribir_(ss, 'RET_00_RESUMEN', RUWAY_RETAIL.monthlySummary(payload));
    escribir_(ss, 'RET_90_CUBO', RUWAY_RETAIL.cubeRows(payload));
    var txt = JSON.stringify(payload);
    var fid = props_().getProperty('PAYLOAD_ID');
    var file = null;
    if (fid) { try { file = DriveApp.getFileById(fid); file.setContent(txt); } catch (e) { file = null; } }
    if (!file) {
      file = folder_().createFile(CFG.PAYLOAD_FILE, txt, MimeType.PLAIN_TEXT);
      props_().setProperty('PAYLOAD_ID', file.getId());
    }
    props_().setProperty('DIRTY', '0');
    props_().setProperty('UPDATED_AT', new Date().toISOString());
    log_(ss, 'Recálculo', 'Tablero actualizado en ' + Math.round((Date.now() - t0) / 1000) + ' s (' + Math.round(txt.length / 1024) + ' KB).');
  } finally {
    lock.releaseLock();
  }
}

function escribir_(ss, name, rows) {
  var sh = ss.getSheetByName(name);
  sh.clearContents();
  if (sh.getMaxRows() < rows.length) sh.insertRowsAfter(sh.getMaxRows(), rows.length - sh.getMaxRows());
  if (sh.getMaxColumns() < rows[0].length) sh.insertColumnsAfter(sh.getMaxColumns(), rows[0].length - sh.getMaxColumns());
  sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  sh.getRange(1, 1, 1, rows[0].length).setFontWeight('bold').setBackground('#0b1220').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

function actualizacionProgramada() {
  if (props_().getProperty('DIRTY') === '1') recalcularTablero();
}

function rotarClave() {
  props_().setProperty('API_KEY', newKey_());
  Logger.log('Nueva CLAVE API (actualízala en Cloudflare):');
  Logger.log(props_().getProperty('API_KEY'));
}

// ------------------------------------------------------------------ alertas por Telegram
/**
 * Envía cada mañana un resumen al chat de Telegram. Requiere dos propiedades del script
 * (Configuración del proyecto → Propiedades del script): TELEGRAM_TOKEN y TELEGRAM_CHAT_ID.
 */
function alertaDiariaTelegram() {
  var token = props_().getProperty('TELEGRAM_TOKEN'), chat = props_().getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chat) throw new Error('Falta TELEGRAM_TOKEN o TELEGRAM_CHAT_ID en las propiedades del script.');
  var ss = master_();
  var v = ss.getSheetByName('RET_00_RESUMEN').getDataRange().getValues();
  var rows = v.slice(1).filter(function (r) { return r[0]; });
  if (!rows.length) return;
  var last = rows[rows.length - 1], ly = rows.length > 12 ? rows[rows.length - 13] : null;
  var m = function (x) { return 'S/ ' + (Number(x) / 1e6).toFixed(2) + ' M'; };
  var g = ly && ly[2] ? (last[2] / ly[2] - 1) : null;
  var txt = '<b>RUWAY Retail · ' + last[0] + '</b>\n' +
    'Venta neta: <b>' + m(last[2]) + '</b>' + (g === null ? '' : ' (' + (g >= 0 ? '+' : '') + (g * 100).toFixed(1) + '% vs año anterior)') + '\n' +
    'Margen bruto: ' + (Number(last[4]) * 100).toFixed(1) + '% · Pedidos: ' + last[1] + '\n' +
    'Venta perdida por quiebre: ' + m(last[9]) + '\n\nEscribe /alertas al bot para ver los hallazgos.';
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chat, text: txt, parse_mode: 'HTML', disable_web_page_preview: true })
  });
  log_(ss, 'Telegram', 'Resumen diario enviado (HTTP ' + res.getResponseCode() + ')');
}

/** Programa el resumen diario a las 8:00 (hora de Lima). Ejecutar una sola vez. */
function activarAlertaDiaria() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'alertaDiariaTelegram') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('alertaDiariaTelegram').timeBased().everyDays(1).atHour(8).inTimezone(CFG.TZ).create();
  Logger.log('Listo: resumen diario por Telegram a las 8:00.');
}

// ------------------------------------------------------------------ API web
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'ping') return json_({ ok: true, producto: 'RUWAY Retail', version: RUWAY_RETAIL.VERSION });
  var auth = verificar_(p, 'GET', '');
  if (!auth.ok) return json_({ ok: false, error: auth.error });
  var fid = props_().getProperty('PAYLOAD_ID');
  if (!fid) return json_({ ok: false, error: 'no_payload' });
  var txt = DriveApp.getFileById(fid).getBlob().getDataAsString();
  return ContentService.createTextOutput('{"ok":true,"updated":' + JSON.stringify(props_().getProperty('UPDATED_AT')) + ',"data":' + txt + '}')
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  var body = (e && e.postData && e.postData.contents) || '';
  if (body.length > 200000) return json_({ ok: false, error: 'too_large' });
  var auth = verificar_(p, 'POST', body);
  if (!auth.ok) return json_({ ok: false, error: auth.error });
  var req;
  try { req = JSON.parse(body); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  if (req.action !== 'cargar_pedidos') return json_({ ok: false, error: 'unknown_action' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
  try {
    return json_(cargarPedidos_(master_(), req.registros || [], String(req.usuario || 'formulario').slice(0, 120)));
  } finally {
    lock.releaseLock();
  }
}

/** Valida y registra pedidos enviados desde el formulario del centro de control. */
function cargarPedidos_(ss, registros, usuario) {
  if (!Array.isArray(registros) || !registros.length) return { ok: false, error: 'sin_registros' };
  if (registros.length > CFG.MAX_RECORDS) return { ok: false, error: 'max_' + CFG.MAX_RECORDS };
  var cat = function (name, col) { return ss.getSheetByName(name).getDataRange().getValues().slice(1).map(function (r) { return String(r[col]); }); };
  var skus = {}; ss.getSheetByName('RET_11_PRODUCTOS').getDataRange().getValues().slice(1).forEach(function (r) { skus[r[0]] = { costo: Number(r[5]) || 0, nombre: r[1] }; });
  var canales = cat('RET_12_CANALES', 0), ubic = cat('RET_10_TIENDAS', 0);
  var medios = ['Tarjeta de crédito', 'Tarjeta de débito', 'Efectivo', 'Yape', 'Plin', 'Transferencia', 'PagoEfectivo', 'Pasarela marketplace', 'Crédito empresa'];
  var hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
  var okRows = [], detRows = [], staging = [], errores = [];
  registros.forEach(function (r, i) {
    var err = [];
    var fecha = String(r.fecha || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < '2025-01-01' || fecha > hoy) err.push('fecha inválida');
    var hora = /^\d{2}:\d{2}$/.test(String(r.hora || '')) ? String(r.hora) : '12:00';
    if (canales.indexOf(String(r.canal_id)) < 0) err.push('canal inválido');
    if (ubic.indexOf(String(r.ubicacion_id)) < 0) err.push('ubicación inválida');
    var sku = skus[String(r.sku)]; if (!sku) err.push('producto inválido');
    var q = Number(r.cantidad); if (!(q >= 1 && q <= 50 && Math.floor(q) === q)) err.push('cantidad 1–50');
    var pu = Number(r.precio_unit); if (!(pu > 0 && pu <= 20000)) err.push('precio inválido');
    var dpct = Number(r.descuento_pct || 0); if (!(dpct >= 0 && dpct <= 0.5)) err.push('descuento 0–50%');
    var medio = String(r.medio_pago || ''); if (medios.indexOf(medio) < 0) err.push('medio de pago inválido');
    var cli = String(r.cliente_id || 'C-FORM').replace(/[^A-Za-z0-9-]/g, '').slice(0, 20) || 'C-FORM';
    var dep = String(r.departamento || 'Lima'); if (DEPARTAMENTOS_.indexOf(dep) < 0) err.push('departamento inválido');
    var vend = /^V\d{3}$/.test(String(r.vendedor_id || '')) ? String(r.vendedor_id) : '';
    var entrega = ENTREGAS_.indexOf(String(r.entrega || '')) >= 0 ? String(r.entrega) : 'Lleva en tienda';
    staging.push([new Date().toISOString(), celda_(usuario), 'pedido', celda_(JSON.stringify(r).slice(0, 4000)), err.length ? 'Rechazado' : 'Aplicado', err.join('; ')]);
    if (err.length) { errores.push({ fila: i + 1, errores: err }); return; }
    var pid = 'PD-F' + Utilities.formatDate(new Date(), CFG.TZ, 'yyMMddHHmmss') + i;
    var bruto = pu * q, desc = Math.round(bruto * dpct * 100) / 100, total = Math.round((bruto - desc) * 100) / 100;
    var neta = Math.round(total / 1.18 * 100) / 100, costo = Math.round(sku.costo * q * 100) / 100;
    okRows.push([pid, fecha, hora, r.canal_id, r.ubicacion_id, cli, vend, 'Boleta', '', medio, 1,
      entrega, dep, 0, bruto, desc, total, neta, Math.round((total - neta) * 100) / 100, costo, 0, 0, 0, 'Entregado', 0]);
    detRows.push([pid, 1, r.sku, q, pu, dpct, desc, total, neta, costo, 0, '']);
  });
  var append = function (name, rows) { if (!rows.length) return; var sh = ss.getSheetByName(name); sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows); };
  append('05_CARGAS', staging);
  append('RET_20_PEDIDOS', okRows);
  append('RET_21_DETALLE', detRows);
  if (okRows.length) props_().setProperty('DIRTY', '1');
  log_(ss, 'Carga', okRows.length + ' aplicados, ' + errores.length + ' rechazados (' + usuario + ')');
  return { ok: true, aplicados: okRows.length, rechazados: errores };
}
