"use client";
/**
 * Copiloto de datos (motor local, sin costo ni envío de datos a terceros).
 * Interpreta la pregunta → métrica, dimensión, filtros, periodo, top-N → consulta el paquete →
 * responde con cifra, gráfico y la fórmula QUERY de Google Sheets equivalente.
 * Preparado para conectarse a un LLM vía /api/retail/ai (desactivado por defecto).
 */
import { useEffect, useRef, useState } from "react";
import { useData } from "@/lib/data";
import { Chart, rows } from "@/core/chart";
import { hbars } from "@/components/charts";
import { chName, lineName } from "@/components/shell";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";
import { useInsights, type Insight } from "@/lib/insights";
import { CU, OR, forecast3, sumArr } from "@/lib/analytics";
import { Badge, Icon } from "@/components/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Ans = { text: string; chart?: (c: any) => any; formula?: string; parse?: string; list?: Insight[] };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ").trim();

const METRICS: Record<string, { kw: string[]; es: string; en: string; kind: "money" | "pct" | "int" }> = {
  margen_pct: { kw: ["margen %", "% de margen", "margen porcentual", "rentabilidad", "margin %", "margin rate"], es: "Margen bruto %", en: "Gross margin %", kind: "pct" },
  devol: { kw: ["devolu", "return"], es: "Tasa de devolución", en: "Return rate", kind: "pct" },
  desc: { kw: ["descuento", "discount"], es: "Descuentos", en: "Discounts", kind: "money" },
  margen: { kw: ["margen", "utilidad", "ganancia", "margin", "profit"], es: "Margen bruto", en: "Gross margin", kind: "money" },
  unid: { kw: ["unidad", "unidades", "units", "cuantos se vendieron", "how many"], es: "Unidades", en: "Units", kind: "int" },
  ticket: { kw: ["ticket", "valor promedio", "average order"], es: "Ticket promedio (con IGV)", en: "Average ticket (incl. VAT)", kind: "money" },
  pedidos: { kw: ["pedido", "orden", "order"], es: "Pedidos", en: "Orders", kind: "int" },
  venta: { kw: ["venta", "vendi", "factur", "ingreso", "sales", "revenue", "sold"], es: "Venta neta", en: "Net sales", kind: "money" },
};
const ORDER = ["margen_pct", "devol", "desc", "ticket", "margen", "unid", "pedidos", "venta"];
const PROD_KW: [string, string][] = [["iphone 16 pro", "P10"], ["iphone pro", "P10"], ["iphone", "P09"], ["airpods", "P12"], ["watch", "P13"], ["reloj", "P13"], ["ipad", "P14"], ["laptop", "P15"], ["oled", "P07"], ["televisor", "P06"], [" tv", "P06"], ["side by side", "P02"], ["refrigeradora", "P01"], ["lavadora", "P03"], ["cocina", "P04"], ["microondas", "P05"], ["barra", "P08"], ["cargador", "P16"], ["funda", "P17"], ["power bank", "P18"], ["instalacion", "P19"], ["garantia", "P20"], ["android", "P11"], ["smartphone", "P11"]];
const MONTHS: Record<string, number> = { enero: 1, ene: 1, january: 1, jan: 1, febrero: 2, feb: 2, february: 2, marzo: 3, mar: 3, march: 3, abril: 4, abr: 4, april: 4, apr: 4, mayo: 5, may: 5, junio: 6, jun: 6, june: 6, julio: 7, jul: 7, july: 7, agosto: 8, ago: 8, august: 8, aug: 8, septiembre: 9, setiembre: 9, sep: 9, september: 9, octubre: 10, oct: 10, october: 10, noviembre: 11, nov: 11, november: 11, diciembre: 12, dic: 12, december: 12, dec: 12 };

export default function Copiloto() {
  const A = useAnalysis();
  const ins = useInsights();
  const [msgs, setMsgs] = useState<{ q: string; a: Ans; ai?: { st: "load" | "ok" | "off" | "err"; text: string } }[]>([]);
  const { source } = useData();
  const deep = async (i: number) => {
    const set = (ai: { st: "load" | "ok" | "off" | "err"; text: string }) => setMsgs((m) => m.map((x, k) => (k === i ? { ...x, ai } : x)));
    set({ st: "load", text: "" });
    try {
      const r = await fetch("/api/retail/ai", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: msgs[i].q }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 501) set({ st: "off", text: "" }); else if (r.ok && j.ok) set({ st: "ok", text: String(j.text || "") }); else set({ st: "err", text: String(j.error || r.status) });
    } catch { set({ st: "err", text: "network" }); }
  };
  const [q, setQ] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const first = useRef(false);
  const ask = (text: string) => { if (!A || !text.trim()) return; setMsgs((m) => [...m, { q: text, a: answer(text, A, ins) }]); setQ(""); };
  useEffect(() => { if (A && !first.current) { first.current = true; ask(A.tr("Ventas por canal en 2026", "Sales by channel in 2026")); } }, [A]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs]);
  if (!A) return <Loading />;
  const { tr } = A;
  const sug = A.lang === "en"
    ? ["Sales by store in 2026", "Gross margin % by line 2026 vs 2025", "Top 5 products by margin", "iPhone units by month", "Return rate by store", "Average ticket by channel", "Why did the margin fall?", "Forecast for the next quarter", "Who should we collect from?", "What problems did you find?"]
    : ["Ventas por tienda en 2026", "Margen % por línea 2026 vs 2025", "Top 5 productos por margen", "Unidades de iPhone por mes", "Tasa de devolución por tienda", "Ticket promedio por canal", "¿Por qué bajó el margen?", "Pronóstico del próximo trimestre", "¿A quién cobrar primero?", "¿Qué problemas encontraste?"];
  return (
    <div className="page">
      <div className="page-intro"><p>{tr("Pregunta como le hablarías a un analista. El copiloto responde con la cifra, un gráfico y la fórmula de Google Sheets que la respalda, para que cualquiera pueda verificarla en la hoja maestra.",
        "Ask as you would ask an analyst. The copilot answers with the figure, a chart and the Google Sheets formula behind it, so anyone can verify it in the master sheet.")}</p></div>
      <div className="chat">
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          <div className="thread" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="msg-user">{m.q}</div>
                <div className="msg-bot card glass">
                  <p style={{ fontSize: "1rem" }}>{m.a.text}</p>
                  {m.a.list && <div className="insights">{m.a.list.map((x) => <a key={x.id} href={x.href} className="insight" style={{ color: "inherit" }}><Badge sev={x.sev} /><div><h4>{tr(x.title[0], x.title[1])}</h4></div><span className="imp num">{x.impact ? A.fmt.money(x.impact) : ""}</span></a>)}</div>}
                  {m.a.chart && <Chart label={m.q} className="chart short" deps={[i]} build={m.a.chart} />}
                  {m.a.formula && <details><summary className="small muted" style={{ cursor: "pointer" }}>{tr("Fórmula equivalente en Google Sheets", "Equivalent Google Sheets formula")}</summary><pre>{m.a.formula}</pre></details>}
                  {m.a.parse && <p className="xs muted">{tr("Interpretación", "Parsed as")}: {m.a.parse}</p>}
                  {source.kind === "live" && !m.ai && <button type="button" className="btn ghost" style={{ alignSelf: "flex-start" }} onClick={() => deep(i)}><Icon name="spark" size={14} />{tr("Profundizar con IA", "Go deeper with AI")}</button>}
                  {m.ai && <div className="notice" role="status" style={{ whiteSpace: "pre-wrap" }}>{m.ai.st === "load" ? tr("Consultando al modelo…", "Asking the model…") : m.ai.st === "ok" ? m.ai.text : m.ai.st === "off" ? tr("La IA no está activada en este espacio. El administrador puede activarla agregando una clave en Cloudflare.", "AI is not enabled in this workspace. The administrator can enable it by adding a key in Cloudflare.") : tr(`No se pudo consultar la IA (${m.ai.text}).`, `Could not reach the AI (${m.ai.text}).`)}</div>}
                </div>
              </div>))}
            <div ref={end} />
          </div>
          <form className="composer glass" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
            <label className="sr-only" htmlFor="q">{tr("Pregunta", "Question")}</label>
            <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Ej.: venta de televisores en Arequipa en julio", "E.g.: TV sales in Arequipa in July")} autoComplete="off" maxLength={240} />
            <button className="btn primary" type="submit"><Icon name="chat" size={16} />{tr("Preguntar", "Ask")}</button>
          </form>
          <p className="xs muted">{tr("Motor local determinístico: no envía tus datos a terceros. La conexión a un modelo de IA (Claude u otro) queda lista en /api/retail/ai y se activa solo si configuras una clave.", "Deterministic local engine: your data is not sent to third parties. The AI model connection (Claude or other) is ready at /api/retail/ai and only turns on if you set a key.")}</p>
        </div>
        <aside className="suggest"><b className="small">{tr("Prueba con", "Try")}</b>{sug.map((s) => <button type="button" key={s} onClick={() => ask(s)}>{s}</button>)}</aside>
      </div>
    </div>
  );
}

function answer(raw: string, A: any, ins: Insight[]): Ans {
  const { P, fmt, tr } = A;
  const q = " " + norm(raw) + " ";
  const has = (...k: string[]) => k.some((x) => q.includes(x));
  // ---- intenciones especiales
  if (has("por que", "porque", "why", "causa", "explica")) {
    const map: [string[], string[]][] = [[["margen", "margin", "rentab"], ["margin", "mk-commission", "discount"]], [["llamad", "call"], ["cc-abandon"]], [["web", "pagina", "online", "conversion"], ["web-conv"]], [["stock", "quiebre", "agot"], ["stockout", "overstock"]], [["devol", "return"], ["returns"]], [["garantia", "warranty"], ["warranty"]], [["cobr", "deuda", "collect"], ["receivables"]]];
    const hit = map.find(([k]) => has(...k));
    const list = ins.filter((x) => (hit ? hit[1].includes(x.id) : x.sev !== "good")).slice(0, 4);
    return { text: list.length ? tr(list[0].text[0], list[0].text[1]) : tr("No encontré una causa clara para eso en los datos.", "I couldn't find a clear cause for that in the data."), list, parse: "intent=explain" };
  }
  if (has("problema", "alerta", "hallazgo", "anomal", "issue", "found", "detect")) return { text: tr(`Encontré ${ins.filter((x) => x.sev !== "good").length} focos con impacto anual estimado de ${fmt.money(sumArr(ins.filter((x) => x.sev !== "good").map((x) => x.impact)))}:`, `I found ${ins.filter((x) => x.sev !== "good").length} issues worth ${fmt.money(sumArr(ins.filter((x) => x.sev !== "good").map((x) => x.impact)))} a year:`), list: ins.slice(0, 6), parse: "intent=insights" };
  if (has("cobrar", "cobranza", "deuda", "debe", "collect", "owe")) { const r = ins.filter((x) => x.id === "receivables"); return { text: r.length ? tr(r[0].text[0], r[0].text[1]) : tr("No hay deudores críticos.", "No critical debtors."), list: r, parse: "intent=collections" }; }
  if (has("pronost", "forecast", "proyecc", "proximo trimestre", "next quarter", "2027")) {
    const s = Array(24).fill(0); P.cube.forEach((r: number[]) => { s[r[CU.m]] += r[CU.venta]; });
    const f = forecast3(s);
    return { text: tr(`Para enero–marzo 2027 proyecto ${fmt.money(sumArr(f.fc))} de venta neta (rango ${fmt.money(sumArr(f.lo))} – ${fmt.money(sumArr(f.hi))}). El modelo tuvo ${fmt.pct(f.mape)} de error al probarlo en oct–dic 2026.`, `For January–March 2027 I project ${fmt.money(sumArr(f.fc))} in net sales (range ${fmt.money(sumArr(f.lo))} – ${fmt.money(sumArr(f.hi))}). The model had ${fmt.pct(f.mape)} error when tested on Oct–Dec 2026.`),
      chart: (c) => ({ xAxis: { type: "category", data: [...P.months.slice(12).map((m: string) => fmt.month(m)), "ene 27", "feb 27", "mar 27"] }, yAxis: { type: "value", axisLabel: { formatter: fmt.axisMoney } },
        tooltip: { formatter: (p: any[]) => rows(p[0].axisValue, p.filter((x) => x.value != null).map((x) => ({ name: x.seriesName, value: fmt.money(x.value), color: x.color }))) },
        series: [{ name: "2026", type: "bar", data: [...s.slice(12), null, null, null], barMaxWidth: 18, itemStyle: { color: c.accent, borderRadius: [4, 4, 0, 0] } }, { name: tr("Pronóstico", "Forecast"), type: "bar", data: [...Array(12).fill(null), ...f.fc], barMaxWidth: 18, itemStyle: { color: c.accent2, borderRadius: [4, 4, 0, 0] } }] }),
      parse: "intent=forecast" };
  }
  if (has("simul", "que pasa si", "what if")) return { text: tr("Abre Inteligencia → Simular: 8 palancas con su impacto anual en soles.", "Open Intelligence → Simulate: 8 levers with their annual PEN impact."), parse: "intent=simulate" };

  // ---- consulta al cubo
  const mk = ORDER.find((k) => METRICS[k].kw.some((w) => q.includes(w))) || "venta";
  const M = METRICS[mk];
  const years = [...q.matchAll(/\b(2025|2026)\b/g)].map((m) => +m[1]);
  const compare = has(" vs ", "versus", "compar", "contra", "crecim", "growth");
  const monthKey = Object.keys(MONTHS).find((k) => new RegExp(`\\b${k}\\b`).test(q) && !(k === "mar" && has("marketplace")));
  const quarter = (q.match(/\b(t|q)([1-4])\b/) || [])[2] || (has("primer trimestre") ? "1" : has("segundo trimestre") ? "2" : has("tercer trimestre") ? "3" : has("cuarto trimestre") ? "4" : null);
  const topN = +(q.match(/\b(top|primeros|mejores|peores|best|worst)\s*(\d+)/) || [])[2] || (has(" top ", "mejores", "best") ? 5 : 0);
  const worst = has("peor", "worst", "menor", "lowest");
  const dimKw: [string, string[]][] = [["mes", ["por mes", "mensual", "evolucion", "tendencia", "by month", "monthly", "trend"]], ["tienda", ["por tienda", "tiendas", "by store", "stores"]], ["canal", ["por canal", "canales", "by channel", "channels"]], ["linea", ["por linea", "lineas", "by line", "lines", "categoria"]], ["producto", ["por producto", "productos", "by product", "products"]], ["departamento", ["por departamento", "departamentos", "region", "by department"]], ["pago", ["medio de pago", "por medio", "payment"]]];
  const dim = (dimKw.find(([, k]) => has(...k)) || [null])[0] as string | null;
  // filtros
  const t = P.tiendas.map((x: any, i: number) => ({ i, k: norm(x.nombre.replace("RUWAY ", "")) })).filter((x: any) => q.includes(" " + x.k)).map((x: any) => x.i);
  if (has("online", "lurin")) t.push(0);
  const chKw: [string[], string][] = [[["tienda fisica", "presencial", "physical"], "C1"], [["web", "pagina", "website"], "C2"], [["call center", "telefono"], "C3"], [["whatsapp"], "C4"], [["marketplace"], "C5"]];
  const ch = chKw.filter(([k]) => has(...k)).map(([, id]) => P.canales.findIndex((c: any) => c.id === id));
  const lnKw: [string[], string][] = [[["linea blanca", "electrodomestic", "appliance"], "Línea blanca"], [["tv y audio", "televisores", "audio"], "TV y audio"], [["telefonia", "celular", "phones"], "Telefonía y wearables"], [["computo", "computing"], "Cómputo"], [["accesorio", "servicio"], "Accesorios y servicios"]];
  const ln = lnKw.filter(([k]) => has(...k)).map(([, l]) => l);
  const pk = PROD_KW.find(([k]) => q.includes(k));
  const prod = pk && !ln.length ? P.productos.findIndex((p: any) => p.sku === pk[1]) : -1;
  // periodo
  const y = years.length === 1 ? years[0] : 2026;
  let months: number[];
  if (monthKey) months = [(y - 2025) * 12 + MONTHS[monthKey] - 1];
  else if (quarter) months = [0, 1, 2].map((k) => (y - 2025) * 12 + (+quarter - 1) * 3 + k);
  else if (dim === "mes" && !years.length) months = Array.from({ length: 24 }, (_, i) => i);
  else months = Array.from({ length: 12 }, (_, i) => (y - 2025) * 12 + i);
  const prevMonths = compare && months.every((m) => m >= 12) ? months.map((m) => m - 12) : null;
  const okRow = (r: number[], cube: boolean) => (!t.length || t.includes(r[1])) && (!ch.length || ch.includes(r[2])) && (!cube || ((!ln.length || ln.includes(P.productos[r[CU.p]].linea)) && (prod < 0 || r[CU.p] === prod)));
  const orderMetric = mk === "pedidos" || mk === "ticket";
  const keyOf = (r: number[], cube: boolean): string | number => dim === "tienda" ? r[1] : dim === "canal" ? r[2] : dim === "mes" ? r[0] : cube && dim === "linea" ? P.productos[r[CU.p]].linea : cube && dim === "producto" ? r[CU.p] : "total";
  const agg = (ms: number[]) => {
    const set = new Set(ms); const g = new Map<string | number, number[]>();
    if (orderMetric || dim === "departamento" || dim === "pago") {
      if (dim === "departamento") P.geo.forEach((r: any[]) => { if (set.has(r[0]) && (!ch.length || ch.includes(r[2]))) { const a = g.get(r[1]) || [0, 0, 0, 0, 0, 0]; a[0] += r[4]; a[4] += r[3]; g.set(r[1], a); } });
      else if (dim === "pago") P.pay.forEach((r: number[]) => { if (set.has(r[0]) && (!ch.length || ch.includes(r[1]))) { const k = P.medios[r[2]]; const a = g.get(k) || [0, 0, 0, 0, 0, 0]; a[0] += r[4]; a[4] += r[3]; g.set(k, a); } });
      else P.orders.forEach((r: number[]) => { if (set.has(r[0]) && okRow(r, false)) { const k = keyOf(r, false); const a = g.get(k) || [0, 0, 0, 0, 0, 0]; a[0] += r[OR.venta]; a[4] += r[OR.ped]; g.set(k, a); } });
    } else P.cube.forEach((r: number[]) => { if (set.has(r[0]) && okRow(r, true)) { const k = keyOf(r, true); const a = g.get(k) || [0, 0, 0, 0, 0, 0]; a[0] += r[CU.venta]; a[1] += r[CU.costo]; a[2] += r[CU.unid]; a[3] += r[CU.desc]; a[5] += r[CU.devV]; g.set(k, a); } });
    const val = (a: number[]) => ({ venta: a[0], margen: a[0] - a[1], margen_pct: a[0] ? (a[0] - a[1]) / a[0] : 0, unid: a[2], desc: a[3], devol: a[0] ? a[5] / a[0] : 0, pedidos: a[4], ticket: a[4] ? (a[0] * 1.18) / a[4] : 0 } as Record<string, number>)[mk];
    return new Map([...g.entries()].map(([k, a]) => [k, val(a)]));
  };
  const label = (k: string | number) => dim === "tienda" ? (k === 0 ? tr("Centro online", "Online center") : P.tiendas[k as number].nombre.replace("RUWAY ", "")) : dim === "canal" ? chName(P.canales[k as number].id, tr) : dim === "mes" ? fmt.month(P.months[k as number]) : dim === "linea" ? lineName(k as string, tr) : dim === "producto" ? P.productos[k as number].nombre : String(k);
  const f = (v: number) => (M.kind === "money" ? fmt.money(v) : M.kind === "pct" ? fmt.pct(v, 1) : fmt.num(v));
  const mName = tr(M.es, M.en);
  const filt = [...t.map((i: number) => P.tiendas[i].nombre.replace("RUWAY ", "")), ...ch.map((i: number) => chName(P.canales[i].id, tr)), ...ln.map((l: string) => lineName(l, tr)), ...(prod >= 0 ? [P.productos[prod].nombre] : [])].join(" · ");
  const per = monthKey ? fmt.month(P.months[months[0]]) : quarter ? `T${quarter} ${y}` : months.length === 24 ? "2025–2026" : String(y);
  const cur = agg(months);
  let entries = [...cur.entries()];
  if (dim === "mes") entries.sort((a, b) => (a[0] as number) - (b[0] as number)); else entries.sort((a, b) => (worst ? a[1] - b[1] : b[1] - a[1]));
  if (topN && dim !== "mes") entries = entries.slice(0, topN);
  // fórmula de Google Sheets (separador ; para configuración regional en español)
  const colDim = dim === "tienda" ? "B" : dim === "canal" ? "C" : dim === "producto" ? "D" : dim === "mes" ? "A" : "";
  const colMet = mk === "unid" ? "sum(E)" : mk === "desc" ? "sum(H)" : mk === "margen" ? "sum(F)-sum(G)" : "sum(F)";
  const where = `A >= '${P.months[Math.min(...months)]}' and A <= '${P.months[Math.max(...months)]}'${t.length ? ` and B = '${P.tiendas[t[0]].id}'` : ""}${ch.length ? ` and C = '${P.canales[ch[0]].id}'` : ""}${prod >= 0 ? ` and D = '${P.productos[prod].sku}'` : ""}`;
  const formula = orderMetric ? `=QUERY(RET_20_PEDIDOS!A:Y; "select ${dim === "canal" ? "D, " : dim === "tienda" ? "E, " : ""}count(A), sum(R) where B >= '${P.months[Math.min(...months)]}-01' and B <= '${P.months[Math.max(...months)]}-31'${dim === "canal" || dim === "tienda" ? ` group by ${dim === "canal" ? "D" : "E"}` : ""}"; 1)`
    : `=QUERY(RET_90_CUBO!A:J; "select ${colDim ? colDim + ", " : ""}${colMet} where ${where}${colDim ? ` group by ${colDim} order by ${colMet} ${worst ? "asc" : "desc"}` : ""}"; 1)`;
  const parse = `${tr("métrica", "metric")}=${mk} · ${tr("dimensión", "dimension")}=${dim || "—"} · ${tr("periodo", "period")}=${per}${filt ? " · " + filt : ""}${topN ? " · top " + topN : ""}`;
  if (!entries.length) return { text: tr("No hay datos para esa combinación.", "No data for that combination."), parse };
  if (prevMonths && !dim) {
    const prev = agg(prevMonths).get("total") || 0, c0 = cur.get("total") || 0;
    const dv = M.kind === "pct" ? fmt.pp(c0 - prev) : fmt.signed((c0 - prev) / Math.max(1e-9, Math.abs(prev)));
    return { text: tr(`${mName}${filt ? " · " + filt : ""}: ${f(c0)} en ${per} vs ${f(prev)} el año anterior (${dv}).`, `${mName}${filt ? " · " + filt : ""}: ${f(c0)} in ${per} vs ${f(prev)} the prior year (${dv}).`), formula, parse };
  }
  if (prevMonths && dim) {
    const prev = agg(prevMonths);
    const rowsC = entries.map(([k, v]) => ({ k, v, p: prev.get(k) || 0 }));
    return { text: tr(`${mName} por ${dim}, ${per} vs año anterior.`, `${mName} by ${dim}, ${per} vs prior year.`), formula, parse,
      chart: (c) => ({ legend: { data: [String(y - 1), String(y)] }, grid: { top: 30, left: 4, right: 12, bottom: 4 }, xAxis: { type: "value", axisLabel: { formatter: M.kind === "pct" ? (x: number) => fmt.pct(x, 0) : fmt.axisMoney } }, yAxis: { type: "category", data: rowsC.map((x) => label(x.k)).reverse(), axisLabel: { width: 130, overflow: "truncate" } },
        tooltip: { formatter: (p: any[]) => rows(p[0].axisValue, p.map((s) => ({ name: s.seriesName, value: f(s.value), color: s.color }))) },
        series: [{ name: String(y - 1), type: "bar", data: rowsC.map((x) => x.p).reverse(), itemStyle: { color: c.axis, borderRadius: 3 }, barMaxWidth: 10 }, { name: String(y), type: "bar", data: rowsC.map((x) => x.v).reverse(), itemStyle: { color: c.accent, borderRadius: 3 }, barMaxWidth: 10 }] }) };
  }
  if (!dim) return { text: tr(`${mName}${filt ? " · " + filt : ""} en ${per}: ${f(entries[0][1])}.`, `${mName}${filt ? " · " + filt : ""} in ${per}: ${f(entries[0][1])}.`), formula, parse };
  const totalV = M.kind === "pct" ? null : entries.reduce((a, x) => a + x[1], 0);
  const lead = dim === "mes" ? entries[entries.length - 1] : entries[0];
  const text = dim === "mes"
    ? tr(`${mName}${filt ? " · " + filt : ""} por mes. Último mes (${label(lead[0])}): ${f(lead[1])}.`, `${mName}${filt ? " · " + filt : ""} by month. Last month (${label(lead[0])}): ${f(lead[1])}.`)
    : tr(`${mName} por ${dim}${filt ? " · " + filt : ""} (${per}). ${worst ? "Más bajo" : "Lidera"}: ${label(lead[0])} con ${f(lead[1])}${totalV ? ` (${fmt.pct(lead[1] / totalV, 0)} del total)` : ""}.`,
      `${mName} by ${dim}${filt ? " · " + filt : ""} (${per}). ${worst ? "Lowest" : "Leader"}: ${label(lead[0])} at ${f(lead[1])}${totalV ? ` (${fmt.pct(lead[1] / totalV, 0)} of total)` : ""}.`);
  return { text, formula, parse, chart: (c) => dim === "mes"
    ? { xAxis: { type: "category", data: entries.map(([k]) => label(k)), boundaryGap: false }, yAxis: { type: "value", scale: true, axisLabel: { formatter: M.kind === "pct" ? (x: number) => fmt.pct(x, 0) : M.kind === "money" ? fmt.axisMoney : (x: number) => fmt.num(x) } },
      tooltip: { formatter: (p: any[]) => rows(p[0].axisValue, [{ name: mName, value: f(p[0].value) }]) }, series: [{ type: "line", data: entries.map(([, v]) => v), symbol: "none", lineStyle: { color: c.accent, width: 2.5 }, areaStyle: { color: c.accent, opacity: 0.08 } }] }
    : hbars(c, entries.slice(0, 12).map(([k, v]) => ({ name: label(k), value: v })), f, M.kind === "pct" ? (x) => fmt.pct(x, 0) : M.kind === "money" ? fmt.axisMoney : (x) => fmt.num(x)) };
}
