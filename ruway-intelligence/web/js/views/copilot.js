import { data, esc, fmt, L, tr, state, chart, C, axisFmt, tooltipRows } from "../core.js";

/*
 * Copiloto de datos · motor semántico local (sin API externa).
 * Pipeline: normalizar → detectar intención, métrica, dimensión, filtros, periodo, top-N → consultar el cubo
 * (mismo grano que la vista v_sales_cube / v_service_monthly del DWH) → narrar + graficar + mostrar el SQL equivalente.
 * Diseñado para conectarse a un LLM (function calling) usando estas mismas herramientas tipadas.
 */
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ").trim();

const METRICS = {
  sales: { kw: ["venta", "vendi", "factur", "sales", "revenue", "ingres"], src: "s", es: "Ventas netas", en: "Net sales", fmt: "money", sql: "SUM(net_sales)" },
  margin_pct: { kw: ["margen %", "margen porcentual", "% de margen", "margin %", "margin rate", "rentabilidad", "margin pct"], src: "s", es: "Margen bruto %", en: "Gross margin %", fmt: "pct", sql: "SUM(gross_margin) / SUM(net_sales)" },
  margin: { kw: ["margen", "margin", "utilidad bruta", "gross profit"], src: "s", es: "Margen bruto", en: "Gross margin", fmt: "money", sql: "SUM(gross_margin)" },
  units: { kw: ["unidad", "cajas", "units", "volumen", "volume"], src: "s", es: "Unidades", en: "Units", fmt: "int", sql: "SUM(units)" },
  lost: { kw: ["perdid", "quiebre", "lost", "stockout", "faltante"], src: "s", es: "Ventas perdidas por quiebre", en: "Sales lost to stockouts", fmt: "money", sql: "SUM(lost_sales)" },
  discount: { kw: ["descuento", "discount"], src: "s", es: "Descuentos", en: "Discounts", fmt: "money", sql: "SUM(discounts)" },
  otif: { kw: ["otif", "a tiempo", "on time", "nivel de servicio", "service level"], src: "o", es: "OTIF", en: "OTIF", fmt: "pct", sql: "SUM(otif_orders) / SUM(orders)" },
  blocked: { kw: ["bloque", "hold", "retenid"], src: "o", es: "Pedidos bloqueados por crédito", en: "Orders on credit hold", fmt: "pct", sql: "SUM(blocked_orders) / SUM(orders)" },
  reinvoice: { kw: ["refactur", "re-factur", "reinvoic", "re-invoic", "error de factur", "invoice error"], src: "o", es: "Re-facturación", en: "Re-invoicing", fmt: "pct", sql: "SUM(reinvoiced_orders) / SUM(orders)" },
  failed: { kw: ["fallid", "failed", "entrega fallida", "no entregad"], src: "o", es: "Pedidos con entrega fallida", en: "Orders with failed delivery", fmt: "pct", sql: "SUM(CASE WHEN failed_attempts > 0 ...) / SUM(orders)" },
  orders: { kw: ["pedido", "orden", "orders"], src: "o", es: "Pedidos", en: "Orders", fmt: "int", sql: "SUM(orders)" },
};
const METRIC_ORDER = ["margin_pct", "lost", "discount", "reinvoice", "failed", "blocked", "otif", "units", "margin", "sales", "orders"];
const DIMS = {
  zone: { kw: ["zona", "zone", "region", "sede"], col: "zone_id", es: "zona", en: "zone" },
  channel: { kw: ["canal", "channel"], col: "channel", es: "canal", en: "channel" },
  category: { kw: ["categoria", "category", "linea", "familia"], col: "category", es: "categoría", en: "category" },
  month: { kw: ["mes", "mensual", "evolucion", "tendencia", "trend", "month", "historic", "over time", "en el tiempo"], col: "year_month", es: "mes", en: "month" },
};
const MONTHS = { ene: 1, enero: 1, jan: 1, january: 1, feb: 2, febrero: 2, february: 2, mar: 3, marzo: 3, march: 3, abr: 4, abril: 4, apr: 4, april: 4, may: 5, mayo: 5, jun: 6, junio: 6, june: 6, jul: 7, julio: 7, july: 7, ago: 8, agosto: 8, aug: 8, august: 8, sep: 9, set: 9, septiembre: 9, setiembre: 9, september: 9, oct: 10, octubre: 10, october: 10, nov: 11, noviembre: 11, november: 11, dic: 12, diciembre: 12, dec: 12, december: 12 };

export async function render(root) {
  const [cube, ex, pred, det, ov, sim] = await Promise.all([data("cube"), data("explain"), data("predict"), data("detect"), data("overview"), data("simulate")]);
  const ctx = { cube, ex, pred, det, ov, sim };
  const suggestions = state.lang === "en"
    ? ["Sales by zone in 2026", "Why did margin fall?", "Gross margin % by category 2026 vs 2025", "OTIF trend in Lima Sur", "Top 5 SKUs by sales lost to stockouts", "Which customers are about to leave?", "Who should we collect from first?", "Beverage demand forecast", "Credit holds by zone", "Discounts by channel"]
    : ["Ventas por zona en 2026", "¿Por qué bajó el margen?", "Margen % por categoría 2026 vs 2025", "Evolución del OTIF en Lima Sur", "Top 5 SKUs con más ventas perdidas por quiebre", "¿Qué clientes están por irse?", "¿A quién cobrar primero?", "Pronóstico de demanda de bebidas", "Pedidos bloqueados por zona", "Descuentos por canal"];
  root.innerHTML = `
  <header class="page-head">
    <h1>${tr("Copiloto de datos", "Data copilot")}</h1>
    <p class="lede">${tr("Pregunta en lenguaje natural. El copiloto interpreta la intención, consulta el modelo semántico del data warehouse y responde con cifra, gráfico y la consulta SQL equivalente para que cualquiera pueda auditarla.",
      "Ask in plain language. The copilot parses intent, queries the warehouse's semantic model and answers with a figure, a chart and the equivalent SQL so anyone can audit it.")}</p>
    <p class="xs muted">${tr("Motor local determinista (sin enviar datos a terceros). La misma capa de herramientas está lista para conectarse a un LLM con function calling.", "Local deterministic engine (no data sent to third parties). The same tool layer is ready to plug into an LLM via function calling.")}</p>
  </header>
  <div class="chat">
    <div>
      <div class="thread" id="thread" aria-live="polite"></div>
      <form class="composer" id="form"><label class="sr-only" for="q">${tr("Pregunta", "Question")}</label>
        <input id="q" autocomplete="off" placeholder="${tr("Ej.: ventas de bebidas por zona en 2026", "E.g.: beverage sales by zone in 2026")}">
        <button class="btn btn-primary" type="submit">${tr("Preguntar", "Ask")}</button></form>
    </div>
    <aside class="suggest"><h4>${tr("Prueba con", "Try")}</h4>${suggestions.map((q) => `<button type="button">${esc(q)}</button>`).join("")}</aside>
  </div>`;
  const thread = root.querySelector("#thread");
  let n = 0;
  const ask = (q) => {
    if (!q.trim()) return;
    const id = `ans-${++n}`;
    const ans = answer(q, ctx);
    thread.insertAdjacentHTML("beforeend", `<div class="msg user">${esc(q)}</div><div class="msg bot fade-in" id="${id}"><p class="answer">${ans.text}</p>
      ${ans.chart ? `<div class="chart short" id="${id}-c"></div>` : ""}${ans.table || ""}
      ${ans.sql ? `<details><summary>${tr("Consulta SQL equivalente (DuckDB)", "Equivalent SQL (DuckDB)")}</summary><pre>${esc(ans.sql)}</pre></details>` : ""}
      ${ans.parse ? `<p class="xs muted">${tr("Interpretación", "Parsed as")}: ${esc(ans.parse)}</p>` : ""}</div>`);
    if (ans.chart) chart(root.querySelector(`#${id}-c`), ans.chart);
    root.querySelector(`#${id}`).scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  root.querySelector("#form").addEventListener("submit", (e) => { e.preventDefault(); const i = root.querySelector("#q"); ask(i.value); i.value = ""; });
  root.querySelectorAll(".suggest button").forEach((b) => b.addEventListener("click", () => ask(b.textContent)));
  ask(suggestions[0]);
}

// ============================================================================ motor
function answer(raw, ctx) {
  const q = norm(raw);
  const has = (...kws) => kws.some((k) => q.includes(k));
  const { cube, ex, pred, det } = ctx;
  const c = C();

  // ---- intenciones especiales
  if (has("por que", "porque", "why", "causa", "explica")) {
    if (has("margen", "margin", "rentab")) return special(L(ex.bridge.narrative), "#/explicar", tr("Ver el puente de margen", "See the margin bridge"));
    if (has("otif", "tarde", "late", "servicio", "service")) return special(L(ex.otif.narrative), "#/explicar", tr("Ver causas de OTIF", "See OTIF causes"));
    if (has("dso", "cobr", "collect", "deuda", "cartera")) return special(L(ex.dso.narrative), "#/explicar", tr("Ver drivers de DSO", "See DSO drivers"));
    if (has("venta", "sales", "creci", "grow")) {
      const g = ex.growth.total;
      return special(tr(`Las ventas pasaron de ${fmt.money(g.S0)} a ${fmt.money(g.S1)}. Por palanca: clientes ${fmt.money(g.customers)}, frecuencia ${fmt.money(g.frequency)} y ticket ${fmt.money(g.ticket)}.`,
        `Sales moved from ${fmt.money(g.S0)} to ${fmt.money(g.S1)}. By lever: customers ${fmt.money(g.customers)}, frequency ${fmt.money(g.frequency)} and ticket ${fmt.money(g.ticket)}.`), "#/explicar", tr("Ver árbol de crecimiento", "See growth tree"));
    }
  }
  if (has("riesgo de abandono", "abandon", "churn", "se van", "por irse", "irse", "leave", "perder clientes", "fuga")) {
    const r = pred.churn.risk_list.slice(0, 6);
    return { text: `${esc(L(pred.churn.narrative))} <a href="#/predecir/churn">${tr("Ver lista completa", "See full list")} →</a>`,
      table: miniTable([tr("Cliente", "Customer"), tr("Prob.", "Prob."), tr("Ventas 12m", "12m sales")], r.map((x) => [x.customer, fmt.pct(x.p, 0), fmt.money(x.sales12)])), parse: "intent=churn_risk" };
  }
  if (has("cobrar", "cobranza", "collect", "deudor", "quien nos debe", "who owes", "morosos")) {
    const r = pred.payment.worklist.slice(0, 6);
    return { text: tr(`Prioriza por monto esperado en atraso. Cartera abierta: ${fmt.money(pred.payment.open_total)}; en alto riesgo: ${fmt.money(pred.payment.open_high_risk)}.`, `Prioritize by expected late amount. Open receivables: ${fmt.money(pred.payment.open_total)}; high risk: ${fmt.money(pred.payment.open_high_risk)}.`) + ` <a href="#/predecir/payment">${tr("Ver lista", "See list")} →</a>`,
      table: miniTable([tr("Cliente", "Customer"), tr("Saldo", "Balance"), tr("Prob.", "Prob."), tr("Acción", "Action")], r.map((x) => [x.customer, fmt.money(x.amount), fmt.pct(x.p, 0), L(x.action)])), parse: "intent=collections_worklist" };
  }
  if (has("pronostic", "forecast", "proyecc", "proximas semanas", "next weeks", "demanda futura", "demand")) {
    const cat = findCategory(q, cube.categories);
    const key = `${cat || "ALL"}|ALL`;
    const s = pred.forecast.series[key];
    const tot = s.fc.reduce((a, b) => a + b, 0);
    return { text: tr(`Demanda proyectada ${cat ? `de ${cat} ` : ""}para las próximas 13 semanas: <b>${fmt.money(tot)}</b> (banda P10–P90: ${fmt.money(s.lo.reduce((a, b) => a + b, 0))} – ${fmt.money(s.hi.reduce((a, b) => a + b, 0))}).`,
      `Projected ${cat ? `${cat} ` : ""}demand for the next 13 weeks: <b>${fmt.money(tot)}</b> (P10–P90 band: ${fmt.money(s.lo.reduce((a, b) => a + b, 0))} – ${fmt.money(s.hi.reduce((a, b) => a + b, 0))}).`) + ` <a href="#/predecir/demand">${tr("Ver modelo", "See model")} →</a>`,
      chart: lineChart([...pred.forecast.weeks.slice(-26), ...pred.forecast.future].map(fmt.date), [{ name: tr("Real", "Actual"), data: [...s.hist.slice(-26), ...new Array(13).fill(null)], color: c.ink3 }, { name: tr("Pronóstico", "Forecast"), data: [...new Array(25).fill(null), s.hist[s.hist.length - 1], ...s.fc], color: c.s[0] }], "money"),
      parse: `intent=forecast · category=${cat || "ALL"}` };
  }
  if (has("anomal", "alerta", "alert", "que paso", "what happened", "problema")) {
    return { text: tr(`El motor detectó ${det.raw_incidents} incidentes en ${det.scanned_series} series. Los principales:`, `The engine detected ${det.raw_incidents} incidents across ${det.scanned_series} series. Top ones:`),
      table: miniTable([tr("Alerta", "Alert"), tr("Impacto", "Impact")], det.alerts.slice(0, 6).map((a) => [`<a href="#/detectar/${a.id}">${esc(L(a.title))}</a>`, fmt.money(a.impact)]), true), parse: "intent=anomalies" };
  }
  if (has("que pasa si", "simul", "what if", "escenario", "scenario")) {
    return special(tr("Puedes mover 8 palancas (crédito, captura con IA, reposición, cobranza, entregas, descuentos, retención y precios) y ver el impacto anual en resultados, capital de trabajo, OTIF y DSO.", "You can move 8 levers (credit, AI capture, replenishment, collections, deliveries, discounts, retention and pricing) and see the annual impact on earnings, working capital, OTIF and DSO."), "#/simular", tr("Abrir simulador", "Open simulator"));
  }
  if (has("dso", "dias de cobro", "days sales")) {
    const m = ctx.ov.monthly.dso, months = ctx.ov.months;
    return { text: tr(`DSO al cierre de nov-26: <b>${fmt.days(m[m.length - 1])}</b> (nov-25: ${fmt.days(m[months.indexOf("2025-11")])}).`, `DSO at Nov-26 close: <b>${fmt.days(m[m.length - 1])}</b> (Nov-25: ${fmt.days(m[months.indexOf("2025-11")])}).`),
      chart: lineChart(months.slice(2).map(fmt.month), [{ name: "DSO", data: m.slice(2), color: c.s[0] }], "days"),
      sql: "SELECT year_month, dso FROM v_dso_monthly ORDER BY year_month;", parse: "metric=dso · dim=month" };
  }

  // ---- consulta al cubo
  const metricKey = METRIC_ORDER.find((k) => METRICS[k].kw.some((w) => q.includes(w))) || (has("sku", "producto", "product") ? "sales" : null);
  const skuMode = has("sku", "producto", "product", "articulo");
  const custMode = has("mejores clientes", "top clientes", "clientes principales", "top customers", "best customers", "clientes que mas");
  if (!metricKey && !custMode) return fallback();
  const M = METRICS[metricKey || "sales"];
  const zone = findZone(q, cube);
  const ch = cube.channels.find((x) => q.includes(norm(x)));
  const cat = findCategory(q, cube.categories);
  const years = [...q.matchAll(/\b(2025|2026)\b/g)].map((m) => m[1]);
  const compare = has(" vs ", "versus", "compar", "contra", "interanual", "yoy") || (years.length === 2 && years[0] !== years[1]);
  const monthWord = Object.keys(MONTHS).find((k) => new RegExp(`\\b${k}\\b`).test(q));
  const topN = (q.match(/\b(top|primer[oa]s|mejores|peores|worst|best|bottom)\s*(\d+)?/) || [])[2] || (has("top", "mejores", "principales", "best") ? 5 : null);
  const worst = has("peor", "worst", "menor", "bottom", "lowest");
  const PLURAL = { zone: /\b(zonas|zones|que zona|cual zona|which zone)\b/, channel: /\b(canales|channels|que canal|cual canal|which channel)\b/, category: /\b(categorias|categories|que categoria|cual categoria|which category)\b/ };
  let dim = Object.keys(DIMS).find((k) => DIMS[k].kw.some((w) => new RegExp(`\\b(por|by|per|cada)\\s+(el |la |los |las )?${w}`).test(q)))
    || Object.keys(PLURAL).find((k) => PLURAL[k].test(q))
    || Object.keys(DIMS).find((k) => k === "month" && DIMS.month.kw.some((w) => q.includes(w)));

  // periodo
  const months = cube.months;
  let period, periodLabel;
  if (monthWord) {
    const y = years[0] || "2026";
    const ym = `${y}-${String(MONTHS[monthWord]).padStart(2, "0")}`;
    period = [ym, ym]; periodLabel = fmt.month(ym);
  } else if (years.length === 1 && !compare) {
    period = [`${years[0]}-01`, `${years[0]}-12`]; periodLabel = years[0] === "2026" ? tr("ene–nov 2026", "Jan–Nov 2026") : "2025";
  } else if (dim === "month") {
    period = [months[0], months[months.length - 1]]; periodLabel = tr("ene-25 → nov-26", "Jan-25 → Nov-26");
  } else {
    period = ["2025-12", "2026-11"]; periodLabel = tr("últimos 12 meses", "last 12 months");
  }

  // ---- SKUs y clientes (listas)
  if (skuMode || custMode) {
    const list = custMode ? cube.top_customers.map((x) => ({ name: x.name, v: x.sales })) :
      cube.top_skus.filter((x) => !cat || x.category === cat).map((x) => ({ name: x.sku, v: metricKey === "lost" ? x.lost : metricKey === "margin" ? x.margin : x.sales }));
    const n = +topN || 5;
    const rows = list.sort((a, b) => (worst ? a.v - b.v : b.v - a.v)).slice(0, n);
    const what = custMode ? tr("clientes por ventas", "customers by sales") : `SKUs · ${state.lang === "en" ? M.en : M.es}`;
    return { text: tr(`Top ${n} ${what} (últimos 12 meses${cat ? `, ${cat}` : ""}): lidera <b>${esc(rows[0].name)}</b> con ${fmt.money(rows[0].v)}.`, `Top ${n} ${what} (last 12 months${cat ? `, ${cat}` : ""}): <b>${esc(rows[0].name)}</b> leads with ${fmt.money(rows[0].v)}.`),
      chart: barChart(rows.map((r) => r.name), [{ data: rows.map((r) => r.v), color: c.s[0] }], "money", true),
      sql: `SELECT ${custMode ? "c.customer" : "p.sku"}, SUM(${metricKey === "lost" ? "l.lost_amount" : "l.net_amount"}) AS valor\nFROM fact_order_line l JOIN ${custMode ? "dim_customer c USING (customer_id)" : "dim_product p USING (sku_id)"}\nWHERE l.date_key BETWEEN '2025-12-01' AND '2026-11-30'${cat ? `\n  AND p.category = '${cat}'` : ""}\nGROUP BY 1 ORDER BY valor ${worst ? "ASC" : "DESC"} LIMIT ${n};`,
      parse: `list=${custMode ? "customers" : "skus"} · metric=${metricKey || "sales"} · n=${n}` };
  }

  // ---- agregación
  if (M.src === "o" && dim === "category") dim = null;
  const src = M.src === "s" ? cube.rows : cube.orows;
  const idx = (name) => (M.src === "s" ? cube.cols : cube.ocols).indexOf(name);
  const filt = (r, from, to) => {
    const ym = months[r[0]];
    if (ym < from || ym > to) return false;
    if (zone && cube.zones[r[1]] !== zone) return false;
    if (ch && cube.channels[r[2]] !== ch) return false;
    if (cat && M.src === "s" && cube.categories[r[3]] !== cat) return false;
    return true;
  };
  const key = (r) => (dim === "zone" ? cube.zone_names[r[1]] : dim === "channel" ? cube.channels[r[2]] : dim === "category" ? cube.categories[r[3]] : dim === "month" ? months[r[0]] : "total");
  const agg = (from, to) => {
    const g = new Map();
    src.forEach((r) => {
      if (!filt(r, from, to)) return;
      const k = key(r);
      const a = g.get(k) || {};
      (M.src === "s" ? ["sales", "cogs", "gross", "lost", "units"] : ["orders", "otif", "blocked", "reinvoiced", "failed"]).forEach((f) => (a[f] = (a[f] || 0) + r[idx(f)]));
      g.set(k, a);
    });
    const val = (a) => ({ sales: a.sales, margin: a.sales - a.cogs, margin_pct: (a.sales - a.cogs) / a.sales, units: a.units, lost: a.lost, discount: a.gross - a.sales,
      otif: a.otif / a.orders, blocked: a.blocked / a.orders, reinvoice: a.reinvoiced / a.orders, failed: a.failed / a.orders, orders: a.orders }[metricKey || "sales"]);
    return new Map([...g].map(([k, a]) => [k, val(a)]));
  };
  const f = (v) => fmt.by(M.fmt, v);
  const mName = state.lang === "en" ? M.en : M.es;
  const filtersTxt = [zone && cube.zone_names[cube.zones.indexOf(zone)], ch, cat].filter(Boolean).join(" · ");
  const where = [`year_month BETWEEN '${period[0]}' AND '${period[1]}'`, zone && `zone_id = '${zone}'`, ch && `channel = '${ch}'`, cat && M.src === "s" && `category = '${cat}'`].filter(Boolean);
  const view = M.src === "s" ? "v_sales_cube" : "v_service_monthly";
  const dcol = dim ? DIMS[dim].col : null;

  if (compare) {
    const a25 = agg("2025-01", "2025-11"), a26 = agg("2026-01", "2026-11");
    const keys = [...a26.keys()].sort();
    const rows = keys.map((k) => ({ k, a: a25.get(k), b: a26.get(k) }));
    const isRate = M.fmt === "pct";
    const delta = (r) => (isRate ? r.b - r.a : r.b / r.a - 1);
    rows.sort((x, y) => delta(y) - delta(x));
    const tot = rows.length === 1 ? rows[0] : null;
    const text = tot
      ? tr(`${mName}${filtersTxt ? ` (${filtersTxt})` : ""}: ene–nov 2026 <b>${f(tot.b)}</b> vs ${f(tot.a)} en 2025 (${isRate ? fmt.pp(delta(tot)) : fmt.signedPct(delta(tot))}).`,
        `${mName}${filtersTxt ? ` (${filtersTxt})` : ""}: Jan–Nov 2026 <b>${f(tot.b)}</b> vs ${f(tot.a)} in 2025 (${isRate ? fmt.pp(delta(tot)) : fmt.signedPct(delta(tot))}).`)
      : tr(`${mName} por ${DIMS[dim]?.es || "segmento"}, ene–nov 2026 vs 2025. Mejor evolución: <b>${esc(rows[0].k)}</b> (${isRate ? fmt.pp(delta(rows[0])) : fmt.signedPct(delta(rows[0]))}); peor: <b>${esc(rows[rows.length - 1].k)}</b> (${isRate ? fmt.pp(delta(rows[rows.length - 1])) : fmt.signedPct(delta(rows[rows.length - 1]))}).`,
        `${mName} by ${DIMS[dim]?.en || "segment"}, Jan–Nov 2026 vs 2025. Best: <b>${esc(rows[0].k)}</b> (${isRate ? fmt.pp(delta(rows[0])) : fmt.signedPct(delta(rows[0]))}); worst: <b>${esc(rows[rows.length - 1].k)}</b> (${isRate ? fmt.pp(delta(rows[rows.length - 1])) : fmt.signedPct(delta(rows[rows.length - 1]))}).`);
    return { text, chart: barChart(rows.map((r) => r.k), [{ name: "2025", data: rows.map((r) => r.a), color: c.neutral }, { name: "2026", data: rows.map((r) => r.b), color: c.s[0] }], M.fmt),
      sql: `SELECT ${dcol ? `${dcol}, ` : ""}LEFT(year_month, 4) AS year, ${M.sql} AS valor\nFROM ${view}\nWHERE RIGHT(year_month, 2) <= '11'${where.slice(1).map((w) => `\n  AND ${w}`).join("")}\nGROUP BY ALL ORDER BY ALL;`,
      parse: `metric=${metricKey} · dim=${dim || "—"} · compare=2026vs2025${filtersTxt ? ` · filter=${filtersTxt}` : ""}` };
  }

  const res = agg(period[0], period[1]);
  let rows = [...res].map(([k, v]) => ({ k, v }));
  if (dim === "month") rows.sort((a, b) => (a.k < b.k ? -1 : 1));
  else rows.sort((a, b) => (worst ? a.v - b.v : b.v - a.v));
  if (topN && dim !== "month") rows = rows.slice(0, +topN);
  if (!rows.length) return { text: tr("No hay datos para esa combinación de filtros.", "No data for that filter combination."), parse: `metric=${metricKey}` };
  let text;
  if (!dim) text = tr(`${mName}${filtersTxt ? ` · ${filtersTxt}` : ""} (${periodLabel}): <b>${f(rows[0].v)}</b>.`, `${mName}${filtersTxt ? ` · ${filtersTxt}` : ""} (${periodLabel}): <b>${f(rows[0].v)}</b>.`);
  else if (dim === "month") {
    const last = rows[rows.length - 1], ly = rows.find((r) => r.k === `${+last.k.slice(0, 4) - 1}${last.k.slice(4)}`);
    text = tr(`${mName}${filtersTxt ? ` · ${filtersTxt}` : ""} por mes. Último mes (${fmt.month(last.k)}): <b>${f(last.v)}</b>${ly ? `, ${M.fmt === "pct" ? fmt.pp(last.v - ly.v) : fmt.signedPct(last.v / ly.v - 1)} vs ${fmt.month(ly.k)}` : ""}.`,
      `${mName}${filtersTxt ? ` · ${filtersTxt}` : ""} by month. Last month (${fmt.month(last.k)}): <b>${f(last.v)}</b>${ly ? `, ${M.fmt === "pct" ? fmt.pp(last.v - ly.v) : fmt.signedPct(last.v / ly.v - 1)} vs ${fmt.month(ly.k)}` : ""}.`);
  } else {
    const total = M.fmt === "pct" ? null : rows.reduce((a, r) => a + r.v, 0);
    text = tr(`${mName} por ${DIMS[dim].es}${filtersTxt ? ` · ${filtersTxt}` : ""} (${periodLabel}). ${worst ? "Más bajo" : "Lidera"}: <b>${esc(rows[0].k)}</b> con ${f(rows[0].v)}${total ? ` (${fmt.pct(rows[0].v / total, 0)} del total de ${f(total)})` : ""}.`,
      `${mName} by ${DIMS[dim].en}${filtersTxt ? ` · ${filtersTxt}` : ""} (${periodLabel}). ${worst ? "Lowest" : "Leader"}: <b>${esc(rows[0].k)}</b> at ${f(rows[0].v)}${total ? ` (${fmt.pct(rows[0].v / total, 0)} of the ${f(total)} total)` : ""}.`);
  }
  return {
    text,
    chart: !dim ? null : dim === "month" ? lineChart(rows.map((r) => fmt.month(r.k)), [{ name: mName, data: rows.map((r) => r.v), color: c.s[0] }], M.fmt) : barChart(rows.map((r) => r.k), [{ name: mName, data: rows.map((r) => r.v), color: c.s[0] }], M.fmt, true),
    sql: `SELECT ${dcol ? `${dcol}, ` : ""}${M.sql} AS valor\nFROM ${view}\nWHERE ${where.join("\n  AND ")}${dcol ? `\nGROUP BY ${dcol}\nORDER BY ${dim === "month" ? dcol : `valor ${worst ? "ASC" : "DESC"}`}` : ""}${topN && dim !== "month" ? `\nLIMIT ${topN}` : ""};`,
    parse: `metric=${metricKey} · dim=${dim || "—"} · period=${period.join("→")}${filtersTxt ? ` · filter=${filtersTxt}` : ""}${topN ? ` · top=${topN}` : ""}`,
  };

  function special(text, href, label) { return { text: `${esc(text)} <a href="${href}">${esc(label)} →</a>`, parse: "intent=explain" }; }
  function fallback() {
    return { text: tr("No identifiqué la métrica. Prueba con ventas, margen, margen %, unidades, ventas perdidas, descuentos, OTIF, pedidos bloqueados, re-facturación o entregas fallidas; y agrega «por zona / canal / categoría / mes», un año o «2026 vs 2025».",
      "I couldn't identify the metric. Try sales, margin, margin %, units, lost sales, discounts, OTIF, credit holds, re-invoicing or failed deliveries; and add “by zone / channel / category / month”, a year or “2026 vs 2025”.") };
  }
}

function findZone(q, cube) {
  const names = cube.zone_names.map((z, i) => [norm(z), cube.zones[i]]).sort((a, b) => b[0].length - a[0].length);
  const hit = names.find(([n]) => q.includes(n));
  return hit ? hit[1] : null;
}
function findCategory(q, cats) {
  const alias = { bebida: "Bebidas", beverage: "Bebidas", abarrote: "Abarrotes", grocer: "Abarrotes", lacteo: "Lácteos", dairy: "Lácteos", snack: "Snacks y Galletas", galleta: "Snacks y Galletas", limpieza: "Limpieza", cleaning: "Limpieza", "cuidado personal": "Cuidado Personal", "personal care": "Cuidado Personal" };
  const k = Object.keys(alias).find((a) => q.includes(a));
  return k && cats.includes(alias[k]) ? alias[k] : null;
}
function miniTable(head, rows, raw = false) {
  return `<div class="table-wrap"><table class="tbl"><thead><tr>${head.map((h, i) => `<th class="${i ? "num" : ""}">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v, i) => `<td class="${i && i < r.length ? "num" : ""}">${raw && i === 0 ? v : esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function fmtAxis(kind) { return kind === "pct" ? axisFmt("pct1") : kind === "money" ? axisFmt("money") : axisFmt(""); }
function lineChart(x, series, kind) {
  return { xAxis: { type: "category", data: x, boundaryGap: false }, yAxis: { type: "value", scale: true, axisLabel: { formatter: fmtAxis(kind) } },
    tooltip: { formatter: (p) => tooltipRows(p[0].axisValue, p.filter((s) => s.value != null).map((s) => ({ name: s.seriesName, value: fmt.by(kind, s.value), color: s.color }))) },
    series: series.map((s) => ({ name: s.name, type: "line", data: s.data, symbol: "none", lineStyle: { color: s.color, width: 2 }, itemStyle: { color: s.color } })) };
}
function barChart(cats, series, kind, horizontal = false) {
  const vAxis = { type: "value", axisLabel: { formatter: fmtAxis(kind) } };
  const cAxis = { type: "category", data: cats, inverse: horizontal, axisLabel: { width: 150, overflow: "truncate" } };
  return { grid: { left: 4, right: 16, top: series.length > 1 ? 30 : 16 }, xAxis: horizontal ? vAxis : cAxis, yAxis: horizontal ? cAxis : vAxis,
    legend: series.length > 1 ? { data: series.map((s) => s.name) } : undefined,
    tooltip: { formatter: (p) => tooltipRows(p[0].axisValue, p.map((s) => ({ name: s.seriesName || "", value: fmt.by(kind, s.value), color: s.color }))) },
    series: series.map((s) => ({ name: s.name, type: "bar", data: s.data, itemStyle: { color: s.color, borderRadius: 3 }, barMaxWidth: 16 })) };
}
