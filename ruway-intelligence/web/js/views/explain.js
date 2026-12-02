import { data, esc, fmt, L, tr, chart, C, axisFmt, tooltipRows, legend, card, table } from "../core.js";

export async function render(root) {
  const e = await data("explain");
  const c = C();
  const b = e.bridge, o = e.otif, g = e.growth, d = e.dso, p = e.pareto;
  const causeKeys = ["credit", "stockout", "failed", "reinvoice", "other"];
  const causeColor = { credit: c.s[0], stockout: c.s[1], failed: c.s[2], reinvoice: c.s[3], other: c.neutral };

  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Explicar", "Explain")}</h1>
    <p class="lede">${tr("Un indicador no dice nada sin su porqué. Cada movimiento se descompone en causas que se pueden gestionar, con su peso en soles.",
      "A metric says nothing without its why. Every movement is decomposed into manageable causes, each with its weight in PEN.")}</p>
  </header>

  ${card({
    title: tr("Puente de margen bruto", "Gross margin bridge"),
    sub: tr("Ene–nov 2026 vs ene–nov 2025, descompuesto a nivel SKU en volumen, mix, precio, descuento y costo.", "Jan–Nov 2026 vs Jan–Nov 2025, decomposed at SKU level into volume, mix, price, discount and cost."),
    body: `<p class="narrative">${esc(L(b.narrative))}</p>
      <div class="grid cols-12">
        <div class="span-8"><div class="chart tall" id="c-bridge" role="img" aria-label="${tr("Puente de margen", "Margin bridge")}"></div></div>
        <div class="span-4" style="display:flex;flex-direction:column;gap:var(--space-sm)">
          <div><h4>${tr("Efecto costo por categoría", "Cost effect by category")}</h4><div class="chart short" id="c-costcat"></div></div>
          <div><h4>${tr("Erosión por descuentos: vendedores", "Discount erosion: sales reps")}</h4>
          ${table([{ label: tr("Vendedor", "Rep"), get: (r) => `${r.seller_id} · ${r.seller}` }, { label: "S/", num: true, get: (r) => fmt.money(r.value) }], b.discount_by_seller.slice(0, 4))}</div>
        </div>
      </div>`,
  })}

  ${card({
    title: tr("¿Por qué cayó el OTIF?", "Why did OTIF fall?"),
    sub: tr("Cada pedido no OTIF se asigna a su causa principal (orden: crédito → facturación → entrega fallida → quiebre).", "Each non-OTIF order is assigned its primary cause (order: credit → invoicing → failed delivery → stockout)."),
    body: `<p class="narrative">${esc(L(o.narrative))}</p>
      <div class="grid cols-12">
        <div class="span-8">${legend(causeKeys.map((k) => ({ color: causeColor[k], label: L(o.labels[k]) })))}<div class="chart tall" id="c-otif"></div></div>
        <div class="span-4">${table([{ label: tr("Causa 2026", "2026 cause"), get: (r) => L(o.labels[r]) },
          { label: tr("% de fallas", "% of failures"), num: true, get: (r) => fmt.pct(o.share_2026[r]) },
          { label: tr("pp de OTIF", "OTIF pp"), num: true, get: (r) => fmt.num(o.pp_2026[r] * 100, 1) }], causeKeys)}
          <p class="xs muted" style="margin-top:8px">${tr(`Tasa de aprobación de pedidos bloqueados: ${fmt.pct(o.approval_rate, 0)}.`, `Approval rate of held orders: ${fmt.pct(o.approval_rate, 0)}.`)}</p></div>
      </div>`,
  })}

  <div class="grid cols-2">
    ${card({
      title: tr("Árbol de crecimiento", "Growth tree"),
      sub: tr("Ventas = clientes × frecuencia × ticket. Contribución en S/ (descomposición logarítmica).", "Sales = customers × frequency × ticket. Contribution in PEN (log decomposition)."),
      body: `<dl class="kv">
        <div><dt>${tr("Clientes", "Customers")}</dt><dd>${fmt.int(g.total.C0)} → ${fmt.int(g.total.C1)}</dd></div>
        <div><dt>${tr("Pedidos por cliente", "Orders per customer")}</dt><dd>${fmt.num(g.total.F0, 1)} → ${fmt.num(g.total.F1, 1)}</dd></div>
        <div><dt>${tr("Ticket promedio", "Average ticket")}</dt><dd>${fmt.money(g.total.T0, 1)} → ${fmt.money(g.total.T1, 1)}</dd></div></dl>
        ${legend([{ color: c.s[0], label: tr("Clientes", "Customers") }, { color: c.s[1], label: tr("Frecuencia", "Frequency") }, { color: c.s[2], label: "Ticket" }])}
        <div class="chart tall" id="c-growth"></div>`,
    })}
    ${card({
      title: tr("¿Qué empuja el DSO?", "What drives DSO?"),
      sub: tr("Contribución de cada segmento zona × canal a los días de cobro (nov-25 → nov-26).", "Contribution of each zone × channel segment to DSO (Nov-25 → Nov-26)."),
      body: `<p class="narrative">${esc(L(d.narrative))}</p>
        ${table([{ label: tr("Segmento", "Segment"), get: (r) => `${r.zone} · ${r.channel}` },
          { label: "nov-25", num: true, get: (r) => fmt.num(r.dso_prev, 1) }, { label: "nov-26", num: true, get: (r) => fmt.num(r.dso_now, 1) },
          { label: "Δ", num: true, html: (r) => `<span class="${r.delta > 0 ? "down" : "up"}">${r.delta > 0 ? "+" : "−"}${fmt.num(Math.abs(r.delta), 2)}</span>` }], d.top.slice(0, 6))}
        <h4>${tr("Antigüedad de la cartera al corte", "Receivables aging at cutoff")}</h4><div class="chart short" id="c-aging"></div>`,
    })}
  </div>

  ${card({
    title: tr("Concentración: Pareto de clientes y SKUs por clase ABC", "Concentration: customer Pareto and SKUs by ABC class"),
    sub: tr(`El 20% de los clientes genera el ${fmt.pct(p.top20_share, 0)} de las ventas (últimos 12 meses).`, `20% of customers generate ${fmt.pct(p.top20_share, 0)} of sales (last 12 months).`),
    body: `<div class="grid cols-2"><div><div class="chart" id="c-pareto"></div></div>
      <div>${legend(["A", "B", "C"].map((k, i) => ({ color: c.s[i], label: tr(`Clase ${k}`, `Class ${k}`) })))}<div class="chart" id="c-sku"></div></div></div>`,
  })}
  `;

  // ---- puente (cascada)
  let run = 0;
  const steps = b.steps.filter((s) => s.kind === "total" || Math.abs(s.value) > 1);
  const base = [], up = [], down = [], tot = [];
  steps.forEach((s) => {
    if (s.kind === "total") { base.push(0); tot.push(s.value); up.push("-"); down.push("-"); run = s.value; }
    else if (s.value >= 0) { base.push(run); up.push(s.value); down.push("-"); tot.push("-"); run += s.value; }
    else { run += s.value; base.push(run); down.push(-s.value); up.push("-"); tot.push("-"); }
  });
  const minV = Math.min(...steps.filter((s) => s.kind === "total").map((s) => s.value)) * 0.85;
  chart(root.querySelector("#c-bridge"), {
    grid: { bottom: 8, top: 24 },
    xAxis: { type: "category", data: steps.map((s) => L(s.label)), axisLabel: { interval: 0, width: 80, overflow: "break" } },
    yAxis: { type: "value", min: Math.floor(minV / 1e6) * 1e6, axisLabel: { formatter: axisFmt("money") } },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(L(steps[q.dataIndex].label), [{ name: "S/", value: fmt.money(steps[q.dataIndex].value) }]) },
    series: [
      { type: "bar", stack: "w", data: base.map((v, i) => (steps[i].kind === "total" ? "-" : v)), itemStyle: { color: "transparent" }, silent: true, tooltip: { show: false } },
      { type: "bar", stack: "w", data: tot, itemStyle: { color: c.neutral, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 46 },
      { type: "bar", stack: "w", data: up, itemStyle: { color: c.s[0] }, barMaxWidth: 46, label: { show: true, position: "top", color: c.ink2, fontSize: 11, formatter: (q) => `+${fmt.money(q.value)}` } },
      { type: "bar", stack: "w", data: down, itemStyle: { color: c.s[7] }, barMaxWidth: 46, label: { show: true, position: "bottom", color: c.ink2, fontSize: 11, formatter: (q) => `−${fmt.money(q.value)}` } },
    ],
  });
  const cc = [...b.cost_by_category].sort((a, z) => z.value - a.value);
  chart(root.querySelector("#c-costcat"), {
    grid: { left: 4, right: 40 }, xAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } }, yAxis: { type: "category", data: cc.map((x) => x.category) },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(q.name, [{ name: tr("Efecto costo", "Cost effect"), value: fmt.money(q.value) }]) },
    series: [{ type: "bar", data: cc.map((x) => x.value), itemStyle: { color: c.s[7], borderRadius: 3 }, barMaxWidth: 14 }],
  });

  // ---- OTIF causas
  chart(root.querySelector("#c-otif"), {
    xAxis: { type: "category", data: o.months.map(fmt.month), boundaryGap: false }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("pct") } },
    tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, q.map((s) => ({ name: s.seriesName, value: fmt.pct(s.value), color: s.color }))) },
    series: causeKeys.map((k) => ({ name: L(o.labels[k]), type: "line", stack: "c", areaStyle: { color: causeColor[k], opacity: 0.85 }, lineStyle: { width: 0 }, symbol: "none", itemStyle: { color: causeColor[k] }, data: o.series[k] })),
  });

  // ---- crecimiento por zona
  const zs = [...g.by_zone].sort((a, z) => (z.S1 - z.S0) - (a.S1 - a.S0));
  chart(root.querySelector("#c-growth"), {
    grid: { left: 4, right: 16 },
    xAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } }, yAxis: { type: "category", data: zs.map((z) => z.zone), inverse: true },
    tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, q.map((s) => ({ name: s.seriesName, value: fmt.money(s.value), color: s.color }))) },
    series: [["customers", tr("Clientes", "Customers"), 0], ["frequency", tr("Frecuencia", "Frequency"), 1], ["ticket", "Ticket", 2]].map(([k, n, i]) => ({
      name: n, type: "bar", stack: "g", data: zs.map((z) => z[k]), itemStyle: { color: c.s[i] }, barMaxWidth: 16 })),
  });
  chart(root.querySelector("#c-aging"), {
    xAxis: { type: "category", data: d.aging.map((a) => a.bucket) }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(q.name, [{ name: tr("Monto", "Amount"), value: fmt.money(q.value) }]) },
    series: [{ type: "bar", data: d.aging.map((a, i) => ({ value: a.amount, itemStyle: { color: [c.neutral, c.seq[1], c.seq[2], c.seq[3], c.seq[3]][i] || c.seq[3], borderRadius: [3, 3, 0, 0] } })), barMaxWidth: 40 }],
  });

  // ---- pareto + SKUs
  chart(root.querySelector("#c-pareto"), {
    xAxis: { type: "value", max: 1, axisLabel: { formatter: axisFmt("pct") }, name: tr("% de clientes", "% of customers"), nameLocation: "middle", nameGap: 26 },
    yAxis: { type: "value", max: 1, axisLabel: { formatter: axisFmt("pct") } },
    grid: { bottom: 28 },
    tooltip: { formatter: (q) => tooltipRows(`${fmt.pct(q[0].value[0], 0)} ${tr("de clientes", "of customers")}`, [{ name: tr("% de ventas", "% of sales"), value: fmt.pct(q[0].value[1], 0) }]) },
    series: [{ type: "line", data: p.curve.map((x) => [x.x, x.y]), symbol: "none", lineStyle: { color: c.s[0], width: 2 }, areaStyle: { color: c.s[0], opacity: 0.08 },
      markLine: { silent: true, symbol: "none", lineStyle: { color: c.ink3, type: "dashed" }, label: { color: c.ink3, fontSize: 11, formatter: "20%" }, data: [{ xAxis: 0.2 }] } }],
  });
  const cats = ["A", "B", "C"];
  chart(root.querySelector("#c-sku"), {
    xAxis: { type: "log", name: tr("Ventas 12m (S/)", "12m sales (PEN)"), nameLocation: "middle", nameGap: 26, axisLabel: { formatter: axisFmt("money") } },
    yAxis: { type: "value", axisLabel: { formatter: axisFmt("pct") }, name: tr("Margen %", "Margin %") },
    grid: { bottom: 28, top: 34 },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(q.data[2], [{ name: tr("Ventas", "Sales"), value: fmt.money(q.data[0]) }, { name: tr("Margen", "Margin"), value: fmt.pct(q.data[1]) }, { name: tr("Categoría", "Category"), value: q.data[3] }]) },
    series: cats.map((cat, i) => ({ name: cat, type: "scatter", symbolSize: 9, itemStyle: { color: c.s[i], borderColor: c.surface, borderWidth: 1.5 },
      data: p.sku_scatter.filter((s) => s.abc === cat).map((s) => [s.sales, s.margin_pct, s.sku, s.category]) })),
  });
}
