/* ARCHIVO GENERADO por tools/build_gs.py — no editar a mano. */

var SCHEMA = {
 "version": 1,
 "meta": [
  "creado_por",
  "creado_en",
  "actualizado_por",
  "actualizado_en",
  "anulado",
  "motivo_anulacion"
 ],
 "sheets": {
  "Obras": {
   "prefix": "OBR",
   "label": "Obras",
   "singular": "obra",
   "title": "nombre",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id",
     "list": true
    },
    {
     "key": "nombre",
     "label": "Nombre de la obra",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "cliente_id",
     "label": "Cliente",
     "type": "ref",
     "ref": "Clientes",
     "required": true,
     "list": true
    },
    {
     "key": "ubicacion",
     "label": "Ubicación / sede",
     "type": "text"
    },
    {
     "key": "departamento",
     "label": "Departamento",
     "type": "select",
     "optionsFrom": "departamentos",
     "list": true
    },
    {
     "key": "tipo_servicio",
     "label": "Tipo de servicio",
     "type": "select",
     "optionsFrom": "tipos_servicio",
     "required": true,
     "help": "Define la detracción sugerida: construcción 4 %, remodelación / pintura / mantenimiento 12 %."
    },
    {
     "key": "monto_contrato",
     "label": "Monto del contrato (incluye IGV)",
     "type": "money",
     "required": true,
     "list": true,
     "help": "Siempre con IGV incluido. El portal muestra el desglose base + IGV."
    },
    {
     "key": "tasa_detraccion",
     "label": "Detracción (%)",
     "type": "percent",
     "required": true,
     "default": 4
    },
    {
     "key": "tasa_garantia",
     "label": "Retención de garantía (%)",
     "type": "percent",
     "default": 10
    },
    {
     "key": "presupuesto_costo",
     "label": "Presupuesto de costo",
     "type": "money",
     "help": "Lo que se planea gastar (materiales, mano de obra, etc.)."
    },
    {
     "key": "fecha_inicio",
     "label": "Fecha de inicio",
     "type": "date"
    },
    {
     "key": "fecha_fin_prevista",
     "label": "Fin previsto",
     "type": "date"
    },
    {
     "key": "fecha_entrega",
     "label": "Fecha de entrega real",
     "type": "date"
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Cotización",
      "En ejecución",
      "Paralizada",
      "Entregada",
      "Liquidada"
     ],
     "default": "En ejecución",
     "list": true
    },
    {
     "key": "garantia_condicion",
     "label": "Condición para devolver la garantía",
     "type": "textarea",
     "help": "Lo que dice el contrato (pendiente de confirmar)."
    },
    {
     "key": "garantia_fecha_cobro",
     "label": "Fecha para cobrar la garantía",
     "type": "date",
     "help": "Genera una alarma automática."
    },
    {
     "key": "responsable",
     "label": "Residente / responsable",
     "type": "text"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Adicionales": {
   "prefix": "ADI",
   "label": "Adicionales",
   "singular": "adicional",
   "title": "descripcion",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id",
     "list": true
    },
    {
     "key": "obra_id",
     "label": "Obra",
     "type": "ref",
     "ref": "Obras",
     "required": true,
     "list": true
    },
    {
     "key": "descripcion",
     "label": "Descripción",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "monto",
     "label": "Monto (incluye IGV)",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "tasa_detraccion",
     "label": "Detracción (%)",
     "type": "percent",
     "default": 4,
     "list": true
    },
    {
     "key": "fecha_aprobacion",
     "label": "Fecha de aprobación",
     "type": "date",
     "list": true
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Propuesto",
      "Aprobado",
      "Facturado",
      "Rechazado"
     ],
     "default": "Aprobado",
     "list": true
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Presupuesto": {
   "prefix": "PRE",
   "label": "Presupuesto por partida",
   "singular": "partida",
   "title": "partida",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "obra_id",
     "label": "Obra",
     "type": "ref",
     "ref": "Obras",
     "required": true,
     "list": true
    },
    {
     "key": "partida",
     "label": "Partida / categoría",
     "type": "select",
     "optionsFrom": "categorias_obra",
     "required": true,
     "list": true
    },
    {
     "key": "monto",
     "label": "Monto presupuestado",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Facturas": {
   "prefix": "FAC",
   "label": "Facturas",
   "singular": "factura",
   "title": "serie_numero",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "serie_numero",
     "label": "Serie y número",
     "type": "text",
     "required": true,
     "list": true,
     "placeholder": "E001-123",
     "help": "H2A emite desde el portal SUNAT (SOL): serie E001."
    },
    {
     "key": "obra_id",
     "label": "Obra",
     "type": "ref",
     "ref": "Obras",
     "required": true,
     "list": true
    },
    {
     "key": "fecha_emision",
     "label": "Fecha de emisión",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "concepto",
     "label": "Concepto",
     "type": "select",
     "options": [
      "Adelanto",
      "Valorización",
      "Adicional",
      "Liquidación",
      "Otro"
     ],
     "required": true,
     "list": true
    },
    {
     "key": "porcentaje",
     "label": "% del contrato que se factura",
     "type": "percent",
     "help": "Opcional. Ej.: 25 para un adelanto del 25 %."
    },
    {
     "key": "descripcion",
     "label": "Descripción",
     "type": "text"
    },
    {
     "key": "total",
     "label": "Total factura (incluye IGV)",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "base_imponible",
     "label": "Base imponible",
     "type": "calc"
    },
    {
     "key": "igv",
     "label": "IGV",
     "type": "calc"
    },
    {
     "key": "tasa_detraccion",
     "label": "Detracción (%)",
     "type": "percent",
     "required": true
    },
    {
     "key": "monto_detraccion",
     "label": "Detracción (Banco de la Nación)",
     "type": "calc",
     "list": true
    },
    {
     "key": "tasa_garantia",
     "label": "Garantía retenida (%)",
     "type": "percent"
    },
    {
     "key": "monto_garantia",
     "label": "Garantía retenida",
     "type": "calc",
     "list": true
    },
    {
     "key": "neto_esperado",
     "label": "Neto a recibir en cuenta",
     "type": "calc",
     "list": true
    },
    {
     "key": "fecha_vencimiento",
     "label": "Fecha esperada de pago (crédito)",
     "type": "date",
     "help": "Se llena sola con la fecha de emisión + los días de crédito (parámetro credito_dias, hoy 7). Puedes cambiarla."
    },
    {
     "key": "fecha_deposito",
     "label": "Fecha de depósito",
     "type": "date",
     "list": true,
     "help": "Día en que el cliente depositó el pago de esta factura (según el estado de cuenta)."
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Por validar",
      "Emitida",
      "Cobrada parcial",
      "Cobrada",
      "Anulada en SUNAT"
     ],
     "default": "Emitida",
     "list": true
    },
    {
     "key": "archivo_url",
     "label": "PDF / XML de la factura",
     "type": "file"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Cobros": {
   "prefix": "COB",
   "label": "Cobros",
   "singular": "cobro",
   "title": "tipo",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "fecha",
     "label": "Fecha en que se recibió",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "obra_id",
     "label": "Obra",
     "type": "ref",
     "ref": "Obras",
     "required": true,
     "list": true
    },
    {
     "key": "factura_id",
     "label": "Factura",
     "type": "ref",
     "ref": "Facturas",
     "list": true
    },
    {
     "key": "tipo",
     "label": "Tipo de cobro",
     "type": "select",
     "options": [
      "Neto en cuenta",
      "Detracción (Banco de la Nación)",
      "Devolución de garantía",
      "Otro ingreso"
     ],
     "required": true,
     "list": true
    },
    {
     "key": "monto",
     "label": "Monto recibido",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "medio",
     "label": "Cuenta / medio",
     "type": "select",
     "optionsFrom": "medios_pago",
     "list": true
    },
    {
     "key": "nro_operacion",
     "label": "N.º de operación",
     "type": "text"
    },
    {
     "key": "validado",
     "label": "Validado con estado de cuenta",
     "type": "bool",
     "default": true
    },
    {
     "key": "archivo_url",
     "label": "Constancia",
     "type": "file"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Gastos": {
   "prefix": "GAS",
   "label": "Gastos",
   "singular": "gasto",
   "title": "descripcion",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "fecha",
     "label": "Fecha",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "ambito",
     "label": "Tipo de gasto",
     "type": "select",
     "options": [
      "Obra",
      "Operativo"
     ],
     "default": "Obra",
     "required": true
    },
    {
     "key": "obra_id",
     "label": "Obra",
     "type": "ref",
     "ref": "Obras",
     "list": true,
     "help": "Obligatorio si el gasto es de obra."
    },
    {
     "key": "categoria",
     "label": "Categoría / partida",
     "type": "select",
     "optionsFrom": "categorias_gasto",
     "required": true,
     "list": true
    },
    {
     "key": "descripcion",
     "label": "Descripción",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "proveedor",
     "label": "Proveedor / persona",
     "type": "text"
    },
    {
     "key": "ruc_proveedor",
     "label": "RUC / DNI del proveedor",
     "type": "text"
    },
    {
     "key": "tipo_comprobante",
     "label": "Comprobante",
     "type": "select",
     "options": [
      "Factura",
      "Boleta",
      "Recibo por honorarios",
      "Ticket",
      "Planilla de movilidad",
      "Sin comprobante",
      "Por regularizar"
     ],
     "default": "Factura",
     "list": true
    },
    {
     "key": "nro_comprobante",
     "label": "N.º de comprobante",
     "type": "text"
    },
    {
     "key": "monto",
     "label": "Monto total pagado (S/)",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "medio_pago",
     "label": "Medio de pago",
     "type": "select",
     "optionsFrom": "medios_pago"
    },
    {
     "key": "caja_chica_id",
     "label": "Rendición de caja chica",
     "type": "ref",
     "ref": "CajaChica",
     "help": "Si el gasto se pagó con una caja chica, elígela aquí."
    },
    {
     "key": "archivo_url",
     "label": "Foto / PDF del comprobante",
     "type": "file"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "CajaChica": {
   "prefix": "CCH",
   "label": "Caja chica",
   "singular": "entrega de caja chica",
   "title": "responsable",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id",
     "list": true
    },
    {
     "key": "fecha_entrega",
     "label": "Fecha de entrega",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "responsable",
     "label": "Responsable",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "obra_id",
     "label": "Obra",
     "type": "ref",
     "ref": "Obras",
     "list": true
    },
    {
     "key": "monto_entregado",
     "label": "Monto entregado",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "medio_pago",
     "label": "Medio",
     "type": "select",
     "optionsFrom": "medios_pago"
    },
    {
     "key": "fecha_limite",
     "label": "Fecha límite de rendición",
     "type": "date",
     "list": true
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Abierta",
      "Rendida",
      "Observada"
     ],
     "default": "Abierta",
     "list": true
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Trabajadores": {
   "prefix": "TRA",
   "label": "Trabajadores",
   "singular": "trabajador",
   "title": "nombre",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "nombre",
     "label": "Nombre completo",
     "type": "text",
     "required": true,
     "list": true,
     "help": "Nombre y apellidos como figuran en el DNI. Los trabajadores migrados del Excel tienen aquí su apodo hasta que lo completes."
    },
    {
     "key": "alias",
     "label": "Apodo o nombre en el Excel",
     "type": "text",
     "list": true,
     "help": "Cómo se le conoce en obra. Sirve para buscarlo."
    },
    {
     "key": "dni",
     "label": "DNI / CE",
     "type": "text",
     "list": true
    },
    {
     "key": "cargo",
     "label": "Categoría / cargo",
     "type": "select",
     "options": [
      "Supervisor de obra",
      "Supervisor de arquitectura",
      "Supervisor de ingeniería",
      "Administración",
      "Maestro de obra",
      "Operario",
      "Oficial",
      "Peón",
      "Residente",
      "Administrativo",
      "Especialista / destajero",
      "Cuadrilla",
      "Otro"
     ],
     "list": true
    },
    {
     "key": "modalidad",
     "label": "Modalidad de pago",
     "type": "select",
     "options": [
      "Planilla",
      "Jornal / destajo",
      "Recibo por honorarios"
     ],
     "required": true,
     "list": true
    },
    {
     "key": "tarifa",
     "label": "Jornal diario o sueldo mensual",
     "type": "money",
     "list": true
    },
    {
     "key": "obra_id",
     "label": "Obra actual",
     "type": "ref",
     "ref": "Obras"
    },
    {
     "key": "telefono",
     "label": "Celular",
     "type": "tel"
    },
    {
     "key": "banco_cuenta",
     "label": "Banco y cuenta",
     "type": "text"
    },
    {
     "key": "sctr",
     "label": "Tiene SCTR vigente",
     "type": "bool"
    },
    {
     "key": "fecha_ingreso",
     "label": "Fecha de ingreso",
     "type": "date"
    },
    {
     "key": "activo",
     "label": "Activo",
     "type": "bool",
     "default": true,
     "list": true
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Planilla": {
   "prefix": "PLA",
   "label": "Pagos de planilla",
   "singular": "pago",
   "title": "periodo",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "fecha_pago",
     "label": "Fecha de pago",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "trabajador_id",
     "label": "Trabajador",
     "type": "ref",
     "ref": "Trabajadores",
     "required": true,
     "list": true
    },
    {
     "key": "obra_id",
     "label": "Obra",
     "type": "ref",
     "ref": "Obras",
     "list": true,
     "help": "Vacío = personal administrativo (gasto operativo)."
    },
    {
     "key": "periodo",
     "label": "Periodo / semana",
     "type": "text",
     "required": true,
     "list": true,
     "placeholder": "2026-11 S2"
    },
    {
     "key": "dias",
     "label": "Días trabajados",
     "type": "number"
    },
    {
     "key": "monto_bruto",
     "label": "Monto bruto",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "descuentos",
     "label": "Descuentos (AFP/ONP, adelantos)",
     "type": "money"
    },
    {
     "key": "monto_neto",
     "label": "Neto pagado",
     "type": "calc",
     "list": true
    },
    {
     "key": "medio_pago",
     "label": "Medio de pago",
     "type": "select",
     "optionsFrom": "medios_pago"
    },
    {
     "key": "archivo_url",
     "label": "Boleta / constancia",
     "type": "file"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Financiamiento": {
   "prefix": "FIN",
   "label": "Financiamiento",
   "singular": "préstamo o aporte de capital",
   "title": "prestamista",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "fecha",
     "label": "Fecha en que entró el dinero",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "prestamista",
     "label": "Quién prestó o aportó",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "tipo",
     "label": "Tipo",
     "type": "select",
     "options": [
      "Préstamo de tercero",
      "Aporte del socio",
      "Préstamo bancario"
     ],
     "default": "Préstamo de tercero",
     "required": true,
     "list": true
    },
    {
     "key": "obra_id",
     "label": "Obra que financia",
     "type": "ref",
     "ref": "Obras",
     "list": true,
     "help": "Vacío = capital para la empresa en general."
    },
    {
     "key": "monto",
     "label": "Monto recibido",
     "type": "money",
     "required": true,
     "list": true
    },
    {
     "key": "tasa_anual",
     "label": "Interés anual (%)",
     "type": "percent",
     "help": "0 si es sin intereses. Por defecto se propone el parámetro interes_prestamo_anual (12 %). Interés simple por días."
    },
    {
     "key": "fecha_devolucion_prevista",
     "label": "Fecha prevista de devolución",
     "type": "date",
     "list": true
    },
    {
     "key": "fecha_devolucion",
     "label": "Fecha en que se devolvió",
     "type": "date"
    },
    {
     "key": "monto_devuelto",
     "label": "Capital devuelto",
     "type": "money"
    },
    {
     "key": "interes_calculado",
     "label": "Interés a pagar",
     "type": "calc",
     "list": true
    },
    {
     "key": "intereses_pagados",
     "label": "Intereses pagados",
     "type": "money",
     "help": "Los intereses sí son gasto (financiero). El capital devuelto no es gasto de obra."
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Vigente",
      "Devuelto parcial",
      "Devuelto"
     ],
     "default": "Vigente",
     "list": true
    },
    {
     "key": "medio",
     "label": "Cuenta / medio",
     "type": "select",
     "optionsFrom": "medios_pago"
    },
    {
     "key": "archivo_url",
     "label": "Constancia o contrato",
     "type": "file"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Impuestos": {
   "prefix": "IMP",
   "label": "Impuestos y tributos",
   "singular": "tributo",
   "title": "tributo",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "periodo",
     "label": "Periodo tributario",
     "type": "text",
     "required": true,
     "list": true,
     "placeholder": "2026-11"
    },
    {
     "key": "tributo",
     "label": "Tributo",
     "type": "select",
     "optionsFrom": "tributos",
     "required": true,
     "list": true
    },
    {
     "key": "fecha_vencimiento",
     "label": "Vence",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "monto",
     "label": "Monto",
     "type": "money",
     "list": true
    },
    {
     "key": "pagado_con_detracciones",
     "label": "Pagado con fondos de detracción",
     "type": "bool"
    },
    {
     "key": "fecha_pago",
     "label": "Fecha de pago",
     "type": "date",
     "list": true
    },
    {
     "key": "nro_operacion",
     "label": "N.º de orden / operación",
     "type": "text"
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Pendiente",
      "Pagado",
      "Fraccionado",
      "Observado"
     ],
     "default": "Pendiente",
     "list": true
    },
    {
     "key": "archivo_url",
     "label": "Constancia",
     "type": "file"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Clientes": {
   "prefix": "CLI",
   "label": "Clientes",
   "singular": "cliente",
   "title": "razon_social",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "razon_social",
     "label": "Nombre o razón social",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "tipo",
     "label": "Tipo",
     "type": "select",
     "options": [
      "Club / asociación",
      "Empresa",
      "Persona natural",
      "Entidad pública"
     ],
     "list": true
    },
    {
     "key": "ruc_dni",
     "label": "RUC / DNI",
     "type": "text",
     "list": true
    },
    {
     "key": "contacto",
     "label": "Persona de contacto",
     "type": "text",
     "list": true
    },
    {
     "key": "cargo",
     "label": "Cargo del contacto",
     "type": "text"
    },
    {
     "key": "telefono",
     "label": "Celular",
     "type": "tel",
     "list": true
    },
    {
     "key": "email",
     "label": "Correo",
     "type": "email"
    },
    {
     "key": "direccion",
     "label": "Dirección",
     "type": "text"
    },
    {
     "key": "departamento",
     "label": "Departamento",
     "type": "select",
     "optionsFrom": "departamentos"
    },
    {
     "key": "origen",
     "label": "¿Cómo llegó?",
     "type": "select",
     "optionsFrom": "origenes"
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Activo",
      "Inactivo"
     ],
     "default": "Activo",
     "list": true
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Leads": {
   "prefix": "LEA",
   "label": "Leads / prospectos",
   "singular": "lead",
   "title": "nombre",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "nombre",
     "label": "Nombre",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "empresa",
     "label": "Empresa / club",
     "type": "text",
     "list": true
    },
    {
     "key": "telefono",
     "label": "Celular",
     "type": "tel",
     "list": true
    },
    {
     "key": "email",
     "label": "Correo",
     "type": "email"
    },
    {
     "key": "origen",
     "label": "¿Cómo llegó?",
     "type": "select",
     "optionsFrom": "origenes",
     "list": true
    },
    {
     "key": "servicio",
     "label": "Servicio de interés",
     "type": "select",
     "optionsFrom": "tipos_servicio",
     "list": true
    },
    {
     "key": "monto_estimado",
     "label": "Monto estimado",
     "type": "money",
     "list": true
    },
    {
     "key": "etapa",
     "label": "Etapa",
     "type": "select",
     "options": [
      "Nuevo",
      "Contactado",
      "Visita técnica",
      "Cotización enviada",
      "Negociación",
      "Ganado",
      "Perdido"
     ],
     "default": "Nuevo",
     "list": true
    },
    {
     "key": "proximo_contacto",
     "label": "Próximo contacto",
     "type": "date",
     "list": true
    },
    {
     "key": "cliente_id",
     "label": "Cliente (al ganar)",
     "type": "ref",
     "ref": "Clientes"
    },
    {
     "key": "notas",
     "label": "Notas / historial",
     "type": "textarea"
    }
   ]
  },
  "Alertas": {
   "prefix": "ALE",
   "label": "Alarmas",
   "singular": "alarma",
   "title": "titulo",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "titulo",
     "label": "Título",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "tipo",
     "label": "Tipo",
     "type": "select",
     "options": [
      "Cobro de garantía",
      "Cobro de factura",
      "Pago de planilla",
      "Impuesto",
      "Rendición de caja chica",
      "Seguimiento de lead",
      "Personalizada"
     ],
     "required": true,
     "list": true
    },
    {
     "key": "fecha",
     "label": "Fecha",
     "type": "date",
     "required": true,
     "list": true
    },
    {
     "key": "recurrencia",
     "label": "Se repite",
     "type": "select",
     "options": [
      "No",
      "Semanal",
      "Quincenal",
      "Mensual",
      "Anual"
     ],
     "default": "No",
     "list": true
    },
    {
     "key": "anticipacion_dias",
     "label": "Avisar con (días de anticipación)",
     "type": "number",
     "default": 3
    },
    {
     "key": "obra_id",
     "label": "Obra relacionada",
     "type": "ref",
     "ref": "Obras"
    },
    {
     "key": "monto",
     "label": "Monto (opcional)",
     "type": "money"
    },
    {
     "key": "whatsapp",
     "label": "Enviar también por WhatsApp",
     "type": "bool",
     "default": true
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Activa",
      "Completada",
      "Cancelada"
     ],
     "default": "Activa",
     "list": true
    },
    {
     "key": "ultima_notificacion",
     "label": "Última notificación",
     "type": "calc"
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Pendientes": {
   "prefix": "PEN",
   "label": "Pendientes por confirmar",
   "singular": "pendiente",
   "title": "tema",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "tema",
     "label": "Tema",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "detalle",
     "label": "Detalle",
     "type": "textarea",
     "list": true
    },
    {
     "key": "responsable",
     "label": "Quién confirma",
     "type": "text",
     "list": true
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Pendiente",
      "Resuelto"
     ],
     "default": "Pendiente",
     "list": true
    },
    {
     "key": "respuesta",
     "label": "Respuesta / decisión",
     "type": "textarea"
    }
   ]
  },
  "Biblioteca": {
   "prefix": "BIB",
   "label": "Biblioteca legal",
   "singular": "documento",
   "title": "titulo",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id",
     "list": true
    },
    {
     "key": "titulo",
     "label": "Título",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "categoria",
     "label": "Categoría",
     "type": "select",
     "options": [
      "Tributario",
      "Laboral",
      "Construcción",
      "Contratos",
      "Interno",
      "Novedad"
     ],
     "required": true,
     "list": true
    },
    {
     "key": "entidad",
     "label": "Entidad",
     "type": "text",
     "list": true
    },
    {
     "key": "numero_norma",
     "label": "Norma / referencia",
     "type": "text"
    },
    {
     "key": "url_fuente",
     "label": "URL de la fuente oficial",
     "type": "text",
     "help": "Se descarga y compara cada 5 días si 'Actualizar automáticamente' está activo."
    },
    {
     "key": "tipo_fuente",
     "label": "Tipo de fuente",
     "type": "select",
     "options": [
      "pdf",
      "html",
      "manual"
     ],
     "default": "html"
    },
    {
     "key": "drive_url",
     "label": "Copia en Drive",
     "type": "text"
    },
    {
     "key": "fecha_publicacion",
     "label": "Fecha de publicación",
     "type": "date"
    },
    {
     "key": "fecha_verificacion",
     "label": "Última verificación",
     "type": "date",
     "list": true
    },
    {
     "key": "hash",
     "label": "Huella de la versión",
     "type": "text"
    },
    {
     "key": "estado",
     "label": "Estado",
     "type": "select",
     "options": [
      "Vigente",
      "Actualizado",
      "Por revisar",
      "Error",
      "Derogado"
     ],
     "default": "Vigente",
     "list": true
    },
    {
     "key": "resumen",
     "label": "Resumen",
     "type": "textarea"
    },
    {
     "key": "actualizar_auto",
     "label": "Actualizar automáticamente",
     "type": "bool",
     "default": true
    },
    {
     "key": "notas",
     "label": "Notas",
     "type": "textarea"
    }
   ]
  },
  "Usuarios": {
   "prefix": "USR",
   "label": "Usuarios",
   "singular": "usuario",
   "title": "nombre",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "email",
     "label": "Correo Google",
     "type": "email",
     "required": true,
     "list": true
    },
    {
     "key": "nombre",
     "label": "Nombre",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "rol",
     "label": "Rol",
     "type": "select",
     "options": [
      "gerente",
      "secretaria",
      "contador",
      "residente"
     ],
     "required": true,
     "list": true
    },
    {
     "key": "obras_asignadas",
     "label": "Obras asignadas (solo residente)",
     "type": "text",
     "placeholder": "OBR-0001, OBR-0002"
    },
    {
     "key": "whatsapp",
     "label": "WhatsApp para alarmas",
     "type": "tel",
     "placeholder": "+51 9XX XXX XXX"
    },
    {
     "key": "activo",
     "label": "Activo",
     "type": "bool",
     "default": true,
     "list": true
    }
   ]
  },
  "Parametros": {
   "prefix": "PAR",
   "label": "Parámetros",
   "singular": "parámetro",
   "title": "clave",
   "keyField": "clave",
   "fields": [
    {
     "key": "clave",
     "label": "Clave",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "valor",
     "label": "Valor",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "descripcion",
     "label": "Descripción / base legal",
     "type": "textarea",
     "list": true
    }
   ]
  },
  "Listas": {
   "prefix": "LIS",
   "label": "Listas desplegables",
   "singular": "opción",
   "title": "valor",
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "lista",
     "label": "Lista",
     "type": "select",
     "options": [
      "categorias_obra",
      "categorias_operativas",
      "medios_pago",
      "departamentos",
      "tipos_servicio",
      "tributos",
      "origenes"
     ],
     "required": true,
     "list": true
    },
    {
     "key": "valor",
     "label": "Valor",
     "type": "text",
     "required": true,
     "list": true
    },
    {
     "key": "orden",
     "label": "Orden",
     "type": "number"
    }
   ]
  },
  "Auditoria": {
   "prefix": "AUD",
   "label": "Auditoría",
   "singular": "evento",
   "title": "accion",
   "readonly": true,
   "fields": [
    {
     "key": "id",
     "label": "ID",
     "type": "id"
    },
    {
     "key": "fecha_hora",
     "label": "Fecha y hora",
     "type": "text",
     "list": true
    },
    {
     "key": "usuario",
     "label": "Usuario",
     "type": "text",
     "list": true
    },
    {
     "key": "accion",
     "label": "Acción",
     "type": "text",
     "list": true
    },
    {
     "key": "hoja",
     "label": "Módulo",
     "type": "text",
     "list": true
    },
    {
     "key": "registro_id",
     "label": "Registro",
     "type": "text",
     "list": true
    },
    {
     "key": "cambios",
     "label": "Cambios",
     "type": "textarea",
     "list": true
    },
    {
     "key": "motivo",
     "label": "Motivo",
     "type": "text",
     "list": true
    }
   ]
  }
 }
};

var SEED = {
 "parametros": [
  [
   "razon_social",
   "H2A ARQUITECTOS S.A.C.",
   "Según Consulta RUC SUNAT."
  ],
  [
   "ruc_empresa",
   "20607819191",
   "RUC activo y habido. Emisor electrónico desde 10/07/2021 (Factura Portal SUNAT)."
  ],
  [
   "ultimo_digito_ruc",
   "1",
   "Define las fechas del cronograma mensual de SUNAT."
  ],
  [
   "regimen_tributario",
   "POR CONFIRMAR",
   "La Consulta RUC pública no muestra el régimen. Confirmar con el contador (MYPE Tributario, Régimen General o RER)."
  ],
  [
   "igv",
   "18",
   "IGV 16 % + IPM 2 % (TUO de la Ley del IGV)."
  ],
  [
   "uit",
   "5500",
   "UIT 2026 - D.S. N.° 301-2025-EF."
  ],
  [
   "rmv",
   "1230",
   "Remuneración mínima vital desde el 01/10/2026 - D.S. N.° 015-2026-TR (segundo tramo a S/ 1,300 pendiente de decreto)."
  ],
  [
   "detraccion_construccion",
   "4",
   "SPOT - Anexo 3 R.S. 183-2004/SUNAT: contratos de construcción."
  ],
  [
   "detraccion_servicios",
   "12",
   "SPOT - Anexo 3: demás servicios gravados con IGV (remodelación, pintura, mantenimiento)."
  ],
  [
   "detraccion_monto_minimo",
   "700",
   "La detracción aplica a operaciones mayores a S/ 700."
  ],
  [
   "detraccion_redondeo",
   "entero",
   "El depósito de detracción se hace sin decimales (redondeo a entero)."
  ],
  [
   "garantia_tasa",
   "10",
   "Retención de garantía que aplica el club (fondo de garantía contractual)."
  ],
  [
   "garantia_base",
   "total",
   "Base de cálculo de la garantía: 'total' (total de la factura) o 'neto' (después de detracción). PENDIENTE DE CONFIRMAR."
  ],
  [
   "credito_dias",
   "7",
   "Días de crédito de las facturas: la fecha esperada de pago se calcula como fecha de emisión + estos días."
  ],
  [
   "interes_prestamo_anual",
   "12",
   "Interés anual por defecto de los préstamos o aportes de capital (interés simple por días)."
  ],
  [
   "dias_alerta_cobro",
   "30",
   "Días después de la emisión para alertar una factura no cobrada."
  ],
  [
   "dias_alerta_detraccion",
   "15",
   "Días después de la emisión para alertar una detracción no registrada."
  ],
  [
   "dias_rendicion_caja_chica",
   "7",
   "Plazo por defecto para rendir una caja chica."
  ],
  [
   "presupuesto_alerta_pct",
   "90",
   "Alertar cuando el gasto de una obra supere este % del presupuesto."
  ],
  [
   "notificar_email",
   "Sí",
   "Enviar resumen diario de alarmas por correo al gerente."
  ],
  [
   "whatsapp_activo",
   "No",
   "Se activará cuando se conecte la API de WhatsApp."
  ],
  [
   "drive_carpeta_id",
   "",
   "ID de la carpeta de Google Drive de la empresa donde se guardan los comprobantes."
  ],
  [
   "ia_modelo",
   "claude-opus-5-5",
   "Modelo de IA del asistente (Claude Opus 5.5)."
  ],
  [
   "ia_esfuerzo",
   "medium",
   "Profundidad de razonamiento de la IA: low, medium, high. Más alto = más preciso pero más lento y costoso."
  ],
  [
   "ia_limite_diario",
   "80",
   "Máximo de consultas a la IA por usuario y por día (control de costos)."
  ],
  [
   "ia_frecuencia_dias",
   "5",
   "Cada cuántos días se actualiza la biblioteca legal (disparador instalado con instalarDisparadores)."
  ],
  [
   "ia_ultima_actualizacion",
   "",
   "Fecha y hora de la última actualización automática de la biblioteca (la llena el sistema)."
  ]
 ],
 "listas": {
  "categorias_obra": [
   "Obras preliminares – torre",
   "Obras preliminares – civiles",
   "Movimiento de tierras",
   "Obras civiles",
   "Baños",
   "Barra",
   "Pérgolas",
   "Drywall y decoración",
   "Pintura",
   "Enchapes y revestimientos",
   "Vidriería",
   "Cerrajería",
   "Instalaciones eléctricas",
   "Instalaciones sanitarias",
   "Equipamiento y mobiliario",
   "Supervisión de obra",
   "Supervisión de arquitectura",
   "Supervisión de ingeniería",
   "Administración de obra",
   "Alimentación y gastos generales de obra",
   "Mano de obra",
   "Materiales generales",
   "Alquiler de equipos",
   "Herramientas",
   "Transporte y fletes",
   "Desmonte",
   "Seguridad (EPP / SCTR)",
   "Planos y diseño 3D",
   "Visitas técnicas",
   "Otros de obra"
  ],
  "categorias_operativas": [
   "Alquiler de taller / local",
   "Contabilidad (honorarios)",
   "AFP y seguros",
   "SCTR",
   "Servicios (luz, agua, teléfono, internet)",
   "Préstamos y gastos financieros",
   "Mantenimiento de vehículos",
   "Combustible y movilidad",
   "Pago chofer / movilidad",
   "Trámites y papelería",
   "Donaciones",
   "Gastos administrativos",
   "Otros operativos"
  ],
  "medios_pago": [
   "BCP",
   "BBVA",
   "Interbank",
   "Scotiabank",
   "Banco de la Nación (detracciones)",
   "Yape / Plin",
   "Efectivo",
   "Caja chica"
  ],
  "departamentos": [
   "Lima",
   "Callao",
   "Ica",
   "Áncash",
   "Arequipa",
   "Cusco",
   "Junín",
   "La Libertad",
   "Lambayeque",
   "Piura",
   "Cajamarca",
   "Ayacucho",
   "Huancavelica",
   "Huánuco",
   "Pasco",
   "Puno",
   "Tacna",
   "Moquegua",
   "Apurímac",
   "Amazonas",
   "San Martín",
   "Loreto",
   "Ucayali",
   "Madre de Dios",
   "Tumbes"
  ],
  "tipos_servicio": [
   "Construcción",
   "Remodelación",
   "Pintura",
   "Mantenimiento",
   "Diseño y planos",
   "Supervisión"
  ],
  "tributos": [
   "IGV",
   "Renta – pago a cuenta",
   "Renta anual",
   "ESSALUD",
   "ONP",
   "AFP",
   "Renta 4.ª categoría (retención)",
   "Renta 5.ª categoría (retención)",
   "CONAFOVICER",
   "SCTR",
   "ITAN",
   "Fraccionamiento",
   "Multa",
   "Otro"
  ],
  "origenes": [
   "Club El Tumi",
   "Referido",
   "Instagram",
   "Facebook",
   "TikTok",
   "Página web",
   "WhatsApp",
   "Visita a obra",
   "Otro"
  ]
 },
 "pendientes": [
  [
   "Base de cálculo de la garantía (10 %)",
   "¿El club calcula el 10 % sobre el total de la factura o sobre el neto después de la detracción? Hoy el portal usa 'total' (parámetro garantia_base).",
   "Luis Ángel"
  ],
  [
   "Condición y plazo para cobrar la garantía",
   "Revisar el contrato con el club: ¿cuándo y cómo se devuelve el 10 %? Con eso se fija la alarma de cobro de cada obra.",
   "Luis Ángel"
  ],
  [
   "Régimen tributario de H2A",
   "MYPE Tributario, Régimen General o RER. Lo confirma el contador o la ficha RUC en SUNAT SOL.",
   "Contador"
  ],
  [
   "Actividad económica en SUNAT",
   "La actividad principal registrada es 7110 (arquitectura e ingeniería). Evaluar con el contador si agregar una actividad secundaria de construcción (CIIU 4100 / 4330).",
   "Contador"
  ],
  [
   "Correo empresarial y carpeta de Drive",
   "Crear o definir la cuenta de Google de la empresa, dueña de la Hoja Maestra y de la carpeta de comprobantes.",
   "Luis Ángel"
  ],
  [
   "Conexión de WhatsApp",
   "Elegir proveedor de la API (WhatsApp Cloud API de Meta u otro) y el número que recibirá las alarmas.",
   "Wilmer"
  ],
  [
   "Permisos detallados por rol",
   "Confirmar qué ve y qué edita cada rol (gerente, secretaria, contador, residente). Hoy se usa una propuesta inicial.",
   "Luis Ángel"
  ],
  [
   "Cronograma SUNAT (dígito 1)",
   "Cargar en Impuestos las fechas de vencimiento mensuales. Periodo dic-2026 vence el 19/01/2027 según el cronograma publicado (confirmar en SUNAT).",
   "Contador"
  ]
 ]
};

var BIBLIOTECA_SEED = {
 "nota": "Fichas iniciales de la biblioteca legal. Son resúmenes de trabajo verificados el 29/11/2026; el actualizador automático descarga el texto oficial desde url_fuente cada 5 días y la IA siempre debe recomendar confirmar en la fuente oficial.",
 "documentos": [
  {
   "id": "BIB-0001",
   "titulo": "Sistema de Detracciones (SPOT) – servicios y contratos de construcción",
   "categoria": "Tributario",
   "entidad": "SUNAT",
   "numero_norma": "R.S. N.° 183-2004/SUNAT (Anexo 3) y modificatorias (p. ej. R.S. N.° 071-2018/SUNAT)",
   "url_fuente": "https://orientacion.sunat.gob.pe/sites/default/files/inline-files/Cartilla_detracciones.pdf",
   "tipo_fuente": "pdf",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Construcción 4 %, demás servicios gravados 12 %, sobre operaciones mayores a S/ 700; el cliente deposita en la cuenta del Banco de la Nación del proveedor.",
   "texto": "Qué es: el SPOT (Sistema de Pago de Obligaciones Tributarias) obliga al cliente (adquirente o usuario del servicio) a depositar un porcentaje del importe de la operación en la cuenta de detracciones que el proveedor tiene en el Banco de la Nación.\n\nPorcentajes relevantes para H2A (Anexo 3 de la R.S. 183-2004/SUNAT): contratos de construcción: 4 %. Demás servicios gravados con IGV (incluye mantenimiento, remodelación, pintura cuando no califican como contrato de construcción, servicios de arquitectura e ingeniería, entre otros): 12 %. El Anexo 3 fue modificado varias veces (por ejemplo R.S. 071-2018/SUNAT); confirmar siempre la versión vigente en el portal de SUNAT.\n\nMonto mínimo: la detracción aplica cuando el importe de la operación es mayor a S/ 700.\n\nBase: el porcentaje se aplica sobre el importe total de la operación, es decir el total de la factura incluido el IGV. El depósito se realiza sin decimales (redondeo a soles enteros).\n\nOportunidad del depósito en servicios y construcción: a cargo del usuario del servicio, hasta la fecha de pago parcial o total al prestador o dentro del quinto día hábil del mes siguiente a aquel en que se anotó el comprobante en el Registro de Compras, lo que ocurra primero (verificar en la norma vigente).\n\nUso de los fondos: el titular de la cuenta (H2A) puede usar el saldo para pagar sus tributos y aportes administrados por SUNAT. Si quedan saldos, se puede solicitar su liberación siguiendo el procedimiento de SUNAT.\n\nRiesgos 2026: el D. Leg. N.° 1713 permite a SUNAT embargar fondos de las cuentas de detracciones cuando existe deuda tributaria exigible. El D. Leg. N.° 1716 tipifica como delito falsificar o alterar constancias de depósito de detracción o presentar constancias falsas.\n\nControl recomendado en el portal: por cada factura, registrar la detracción esperada y marcar el depósito cuando aparezca en la cuenta del Banco de la Nación; el portal alerta si pasan más de 15 días sin verificar."
  },
  {
   "id": "BIB-0002",
   "titulo": "Impuesto General a las Ventas (IGV) – tasa y crédito fiscal",
   "categoria": "Tributario",
   "entidad": "SUNAT / MEF",
   "numero_norma": "TUO de la Ley del IGV e ISC – D.S. N.° 055-99-EF y modificatorias",
   "url_fuente": "https://www.sunat.gob.pe/legislacion/igv/tuo.html",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Tasa total 18 % (16 % IGV + 2 % IPM). El crédito fiscal exige comprobante válido, anotado en el Registro de Compras y que la operación sea real.",
   "texto": "Tasa: 18 % en total, compuesta por 16 % de IGV y 2 % de Impuesto de Promoción Municipal (IPM).\n\nCálculo con precio que incluye IGV: base imponible = total / 1.18; IGV = total − base imponible. Ejemplo: factura de S/ 250,000 → base S/ 211,864.41 e IGV S/ 38,135.59.\n\nCrédito fiscal: el IGV de las compras se puede usar como crédito fiscal si el gasto es costo o gasto para efectos de renta, está sustentado con un comprobante de pago válido que discrimine el impuesto, está anotado en el Registro de Compras y la operación es real (fehaciente). Las operaciones no reales o con comprobantes falsos no dan derecho a crédito fiscal y además generan sanciones.\n\nContratos de construcción: están gravados con IGV. El nacimiento de la obligación tributaria en contratos de construcción se produce en la fecha de emisión del comprobante o en la fecha de percepción del ingreso (incluidos los adelantos), lo que ocurra primero.\n\nTexto oficial consolidado: sunat.gob.pe/legislacion/igv/tuo.html (el PDF consolidado indica su fecha de actualización; revisar modificatorias posteriores)."
  },
  {
   "id": "BIB-0003",
   "titulo": "Régimen MYPE Tributario (RMT)",
   "categoria": "Tributario",
   "entidad": "SUNAT / MEF",
   "numero_norma": "D. Leg. N.° 1269",
   "url_fuente": "https://www.gob.pe/6990-regimen-mype-tributario-rmt",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Para ingresos netos anuales de hasta 1,700 UIT. Renta anual: 10 % hasta 15 UIT de renta neta y 29.5 % por el exceso. Pagos a cuenta: 1 % si los ingresos no superan 300 UIT; coeficiente o 1.5 % por encima.",
   "texto": "Quiénes: micro y pequeñas empresas (personas naturales o jurídicas) cuyos ingresos netos no superen 1,700 UIT en el ejercicio. Con UIT 2026 de S/ 5,500, el tope equivale a S/ 9,350,000.\n\nImpuesto a la Renta anual (escala progresiva acumulativa sobre la renta neta): hasta 15 UIT, 10 %; por el exceso de 15 UIT, 29.5 %.\n\nPagos a cuenta mensuales: si los ingresos netos anuales no superan 300 UIT, 1 % de los ingresos netos del mes (la suspensión solo es posible desde agosto). Por encima de 300 UIT y hasta 1,700 UIT, se aplica el coeficiente o 1.5 %, según las reglas del Régimen General.\n\nRelación con H2A: el régimen de H2A ARQUITECTOS S.A.C. está pendiente de confirmar con el contador."
  },
  {
   "id": "BIB-0004",
   "titulo": "Impuesto a la Renta – Régimen General (tasas empresariales)",
   "categoria": "Tributario",
   "entidad": "SUNAT",
   "numero_norma": "TUO de la Ley del Impuesto a la Renta – D.S. N.° 179-2004-EF",
   "url_fuente": "https://renta.sunat.gob.pe/empresas/tasas-de-impuesto",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Tasa del 29.5 % sobre la renta neta. Pagos a cuenta mensuales con coeficiente o 1.5 % de los ingresos netos.",
   "texto": "Tasa del Impuesto a la Renta de tercera categoría en el Régimen General: 29.5 % sobre la renta neta imponible.\n\nPagos a cuenta: mensualmente, el mayor o el que corresponda entre el sistema de coeficiente y el 1.5 % de los ingresos netos, según las reglas del artículo 85 de la Ley y sus modificaciones.\n\nGastos deducibles: deben ser causales (necesarios para generar renta o mantener la fuente), estar sustentados con comprobantes válidos y cumplir los criterios de razonabilidad, generalidad (en gastos de personal) y fehaciencia. Los pagos mayores a S/ 2,000 o US$ 500 deben bancarizarse (usar medios de pago) para no perder el gasto y el crédito fiscal.\n\nRecomendación para el portal: registrar en cada gasto el tipo y número de comprobante y adjuntar el archivo; el portal marca los gastos 'sin comprobante' o 'por regularizar'."
  },
  {
   "id": "BIB-0005",
   "titulo": "Unidad Impositiva Tributaria (UIT) 2026",
   "categoria": "Tributario",
   "entidad": "MEF",
   "numero_norma": "D.S. N.° 301-2025-EF",
   "url_fuente": "https://lpderecho.pe/valor-uit-2026-decreto-supremo-301-2025-ef/",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "UIT 2026 = S/ 5,500, vigente desde el 1 de enero de 2026 (sube desde S/ 5,350).",
   "texto": "Valor de la UIT para el ejercicio 2026: S/ 5,500, aprobado por D.S. N.° 301-2025-EF y vigente desde el 01/01/2026. En 2025 era S/ 5,350.\n\nLa UIT es la referencia para límites de regímenes tributarios (por ejemplo, 1,700 UIT en el RMT), multas, deducciones y obligaciones formales. El valor de 2027 se publica normalmente en diciembre: el actualizador automático lo buscará y lo propondrá como novedad."
  },
  {
   "id": "BIB-0006",
   "titulo": "Remuneración Mínima Vital (RMV)",
   "categoria": "Laboral",
   "entidad": "MTPE",
   "numero_norma": "D.S. N.° 015-2026-TR",
   "url_fuente": "https://elperuano.pe/noticia/305879-desde-hoy-rige-la-nueva-rmv-sueldo-minimo-sube-a-s-1230-y-cambia-otros-conceptos-laborales",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "RMV de S/ 1,230 desde el 01/10/2026; un segundo tramo hasta S/ 1,300 queda pendiente de un nuevo decreto supremo.",
   "texto": "El D.S. N.° 015-2026-TR (publicado el 28/09/2026) aprobó un incremento total de S/ 170 en la RMV del régimen privado, de S/ 1,130 a S/ 1,300, en dos tramos. Primer tramo: S/ 1,230 desde el 1 de octubre de 2026. Segundo tramo: S/ 70 adicionales hasta S/ 1,300, que se fijará con un nuevo decreto supremo (se mencionó el primer semestre de 2027).\n\nImpacto: afecta a trabajadores administrativos en planilla que ganan la mínima, la asignación familiar (10 % de la RMV) y otros conceptos referenciados. El personal de construcción civil tiene su propio jornal fijado por convenio colectivo."
  },
  {
   "id": "BIB-0007",
   "titulo": "Cronograma de obligaciones mensuales SUNAT 2026 – RUC terminado en 1",
   "categoria": "Tributario",
   "entidad": "SUNAT",
   "numero_norma": "Cronograma de obligaciones mensuales – ejercicio 2026",
   "url_fuente": "https://www.sunat.gob.pe/orientacion/cronogramas/2026/cObligacionMensual2026.html",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Las fechas dependen del último dígito del RUC (H2A: 1). El periodo diciembre 2026 vence el martes 19/01/2027 según el cronograma publicado.",
   "texto": "La declaración y el pago mensual (IGV, pagos a cuenta de renta, retenciones, PLAME) vencen según el último dígito del RUC. H2A ARQUITECTOS S.A.C. tiene RUC 20607819191: último dígito 1.\n\nPeriodo diciembre 2026: vence el martes 19 de enero de 2027 para RUC terminado en 1, según el cronograma difundido (confirmar en la tabla oficial de SUNAT).\n\nSi el domicilio fiscal está en una zona declarada en emergencia, SUNAT puede prorrogar los vencimientos. El actualizador revisa esta página cada 5 días."
  },
  {
   "id": "BIB-0008",
   "titulo": "Ley Penal Tributaria y comprobantes falsos – reforma D. Leg. 1716",
   "categoria": "Tributario",
   "entidad": "Poder Ejecutivo",
   "numero_norma": "D. Leg. N.° 813 (Ley Penal Tributaria), modificado por D. Leg. N.° 1716 (04/02/2026)",
   "url_fuente": "https://lpderecho.pe/reforma-de-la-ley-penal-tributaria-dl-1716-actualiza-tipos-vinculados-a-comprobantes-electronicos-y-crea-un-delito-especifico-sobre-el-spot-detracciones/",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Actualiza los delitos vinculados a comprobantes de pago (incluidos los electrónicos), crea el artículo 5-E sobre constancias de detracción falsas y sanciona brindar información falsa al RUC.",
   "texto": "Publicación: D. Leg. N.° 1716, El Peruano, 4 de febrero de 2026. Modifica el artículo 5-A y el numeral 1 del artículo 7 del D. Leg. 813 e incorpora el artículo 5-E.\n\nPuntos clave: (1) actualiza los tipos penales relacionados con comprobantes de pago para incluir los comprobantes electrónicos; (2) el artículo 5-E tipifica la falsificación o alteración de constancias de depósito de detracciones y la presentación de constancias falsas (las notas de prensa mencionan penas de hasta 8 años); (3) sanciona penalmente proporcionar información falsa para inscribirse o modificar datos en el RUC.\n\nRelevancia práctica: usar comprobantes que no corresponden a operaciones reales (por ejemplo, 'comprar facturas' para sustentar costos) puede acarrear reparos del gasto y del crédito fiscal, multas y responsabilidad penal. Cualquier gasto descrito así debe revisarse con el contador."
  },
  {
   "id": "BIB-0009",
   "titulo": "Construcción civil 2026 – jornales, beneficios y seguridad",
   "categoria": "Laboral",
   "entidad": "MTPE / CAPECO – FTCCP",
   "numero_norma": "Convenio colectivo de construcción civil 2026; Ley N.° 26790 y D.S. N.° 003-98-SA (SCTR)",
   "url_fuente": "https://elperuano.pe/noticia/307610-construccion-civil-conoce-los-jornales-basicos-y-los-derechos-laborales-que-te-corresponden-en-2026",
   "tipo_fuente": "html",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Jornales básicos 2026: operario S/ 89.30, oficial S/ 69.75, peón S/ 62.80. El fondo de capacitación sube a 0.45 % del jornal. El SCTR es obligatorio para actividades de riesgo como la construcción.",
   "texto": "Jornales básicos diarios 2026 según el convenio difundido por El Peruano (vigente del 1 de enero al 31 de diciembre de 2026): operario S/ 89.30, oficial S/ 69.75, peón S/ 62.80.\n\nFondo para la Capacitación de la Construcción: desde el 1 de enero de 2026, el aporte de los empleadores es 0.45 % del jornal básico diario.\n\nOtros conceptos del régimen (verificar porcentajes en el convenio oficial): Bonificación Unificada de Construcción (BUC) de alrededor de 30 % a 32 % del jornal según categoría (las fuentes difieren); bonificación por altura (se reporta un aumento al 8 % del jornal); la CTS del régimen se deposita en la cuenta administrada por CONAFOVICER y se puede retirar al término de cada obra.\n\nSeguro Complementario de Trabajo de Riesgo (SCTR): la Ley 26790 y su reglamento (D.S. 003-98-SA) lo hacen obligatorio para quienes realizan actividades de alto riesgo, entre ellas la construcción. Cubre salud y pensión por accidentes de trabajo y enfermedades profesionales. El portal alerta si un trabajador asignado a una obra no tiene SCTR registrado.\n\nSeguridad en obra: aplica la Ley 29783 de Seguridad y Salud en el Trabajo y la Norma G.050 'Seguridad durante la construcción' del Reglamento Nacional de Edificaciones."
  },
  {
   "id": "BIB-0010",
   "titulo": "Contrato de obra y garantía – Código Civil",
   "categoria": "Contratos",
   "entidad": "Código Civil",
   "numero_norma": "Código Civil, arts. 1771 a 1789 (contrato de obra) y art. 2001 (prescripción)",
   "url_fuente": "https://spij.minjus.gob.pe/",
   "tipo_fuente": "manual",
   "fecha_verificacion": "2026-11-29",
   "resumen": "El contratista responde 5 años por destrucción, ruina o vicios graves (art. 1784). La retención de garantía en obras privadas depende de lo pactado: documentar la recepción y pedir la devolución por escrito.",
   "texto": "Contrato de obra (arts. 1771 y siguientes): el contratista se obliga a hacer una obra determinada y el comitente a pagarle una retribución.\n\nResponsabilidad del contratista (art. 1784): si en el curso de los cinco años desde su aceptación la obra se destruye total o parcialmente, o presenta evidente peligro de ruina o graves defectos por vicio de la construcción, el contratista es responsable ante el comitente o sus herederos, siempre que se le avise dentro de los seis meses siguientes al descubrimiento.\n\nRetención de garantía en obras privadas (como el 10 % que retiene el club): no tiene una regla legal única; rige lo pactado en el contrato o en las órdenes de compra o servicio (porcentaje, plazo y condición de devolución). Buenas prácticas: (1) dejar por escrito el porcentaje, la base de cálculo y la condición de devolución; (2) firmar un acta de recepción o conformidad de obra con fecha; (3) cumplida la condición, solicitar la devolución por carta o correo con el detalle de las facturas y los montos retenidos; (4) registrar la fecha de cobro en el portal para que la alarma avise.\n\nPrescripción: la acción personal para exigir el pago prescribe a los 10 años (art. 2001, inciso 1), pero no conviene esperar: cobrar a tiempo evita malentendidos con el cliente.\n\nEste resumen no reemplaza la revisión de un abogado sobre el contrato específico."
  },
  {
   "id": "BIB-0011",
   "titulo": "Comprobantes de pago electrónicos de H2A",
   "categoria": "Tributario",
   "entidad": "SUNAT",
   "numero_norma": "Reglamento de Comprobantes de Pago (R.S. N.° 007-99/SUNAT) y SEE – SOL",
   "url_fuente": "https://e-consultaruc.sunat.gob.pe/",
   "tipo_fuente": "manual",
   "fecha_verificacion": "2026-11-29",
   "resumen": "H2A es emisor electrónico desde el 10/07/2021 (factura portal), con boleta portal desde el 27/07/2022 y guía electrónica desde el 07/02/2022.",
   "texto": "Según la Consulta RUC (29/11/2026): H2A ARQUITECTOS S.A.C., RUC 20607819191, activo y habido, domicilio fiscal en Comas, Lima. Actividad principal CIIU 7110 (arquitectura e ingeniería). Sistema de emisión electrónica: FACTURA PORTAL desde 10/07/2021 y BOLETA PORTAL desde 27/07/2022; guía de remisión electrónica desde 07/02/2022. No figura en padrones de agentes de retención o percepción.\n\nLas facturas emitidas desde el portal de SUNAT (SEE – SOL) usan series que empiezan con E (por ejemplo E001). Registrar en el portal la serie y el número exactos permite cruzar facturación, detracciones y cobros.\n\nRecomendación: evaluar con el contador agregar una actividad secundaria de construcción (CIIU 4100 o 4330), porque la actividad declarada es solo de arquitectura e ingeniería."
  },
  {
   "id": "BIB-0012",
   "titulo": "Licencias de edificación – Ley 29090",
   "categoria": "Construcción",
   "entidad": "Ministerio de Vivienda / municipalidades",
   "numero_norma": "Ley N.° 29090, Ley de Regulación de Habilitaciones Urbanas y de Edificaciones, y su reglamento",
   "url_fuente": "https://www.gob.pe/vivienda",
   "tipo_fuente": "manual",
   "fecha_verificacion": "2026-11-29",
   "resumen": "Las obras de edificación requieren licencia municipal según su modalidad (A, B, C o D), definida por el tipo, el área y la complejidad de la obra.",
   "texto": "La Ley 29090 regula los procedimientos para obtener licencias de habilitación urbana y de edificación ante la municipalidad distrital (o provincial en el Cercado). Las obras se clasifican en las modalidades A (aprobación automática con firma de profesionales), B, C y D, según el tipo de edificación, el área y el riesgo; las modalidades C y D requieren revisión de proyectos por comisión técnica o revisores urbanos.\n\nEn clubes y asociaciones privadas (como el Club El Tumi), las obras nuevas, las ampliaciones y las remodelaciones estructurales suelen requerir licencia; los trabajos menores (pintura, acabados) generalmente no. La municipalidad de cada distrito define requisitos y plazos (TUPA), por lo que cambian entre Lima y provincias.\n\nRecomendación: registrar en la obra (notas o adjunto) el número de licencia y el expediente municipal."
  }
 ]
};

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
      'Financiamiento', 'Impuestos', 'Clientes', 'Leads', 'Alertas', 'Pendientes', 'Listas', 'Parametros', 'Biblioteca'],
    editar: ['Obras', 'Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Financiamiento', 'Impuestos', 'Clientes', 'Leads', 'Alertas', 'Pendientes', 'Biblioteca'],
    anular: ['Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Financiamiento', 'Impuestos', 'Clientes', 'Leads', 'Alertas'],
    admin: false, finanzas: true
  },
  contador: {
    nombre: 'Contador',
    ver: ['Obras', 'Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Financiamiento', 'Impuestos', 'Clientes', 'Alertas', 'Pendientes', 'Listas', 'Parametros', 'Biblioteca'],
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

/* Préstamos y aportes de capital: interés simple por días, hasta la devolución (o hasta hoy si sigue vigente). */
function calcFinanciamiento(f, hoy) {
  var fin = f.fecha_devolucion || hoy || f.fecha_devolucion_prevista;
  var dias = f.fecha && fin ? Math.max(0, diasEntre(f.fecha, fin)) : 0;
  var capital = num(f.monto);
  return {
    dias: dias,
    interes_calculado: r2(capital * num(f.tasa_anual) / 100 * dias / 365),
    capital_pendiente: f.estado === 'Devuelto' ? 0 : r2(Math.max(0, capital - num(f.monto_devuelto)))
  };
}

function hoyISO() {
  var d = new Date(), mm = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
  return d.getFullYear() + '-' + mm + '-' + dd;
}

/* Campos calculados por hoja (se aplican al guardar, en el navegador y en el servidor). */
function aplicarCalculos(hoja, rec, P) {
  var extra = {};
  if (hoja === 'Facturas') {
    extra = calcFactura(rec, P);
    if (!rec.fecha_vencimiento && rec.fecha_emision) {
      extra.fecha_vencimiento = sumarDias(rec.fecha_emision, num((P || {}).credito_dias || 7));
    }
  }
  if (hoja === 'Planilla') extra = calcPlanilla(rec);
  if (hoja === 'Financiamiento') extra = { interes_calculado: calcFinanciamiento(rec, hoyISO()).interes_calculado };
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

function sumarDias(fecha, dias) {
  var d = new Date(String(fecha).slice(0, 10) + 'T00:00:00');
  d.setDate(d.getDate() + Math.round(num(dias)));
  var mm = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
  return d.getFullYear() + '-' + mm + '-' + dd;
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
    if (e.neto_pendiente > 0 && f.fecha_deposito) {
      add('bajo', 'Cobro de factura', 'Registrar el cobro de ' + f.serie_numero,
        'El cliente depositó el ' + f.fecha_deposito + ', pero falta registrar el monto recibido.', f.fecha_deposito, f.id, f.obra_id, e.neto_pendiente);
    } else if (e.neto_pendiente > 0 && ((vence !== null && vence <= 3) || (vence === null && dias >= diasCobro))) {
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
  var cajasPorResp = {};
  (D.CajaChica || []).filter(vivo).forEach(function (c) {
    if (c.estado === 'Rendida') return;
    var saldo = num(c.monto_entregado) - (rendido[c.id] || 0);
    var lim = c.fecha_limite || sumarDias(c.fecha_entrega, num(P.dias_rendicion_caja_chica || 7));
    var d = diasEntre(hoy, lim);
    if (saldo > 0 && d <= 1) {
      var k = (c.responsable || 'Sin responsable') + '|' + (c.obra_id || '');
      var g = cajasPorResp[k] = cajasPorResp[k] || { resp: c.responsable || 'Sin responsable', obra: c.obra_id || '', n: 0, saldo: 0, lim: lim, d: d, ref: c.id };
      g.n++; g.saldo += saldo;
      if (d < g.d) { g.d = d; g.lim = lim; g.ref = c.id; }
    }
  });
  Object.keys(cajasPorResp).forEach(function (k) {
    var g = cajasPorResp[k];
    add(g.d < 0 ? 'alto' : 'medio', 'Rendición de caja chica', 'Rendir caja chica de ' + g.resp,
      (g.n > 1 ? g.n + ' entregas sin rendir. ' : '') + 'Saldo sin sustentar: ' + fmtS(g.saldo), g.lim, g.ref, g.obra, g.saldo);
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

  var sinSctr = [], sinDatos = [];
  (D.Trabajadores || []).filter(vivo).forEach(function (t) {
    if (!esVerdad(t.activo)) return;
    if (t.obra_id && !esVerdad(t.sctr) && t.modalidad !== 'Recibo por honorarios' && t.cargo !== 'Cuadrilla') sinSctr.push(t);
    if (!t.dni && t.cargo !== 'Cuadrilla') sinDatos.push(t);
  });
  if (sinSctr.length === 1) {
    add('medio', 'SCTR', 'Trabajador sin SCTR: ' + sinSctr[0].nombre, 'El SCTR es obligatorio para trabajadores de construcción.', hoy, sinSctr[0].id, sinSctr[0].obra_id, 0);
  } else if (sinSctr.length > 1) {
    add('medio', 'SCTR', sinSctr.length + ' trabajadores sin SCTR', sinSctr.map(function (t) { return t.nombre; }).join(', ') + '. El SCTR es obligatorio en construcción.', hoy, 'Trabajadores', '', 0);
  }
  if (sinDatos.length) {
    add('bajo', 'Datos de trabajadores', 'Completar nombre completo y DNI de ' + sinDatos.length + ' trabajador(es)',
      sinDatos.slice(0, 12).map(function (t) { return t.nombre; }).join(', ') + (sinDatos.length > 12 ? '…' : '') + '. Planilla › Trabajadores › Corregir.', hoy, 'Trabajadores', '', 0);
  }

  (D.Financiamiento || []).filter(vivo).forEach(function (f) {
    if (f.estado === 'Devuelto') return;
    var c = calcFinanciamiento(f, hoy);
    var deuda = c.capital_pendiente + Math.max(0, c.interes_calculado - num(f.intereses_pagados));
    if (!f.fecha_devolucion_prevista) {
      add('bajo', 'Financiamiento', 'Definir fecha de devolución – ' + f.prestamista,
        'Capital pendiente ' + fmtS(c.capital_pendiente) + (num(f.tasa_anual) ? ' · interés a la fecha ' + fmtS(c.interes_calculado) : ' · sin intereses') + '.', hoy, f.id, f.obra_id, deuda);
      return;
    }
    var d = diasEntre(hoy, f.fecha_devolucion_prevista);
    if (d <= 15) {
      add(d < 0 ? 'alto' : 'medio', 'Financiamiento', (d < 0 ? 'Préstamo vencido – ' : 'Devolver préstamo – ') + f.prestamista,
        (d < 0 ? 'Venció hace ' + (-d) + ' días. ' : 'Vence en ' + d + ' días. ') + 'Capital ' + fmtS(c.capital_pendiente) + (num(f.tasa_anual) ? ' + interés ' + fmtS(c.interes_calculado) : '') + '.',
        f.fecha_devolucion_prevista, f.id, f.obra_id, deuda);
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
  calcFinanciamiento: calcFinanciamiento, sumarDias: sumarDias, hoyISO: hoyISO,
  aplicarCalculos: aplicarCalculos, diasEntre: diasEntre, sumar: sumar, porObra: porObra, estadoFactura: estadoFactura,
  facturaValida: facturaValida, resumenObra: resumenObra, proximaFecha: proximaFecha, sumarPeriodo: sumarPeriodo,
  generarAlertas: generarAlertas
};

/* En el navegador, expone las reglas como globales para ia_herramientas.js (en Apps Script ya lo son). */
if (typeof window !== 'undefined') Object.assign(window, REGLAS);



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

