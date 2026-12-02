import { data, esc, fmt, L, tr, chart, C, axisFmt, tooltipRows, legend, card } from "../core.js";

const WAVE_START = { 1: 0, 2: 5, 3: 11 }; // semana de inicio de cada ola

export async function render(root) {
  const a = await data("automate");
  const c = C();
  const items = a.items;
  const effortW = { S: 1, M: 2, L: 3 };
  // cronograma: dentro de cada ola, en orden de prioridad, se escalonan 1 semana
  const sched = {};
  [1, 2, 3].forEach((w) => items.filter((i) => i.wave === w).sort((x, y) => x.priority - y.priority)
    .forEach((it, k) => (sched[it.id] = { start: WAVE_START[w] + k, end: WAVE_START[w] + k + it.weeks })));
  // flujo acumulado mensual (18 meses)
  const months = 18, cum = [], invest = [], benefit = [];
  let acc = 0, ai = 0, ab = 0;
  for (let m = 0; m <= months; m++) {
    const wk = m * 4.345;
    items.forEach((it) => {
      const s = sched[it.id];
      if (wk >= s.start && wk - 4.345 < s.start) { acc -= it.invest; ai += it.invest; }
      if (wk > s.end) { const live = Math.min(4.345, wk - s.end); acc += it.impact / 52 * live; ab += it.impact / 52 * live; }
    });
    cum.push(acc); invest.push(ai); benefit.push(ab);
  }
  const be = cum.findIndex((v, i) => i > 0 && v >= 0);

  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Automatizar", "Automate")}</h1>
    <p class="lede">${tr(
      `Nueve iniciativas que convierten los hallazgos en procesos automáticos con un humano en el punto justo. Impacto anual estimado ${fmt.money(a.total_impact)}, inversión ${fmt.money(a.total_invest)}; con la hoja de ruta propuesta, el programa recupera la inversión en el mes ${be > 0 ? be : "—"}.`,
      `Nine initiatives that turn findings into automated processes with a human at the right point. Estimated annual impact ${fmt.money(a.total_impact)}, investment ${fmt.money(a.total_invest)}; with the proposed roadmap, the program pays back in month ${be > 0 ? be : "—"}.`)}</p>
  </header>
  <div class="grid cols-2">
    ${card({
      title: tr("Matriz impacto vs esfuerzo", "Impact vs effort matrix"),
      sub: tr("Arriba a la izquierda: hacer primero. Tamaño = inversión.", "Top left: do first. Size = investment."),
      body: `<div class="chart" id="c-matrix" role="img" aria-label="${tr("Matriz impacto esfuerzo", "Impact effort matrix")}"></div>`,
    })}
    ${card({
      title: tr("Retorno acumulado del programa", "Cumulative program return"),
      sub: tr("Flujo neto mensual: inversión al inicio de cada iniciativa, beneficio desde su puesta en marcha.", "Monthly net flow: investment at each initiative's start, benefit from go-live."),
      body: `${legend([{ color: c.s[0], label: tr("Flujo neto acumulado", "Cumulative net flow"), kind: "line" }, { color: c.neutral, label: tr("Inversión acumulada", "Cumulative investment"), kind: "line" }])}<div class="chart" id="c-cum"></div>`,
    })}
  </div>
  ${card({
    title: tr("Hoja de ruta", "Roadmap"),
    sub: tr("Semanas desde el inicio. Las olas agrupan quick wins, decisiones con IA y transformación.", "Weeks from kickoff. Waves group quick wins, AI decisions and transformation."),
    body: `${legend(a.waves.map((w, i) => ({ color: c.s[i], label: L(w.label) })))}<div class="table-wrap"><div class="chart" id="c-gantt" style="min-width:720px;height:${items.length * 34 + 50}px"></div></div>`,
  })}
  ${a.waves.map((w) => `<h2 class="wave-label">${esc(L(w.label))}</h2>
    ${items.filter((i) => i.wave === w.wave).sort((x, y) => x.priority - y.priority).map(initiative).join("")}`).join("")}
  `;

  const maxInv = Math.max(...items.map((i) => i.invest));
  chart(root.querySelector("#c-matrix"), {
    grid: { bottom: 28, top: 24, right: 24 },
    xAxis: { type: "value", min: 0, max: 14, name: tr("Esfuerzo (semanas)", "Effort (weeks)"), nameLocation: "middle", nameGap: 26 },
    yAxis: { type: "log", name: tr("Impacto anual (S/)", "Annual impact (PEN)"), axisLabel: { formatter: axisFmt("money") } },
    tooltip: { trigger: "item", formatter: (q) => { const it = items[q.dataIndex]; return tooltipRows(`${it.id} · ${L(it.name)}`, [{ name: tr("Impacto", "Impact"), value: fmt.money(it.impact) }, { name: tr("Inversión", "Investment"), value: fmt.money(it.invest) }, { name: "Payback", value: `${fmt.num(it.payback_months, 1)} ${tr("meses", "months")}` }]); } },
    series: [{ type: "scatter", data: items.map((it) => [it.weeks, Math.max(it.impact, 1000)]), symbolSize: (v, p) => 10 + 22 * Math.sqrt(items[p.dataIndex].invest / maxInv),
      itemStyle: { color: (p) => c.s[items[p.dataIndex].wave - 1], borderColor: c.surface, borderWidth: 2, opacity: 0.9 },
      label: { show: true, position: "right", color: c.ink2, fontSize: 11, formatter: (p) => items[p.dataIndex].id } }],
  });
  chart(root.querySelector("#c-cum"), {
    xAxis: { type: "category", data: cum.map((_, i) => `${tr("M", "M")}${i}`), boundaryGap: false }, yAxis: { type: "value", axisLabel: { formatter: axisFmt("money") } },
    tooltip: { formatter: (q) => tooltipRows(q[0].axisValue, q.map((s) => ({ name: s.seriesName, value: fmt.money(s.value), color: s.color }))) },
    series: [
      { name: tr("Inversión acumulada", "Cumulative investment"), type: "line", data: invest.map((v) => -v), symbol: "none", lineStyle: { color: c.neutral, width: 1.5, type: "dashed" }, itemStyle: { color: c.neutral } },
      { name: tr("Flujo neto acumulado", "Cumulative net flow"), type: "line", data: cum, symbol: "none", lineStyle: { color: c.s[0], width: 2 }, itemStyle: { color: c.s[0] }, areaStyle: { color: c.s[0], opacity: 0.08 },
        markLine: { silent: true, symbol: "none", lineStyle: { color: c.ink3 }, label: { show: false }, data: [{ yAxis: 0 }] },
        markPoint: be > 0 ? { symbol: "circle", symbolSize: 10, itemStyle: { color: c.accent }, label: { show: true, position: "top", color: c.ink, fontSize: 11, formatter: tr(`equilibrio · mes ${be}`, `break-even · month ${be}`) }, data: [{ coord: [be, cum[be]] }] } : undefined },
    ],
  });
  const order = [...items].sort((x, y) => sched[x.id].start - sched[y.id].start);
  chart(root.querySelector("#c-gantt"), {
    grid: { left: 4, right: 24, top: 8, bottom: 8 },
    xAxis: { type: "value", min: 0, max: Math.ceil(Math.max(...Object.values(sched).map((s) => s.end)) / 2) * 2, axisLabel: { formatter: (v) => `${tr("sem", "wk")} ${v}` } },
    yAxis: { type: "category", data: order.map((it) => `${it.id} · ${L(it.name)}`), inverse: true, axisLabel: { width: 300, overflow: "truncate" } },
    tooltip: { trigger: "item", formatter: (q) => { const it = order[q.dataIndex]; const s = sched[it.id]; return tooltipRows(L(it.name), [{ name: tr("Inicio", "Start"), value: `${tr("sem", "wk")} ${s.start}` }, { name: tr("Fin", "End"), value: `${tr("sem", "wk")} ${s.end}` }]); } },
    series: [
      { type: "bar", stack: "g", data: order.map((it) => sched[it.id].start), itemStyle: { color: "transparent" }, silent: true, tooltip: { show: false }, barMaxWidth: 16 },
      { type: "bar", stack: "g", data: order.map((it) => ({ value: it.weeks, itemStyle: { color: c.s[it.wave - 1], borderRadius: 3 } })), barMaxWidth: 16 },
    ],
  });
}

function initiative(it) {
  return `<article class="initiative">
    <div style="display:flex;flex-direction:column;gap:var(--space-xs);min-width:0">
      <div><span class="xs muted mono">${esc(it.id)} · ${tr("prioridad", "priority")} ${it.priority} · ${esc(L(it.process))}</span><h3>${esc(L(it.name))}</h3></div>
      <p class="ink2"><strong>${tr("Problema", "Problem")}:</strong> ${esc(L(it.problem))}</p>
      <ol class="flow" aria-label="${tr("Flujo automatizado", "Automated flow")}">${it.flow.map((s) => `<li>${esc(L(s))}</li>`).join("")}</ol>
      <p class="small"><strong>${tr("Humano en el circuito", "Human in the loop")}:</strong> ${esc(L(it.hitl))}</p>
      <div class="stack">${it.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
    </div>
    <div class="facts">
      <div><span class="xs muted">${tr("Impacto anual", "Annual impact")}</span><div class="v">${fmt.money(it.impact)}</div><span class="xs muted">${esc(L(it.impact_note))}</span></div>
      <div><span class="xs muted">${tr("Inversión estimada", "Estimated investment")}</span><div class="v">${fmt.money(it.invest)}</div></div>
      <div><span class="xs muted">Payback</span><div class="v">${fmt.num(it.payback_months, 1)} ${tr("meses", "months")}</div></div>
      <div><span class="xs muted">${tr("Duración · esfuerzo", "Duration · effort")}</span><div class="v">${it.weeks} ${tr("sem", "wk")} · ${it.effort}</div></div>
      <div><span class="xs muted">KPI</span><div class="small">${esc(L(it.kpi))}</div></div>
    </div>
  </article>`;
}
