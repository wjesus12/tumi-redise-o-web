# RUWAY · Plataforma de inteligencia operativa con IA

> **Detectar → Explicar → Predecir → Simular → Automatizar.**
> Un ciclo completo de decisión sobre una distribuidora de consumo masivo: desde 900 mil líneas de pedido hasta un plan de automatización priorizado en soles.

*Ruway* significa "hacer" en quechua. La idea es pasar del tablero que muestra números a un sistema que encuentra problemas, explica por qué ocurren, anticipa lo que viene, cuantifica opciones y propone procesos automáticos con un humano en el punto justo.

> ⚠️ **Caso de portafolio con datos 100% ficticios.** *Distribuidora Qhatu S.A.C.* no existe. Los datos los genera un simulador causal construido para este proyecto. Cualquier parecido con empresas, marcas o personas reales es coincidencia.

![Resumen ejecutivo](docs/screens/01-resumen.png)

---

## El caso en 30 segundos

Qhatu vende **S/ 144 M** (ene–nov 2026, **+6,9%**), pero el margen bruto solo crece **+4,1%** y el margen % cae **0,3 pp**. El OTIF bajó de **79,6% a 73,8%** y el DSO subió de **42,4 a 46,5 días**. Los tableros tradicionales muestran *qué* pasó. RUWAY muestra *por qué* y *qué hacer*:

| Hallazgo (descubierto por la IA, no programado) | Evidencia | Impacto |
|---|---|---|
| Alza de costos de abarrotes (abril) no trasladada a precio | Punto de cambio en el margen semanal, t = 16 | S/ 1,23 M de margen |
| Un vendedor da descuentos fuera de política desde marzo | Su descuento promedia 13,1% vs 4,8% de sus pares | S/ 258 mil |
| Los bloqueos de crédito causan el 55% de los incumplimientos OTIF | El 94% de los pedidos bloqueados termina aprobado | 7.904 entregas tarde/año |
| Mayoristas de Lima Norte se deterioran en pago desde mayo | Pagan con 26 días de atraso vs 3 del resto | DSO +1,7 días solo en ese segmento |
| Quiebres estacionales de bebidas en verano | Fill rate semanal < 97,5% con política de reorden fija | S/ 146 mil en ventas perdidas |
| Lote de yogurt con falla de cadena de frío (CD Trujillo) | La tasa de devolución saltó a 36% | Calidad |
| Caída de 1 día de la integración EDI con autoservicios | Prueba de Poisson sobre pedidos diarios | Penalidades SLA |
| Entregas fallidas estructurales en Lima Sur (tarde) | 7,4% de visitas fallidas vs 5,1% del resto (prueba binomial, z = 8) | Costo logístico |
| Una zona crece por debajo del resto (emergente, no sembrado) | Crecimiento interanual vs. pares | S/ 257 mil de margen |

**Resultado:** 9 iniciativas de automatización con **S/ 1,57 M de impacto anual**, **S/ 305 mil de inversión** y **payback de 2,3 meses**, más un simulador para probar escenarios.

---

## Qué hay dentro

| Módulo | Qué hace | Técnicas |
|---|---|---|
| **Detectar** | Vigila 376 series operativas y prioriza incidentes por impacto en S/ | z robusto (mediana/MAD), comparación con pares, prueba de Poisson, punto de cambio (Welch) |
| **Explicar** | Descompone cada indicador en causas gestionables | Puente de margen a nivel SKU (volumen, mix, precio, descuento, costo), causa raíz de OTIF, árbol de crecimiento logarítmico, drivers de DSO, Pareto/ABC |
| **Predecir** | 4 modelos conectados a decisiones | Pronóstico global (armónico + gradient boosting, **WAPE 8,3%** vs 11,3% actual), riesgo de pago (**AUC 0,93**), churn (**AUC 0,79**), cobranza Monte Carlo |
| **Procesos** | Minería de procesos order-to-cash sobre 828 mil eventos | Grafo de seguimiento directo, variantes, conformidad, cuellos de botella, *touchless rate* |
| **Simular** | 8 palancas calibradas con datos reales | Frontera eficiente de inventario (simulación diaria SKU × CD), curva umbral-mora, curva de ganancia de cobranza, elasticidad |
| **Automatizar** | Backlog priorizado, hoja de ruta y retorno acumulado | Matriz impacto/esfuerzo, flujos con *human-in-the-loop*, payback |
| **Copiloto** | Preguntas en lenguaje natural (ES/EN) → cifra + gráfico + SQL | Motor semántico local sobre el modelo del DWH, listo para *function calling* con un LLM |
| **Metodología** | Transparencia técnica | Modelo estrella, 13 controles de calidad, fichas de modelos, supuestos |

### Arquitectura

```
pipeline/generate.py   Simulador causal (NumPy): 1.100 clientes, 81 SKU, 3 CD, 23 meses
        │                 demanda estacional + feriados peruanos + ciclo de vida del cliente,
        │                 inventario (s,Q) diario, reglas de crédito, corte de despacho, pagos por perfil de riesgo
        ▼
sql/*.sql + warehouse.py  DuckDB: modelo estrella (6 dimensiones, 6 hechos), vistas KPI, controles de calidad
        ▼                 → compuerta: si un control falla, no se publica nada
pipeline/a_*.py         pandas · scikit-learn · SciPy: detección, explicación, modelos, process mining, simulación
        ▼
web/data/*.json         Capa de datos precomputada (≈ 500 KB)
        ▼
web/                    App estática bilingüe (HTML + JS + ECharts), modo claro/oscuro, responsive
```

### Por qué datos simulados (y por qué eso es una ventaja)

Con datos reales nunca sabes si tu detector encontró *todo*. Aquí se **sembraron 9 problemas** en el simulador y la capa analítica no los conoce: los descubre a partir de los datos. El motor de anomalías recupera los 9, y además encontró uno que no estaba planificado. El modelo de churn se valida contra la "verdad" del simulador: clientes que de verdad se irán en los próximos 75 días.

---

## Cómo ejecutarlo

```bash
pip install -r requirements.txt
python pipeline/run_all.py gen      # simula datos (~70 s) + construye el DWH + analítica (~20 s)
python -m http.server -d web 8000   # abre http://localhost:8000
```

`web/` ya incluye los datos precomputados, así que también se puede publicar tal cual en Netlify (ver `netlify.toml`) o en GitHub Pages.

## Estructura

```
ruway-intelligence/
├── pipeline/        generate · warehouse · a_core · a_detect · a_predict · a_process · a_simulate · a_meta · run_all
├── sql/             01_star_schema · 02_kpi_views · 03_data_quality
├── web/             index.html · css/ · js/ (core, app, views/) · data/ · vendor/ (ECharts) · assets/
└── docs/            screens/ · CASO.md (el caso escrito, para lectura) · PORTAFOLIO.md (textos para CV/LinkedIn)
```

## Decisiones de diseño

- **Decisiones antes que gráficos.** Cada vista termina en una acción: a quién visitar, qué pedido liberar, cuánto reponer, qué automatizar primero.
- **Cifras auditables.** El copiloto muestra el SQL equivalente; el simulador expone sus supuestos; cada modelo tiene validación temporal fuera de muestra.
- **Honestidad.** Donde un beneficio depende de un supuesto (costo de capital, efecto de la cobranza proactiva, elasticidad), está escrito y es editable.
- **Accesibilidad.** La paleta de gráficos se validó para daltonismo, los estados usan ícono + texto, hay foco visible, se respeta *reduced motion* y no hay scroll horizontal desde 320 px.

| | |
|---|---|
| ![Detectar](docs/screens/02-detectar.png) | ![Procesos](docs/screens/05-procesos.png) |
| ![Simular](docs/screens/06-simular.png) | ![Copiloto](docs/screens/08-copiloto.png) |

---

## English summary

**RUWAY** is an end-to-end operational intelligence platform for a fictional Peruvian FMCG distributor. A causal simulator generates 23 months of operations (108k orders, 900k order lines, 828k process events). A DuckDB star schema with SQL data-quality gates feeds an analytics layer that **detects** anomalies across 376 series, **explains** metric movements (SKU-level margin bridge, OTIF root cause), **predicts** demand (WAPE 8.3%), payment risk (AUC 0.93) and churn (AUC 0.79), **mines** the order-to-cash process, **simulates** 8 calibrated levers, and turns findings into a prioritized **automation** roadmap worth PEN 1.57M per year with a 2.3-month payback. The bilingual web app (ES/EN) includes a natural-language data copilot that shows its SQL. All data is synthetic and the company is fictional.

---

<sub>Stack: Python · NumPy · pandas · DuckDB · SQL · scikit-learn · SciPy · JavaScript · ECharts · IBM Plex & Newsreader (SIL OFL). ECharts © Apache Software Foundation (Apache-2.0).</sub>
