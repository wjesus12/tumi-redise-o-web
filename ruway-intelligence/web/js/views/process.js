import { data, esc, fmt, L, tr, state, chart, C, axisFmt, tooltipRows, legend, card, table } from "../core.js";

// posiciones del mapa (columna, fila) — el camino ideal va por la fila 1
const POS = {
  "Pedido registrado": [0, 1], "Validación automática de crédito": [1.4, 1], "Bloqueo por crédito": [2.05, 0], "Aprobación manual de crédito": [3.6, 0],
  "Rechazo de crédito": [3.6, -0.9], "Picking y packing": [4.3, 1], "Emisión de factura electrónica": [5.6, 1], "Anulación de factura": [6.0, 0],
  "Re-emisión de factura": [7.6, 0], "Despacho a ruta": [8.1, 1], "Entrega fallida": [8.9, 2.1], "Reprogramación de entrega": [10.2, 2.1],
  "Re-despacho a ruta": [11, 3], "Entrega confirmada": [11, 1], "Cobro registrado": [12.4, 1],
};

export async function render(root) {
  const p = await data("process");
  const c = C();
  const en = state.lang === "en";
  const nm = (a) => (en ? p.act_en[a] || a : a);
  const ct = p.credit_team;
  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Procesos", "Processes")}</h1>
    <p class="lede">${tr(`Minería de procesos sobre ${fmt.int(p.n_events)} eventos del ciclo pedido-a-cobro: cómo fluye realmente cada pedido, dónde espera y dónde una persona tiene que intervenir.`,
      `Process mining over ${fmt.int(p.n_events)} order-to-cash events: how each order really flows, where it waits and where a person has to step in.`)}</p>
  </header>
  ${card({
    title: tr("Mapa real del proceso order-to-cash", "Actual order-to-cash process map"),
    sub: tr("Grosor = número de pedidos que pasan por esa transición. En terracota, las actividades manuales o de re-trabajo. Pasa el cursor sobre una flecha para ver el tiempo de espera.",
      "Thickness = number of orders through that transition. Terracotta: manual or rework activities. Hover an arrow to see the waiting time."),
    body: `<p class="narrative">${esc(L(p.narrative))}</p>
      <dl class="kv">
        <div><dt>${tr("Pedidos (casos)", "Orders (cases)")}</dt><dd>${fmt.int(p.n_cases)}</dd></div>
        <div><dt>${tr("Variantes", "Variants")}</dt><dd>${fmt.int(p.n_variants)}</dd></div>
        <div><dt>${tr("Camino ideal", "Happy path")}</dt><dd>${fmt.pct(p.happy_share, 0)}</dd></div>
        <div><dt>${tr("Sin intervención manual (12m)", "Touchless (12m)")}</dt><dd>${fmt.pct(p.touchless_l12, 1)}</dd></div>
        <div><dt>${tr("Eventos manuales (12m)", "Manual events (12m)")}</dt><dd>${fmt.int(p.manual_events_l12)}</dd></div>
      </dl>
      ${legend([{ color: c.s[0], label: tr("Camino ideal / automático", "Happy path / automated") }, { color: c.accent, label: tr("Manual o re-trabajo", "Manual or rework") }])}
      <div class="table-wrap"><div class="chart tall" id="c-map" style="min-width:1040px;height:440px" role="img" aria-label="${tr("Mapa de proceso", "Process map")}"></div></div>`,
  })}
  <div class="grid cols-12">
    <div class="span-7">${card({
      title: tr("Variantes más frecuentes", "Most frequent variants"),
      sub: tr("Secuencia de actividades hasta la entrega. Tiempo = mediana desde el registro hasta la entrega.", "Activity sequence up to delivery. Time = median from creation to delivery."),
      body: p.variants.slice(0, 7).map((v) => `<div class="variant"><span class="mono small">${fmt.pct(v.share, 1)}</span>
        <div><div class="steps">${(en ? v.steps_en : v.steps).map((s, i) => `${i ? '<span class="arrow">→</span>' : ""}<span class="chip ${p.manual.includes(v.steps[i]) || v.steps[i].startsWith("Bloqueo") || v.steps[i].startsWith("Entrega fallida") ? "manual" : ""}">${esc(s)}</span>`).join("")}</div>
        <div class="bar-inline"><span style="width:${(v.share / p.variants[0].share) * 100}%"></span></div></div>
        <span class="mono small">${v.median_lead_h == null ? tr("cancelado", "cancelled") : fmt.hours(v.median_lead_h)}</span></div>`).join(""),
    })}</div>
    <div class="span-5">${card({
      title: tr("Cuellos de botella", "Bottlenecks"),
      sub: tr("Esperas fuera del camino ideal, en días-pedido acumulados. El plazo de crédito y el corte nocturno son diseño y se excluyen.", "Waits outside the happy path, in accumulated order-days. Credit terms and the overnight cutoff are by design and excluded."),
      body: table([{ label: tr("Transición", "Transition"), get: (r) => `${nm(r.source)} → ${nm(r.target)}` }, { label: tr("Pedidos", "Orders"), num: true, get: (r) => fmt.int(r.count) },
        { label: tr("Mediana", "Median"), num: true, get: (r) => fmt.hours(r.median_h) }, { label: tr("Días-pedido", "Order-days"), num: true, get: (r) => fmt.int(r.total_days) }], p.bottlenecks.slice(0, 6)),
    })}</div>
  </div>
  <div class="grid cols-2">
    ${card({
      title: tr("Pedidos sin intervención manual", "Touchless orders"),
      sub: tr("% de pedidos sin bloqueo, sin re-facturación y entregados al primer intento.", "% of orders with no hold, no re-invoicing and delivered on first attempt."),
      body: `<div class="chart short" id="c-touch"></div>`,
    })}
    ${card({
      title: tr("Tiempo de entrega: automático vs con intervención", "Lead time: automated vs with intervention"),
      sub: tr("Distribución de horas desde el registro hasta la entrega.", "Distribution of hours from creation to delivery."),
      body: `${legend([{ color: c.s[0], label: tr("Sin intervención", "Touchless") }, { color: c.s[1], label: tr("Con intervención", "With intervention") }])}<div class="chart short" id="c-lead"></div>`,
    })}
  </div>
  <div class="grid cols-2">
    ${card({
      title: tr("El equipo de créditos como cuello de botella", "The credit team as a bottleneck"),
      sub: tr("Revisiones manuales por día y espera hasta la liberación (horas hábiles).", "Manual reviews per day and wait until release (business hours)."),
      body: `<dl class="kv"><div><dt>${tr("Revisiones/día (prom.)", "Reviews/day (avg)")}</dt><dd>${fmt.num(ct.per_day_mean, 0)}</dd></div><div><dt>${tr("Revisiones/día (p95)", "Reviews/day (p95)")}</dt><dd>${fmt.num(ct.per_day_p95, 0)}</dd></div>
        <div><dt>${tr("Espera mediana", "Median wait")}</dt><dd>${fmt.hours(ct.wait_median_h)}</dd></div><div><dt>${tr("Espera p90", "p90 wait")}</dt><dd>${fmt.hours(ct.wait_p90_h)}</dd></div>
        <div><dt>${tr("Aprobados", "Approved")}</dt><dd>${fmt.pct(ct.approved_share, 0)}</dd></div><div><dt>${tr("Entregas tarde por crédito (12m)", "Late deliveries from credit (12m)")}</dt><dd>${fmt.int(ct.late_due_to_credit_l12)}</dd></div></dl>
        <h4>${tr("% de pedidos bloqueados que llegan tarde, según hora de registro", "% of held orders delivered late, by creation hour")}</h4>
        ${legend([{ color: c.s[0], label: tr("Registrado antes de las 13:00", "Created before 1 pm") }, { color: c.accent, label: tr("Desde las 13:00: la revisión ya no alcanza el corte de las 16:00", "From 1 pm: review no longer makes the 4 pm cutoff") }])}<div class="chart short" id="c-hour"></div>`,
    })}
    ${card({
      title: tr("Re-trabajo según canal de captura", "Rework by capture channel"),
      sub: tr("Los canales manuales (WhatsApp, televenta) generan la mayoría de las re-facturaciones.", "Manual channels (WhatsApp, phone) generate most re-invoicing."),
      body: table([{ label: tr("Canal", "Channel"), get: (r) => r.capture_channel }, { label: tr("Pedidos", "Orders"), num: true, get: (r) => fmt.int(r.orders) },
        { label: tr("Re-facturación", "Re-invoicing"), num: true, html: (r) => `<span class="${r.reinvoice > 0.05 ? "down" : ""}">${fmt.pct(r.reinvoice)}</span>` },
        { label: tr("Bloqueo", "Hold"), num: true, get: (r) => fmt.pct(r.blocked) }, { label: tr("Sin intervención", "Touchless"), num: true, get: (r) => fmt.pct(r.touchless) }],
        [...p.rework].sort((a, b) => b.reinvoice - a.reinvoice)) +
        `<h4>${tr("Del pedido a la caja: días medianos por plazo", "Order to cash: median days by terms")}</h4>` +
        table([{ label: tr("Plazo", "Terms"), get: (r) => `${r.terms} ${tr("días", "days")}` }, { label: tr("Días entrega → cobro", "Days delivery → cash"), num: true, get: (r) => fmt.num(r.median_days, 0) }], p.delivery_to_cash),
    })}
  </div>`;

  // ---- mapa
  const maxC = Math.max(...p.edges.map((e) => e.count));
  const nodes = p.nodes.filter((n) => POS[n.id]).map((n) => {
    const manual = n.manual || n.id.startsWith("Bloqueo") || n.id === "Entrega fallida";
    return { name: n.id, x: POS[n.id][0] * 100, y: POS[n.id][1] * 100, value: n.count, symbolSize: 10 + Math.sqrt(n.count / maxC) * 26,
      itemStyle: { color: manual ? c.accent : c.s[0], borderColor: c.surface, borderWidth: 2 },
      label: { show: true, position: POS[n.id][1] <= 0 ? "top" : "bottom", color: c.ink2, fontSize: 11, width: 110, overflow: "break", formatter: () => `${nm(n.id)}\n${fmt.int(n.count)}` } };
  });
  const links = p.edges.filter((e) => POS[e.source] && POS[e.target] && e.count >= 150).map((e) => {
    const happy = [...p.happy, "Cobro registrado"];
    const manual = !happy.includes(e.source) || !happy.includes(e.target);
    return { source: e.source, target: e.target, value: e.count, median_h: e.median_h,
      lineStyle: { width: 1 + Math.sqrt(e.count / maxC) * 9, color: manual ? c.accent : c.s[0], opacity: manual ? 0.65 : 0.45, curveness: e.source === "Entrega confirmada" || e.target === "Cobro registrado" ? 0.25 : 0.12 } };
  });
  chart(root.querySelector("#c-map"), {
    tooltip: { trigger: "item", formatter: (q) => q.dataType === "edge"
      ? tooltipRows(`${nm(q.data.source)} → ${nm(q.data.target)}`, [{ name: tr("Pedidos", "Orders"), value: fmt.int(q.data.value) }, { name: tr("Espera mediana", "Median wait"), value: fmt.hours(q.data.median_h) }])
      : tooltipRows(nm(q.name), [{ name: tr("Eventos", "Events"), value: fmt.int(q.value) }]) },
    series: [{ type: "graph", layout: "none", roam: false, edgeSymbol: ["none", "arrow"], edgeSymbolSize: 7, data: nodes, links,
      left: 50, right: 70, top: 40, bottom: 60, emphasis: { focus: "adjacency", lineStyle: { opacity: 0.9 } } }],
  });
  chart(root.querySelector("#c-touch"), {
    xAxis: { type: "category", data: p.months.map(fmt.month), boundaryGap: false }, yAxis: { type: "value", scale: true, axisLabel: { formatter: axisFmt("pct") } },
    tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, [{ name: tr("Sin intervención", "Touchless"), value: fmt.pct(q[0].value) }]) },
    series: [{ type: "line", data: p.touchless, symbol: "none", lineStyle: { color: c.s[0], width: 2 }, areaStyle: { color: c.s[0], opacity: 0.08 } }],
  });
  chart(root.querySelector("#c-lead"), {
    xAxis: { type: "category", data: p.lead_dist.labels }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("pct") } },
    tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, q.map((s) => ({ name: s.seriesName, value: fmt.pct(s.value), color: s.color }))) },
    series: [{ name: tr("Sin intervención", "Touchless"), type: "bar", data: p.lead_dist.touchless, itemStyle: { color: c.s[0], borderRadius: [3, 3, 0, 0] }, barMaxWidth: 14 },
      { name: tr("Con intervención", "With intervention"), type: "bar", data: p.lead_dist.manual, itemStyle: { color: c.s[1], borderRadius: [3, 3, 0, 0] }, barMaxWidth: 14 }],
  });
  const bh = ct.by_hour.filter((h) => h.n >= 50);
  chart(root.querySelector("#c-hour"), {
    xAxis: { type: "category", data: bh.map((h) => `${h.h}:00`) }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("pct") } },
    tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, [{ name: tr("Llegan tarde", "Delivered late"), value: fmt.pct(q[0].value) }, { name: tr("Pedidos bloqueados", "Held orders"), value: fmt.int(bh[q[0].dataIndex].n) }]) },
    series: [{ type: "bar", data: bh.map((h) => ({ value: h.late, itemStyle: { color: h.h >= 13 ? c.accent : c.s[0], borderRadius: [3, 3, 0, 0] } })), barMaxWidth: 18 }],
  });
}
