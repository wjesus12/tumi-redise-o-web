/* ARCHIVO GENERADO por tools/build_gs.py — no editar a mano. */
export default {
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
