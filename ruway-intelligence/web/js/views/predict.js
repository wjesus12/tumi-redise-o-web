import { data, esc, fmt, L, tr, chart, C, axisFmt, tooltipRows, legend, card, table, disposeCharts } from "../core.js";

const TABS = ["demand", "payment", "churn", "cash"];

export async function render(root, [tab]) {
  const p = await data("predict");
  let cur = TABS.includes(tab) ? tab : "demand";
  const names = { demand: tr("Demanda", "Demand"), payment: tr("Riesgo de pago y crédito", "Payment & credit risk"), churn: tr("Abandono de clientes", "Customer churn"), cash: tr("Flujo de cobranza", "Collections cash flow") };
  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Predecir", "Predict")}</h1>
    <p class="lede">${tr("Cuatro modelos validados fuera de muestra, cada uno conectado a una decisión concreta: cuánto reponer, a quién liberar crédito, a quién visitar y cuánta caja entrará.",
      "Four models validated out of sample, each tied to a concrete decision: how much to replenish, whose credit to release, whom to visit and how much cash will come in.")}</p>
  </header>
  <div class="tabs" role="tablist">${TABS.map((k) => `<button role="tab" type="button" data-tab="${k}" aria-selected="${k === cur}">${names[k]}</button>`).join("")}</div>
  <div id="tab-body" class="grid" style="gap:var(--space-md)"></div>`;
  const body = root.querySelector("#tab-body");
  const show = () => {
    disposeCharts();
    body.innerHTML = "";
    ({ demand, payment, churn, cash })[cur](body, p);
  };
  root.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
    cur = b.dataset.tab;
    root.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    try { history.replaceState(null, "", `#predecir-${cur}`); } catch (e) { /* sin historial */ }
    show();
  }));
  show();
}

function metricRow(items) {
  return `<dl class="kv">${items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
}

// ---------------------------------------------------------------- demanda
function demand(body, p) {
  const f = p.forecast, c = C();
  const champ = f.metrics.find((m) => m.champion);
  let cat = "ALL", cd = "ALL";
  body.innerHTML = card({
    title: tr("Pronóstico de demanda a 13 semanas", "13-week demand forecast"),
    sub: tr("Demanda valorizada (S/) incluyendo lo no atendido por quiebres. Banda: intervalo P10–P90 empírico del backtest.", "Valued demand (PEN) including what stockouts left unfilled. Band: empirical P10–P90 interval from the backtest."),
    right: `<div class="controls"><label>${tr("Categoría", "Category")} <select id="f-cat"><option value="ALL">${tr("Todas", "All")}</option>${f.categories.map((x) => `<option>${esc(x)}</option>`).join("")}</select></label>
      <label>CD <select id="f-cd"><option value="ALL">${tr("Todos", "All")}</option><option value="CD-LUR">CD Lurín</option><option value="CD-AQP">CD Arequipa</option><option value="CD-TRU">CD Trujillo</option></select></label></div>`,
    body: `<p class="narrative">${esc(L(f.narrative))}</p>
      ${legend([{ color: c.ink3, label: tr("Real", "Actual"), kind: "line" }, { color: c.s[1], label: tr("Backtest (fuera de muestra)", "Backtest (out of sample)"), kind: "dash" }, { color: c.s[0], label: tr("Pronóstico", "Forecast"), kind: "line" }, { color: c.s[0], label: "P10–P90" }])}
      <div class="chart tall" id="c-fc"></div>`,
  }) + card({
    title: tr("Tabla de modelos (campeón vs retadores)", "Model leaderboard (champion vs challengers)"),
    sub: tr("WAPE = error absoluto ponderado. Menor es mejor. Backtest sep–nov 2026.", "WAPE = weighted absolute percentage error. Lower is better. Backtest Sep–Nov 2026."),
    body: table([{ label: tr("Modelo", "Model"), html: (r) => `${esc(L(r.name))}${r.champion ? ` <span class="chip manual">${tr("campeón", "champion")}</span>` : ""}` },
      { label: "WAPE", num: true, get: (r) => fmt.pct(r.wape) },
      ...f.categories.map((k) => ({ label: k, num: true, get: (r) => fmt.pct(f.by_category[r.model][k]) }))], f.metrics),
  });
  const draw = () => {
    const s = f.series[`${cat}|${cd}`];
    const weeks = f.weeks, fut = f.future;
    const nh = 60, hw = weeks.slice(-nh), hv = s.hist.slice(-nh);
    const x = [...hw, ...fut].map(fmt.date);
    const bt = new Array(nh).fill(null);
    const off = nh - f.backtest_weeks.length;
    s.backtest.forEach((v, i) => (bt[off + i] = v));
    const pad = (arr) => [...new Array(nh).fill(null), ...arr];
    const lo = pad(s.lo), band = pad(s.hi.map((h, i) => h - s.lo[i]));
    lo[nh - 1] = hv[nh - 1]; band[nh - 1] = 0;
    const fc = pad(s.fc); fc[nh - 1] = hv[nh - 1];
    const el = body.querySelector("#c-fc");
    window.echarts.getInstanceByDom(el)?.dispose();
    chart(el, {
      xAxis: { type: "category", data: x, boundaryGap: false }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } },
      tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, q.filter((r) => r.value != null && r.seriesName !== "lo").map((r) => ({
        name: r.seriesName === "band" ? "P90" : r.seriesName, value: fmt.money(r.seriesName === "band" ? lo[r.dataIndex] + r.value : r.value), color: r.color }))) },
      series: [
        { name: "lo", type: "line", data: lo, stack: "b", symbol: "none", lineStyle: { opacity: 0 }, silent: true },
        { name: "band", type: "line", data: band, stack: "b", symbol: "none", lineStyle: { opacity: 0 }, areaStyle: { color: c.s[0], opacity: 0.15 }, silent: true },
        { name: tr("Real", "Actual"), type: "line", data: [...hv, ...new Array(fut.length).fill(null)], symbol: "none", lineStyle: { color: c.ink3, width: 1.5 }, itemStyle: { color: c.ink3 } },
        { name: tr("Backtest", "Backtest"), type: "line", data: [...bt, ...new Array(fut.length).fill(null)], symbol: "none", lineStyle: { color: c.s[1], width: 2, type: "dashed" }, itemStyle: { color: c.s[1] } },
        { name: tr("Pronóstico", "Forecast"), type: "line", data: fc, symbol: "none", lineStyle: { color: c.s[0], width: 2 }, itemStyle: { color: c.s[0] } },
      ],
    });
  };
  draw();
  body.querySelector("#f-cat").addEventListener("change", (e) => { cat = e.target.value; draw(); });
  body.querySelector("#f-cd").addEventListener("change", (e) => { cd = e.target.value; draw(); });
}

// ---------------------------------------------------------------- pago / crédito
function payment(body, p) {
  const m = p.payment, c = C(), cr = m.credit;
  body.innerHTML = card({
    title: tr("Riesgo de pago al momento de facturar", "Payment risk at invoicing time"),
    sub: tr(`Gradient boosting entrenado con ${fmt.int(m.n_train)} facturas (hasta jun-26) y probado en ${fmt.int(m.n_test)} facturas posteriores.`, `Gradient boosting trained on ${fmt.int(m.n_train)} invoices (to Jun-26) and tested on ${fmt.int(m.n_test)} later invoices.`),
    body: `<p class="narrative">${esc(L(m.narrative))}</p>
      ${metricRow([["AUC", fmt.num(m.auc, 3)], [tr("AUC regla actual", "Current rule AUC"), fmt.num(m.rule_auc, 3)], ["Lift @10%", `${fmt.num(m.lift10, 1)}x`], [tr("Tasa base +15 días", "Base rate 15+ days"), fmt.pct(m.base_rate)], [tr("Cartera abierta en alto riesgo", "Open AR at high risk"), fmt.money(m.open_high_risk)]])}
      <div class="grid cols-3">
        <div><h4>${tr("Curva de ganancia", "Gains curve")}</h4><p class="xs muted">${tr("% de facturas gestionadas vs % del atraso (S/ × días) capturado", "% of invoices worked vs % of lateness (PEN × days) captured")}</p><div class="chart short" id="c-gain"></div></div>
        <div><h4>${tr("Calibración", "Calibration")}</h4><p class="xs muted">${tr("Probabilidad predicha vs observada por decil", "Predicted vs observed probability by decile")}</p><div class="chart short" id="c-cal"></div></div>
        <div><h4>${tr("Variables más influyentes", "Most influential features")}</h4><p class="xs muted">${tr("Importancia por permutación (caída de AUC)", "Permutation importance (AUC drop)")}</p><div class="chart short" id="c-imp"></div></div>
      </div>`,
  }) + card({
    title: tr("Auto-aprobación de pedidos bloqueados", "Auto-approval of held orders"),
    sub: tr(`Cada punto es un umbral de score. Pedidos bloqueados evaluados: ${fmt.int(cr.blocked_test)}. Línea punteada: mora promedio de la cartera.`, `Each point is a score threshold. Held orders evaluated: ${fmt.int(cr.blocked_test)}. Dashed line: portfolio average delinquency.`),
    body: `<div class="grid cols-12"><div class="span-8"><div class="chart" id="c-credit"></div></div>
      <div class="span-4">${metricRow([[tr("Umbral recomendado", "Recommended threshold"), fmt.num(cr.recommended.thr, 2)], [tr("Pedidos auto-aprobados", "Orders auto-approved"), fmt.pct(cr.recommended.auto_share, 0)], [tr("Mora +30 días (auto)", "30+ day delinquency (auto)"), fmt.pct(cr.recommended.bad_rate)], [tr("Mora cartera", "Portfolio delinquency"), fmt.pct(cr.reference_bad_rate)]])}
      <p class="small ink2" style="margin-top:12px">${tr("El analista solo revisa el resto, con los factores de riesgo explicados. Ver impacto en", "Analysts only review the rest, with risk drivers explained. See impact in")} <a href="#simular">${tr("Simular", "Simulate")}</a>.</p></div></div>`,
  }) + card({
    title: tr("Lista de cobranza priorizada", "Prioritized collections worklist"),
    sub: tr(`Cartera abierta: ${fmt.money(m.open_total)}. Un cliente por fila; orden: monto esperado en atraso (monto × probabilidad).`, `Open receivables: ${fmt.money(m.open_total)}. One customer per row; order: expected late amount (amount × probability).`),
    body: table([
      { label: tr("Cliente", "Customer"), get: (r) => r.customer }, { label: tr("Zona", "Zone"), get: (r) => r.zone }, { label: tr("Canal", "Channel"), get: (r) => r.channel },
      { label: tr("Facturas", "Invoices"), num: true, get: (r) => r.invoices }, { label: tr("Saldo", "Balance"), num: true, get: (r) => fmt.money(r.amount, 1) }, { label: tr("Próx. venc.", "Next due"), num: true, get: (r) => fmt.date(r.due) },
      { label: tr("Días venc.", "Days overdue"), num: true, get: (r) => (r.days_overdue > 0 ? r.days_overdue : "—") },
      { label: tr("Prob. máx.", "Max prob."), num: true, get: (r) => fmt.pct(r.p, 0) }, { label: tr("Acción", "Action"), get: (r) => L(r.action) }], m.worklist.slice(0, 15)),
  });
  chart(body.querySelector("#c-gain"), {
    xAxis: { type: "value", max: 1, axisLabel: { formatter: axisFmt("pct") } }, yAxis: { type: "value", max: 1, axisLabel: { formatter: axisFmt("pct") } },
    tooltip: { formatter: (q) => tooltipRows(`${fmt.pct(q[0].value[0], 0)} ${tr("gestionado", "worked")}`, q.map((s) => ({ name: s.seriesName, value: fmt.pct(s.value[1], 0), color: s.color }))) },
    series: [{ name: tr("Modelo", "Model"), type: "line", data: m.gains.map((g) => [g.x, g.y]), symbol: "none", lineStyle: { color: c.s[0], width: 2 }, itemStyle: { color: c.s[0] } },
      { name: tr("Al azar", "Random"), type: "line", data: [[0, 0], [1, 1]], symbol: "none", lineStyle: { color: c.ink3, type: "dashed", width: 1 }, itemStyle: { color: c.ink3 } }],
  });
  chart(body.querySelector("#c-cal"), {
    xAxis: { type: "value", max: 1, axisLabel: { formatter: axisFmt("pct") } }, yAxis: { type: "value", max: 1, axisLabel: { formatter: axisFmt("pct") } },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(tr("Decil", "Decile"), [{ name: tr("Predicho", "Predicted"), value: fmt.pct(q.value[0]) }, { name: tr("Observado", "Observed"), value: fmt.pct(q.value[1]) }]) },
    series: [{ type: "scatter", data: m.calibration.map((k) => [k.pred, k.obs]), symbolSize: 9, itemStyle: { color: c.s[0], borderColor: c.surface, borderWidth: 1.5 } },
      { type: "line", data: [[0, 0], [1, 1]], symbol: "none", lineStyle: { color: c.ink3, type: "dashed", width: 1 }, silent: true }],
  });
  const imp = [...m.importance].reverse();
  chart(body.querySelector("#c-imp"), {
    grid: { left: 4, right: 12 }, xAxis: { type: "value", axisLabel: { formatter: (v) => fmt.num(v, 2) } }, yAxis: { type: "category", data: imp.map((i) => L(i.name)), axisLabel: { width: 130, overflow: "truncate" } },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(q.name, [{ name: "ΔAUC", value: fmt.num(q.value, 3) }]) },
    series: [{ type: "bar", data: imp.map((i) => i.importance), itemStyle: { color: c.s[0], borderRadius: 3 }, barMaxWidth: 12 }],
  });
  chart(body.querySelector("#c-credit"), {
    xAxis: { type: "value", max: 1, name: tr("% de bloqueados auto-aprobados", "% of held orders auto-approved"), nameLocation: "middle", nameGap: 26, axisLabel: { formatter: axisFmt("pct") } },
    yAxis: { type: "value", name: tr("Mora +30 días", "30+ day delinquency"), axisLabel: { formatter: axisFmt("pct1") } },
    grid: { bottom: 28, top: 28 },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(`${tr("Umbral", "Threshold")} ${fmt.num(q.data[2], 2)}`, [{ name: tr("Auto-aprobados", "Auto-approved"), value: fmt.pct(q.data[0], 0) }, { name: tr("Mora", "Delinquency"), value: fmt.pct(q.data[1], 2) }]) },
    series: [{ type: "line", data: cr.curve.map((k) => [k.auto_share, k.bad_rate, k.thr]), symbolSize: 7, lineStyle: { color: c.s[0], width: 2 }, itemStyle: { color: c.s[0] },
      markLine: { silent: true, symbol: "none", lineStyle: { color: c.ink3, type: "dashed" }, label: { color: c.ink3, fontSize: 11, position: "insideStartTop", formatter: tr("mora promedio de la cartera", "portfolio average") }, data: [{ yAxis: cr.reference_bad_rate }] },
      markPoint: { symbol: "circle", symbolSize: 14, itemStyle: { color: c.accent, borderColor: c.surface, borderWidth: 2 }, label: { show: false }, data: [{ coord: [cr.recommended.auto_share, cr.recommended.bad_rate] }] } }],
  });
}

// ---------------------------------------------------------------- churn
function churn(body, p) {
  const m = p.churn, c = C();
  body.innerHTML = card({
    title: tr("Alerta temprana de abandono", "Early churn warning"),
    sub: tr(`Etiqueta: sin compras entre el día 30 y 120 posteriores al corte. ${fmt.int(m.n_train)} observaciones de entrenamiento (6 cortes), prueba en jul-26.`, `Label: no purchases between day 30 and 120 after the snapshot. ${fmt.int(m.n_train)} training rows (6 snapshots), tested at Jul-26.`),
    body: `<p class="narrative">${esc(L(m.narrative))}</p>
      ${metricRow([["AUC", fmt.num(m.auc, 3)], ["Recall @20%", fmt.pct(m.recall_top20, 0)], [tr("Clientes en riesgo (p ≥ 10%)", "At-risk customers (p ≥ 10%)"), fmt.int(m.high_risk)], [tr("Pérdida esperada", "Expected loss"), fmt.money(m.revenue_at_risk)],
        [tr("Validación vs verdad del simulador", "Check vs simulator ground truth"), m.truth_check.future_churners ? `${fmt.pct(m.truth_check.caught_top20, 0)} ${tr("en top 20%", "in top 20%")}` : "—"]])}
      <div class="grid cols-2"><div><h4>${tr("Señales que más pesan", "Strongest signals")}</h4><div class="chart short" id="c-cimp"></div></div>
      <div><h4>${tr("Pérdida esperada por zona", "Expected loss by zone")}</h4><div class="chart short" id="c-czone"></div></div></div>`,
  }) + card({
    title: tr("Clientes a visitar esta semana", "Customers to visit this week"),
    sub: tr("Ordenados por ventas anuales × probabilidad de abandono, con las señales que explican el riesgo.", "Sorted by annual sales × churn probability, with the signals explaining the risk."),
    body: table([{ label: tr("Cliente", "Customer"), get: (r) => r.customer }, { label: tr("Zona", "Zone"), get: (r) => r.zone }, { label: tr("Canal", "Channel"), get: (r) => r.channel },
      { label: tr("Prob.", "Prob."), num: true, get: (r) => fmt.pct(r.p, 0) }, { label: tr("Ventas 12m", "12m sales"), num: true, get: (r) => fmt.money(r.sales12) },
      { label: tr("Señales", "Signals"), html: (r) => r.reasons.map((x) => `<span class="chip">${esc(L(x))}</span>`).join(" ") }], m.risk_list.slice(0, 15)),
  });
  const imp = [...m.importance].reverse();
  chart(body.querySelector("#c-cimp"), {
    grid: { left: 4, right: 12 }, xAxis: { type: "value", axisLabel: { formatter: (v) => fmt.num(v, 2) } }, yAxis: { type: "category", data: imp.map((i) => L(i.name)), axisLabel: { width: 150, overflow: "truncate" } },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(q.name, [{ name: "ΔAUC", value: fmt.num(q.value, 3) }]) },
    series: [{ type: "bar", data: imp.map((i) => i.importance), itemStyle: { color: c.s[0], borderRadius: 3 }, barMaxWidth: 12 }],
  });
  const z = [...m.by_zone].sort((a, b) => a.at_risk - b.at_risk);
  chart(body.querySelector("#c-czone"), {
    grid: { left: 4, right: 12 }, xAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } }, yAxis: { type: "category", data: z.map((x) => x.zone) },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(q.name, [{ name: tr("Pérdida esperada", "Expected loss"), value: fmt.money(q.value) }]) },
    series: [{ type: "bar", data: z.map((x) => x.at_risk), itemStyle: { color: c.s[1], borderRadius: 3 }, barMaxWidth: 12 }],
  });
}

// ---------------------------------------------------------------- caja
function cash(body, p) {
  const m = p.cash, c = C();
  body.innerHTML = card({
    title: tr("Cobranza esperada de la cartera vigente", "Expected collections from open receivables"),
    sub: tr("Simulación Monte Carlo (300 escenarios) con la distribución histórica de atraso de cada cliente, condicionada a lo ya vencido.", "Monte Carlo simulation (300 scenarios) using each customer's historical delay distribution, conditioned on what is already overdue."),
    body: `<p class="narrative">${esc(L(m.narrative))}</p>
      ${metricRow([[tr("Cartera vigente", "Open receivables"), fmt.money(m.open_total)], [tr("Cobro esperado 4 semanas", "Expected in 4 weeks"), fmt.money(m.expected_30)], [tr("Cobro esperado 12 semanas", "Expected in 12 weeks"), fmt.money(m.expected_90)], [tr("Difícil cobro", "Doubtful"), fmt.money(m.expected_uncollectible)]])}
      ${legend([{ color: c.s[0], label: "P50" }, { color: c.ink3, label: "P10–P90", kind: "line" }])}
      <div class="chart" id="c-cash"></div>`,
  });
  chart(body.querySelector("#c-cash"), {
    xAxis: { type: "category", data: m.weeks.map((w) => `${tr("sem", "wk")} ${fmt.date(w)}`) }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } },
    tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, [{ name: "P10", value: fmt.money(m.p10[q[0].dataIndex]) }, { name: "P50", value: fmt.money(m.p50[q[0].dataIndex]) }, { name: "P90", value: fmt.money(m.p90[q[0].dataIndex]) }]) },
    series: [
      { name: "P50", type: "bar", data: m.p50, itemStyle: { color: c.s[0], borderRadius: [3, 3, 0, 0] }, barMaxWidth: 28 },
      { name: "range", type: "custom", renderItem: (params, api) => {
        const x = api.coord([api.value(0), api.value(1)]), y2 = api.coord([api.value(0), api.value(2)]);
        const w = 8;
        return { type: "group", children: [
          { type: "line", shape: { x1: x[0], y1: x[1], x2: y2[0], y2: y2[1] }, style: { stroke: c.ink3, lineWidth: 1.5 } },
          { type: "line", shape: { x1: x[0] - w / 2, y1: x[1], x2: x[0] + w / 2, y2: x[1] }, style: { stroke: c.ink3, lineWidth: 1.5 } },
          { type: "line", shape: { x1: y2[0] - w / 2, y1: y2[1], x2: y2[0] + w / 2, y2: y2[1] }, style: { stroke: c.ink3, lineWidth: 1.5 } }] };
      }, data: m.p10.map((v, i) => [i, v, m.p90[i]]), z: 10, tooltip: { show: false } },
    ],
  });
}
