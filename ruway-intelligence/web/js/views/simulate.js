import { data, esc, fmt, L, tr, chart, C, axisFmt, tooltipRows, legend, card } from "../core.js";

// Las fórmulas replican pipeline/a_simulate.py::default_impacts (mismos supuestos, mismos valores por defecto)
export async function render(root) {
  const s = await data("simulate");
  const Lv = s.levers, B = Lv.base, c = C();
  const credit = Lv.credit, inv = Lv.inventory;
  const thrIdx = credit.curve.findIndex((p) => p.thr === credit.recommended);
  const zs = inv.dynamic.map((p) => p.z);
  const recZ = zs.indexOf(inv.recommended.z);
  const st = { thr: thrIdx, capture: 80, policy: "dynamic", z: recZ, coverage: 30, effect: Math.round(Lv.collections.effect * 100), delivery: 80, discount: Math.round(Lv.discounts.recovery * 100), retention: Math.round(Lv.retention.save_rate * 100), pass: 60 };
  const defaults = { ...st };

  const lever = (id, title, desc, controls) => `<article class="lever" id="lv-${id}"><div class="lever-head"><h3>${esc(title)}</h3><span class="out" id="out-${id}"></span></div>
    <p class="note">${desc}</p>${controls}<p class="note" id="note-${id}"></p></article>`;
  const range = (id, label, min, max, step, val) => `<div class="row"><label for="r-${id}">${esc(label)}</label><output id="o-${id}"></output></div>
    <input type="range" id="r-${id}" min="${min}" max="${max}" step="${step}" value="${val}">`;

  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Simular", "Simulate")}</h1>
    <p class="lede">${tr("Mueve las palancas y mira el impacto anual en resultados, capital de trabajo y servicio. Cada palanca está calibrada con los datos de los últimos 12 meses y los modelos de la sección Predecir; los supuestos están a la vista.",
      "Move the levers and see the annual impact on earnings, working capital and service. Each lever is calibrated on the last 12 months of data and the models in Predict; assumptions are in plain sight.")}</p>
  </header>
  <div class="sim">
    <div class="levers">
      ${lever("credit", tr("Auto-aprobación de crédito con IA", "AI credit auto-approval"), tr(`${fmt.int(credit.blocked_l12)} pedidos bloqueados al año; ${fmt.int(credit.late_credit_l12)} llegaron tarde por la revisión manual.`, `${fmt.int(credit.blocked_l12)} held orders a year; ${fmt.int(credit.late_credit_l12)} arrived late because of manual review.`),
        range("thr", tr("Umbral de score de riesgo", "Risk score threshold"), 0, credit.curve.length - 1, 1, st.thr))}
      ${lever("capture", tr("Captura de pedidos con IA (WhatsApp/televenta)", "AI order capture (WhatsApp/phone)"), tr("El agente estructura el pedido y valida precios y RUC antes de facturar.", "The agent structures the order and validates prices and tax ID before invoicing."),
        range("capture", tr("Adopción", "Adoption"), 0, 100, 5, st.capture))}
      ${lever("inventory", tr("Política de reposición", "Replenishment policy"), tr(`Simulación diaria de 81 SKU × 3 CD. El pronóstico simulado tiene un error equivalente al backtest (WAPE ${fmt.pct(inv.forecast_wape_sku, 0)} a nivel SKU-CD semanal).`, `Daily simulation of 81 SKUs × 3 DCs. The simulated forecast has backtest-equivalent error (WAPE ${fmt.pct(inv.forecast_wape_sku, 0)} at weekly SKU-DC level).`),
        `<div class="seg" role="group" aria-label="${tr("Política", "Policy")}"><button type="button" data-pol="static">${tr("Estática (actual)", "Static (current)")}</button><button type="button" data-pol="dynamic">${tr("Dinámica con pronóstico", "Forecast-driven")}</button></div>` +
        range("z", tr("Nivel de servicio objetivo (z)", "Target service level (z)"), 0, zs.length - 1, 1, st.z))}
      ${lever("collections", tr("Cobranza predictiva", "Predictive collections"), tr("Gestión proactiva de las facturas con mayor riesgo, ordenadas por el modelo.", "Proactive handling of the riskiest invoices, ranked by the model."),
        range("coverage", tr("% de facturas gestionadas", "% of invoices worked"), 5, 100, 5, st.coverage) + range("effect", tr("Reducción de atraso en gestionadas", "Delay reduction on worked invoices"), 10, 60, 5, st.effect))}
      ${lever("delivery", tr("Confirmación de entrega por WhatsApp", "WhatsApp delivery confirmation"), tr(`Costo por visita fallida: ${fmt.money2(Lv.delivery.cost_per_attempt)} (ruta + re-entrega).`, `Cost per failed visit: ${fmt.money2(Lv.delivery.cost_per_attempt)} (route + re-delivery).`),
        range("delivery", tr("Adopción", "Adoption"), 0, 100, 5, st.delivery))}
      ${lever("discount", tr("Guardrail de descuentos", "Discount guardrail"), tr(`Descuento fuera de política en 12 meses: ${fmt.money(Lv.discounts.excess_l12)}.`, `Off-policy discount in 12 months: ${fmt.money(Lv.discounts.excess_l12)}.`),
        range("discount", tr("% recuperado", "% recovered"), 0, 100, 5, st.discount))}
      ${lever("retention", tr("Retención proactiva", "Proactive retention"), tr(`Pérdida esperada por abandono: ${fmt.money(Lv.retention.revenue_at_risk)} en ventas.`, `Expected churn loss: ${fmt.money(Lv.retention.revenue_at_risk)} in sales.`),
        range("retention", tr("% de clientes en riesgo retenidos", "% of at-risk customers retained"), 0, 60, 5, st.retention))}
      ${lever("pricing", tr("Traslado de costo a precio (abarrotes)", "Cost pass-through (groceries)"), tr(`Margen de abarrotes: ${fmt.pct(Lv.pricing.margin_pre)} antes del alza de costos → ${fmt.pct(Lv.pricing.margin_post)} después. Elasticidad supuesta ${fmt.num(Lv.pricing.elasticity, 1)}.`, `Grocery margin: ${fmt.pct(Lv.pricing.margin_pre)} before the cost increase → ${fmt.pct(Lv.pricing.margin_post)} after. Assumed elasticity ${fmt.num(Lv.pricing.elasticity, 1)}.`),
        range("pass", tr("% del alza trasladado", "% of increase passed through"), 0, 100, 5, st.pass))}
      <button class="btn" type="button" id="reset">${tr("Restablecer valores recomendados", "Reset to recommended values")}</button>
    </div>
    <aside class="sim-out" aria-live="polite">
      <div class="totals">
        <div class="total"><span class="k">${tr("Impacto anual en resultados", "Annual earnings impact")}</span><span class="v" id="t-pl"></span><span class="d" id="t-pl-d"></span></div>
        <div class="total"><span class="k">${tr("Capital de trabajo liberado", "Working capital released")}</span><span class="v" id="t-wc"></span><span class="d">${tr("Inventario + cuentas por cobrar", "Inventory + receivables")}</span></div>
        <div class="total"><span class="k">OTIF ${tr("proyectado", "projected")}</span><span class="v" id="t-otif"></span><span class="d" id="t-otif-d"></span></div>
        <div class="total"><span class="k">DSO ${tr("proyectado", "projected")}</span><span class="v" id="t-dso"></span><span class="d" id="t-dso-d"></span></div>
      </div>
      <section class="card"><h3>${tr("Impacto por palanca (S/ anual)", "Impact by lever (PEN per year)")}</h3><div class="chart" id="c-levers"></div></section>
      <section class="card"><h3>${tr("Frontera de inventario: ventas perdidas vs inventario promedio", "Inventory frontier: lost sales vs average inventory")}</h3>
        ${legend([{ color: c.neutral, label: tr("Política estática (actual)", "Static policy (current)"), kind: "line" }, { color: c.s[0], label: tr("Dinámica con pronóstico", "Forecast-driven"), kind: "line" }, { color: c.accent, label: tr("Selección", "Selection") }])}
        <div class="chart" id="c-frontier"></div><p class="xs muted">${tr("Cada punto es un nivel de servicio (z). Hacia abajo y a la izquierda es mejor.", "Each point is a service level (z). Down and to the left is better.")}</p></section>
    </aside>
  </div>`;

  const $ = (q) => root.querySelector(q);
  const interp = (x, pts) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i].x) { const a = pts[i - 1], b = pts[i]; return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); } return pts[pts.length - 1].y; };
  const leverChart = chart($("#c-levers"), {
    grid: { left: 4, right: 56 }, xAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } }, yAxis: { type: "category", data: [], inverse: true },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(q.name, [{ name: tr("Impacto anual", "Annual impact"), value: fmt.money(q.value) }]) },
    series: [{ type: "bar", data: [], barMaxWidth: 14, itemStyle: { borderRadius: 3 }, label: { show: true, position: "right", color: c.ink2, fontSize: 11, formatter: (q) => fmt.money(q.value) } }],
  });
  const frontier = chart($("#c-frontier"), {
    grid: { bottom: 28, top: 10 },
    xAxis: { type: "value", scale: true, name: tr("Inventario promedio (S/)", "Average inventory (PEN)"), nameLocation: "middle", nameGap: 26, axisLabel: { formatter: axisFmt("money") } },
    yAxis: { type: "value", axisLabel: { formatter: axisFmt("money") }, name: tr("Ventas perdidas 12m", "Lost sales 12m") },
    tooltip: { trigger: "item", formatter: (q) => tooltipRows(`z = ${q.data[2]}`, [{ name: tr("Inventario", "Inventory"), value: fmt.money(q.data[0]) }, { name: tr("Ventas perdidas", "Lost sales"), value: fmt.money(q.data[1]) }]) },
    series: [
      { name: "static", type: "line", data: inv.static.map((p) => [p.inventory, p.lost, p.z]), lineStyle: { color: c.neutral, width: 2 }, itemStyle: { color: c.neutral }, symbolSize: 7 },
      { name: "dynamic", type: "line", data: inv.dynamic.map((p) => [p.inventory, p.lost, p.z]), lineStyle: { color: c.s[0], width: 2 }, itemStyle: { color: c.s[0] }, symbolSize: 7 },
      { name: "sel", type: "scatter", data: [], symbolSize: 16, itemStyle: { color: c.accent, borderColor: c.surface, borderWidth: 2 }, z: 10 },
      { name: "cur", type: "scatter", data: [[inv.current.inventory, inv.current.lost, inv.current.z]], symbol: "diamond", symbolSize: 14, itemStyle: { color: c.ink }, z: 9,
        label: { show: true, position: "right", color: c.ink2, fontSize: 11, formatter: tr("hoy", "today") } },
    ],
  });

  function compute() {
    const out = {};
    // crédito
    const cp = credit.curve[st.thr];
    const hours = credit.blocked_l12 * cp.auto_share * credit.review_h;
    const risk = cp.bad_amount * 12 / credit.test_months * credit.lgd;
    out.credit = { value: hours * credit.analyst_cost - risk, otif: credit.late_credit_l12 * cp.auto_share * 0.85 / B.orders_l12,
      note: tr(`${fmt.pct(cp.auto_share, 0)} auto-aprobados · mora ${fmt.pct(cp.bad_rate, 2)} · ${fmt.int(hours)} h/año liberadas · riesgo esperado ${fmt.money(risk)}`,
        `${fmt.pct(cp.auto_share, 0)} auto-approved · delinquency ${fmt.pct(cp.bad_rate, 2)} · ${fmt.int(hours)} h/yr freed · expected risk ${fmt.money(risk)}`), o: fmt.num(cp.thr, 2) };
    // captura
    const k = Lv.capture;
    const avoided = k.channels.filter((x) => k.manual_channels.includes(x.capture_channel)).reduce((a, x) => a + x.n * Math.max(x.rate - k.target_rate, 0), 0) * st.capture / 100;
    out.capture = { value: avoided * k.cost_per_reinvoice, otif: k.late_reinvoice_l12 * (st.capture / 100) * 0.85 / B.orders_l12,
      note: tr(`${fmt.int(avoided)} re-facturaciones evitadas al año`, `${fmt.int(avoided)} re-invoices avoided per year`), o: `${st.capture}%` };
    // inventario
    const pts = st.policy === "dynamic" ? inv.dynamic : inv.static;
    const p = pts[st.z];
    const lostRec = inv.current.lost - p.lost, invFreed = inv.current.inventory - p.inventory;
    out.inventory = { value: lostRec * inv.margin_pct + invFreed * inv.carrying, wc: invFreed, otif: B.stock_incomplete_l12 * (1 - p.lost / inv.current.lost) / B.orders_l12, sel: [p.inventory, p.lost, p.z],
      note: tr(`Ventas perdidas ${fmt.money(p.lost)} (${fmt.signedPct(p.lost / inv.current.lost - 1, 0)}) · inventario ${fmt.money(p.inventory)} (${fmt.signedPct(p.inventory / inv.current.inventory - 1, 1)}) · fill rate ${fmt.pct(p.fill, 2)}`,
        `Lost sales ${fmt.money(p.lost)} (${fmt.signedPct(p.lost / inv.current.lost - 1, 0)}) · inventory ${fmt.money(p.inventory)} (${fmt.signedPct(p.inventory / inv.current.inventory - 1, 1)}) · fill rate ${fmt.pct(p.fill, 2)}`), o: `z ${p.z}` };
    // cobranza
    const col = Lv.collections;
    const g = interp(st.coverage / 100, col.gains);
    const savedAD = col.amount_days * g * st.effect / 100;
    const wc = savedAD / 365, dsoDays = savedAD / col.credit_sales;
    out.collections = { value: wc * col.cost_of_capital, wc, dso: dsoDays,
      note: tr(`Captura ${fmt.pct(g, 0)} del atraso · DSO −${fmt.num(dsoDays, 1)} días · ${fmt.money(wc)} de caja liberada`, `Captures ${fmt.pct(g, 0)} of lateness · DSO −${fmt.num(dsoDays, 1)} days · ${fmt.money(wc)} cash released`) };
    // entregas
    const d = Lv.delivery;
    const avoidedF = d.fails.reduce((a, f) => a + f.count * f.reducible, 0) * st.delivery / 100;
    out.delivery = { value: avoidedF * d.cost_per_attempt, otif: d.late_failed_l12 * (st.delivery / 100) * 0.6 / B.orders_l12,
      note: tr(`${fmt.int(avoidedF)} visitas fallidas evitadas al año`, `${fmt.int(avoidedF)} failed visits avoided per year`), o: `${st.delivery}%` };
    out.discount = { value: Lv.discounts.excess_l12 * st.discount / 100, note: tr(`Principal origen: ${Lv.discounts.by_seller[0].seller} (${fmt.money(Lv.discounts.by_seller[0].value)})`, `Main source: ${Lv.discounts.by_seller[0].seller} (${fmt.money(Lv.discounts.by_seller[0].value)})`), o: `${st.discount}%` };
    const r = Lv.retention;
    out.retention = { value: r.revenue_at_risk * st.retention / 100 * r.margin, note: tr(`${fmt.money(r.revenue_at_risk * st.retention / 100)} en ventas retenidas`, `${fmt.money(r.revenue_at_risk * st.retention / 100)} in retained sales`), o: `${st.retention}%` };
    const pr = Lv.pricing, pt = st.pass / 100;
    const volLoss = pr.sales_l12 * (pr.margin_pre - pr.margin_post) * pt * Math.abs(pr.elasticity) * pr.margin_post;
    out.pricing = { value: pr.gap * pt - volLoss, note: tr(`Brecha de margen recuperable: ${fmt.money(pr.gap)} · pérdida por volumen ${fmt.money(volLoss)}`, `Recoverable margin gap: ${fmt.money(pr.gap)} · volume loss ${fmt.money(volLoss)}`), o: `${st.pass}%` };
    return out;
  }

  const names = { credit: tr("Crédito IA", "AI credit"), capture: tr("Captura IA", "AI capture"), inventory: tr("Reposición", "Replenishment"), collections: tr("Cobranza", "Collections"),
    delivery: tr("Entregas", "Deliveries"), discount: tr("Descuentos", "Discounts"), retention: tr("Retención", "Retention"), pricing: tr("Precios", "Pricing") };

  function update() {
    const o = compute();
    Object.entries(o).forEach(([k, v]) => {
      $(`#out-${k}`).textContent = `${v.value >= 0 ? "+" : ""}${fmt.money(v.value)}/${tr("año", "yr")}`;
      $(`#out-${k}`).className = `out ${v.value >= 0 ? "up" : "down"}`;
      $(`#note-${k}`).textContent = v.note;
    });
    $("#o-thr").textContent = o.credit.o; $("#o-capture").textContent = o.capture.o; $("#o-z").textContent = o.inventory.o;
    $("#o-coverage").textContent = `${st.coverage}%`; $("#o-effect").textContent = `${st.effect}%`; $("#o-delivery").textContent = o.delivery.o;
    $("#o-discount").textContent = o.discount.o; $("#o-retention").textContent = o.retention.o; $("#o-pass").textContent = o.pricing.o;
    root.querySelectorAll("[data-pol]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pol === st.policy)));
    const total = Object.values(o).reduce((a, v) => a + v.value, 0);
    const wc = (o.inventory.wc || 0) + o.collections.wc;
    const otif = Math.min(0.99, B.otif_l12 + o.credit.otif + o.capture.otif + o.delivery.otif + Math.max(0, o.inventory.otif));
    $("#t-pl").textContent = fmt.money(total);
    $("#t-pl-d").textContent = tr(`${fmt.pct(total / (B.sales_l12 * B.margin), 1)} del margen bruto anual`, `${fmt.pct(total / (B.sales_l12 * B.margin), 1)} of annual gross margin`);
    $("#t-wc").textContent = fmt.money(wc);
    $("#t-otif").textContent = fmt.pct(otif);
    $("#t-otif-d").textContent = tr(`hoy ${fmt.pct(B.otif_l12)} · ${fmt.pp(otif - B.otif_l12)}`, `today ${fmt.pct(B.otif_l12)} · ${fmt.pp(otif - B.otif_l12)}`);
    $("#t-dso").textContent = fmt.days(B.dso - o.collections.dso);
    $("#t-dso-d").textContent = tr(`hoy ${fmt.days(B.dso)}`, `today ${fmt.days(B.dso)}`);
    const rows = Object.entries(o).map(([k, v]) => ({ k, v: v.value })).sort((a, b) => b.v - a.v);
    leverChart.setOption({ yAxis: [{ data: rows.map((r) => names[r.k]) }], series: [{ data: rows.map((r) => ({ value: r.v, name: names[r.k], itemStyle: { color: r.v >= 0 ? c.s[0] : c.s[7], borderRadius: 3 } })) }] });
    frontier.setOption({ series: [{}, {}, { data: [o.inventory.sel] }, {}] });
  }
  const bind = (id, key) => $(`#r-${id}`).addEventListener("input", (e) => { st[key] = +e.target.value; update(); });
  bind("thr", "thr"); bind("capture", "capture"); bind("z", "z"); bind("coverage", "coverage"); bind("effect", "effect");
  bind("delivery", "delivery"); bind("discount", "discount"); bind("retention", "retention"); bind("pass", "pass");
  root.querySelectorAll("[data-pol]").forEach((b) => b.addEventListener("click", () => { st.policy = b.dataset.pol; update(); }));
  $("#reset").addEventListener("click", () => {
    Object.assign(st, defaults);
    ["thr", "capture", "z", "coverage", "effect", "delivery", "discount", "retention", "pass"].forEach((k) => ($(`#r-${k}`).value = st[k]));
    update();
  });
  update();
}
