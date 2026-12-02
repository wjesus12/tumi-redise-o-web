import { data, esc, fmt, L, t, tr, badge, delta, chart, C, axisFmt, tooltipRows, legend, card, table } from "../core.js";

export async function render(root) {
  const [ov, det, aut, pred, proc] = await Promise.all([data("overview"), data("detect"), data("automate"), data("predict"), data("process")]);
  const m = ov.monthly, months = ov.months;
  const idx25 = months.map((x, i) => (x >= "2025-01" && x <= "2025-11" ? i : -1)).filter((i) => i >= 0);
  const idx26 = months.map((x, i) => (x >= "2026-01" ? i : -1)).filter((i) => i >= 0);
  const sum = (arr, idx) => idx.reduce((a, i) => a + (arr[i] || 0), 0);
  const s25 = sum(m.net_sales, idx25), s26 = sum(m.net_sales, idx26);
  const g25 = sum(m.gross_margin, idx25), g26 = sum(m.gross_margin, idx26);
  const sg = s26 / s25 - 1, mg = g26 / g25 - 1;
  const dm = ov.kpis[1].value - ov.kpis[1].prev;
  const headline = Math.abs(mg) < 0.02
    ? tr(`Vendemos ${fmt.num(sg * 100, 1)}% más y ganamos lo mismo.`, `We sell ${fmt.num(sg * 100, 1)}% more and earn the same.`)
    : mg < sg - 0.015
      ? tr("Las ventas crecen más rápido que el margen.", "Sales are growing faster than margin.")
      : tr(`Ventas ${fmt.signedPct(sg)}, margen ${fmt.signedPct(mg)}.`, `Sales ${fmt.signedPct(sg)}, margin ${fmt.signedPct(mg)}.`);
  const models = [pred.payment.auc, pred.churn.auc];

  root.innerHTML = `
  <header class="hero">
    <div class="page-head">
      <p class="meta">${tr("Distribuidora Qhatu S.A.C. · consumo masivo · 10 zonas, 3 centros de distribución · corte 30-nov-2026",
                          "Distribuidora Qhatu S.A.C. · FMCG distribution · 10 zones, 3 distribution centers · cutoff 30-Nov-2026")}</p>
      <h1>${esc(headline)}</h1>
      <p class="lede">${tr(
        `RUWAY analizó ${fmt.int(proc.n_cases)} pedidos y ${fmt.int(proc.n_events)} eventos de proceso. Ventas ${fmt.signedPct(sg)} en ene–nov, pero el margen bruto solo ${fmt.signedPct(mg)} y el margen % ${dm < 0 ? "cae" : "sube"} ${fmt.num(Math.abs(dm) * 100, 1)} pp: alzas de costo no trasladadas, descuentos fuera de política y fricción operativa (bloqueos de crédito, quiebres, entregas fallidas) se comen el crecimiento.`,
        `RUWAY analyzed ${fmt.int(proc.n_cases)} orders and ${fmt.int(proc.n_events)} process events. Sales are ${fmt.signedPct(sg)} in Jan–Nov, but gross margin only ${fmt.signedPct(mg)} and margin % ${dm < 0 ? "falls" : "rises"} ${fmt.num(Math.abs(dm) * 100, 1)} pp: unrecovered cost increases, off-policy discounts and operational friction (credit holds, stockouts, failed deliveries) eat the growth.`)}</p>
    </div>
    <div class="figure">
      <span class="small muted">${tr("Oportunidad anual identificada", "Annual opportunity identified")}</span>
      <span class="big">${fmt.money(aut.total_impact)}</span>
      <span class="small ink2">${tr(`${aut.items.length} iniciativas · inversión ${fmt.money(aut.total_invest)} · payback ${fmt.num(aut.payback_months, 1)} meses`,
        `${aut.items.length} initiatives · investment ${fmt.money(aut.total_invest)} · payback ${fmt.num(aut.payback_months, 1)} months`)}</span>
      <a class="small" href="#/automatizar">${tr("Ver el plan de automatización", "See the automation plan")} →</a>
    </div>
  </header>

  <section aria-label="KPIs">
    <div class="kpis">${ov.kpis.map(kpiTile).join("")}</div>
    <p class="xs muted" style="margin-top:8px">${esc(L(ov.period))}. ${tr("Línea: tendencia mensual ene-25 → nov-26.", "Line: monthly trend Jan-25 → Nov-26.")}</p>
  </section>

  <nav class="loop" aria-label="${tr("Ciclo de decisión", "Decision loop")}">
    ${[
      ["detectar", tr("Detectar", "Detect"), tr(`${det.alerts.length} alertas · ${det.scanned_series} series`, `${det.alerts.length} alerts · ${det.scanned_series} series`), tr("Anomalías priorizadas por impacto en S/", "Anomalies ranked by PEN impact")],
      ["explicar", tr("Explicar", "Explain"), tr("Puente de margen + causa raíz", "Margin bridge + root cause"), tr("Por qué se movió cada indicador", "Why each metric moved")],
      ["predecir", tr("Predecir", "Predict"), `AUC ${fmt.num(models[0], 2)} · WAPE ${fmt.pct(pred.forecast.metrics.find((x) => x.champion).wape)}`, tr("Demanda, mora, abandono y caja", "Demand, delinquency, churn and cash")],
      ["simular", tr("Simular", "Simulate"), tr("8 palancas calibradas", "8 calibrated levers"), tr("Qué pasa si… con datos reales", "What-if with real data")],
      ["automatizar", tr("Automatizar", "Automate"), tr(`${aut.items.length} iniciativas · ${fmt.money(aut.total_impact)}`, `${aut.items.length} initiatives · ${fmt.money(aut.total_impact)}`), tr("Backlog priorizado y hoja de ruta", "Prioritized backlog and roadmap")],
    ].map(([r, v, s, d]) => `<a href="#/${r}"><span class="verb">${esc(v)}</span><span class="stat">${esc(s)}</span><span class="desc">${esc(d)}</span></a>`).join("")}
  </nav>

  <div class="grid cols-12">
    <div class="span-7">${card({
      title: tr("Lo que encontró la IA", "What the AI found"),
      sub: tr(`${det.raw_incidents} incidentes detectados en ${det.scanned_series} series; se muestran los de mayor impacto.`, `${det.raw_incidents} incidents detected across ${det.scanned_series} series; highest impact shown.`),
      body: `<ul class="findings">${det.alerts.slice(0, 11).map((a) => `<li>${badge(a.severity)}<a href="#/detectar/${a.id}">${esc(L(a.title))}</a><span class="impact">${fmt.money(a.impact)}</span></li>`).join("")}</ul>`,
    })}</div>
    <div class="span-5">${card({
      title: tr("Ventas netas por mes", "Net sales by month"),
      sub: tr("2026 vs 2025 (S/)", "2026 vs 2025 (PEN)"),
      body: `${legend([{ color: C().s[0], label: "2026" }, { color: C().neutral, label: "2025" }])}<div class="chart short" id="c-sales"></div>`,
    })}
    <div style="height:var(--space-md)"></div>
    ${card({
      title: tr("Margen bruto %", "Gross margin %"),
      sub: tr("El margen cae desde abril pese a mayores ventas", "Margin falls from April despite higher sales"),
      body: `${legend([{ color: C().s[0], label: "2026", kind: "line" }, { color: C().neutral, label: "2025", kind: "line" }])}<div class="chart short" id="c-margin"></div>`,
    })}</div>
  </div>

  ${card({
    title: tr("Salud por zona", "Health by zone"),
    sub: tr("Ene–nov 2026. En color, los 3 valores más débiles de cada columna.", "Jan–Nov 2026. Colored: the 3 weakest values in each column."),
    body: zoneTable(ov.zones),
  })}
  `;

  ov.kpis.forEach((k, i) => sparkline(root.querySelector(`#spark-${i}`), k.series, k.good));
  const mlabels = t("months").slice(0, 12);
  const y25 = months.map((x, i) => [x, i]).filter(([x]) => x.startsWith("2025"));
  const y26 = months.map((x, i) => [x, i]).filter(([x]) => x.startsWith("2026"));
  const c = C();
  chart(root.querySelector("#c-sales"), {
    xAxis: { type: "category", data: mlabels }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } },
    tooltip: { formatter: (p) => tooltipRows(p[0].axisValue, p.map((s) => ({ name: s.seriesName, value: fmt.money(s.value), color: s.color }))) },
    series: [
      { name: "2025", type: "bar", data: y25.map(([, i]) => m.net_sales[i]), itemStyle: { color: c.neutral, borderRadius: [3, 3, 0, 0] }, barGap: "8%", barMaxWidth: 14 },
      { name: "2026", type: "bar", data: y26.map(([, i]) => m.net_sales[i]), itemStyle: { color: c.s[0], borderRadius: [3, 3, 0, 0] }, barMaxWidth: 14 },
    ],
  });
  chart(root.querySelector("#c-margin"), {
    xAxis: { type: "category", data: mlabels, boundaryGap: false }, yAxis: { type: "value", scale: true, axisLabel: { formatter: axisFmt("pct1") } },
    tooltip: { formatter: (p) => tooltipRows(p[0].axisValue, p.map((s) => ({ name: s.seriesName, value: fmt.pct(s.value, 2), color: s.color }))) },
    series: [
      { name: "2025", type: "line", data: y25.map(([, i]) => m.margin_pct[i]), lineStyle: { color: c.neutral, width: 2 }, itemStyle: { color: c.neutral }, symbol: "none" },
      { name: "2026", type: "line", data: y26.map(([, i]) => m.margin_pct[i]), lineStyle: { color: c.s[0], width: 2 }, itemStyle: { color: c.s[0] }, symbol: "circle", symbolSize: 6 },
    ],
  });
}

function kpiTile(k, i) {
  const fmtv = { money: fmt.money, money2: fmt.money2, pct: fmt.pct, days: (v) => fmt.days(v, 1), int: fmt.int }[k.fmt];
  const kind = k.fmt === "pct" ? "pp" : k.fmt === "days" ? "days" : "pct";
  return `<article class="kpi"><span class="label">${esc(L(k.label))}</span><span class="value">${fmtv(k.value)}</span>
    <span class="delta">${delta(k.value, k.prev, k.good, kind)} <span class="muted">${k.note ? esc(L(k.note)) : t("vs_ly")}</span></span>
    <div class="spark" id="spark-${i}" role="img" aria-label="${esc(L(k.label))}"></div></article>`;
}

function sparkline(el, s, good) {
  const c = C();
  chart(el, {
    grid: { left: 0, right: 0, top: 4, bottom: 2, containLabel: false },
    xAxis: { type: "category", show: false, data: s.map((_, i) => i) }, yAxis: { type: "value", show: false, scale: true },
    tooltip: { show: false },
    series: [{ type: "line", data: s, symbol: "none", lineStyle: { width: 1.5, color: c.ink3 }, areaStyle: { color: c.grid, opacity: 0.6 } }],
  });
}

function zoneTable(zones) {
  const cols = [
    { k: "sales", label: tr("Ventas", "Sales"), f: fmt.money, worse: "low" },
    { k: "growth", label: tr("Crec.", "Growth"), f: fmt.signedPct, worse: "low" },
    { k: "margin", label: tr("Margen", "Margin"), f: fmt.pct, worse: "low" },
    { k: "otif", label: "OTIF", f: fmt.pct, worse: "low" },
    { k: "blocked", label: tr("Bloqueo créd.", "Credit hold"), f: fmt.pct, worse: "high" },
    { k: "failed", label: tr("Entregas fallidas", "Failed deliv."), f: fmt.pct, worse: "high" },
    { k: "overdue_share", label: tr("Cartera vencida", "Overdue AR"), f: fmt.pct, worse: "high" },
  ];
  const worst = {};
  cols.forEach((c) => {
    const sorted = [...zones].sort((a, b) => (c.worse === "low" ? a[c.k] - b[c.k] : b[c.k] - a[c.k]));
    worst[c.k] = new Set(sorted.slice(0, 3).map((z) => z.zone_id));
  });
  const sorted = [...zones].sort((a, b) => b.sales - a.sales);
  return table(
    [{ label: tr("Zona", "Zone"), key: "zone" }, ...cols.map((c) => ({ label: c.label, num: true, html: (r) => `<span class="${worst[c.k].has(r.zone_id) ? "down" : ""}">${c.f(r[c.k])}</span>` }))],
    sorted);
}
