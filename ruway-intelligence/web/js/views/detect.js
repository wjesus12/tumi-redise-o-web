import { data, esc, fmt, L, tr, badge, chart, C, axisFmt, tooltipRows, legend } from "../core.js";

export async function render(root, [sel]) {
  const d = await data("detect");
  const alerts = d.alerts;
  let current = alerts.find((a) => a.id === sel) || alerts[0];
  const types = {
    margin: tr("Margen", "Margin"), discount: tr("Descuentos", "Discounts"), sales: tr("Ventas", "Sales"), collections: tr("Cobranza", "Collections"),
    stockout: tr("Inventario", "Inventory"), returns: tr("Calidad", "Quality"), ingest: tr("Integraciones", "Integrations"), delivery: tr("Distribución", "Distribution"),
  };
  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Detectar", "Detect")}</h1>
    <p class="lede">${tr(
      `El motor vigila ${d.scanned_series} series operativas cada semana y avisa solo cuando algo se sale de su patrón o de sus pares. Este corte encontró ${d.raw_incidents} incidentes; aquí están los ${alerts.length} con mayor impacto, que suman ${fmt.money(d.total_impact)}.`,
      `The engine watches ${d.scanned_series} operational series every week and only alerts when something breaks its own pattern or diverges from its peers. This run found ${d.raw_incidents} incidents; here are the ${alerts.length} with the highest impact, totaling ${fmt.money(d.total_impact)}.`)}</p>
    <p class="xs muted">${esc(L(d.method))}</p>
  </header>
  <div class="alerts">
    <ul class="alert-list" role="listbox" aria-label="${tr("Alertas", "Alerts")}">
      ${alerts.map((a) => `<li><button type="button" role="option" data-id="${a.id}" aria-selected="${a.id === current.id}">
        <span class="t">${esc(L(a.title))}</span><span class="v">${fmt.money(a.impact)}</span>
        <span class="m">${badge(a.severity)} · ${esc(types[a.type] || a.type)} · ${fmt.date(a.start)}</span></button></li>`).join("")}
    </ul>
    <section class="card detail" id="detail" aria-live="polite"></section>
  </div>`;

  const paint = () => {
    const a = current, c = C();
    const el = root.querySelector("#detail");
    const isPct = a.chart.fmt === "pct";
    const f = (v) => (v == null ? "—" : a.chart.fmt === "pct" ? fmt.pct(v, 1) : a.chart.fmt === "days" ? fmt.days(v, 0) : fmt.int(v));
    el.innerHTML = `
      <div class="card-head"><div><span>${badge(a.severity)}</span><h2>${esc(L(a.title))}</h2><p class="sub">${esc(a.segment)} · ${esc(L(a.metric))}</p></div></div>
      <dl class="kv">
        <div><dt>${tr("Impacto estimado", "Estimated impact")}</dt><dd>${fmt.money(a.impact)}</dd></div>
        <div><dt>${tr("Detectado desde", "Detected since")}</dt><dd>${fmt.date(a.start)}</dd></div>
        <div><dt>${a.type === "margin" ? tr("Estadístico t", "t statistic") : a.type === "stockout" ? tr("Caída máx. (pp)", "Max drop (pp)") : tr("Puntaje de anomalía", "Anomaly score")}</dt><dd>${fmt.num(a.peak_z, 1)}</dd></div>
        <div><dt>${a.structural ? tr("Tipo", "Type") : tr("Duración", "Duration")}</dt><dd>${a.structural ? tr("Estructural", "Structural") : `${a.weeks} ${a.chart.fmt === "int" ? tr("día(s)", "day(s)") : tr("sem.", "wks")}`}</dd></div>
      </dl>
      ${legend([{ color: c.s[0], label: L(a.chart.label), kind: "line" }, { color: c.ink3, label: tr("Patrón esperado / pares", "Expected pattern / peers"), kind: "dash" }])}
      <div class="chart" id="c-alert" role="img" aria-label="${esc(L(a.metric))}"></div>
      <p class="narrative">${esc(L(a.detail))}</p>
      <div class="callout"><strong>${tr("Acción recomendada", "Recommended action")}:</strong> ${esc(L(a.action))}</div>`;
    const xs = a.chart.x;
    const startIdx = xs.findIndex((x) => x >= a.start.slice(0, xs[0].length));
    chart(el.querySelector("#c-alert"), {
      xAxis: { type: "category", data: xs.map((x) => (x.length === 7 ? fmt.month(x) : fmt.date(x))), boundaryGap: false },
      yAxis: { type: "value", scale: true, axisLabel: { formatter: isPct ? axisFmt("pct1") : axisFmt("") } },
      tooltip: { formatter: (p) => tooltipRows(p[0].axisValue, p.map((s) => ({ name: s.seriesName, value: f(s.value), color: s.color }))) },
      series: [
        { name: tr("Esperado", "Expected"), type: "line", data: a.chart.base, symbol: "none", lineStyle: { color: c.ink3, type: "dashed", width: 1.5 }, itemStyle: { color: c.ink3 } },
        { name: L(a.chart.label), type: "line", data: a.chart.y, symbol: "none", lineStyle: { color: c.s[0], width: 2 }, itemStyle: { color: c.s[0] },
          markArea: startIdx >= 0 ? { silent: true, itemStyle: { color: c.critical, opacity: 0.07 }, data: [[{ xAxis: startIdx }, { xAxis: Math.min(xs.length - 1, xs.findIndex((x) => x >= a.end.slice(0, x.length)) >= 0 ? xs.findIndex((x) => x >= a.end.slice(0, x.length)) : xs.length - 1) }]] } : undefined },
      ],
    });
  };
  paint();
  root.querySelectorAll(".alert-list button").forEach((b) => b.addEventListener("click", () => {
    current = alerts.find((a) => a.id === b.dataset.id);
    root.querySelectorAll(".alert-list button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    try { history.replaceState(null, "", `#detectar-${current.id}`); } catch (e) { /* sin historial */ }
    window.echarts.getInstanceByDom(root.querySelector("#c-alert"))?.dispose();
    paint();
    if (window.innerWidth < 1100) root.querySelector("#detail").scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}
