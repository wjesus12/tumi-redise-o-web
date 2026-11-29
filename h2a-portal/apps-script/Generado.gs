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
     "label": "Fecha esperada de pago",
     "type": "date"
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
     "list": true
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
      "Maestro de obra",
      "Operario",
      "Oficial",
      "Peón",
      "Residente",
      "Administrativo",
      "Especialista / destajero",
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
   "La Consulta RUC pública no muestra el régimen. Con ingresos mayores a S/ 525,000 al año queda descartado el RER: sería MYPE Tributario o Régimen General."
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
   "MYPE Tributario o Régimen General (el RER queda descartado por el nivel de ingresos). Lo confirma el contador o la ficha RUC en SUNAT SOL.",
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
      'Impuestos', 'Clientes', 'Leads', 'Alertas', 'Pendientes', 'Listas', 'Parametros'],
    editar: ['Obras', 'Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Impuestos', 'Clientes', 'Leads', 'Alertas', 'Pendientes'],
    anular: ['Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Impuestos', 'Clientes', 'Leads', 'Alertas'],
    admin: false, finanzas: true
  },
  contador: {
    nombre: 'Contador',
    ver: ['Obras', 'Adicionales', 'Presupuesto', 'Facturas', 'Cobros', 'Gastos', 'CajaChica', 'Trabajadores', 'Planilla',
      'Impuestos', 'Clientes', 'Alertas', 'Pendientes', 'Listas', 'Parametros'],
    editar: ['Impuestos', 'Planilla', 'Alertas', 'Pendientes'],
    anular: ['Impuestos', 'Planilla'],
    admin: false, finanzas: true
  },
  residente: {
    nombre: 'Residente de obra',
    ver: ['Obras', 'Presupuesto', 'Gastos', 'CajaChica', 'Trabajadores', 'Listas', 'Parametros'],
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

