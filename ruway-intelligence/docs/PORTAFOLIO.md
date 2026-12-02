# Textos listos para portafolio, CV y LinkedIn

> Todo lo que sigue describe un **proyecto personal con datos ficticios**. Preséntalo siempre así: la honestidad suma credibilidad en entrevistas.

## Título del proyecto

**RUWAY: plataforma de inteligencia operativa con IA para una distribuidora de consumo masivo (caso simulado)**

## Viñetas para CV (elige 3–4)

- Diseñé y construí de punta a punta una plataforma de inteligencia operativa (Python, SQL/DuckDB, scikit-learn, JavaScript) que **detecta, explica, predice, simula y prioriza automatizaciones** sobre 108 mil pedidos y 828 mil eventos de proceso.
- Modelé un data warehouse en **esquema estrella** con 13 controles de calidad en SQL y una compuerta que bloquea la publicación si falla alguno.
- Desarrollé un motor de anomalías multiserie (376 series; z robusto, comparación con pares, Poisson y punto de cambio) que **recuperó 9 de 9 problemas de negocio sembrados** y priorizó incidentes por impacto en soles.
- Entrené modelos de **riesgo de pago (AUC 0,93)**, **abandono de clientes (AUC 0,79)** y **pronóstico de demanda (WAPE 8,3% vs 11,3% del método actual)** con validación temporal fuera de muestra.
- Apliqué **minería de procesos** al ciclo order-to-cash (27 variantes, 68% de camino ideal) e identifiqué que la aprobación manual de crédito causa el 55% de los incumplimientos de OTIF, aunque aprueba el 94% de los casos.
- Construí un **simulador de escenarios** con 8 palancas calibradas (incluida una frontera eficiente de inventario) y un backlog de 9 automatizaciones con **S/ 1,57 M de impacto anual estimado y payback de 2,3 meses**.
- Implementé un **copiloto de datos en lenguaje natural** (ES/EN) que responde con cifra, gráfico y el SQL equivalente para auditar cada respuesta.

## Versión corta (1 línea)

Plataforma end-to-end de BI + IA (Python, SQL, ML, process mining) que convierte datos operativos en un plan de automatización priorizado en soles: S/ 1,57 M de oportunidad anual en un caso simulado.

## Publicación para LinkedIn (borrador)

> Los tableros nos dicen *qué* pasó. Quería construir algo que dijera *por qué* y *qué hacer después*.
>
> Construí **RUWAY** ("hacer" en quechua), una plataforma de inteligencia operativa para una distribuidora ficticia de consumo masivo. Generé 23 meses de operación con un simulador causal (108 mil pedidos, 900 mil líneas, 828 mil eventos) y sembré 9 problemas reales de negocio sin que la capa analítica los conociera.
>
> El sistema:
> 🔎 **Detecta** anomalías en 376 series y las prioriza por impacto en soles (encontró los 9 problemas y uno extra).
> 🧩 **Explica** cada indicador: el margen crece menos que las ventas por un alza de costos no trasladada a precio y por descuentos fuera de política.
> 📈 **Predice** demanda, riesgo de pago, abandono de clientes y cobranza.
> 🔁 **Mapea el proceso** pedido-a-cobro: la revisión manual de crédito aprueba el 94% de los casos, pero retrasa casi 8 mil entregas al año.
> 🎛️ **Simula** 8 palancas y **prioriza** 9 automatizaciones: S/ 1,57 M de impacto anual estimado, payback de 2,3 meses.
>
> Stack: Python, DuckDB/SQL, scikit-learn, process mining, JavaScript y ECharts. Incluye un copiloto que responde en lenguaje natural y muestra el SQL detrás de cada cifra.
>
> 🔗 [enlace al demo] · 💻 [enlace al repositorio]
>
> #BusinessIntelligence #InteligenciaArtificial #Automatización #ProcessMining #DataAnalytics #MejoraDeProcesos

## Guion de 2 minutos para entrevistas

1. **Problema (20 s):** "La empresa crecía 6,9% en ventas, pero el margen solo 4,1%, el OTIF caía 6 puntos y el DSO subía 4 días. Quería saber por qué y qué automatizar primero."
2. **Enfoque (30 s):** "Construí un ciclo detectar → explicar → predecir → simular → automatizar. Primero un DWH en esquema estrella con controles de calidad; luego detección de anomalías, puentes de margen, modelos y minería de procesos."
3. **Hallazgo estrella (30 s):** "El process mining mostró que la revisión manual de crédito aprueba el 94% de los pedidos bloqueados, pero los saca del corte de despacho. Un modelo de riesgo con AUC 0,93 permite auto-aprobar el 86% con menos de la mitad de la mora promedio."
4. **Resultado (20 s):** "Nueve iniciativas priorizadas por impacto/esfuerzo, S/ 1,57 M al año, con hoja de ruta de 150 días y un simulador para que negocio pruebe supuestos."
5. **Honestidad (20 s):** "Los datos son simulados. Lo hice a propósito: sembré problemas para validar que el sistema los encuentra solo, algo imposible de comprobar con datos reales."

## Preguntas que te pueden hacer (y respuestas cortas)

- **¿Por qué no usaste Power BI?** La lógica (modelos, simulación, process mining) vive en Python/SQL y es portable: el mismo DWH y las mismas vistas KPI se pueden conectar a Power BI o Looker. La web demuestra el producto final sin licencias.
- **¿Cómo evitaste fuga de información en los modelos?** Con validación temporal: se entrena con el pasado y se prueba con el futuro. Las variables se calculan con lo conocido a la fecha de emisión (`merge_asof`).
- **¿Cómo calculaste el impacto?** Cada palanca usa datos de los últimos 12 meses y supuestos explícitos (costo de capital 12%, costo hora S/ 32, etc.), visibles y editables en el simulador.
- **¿Qué harías con datos reales?** Conectar el ERP al DWH (dbt + orquestador), recalibrar los modelos, empezar por los quick wins de la ola 1 y medir con grupo de control.
