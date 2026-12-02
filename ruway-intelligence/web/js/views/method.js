import { data, esc, fmt, L, tr, card, table, badge } from "../core.js";

export async function render(root) {
  const m = await data("meta");
  const a = m.assumptions;
  const aLabels = {
    analyst_cost_h: [tr("Costo hora analista", "Analyst hourly cost"), (v) => fmt.money2(v)],
    manual_review_h: [tr("Horas por revisión manual de crédito", "Hours per manual credit review"), (v) => fmt.num(v, 2)],
    reinvoice_admin_h: [tr("Horas por anulación + re-emisión", "Hours per void + re-issue"), (v) => fmt.num(v, 2)],
    cost_of_capital: [tr("Costo de capital anual", "Annual cost of capital"), (v) => fmt.pct(v, 0)],
    carrying_cost: [tr("Costo anual de mantener inventario", "Annual inventory carrying cost"), (v) => fmt.pct(v, 0)],
    collection_effect: [tr("Reducción de atraso por gestión proactiva", "Delay reduction from proactive collection"), (v) => fmt.pct(v, 0)],
    retention_save_rate: [tr("Tasa de retención con campaña", "Campaign retention rate"), (v) => fmt.pct(v, 0)],
    discount_recovery: [tr("Descuento fuera de política recuperable", "Recoverable off-policy discount"), (v) => fmt.pct(v, 0)],
  };
  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Metodología", "Methodology")}</h1>
    <p class="lede">${tr("Todo lo que ves se reconstruye con un solo comando, de punta a punta: simulación de la operación, data warehouse con SQL, analítica e IA, y esta aplicación. Aquí están las piezas, los controles y los supuestos.",
      "Everything you see is rebuilt end to end with a single command: operations simulation, SQL data warehouse, analytics and AI, and this app. Here are the parts, the controls and the assumptions.")}</p>
  </header>
  ${card({
    title: tr("Arquitectura del pipeline", "Pipeline architecture"),
    sub: tr(`Tiempo de la corrida analítica: ${fmt.num(m.runtime_s, 0)} s (más ~70 s de simulación).`, `Analytics run time: ${fmt.num(m.runtime_s, 0)} s (plus ~70 s of simulation).`),
    body: `<ol class="pipeline">${m.pipeline.map((p) => `<li><span class="tech">${esc(p.tech)}</span><h3>${esc(L(p.name))}</h3><span class="small ink2">${esc(L(p.desc))}</span></li>`).join("")}</ol>
      <pre class="mono xs" style="background:var(--color-paper-2);padding:var(--space-xs);border-radius:var(--radius-sm);overflow-x:auto;margin:0">pip install -r requirements.txt
python pipeline/run_all.py gen        # ${tr("simula datos + construye el DWH + analítica", "simulate data + build DWH + analytics")}
python pipeline/run_all.py            # ${tr("solo analítica (usa el DWH existente)", "analytics only (uses existing DWH)")}
python -m http.server -d web 8000     # ${tr("abre http://localhost:8000", "open http://localhost:8000")}</pre>`,
  })}
  ${card({
    title: tr("Modelo estrella en DuckDB", "Star schema in DuckDB"),
    sub: tr(`${m.tables.length} tablas + ${m.views.length} vistas semánticas (${m.views.join(", ")}). En terracota, tablas de hechos.`, `${m.tables.length} tables + ${m.views.length} semantic views (${m.views.join(", ")}). Terracotta: fact tables.`),
    body: `<div class="schema">${m.tables.map((t) => `<div class="entity ${t.kind}"><span class="n">${esc(t.name)}</span><span>${esc(L(t.desc))}</span>
      <span class="mono">${fmt.int(t.rows)} ${tr("filas", "rows")}</span><span class="cols">${t.columns.slice(0, 7).map((c) => esc(c.name)).join(" · ")}${t.columns.length > 7 ? ` · +${t.columns.length - 7}` : ""}</span></div>`).join("")}</div>`,
  })}
  <div class="grid cols-2">
    ${card({
      title: tr("Controles de calidad de datos", "Data-quality checks"),
      sub: tr("Se ejecutan en SQL en cada corrida; cualquier falla detiene la publicación.", "Run in SQL on every build; any failure blocks publishing."),
      body: table([{ label: tr("Dimensión", "Dimension"), get: (r) => r.dimension }, { label: tr("Control", "Check"), get: (r) => r.check },
        { label: tr("Registros", "Records"), num: true, get: (r) => fmt.int(r.total) }, { label: tr("Estado", "Status"), html: (r) => (r.failures === 0 ? badge("good") : badge("critical")) }], m.dq),
    })}
    ${card({
      title: tr("Fichas de modelos", "Model cards"),
      sub: tr("Validación temporal: siempre se entrena con el pasado y se evalúa con el futuro.", "Temporal validation: always train on the past and evaluate on the future."),
      body: table([{ label: tr("Modelo", "Model"), get: (r) => L(r.name) }, { label: tr("Algoritmo", "Algorithm"), get: (r) => L(r.algo) },
        { label: tr("Validación", "Validation"), get: (r) => L(r.validation) }, { label: tr("Métrica", "Metric"), get: (r) => L(r.metric) }], m.models),
    })}
  </div>
  <div class="grid cols-2">
    ${card({
      title: tr("Supuestos de negocio", "Business assumptions"),
      sub: tr("Explícitos y editables en pipeline/common.py; el simulador los usa tal cual.", "Explicit and editable in pipeline/common.py; the simulator uses them as-is."),
      body: table([{ label: tr("Supuesto", "Assumption"), get: (r) => r[0] }, { label: tr("Valor", "Value"), num: true, get: (r) => r[1] }],
        Object.entries(a).filter(([k]) => aLabels[k]).map(([k, v]) => [aLabels[k][0], aLabels[k][1](v)])),
    })}
    ${card({
      title: tr("Sobre los datos", "About the data"),
      body: `<p>${tr("Distribuidora Qhatu S.A.C. es una empresa <strong>ficticia</strong>. Sus datos los genera un simulador causal (no aleatorio plano): la demanda depende de estacionalidad, feriados peruanos y ciclo de vida del cliente; el inventario se simula día a día con una política de reorden; cada pedido recorre un proceso con reglas de crédito, corte de despacho, errores de facturación y entregas fallidas; los pagos dependen del perfil de riesgo de cada cliente.",
        "Distribuidora Qhatu S.A.C. is a <strong>fictional</strong> company. Its data comes from a causal simulator (not flat random): demand depends on seasonality, Peruvian holidays and customer lifecycle; inventory is simulated daily under a reorder policy; every order runs through a process with credit rules, dispatch cutoff, invoicing errors and failed deliveries; payments depend on each customer's risk profile.")}</p>
        <p>${tr("En el simulador se sembraron 9 problemas de negocio realistas. La capa analítica <strong>no los conoce</strong>: los descubre a partir de los datos. Eso permite validar el motor de detección y los modelos contra una verdad conocida, algo imposible con datos reales.",
          "Nine realistic business problems were seeded in the simulator. The analytics layer <strong>does not know them</strong>: it discovers them from the data. This makes it possible to validate the detection engine and models against a known truth, which is impossible with real data.")}</p>
        <p class="small muted">${tr("Cualquier parecido de nombres de clientes, marcas o personas con entidades reales es coincidencia.", "Any resemblance of customer, brand or person names to real entities is coincidental.")}</p>`,
    })}
  </div>`;
}
