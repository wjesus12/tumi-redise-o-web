"use client";
import { useMemo, useState } from "react";
import { Chart, rows } from "@/core/chart";
import { Badge, Card, Kpi, Legend, Segmented } from "@/components/ui";
import { chName, lineName } from "@/components/shell";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";
import { useInsights, type Insight } from "@/lib/insights";
import { CU, OR, forecast3, sumArr } from "@/lib/analytics";

type Tab = "detect" | "predict" | "simulate" | "automate";

export default function Inteligencia() {
  const A = useAnalysis();
  const ins = useInsights();
  const [tab, setTab] = useState<Tab>("detect");
  const [sel, setSel] = useState<string | null>(null);
  if (!A) return <Loading />;
  const { tr } = A;
  return (
    <div className="page">
      <div className="page-intro">
        <p>{tr("Del dato a la acción: RUWAY detecta lo que cuesta dinero, pronostica el próximo trimestre, simula decisiones y propone qué automatizar primero.",
          "From data to action: RUWAY detects what costs money, forecasts next quarter, simulates decisions and proposes what to automate first.")}</p>
        <Segmented label={tr("Sección", "Section")} value={tab} onChange={setTab} options={[{ v: "detect", l: tr("Detectar", "Detect") }, { v: "predict", l: tr("Predecir", "Predict") }, { v: "simulate", l: tr("Simular", "Simulate") }, { v: "automate", l: tr("Automatizar", "Automate") }]} />
      </div>
      {tab === "detect" && <Detect A={A} ins={ins} sel={sel} setSel={setSel} />}
      {tab === "predict" && <Predict A={A} />}
      {tab === "simulate" && <Simulate A={A} ins={ins} />}
      {tab === "automate" && <Automate A={A} ins={ins} />}
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function Detect({ A, ins, sel, setSel }: { A: any; ins: Insight[]; sel: string | null; setSel: (s: string) => void }) {
  const { fmt, tr } = A;
  const cur = ins.find((x) => x.id === sel) || ins[0];
  const total = sumArr(ins.filter((x) => x.sev !== "good").map((x) => x.impact));
  return (
    <>
      <section className="kpis">
        <Kpi label={["Hallazgos", "Findings"]} value={ins.filter((x) => x.sev !== "good").length} format={(x) => fmt.num(x)} />
        <Kpi label={["Impacto anual estimado", "Estimated annual impact"]} value={total} format={(x) => fmt.money(x)} />
        <Kpi label={["Críticos", "Critical"]} value={ins.filter((x) => x.sev === "critical").length} format={(x) => fmt.num(x)} good="down" />
        <Kpi label={["Oportunidades", "Opportunities"]} value={ins.filter((x) => x.sev === "good").length} format={(x) => fmt.num(x)} />
      </section>
      <div className="grid">
        <Card className="s5" title={["Todos los hallazgos", "All findings"]} sub={tr("Toca uno para ver el detalle", "Tap one to see the detail")}
          what={tr("Reglas estadísticas sobre los 24 meses: comparación interanual, desvío contra pares y umbrales de la hoja 03_CONFIG.", "Statistical rules over 24 months: year-over-year comparison, peer deviation and thresholds from sheet 03_CONFIG.")}
          why={tr("Nadie revisa a mano cientos de combinaciones de tienda, canal y producto: RUWAY lo hace cada vez que cambia la hoja.", "No one checks hundreds of store, channel and product combinations by hand: RUWAY does it every time the sheet changes.")}>
          <div className="insights">{ins.map((x) => (
            <button type="button" key={x.id} className="insight" style={{ textAlign: "left", border: 0, background: x.id === cur?.id ? "var(--accent-soft)" : "transparent", width: "100%" }} onClick={() => setSel(x.id)}>
              <Badge sev={x.sev} /><div><h4>{tr(x.title[0], x.title[1])}</h4></div><span className="imp num">{x.impact ? fmt.money(x.impact) : "—"}</span>
            </button>))}</div>
        </Card>
        {cur && <Card className="s7" title={[cur.title[0], cur.title[1]]} sub={tr(`Área: ${cur.area}`, `Area: ${cur.area}`)}
          what={tr("Explicación del hallazgo calculada con los datos.", "Explanation of the finding computed from the data.")}
          why={tr("Cada hallazgo trae una acción concreta para no quedarse en el diagnóstico.", "Each finding comes with a concrete action so it doesn't stay at diagnosis.")}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><Badge sev={cur.sev} />{cur.impact > 0 && <span className="small"><b>{fmt.money(cur.impact)}</b> {tr("de impacto anual estimado", "estimated annual impact")}</span>}</div>
          <p style={{ fontSize: "1.02rem", lineHeight: 1.55 }}>{tr(cur.text[0], cur.text[1])}</p>
          {cur.series && <Chart label={tr(cur.title[0], cur.title[1])} className="chart short" deps={[cur.id]} build={(c) => ({
            xAxis: { type: "category", data: cur.series!.x.map((m: string) => fmt.month(m)), boundaryGap: false }, yAxis: { type: "value", scale: true, axisLabel: { formatter: (x: number) => (cur.series!.fmt === "pct" ? fmt.pct(x, 1) : fmt.axisMoney(x)) } },
            tooltip: { formatter: (p: any[]) => rows(p[0].axisValue, [{ name: "", value: cur.series!.fmt === "pct" ? fmt.pct(p[0].value, 2) : fmt.money(p[0].value) }]) },
            series: [{ type: "line", data: cur.series!.y, symbol: "none", lineStyle: { color: c.accent, width: 2.5 }, areaStyle: { color: c.accent, opacity: 0.08 } }] })} />}
          <div className="notice"><b>{tr("Acción recomendada: ", "Recommended action: ")}</b>{tr(cur.action[0], cur.action[1])}</div>
        </Card>}
      </div>
    </>
  );
}

function Predict({ A }: { A: any }) {
  const { P, S, fmt, tr } = A;
  const v = useMemo(() => {
    const ser = (pred: (r: number[]) => boolean) => { const a = Array(24).fill(0); P.cube.forEach((r: number[]) => { if ((!S.t || S.t.has(r[CU.t])) && pred(r)) a[r[CU.m]] += r[CU.venta]; }); return a; };
    const total = ser((r) => (!S.c || S.c.has(r[CU.c])) && (!S.p || S.p.has(r[CU.p])));
    const byCh = P.canales.map((c: any, i: number) => ({ name: chName(c.id, tr), f: forecast3(ser((r) => r[CU.c] === i && (!S.p || S.p.has(r[CU.p])))) }));
    const byLn = P.lineas.map((l: string) => ({ name: lineName(l, tr), f: forecast3(ser((r) => P.productos[r[CU.p]].linea === l && (!S.c || S.c.has(r[CU.c])))) }));
    return { total, f: forecast3(total), byCh, byLn };
  }, [P, S, tr]);
  const q1 = sumArr(v.f.fc), q1ly = sumArr(v.total.slice(12, 15));
  const mx = ["ene 27", "feb 27", "mar 27"];
  return (
    <>
      <section className="kpis">
        <Kpi label={["Venta pronosticada ene–mar 2027", "Forecast sales Jan–Mar 2027"]} value={q1} format={(x) => fmt.money(x)} delta={(q1 - q1ly) / q1ly} />
        <Kpi label={["Rango probable (mín.)", "Likely range (min)"]} value={sumArr(v.f.lo)} format={(x) => fmt.money(x)} />
        <Kpi label={["Rango probable (máx.)", "Likely range (max)"]} value={sumArr(v.f.hi)} format={(x) => fmt.money(x)} />
        <Kpi label={["Error en la prueba (oct–dic 2026)", "Test error (Oct–Dec 2026)"]} value={v.f.mape} format={(x) => fmt.pct(x, 1)} good="down" />
      </section>
      <div className="grid">
        <Card className="s7" title={["Pronóstico del primer trimestre 2027", "Q1 2027 forecast"]} sub={tr("Mismo mes del año anterior × crecimiento interanual · banda al 80%", "Same month last year × YoY growth · 80% band")}
          what={tr("Proyección mensual de la venta neta con su rango probable, respetando los filtros de tienda, canal y línea.", "Monthly net sales projection with its likely range, honoring store, channel and line filters.")}
          why={tr("Define compras a proveedores, personal de campaña y caja para enero, febrero y marzo.", "Sets supplier purchases, campaign staff and cash for January, February and March.")}>
          <Chart label={tr("Pronóstico", "Forecast")} className="chart" deps={[v]} build={(c) => ({
            xAxis: { type: "category", data: [...P.months.slice(12).map((m: string) => fmt.month(m)), ...mx] },
            yAxis: { type: "value", axisLabel: { formatter: fmt.axisMoney } },
            tooltip: { formatter: (p: any[]) => rows(p[0].axisValue, p.filter((s) => s.value != null && !String(s.seriesName).startsWith("_")).map((s) => ({ name: s.seriesName, value: fmt.money(s.value), color: s.color }))) },
            series: [
              { name: "_lo", type: "bar", stack: "b", data: [...Array(12).fill(null), ...v.f.lo], itemStyle: { color: "transparent" }, silent: true },
              { name: "_band", type: "bar", stack: "b", data: [...Array(12).fill(null), ...v.f.hi.map((h: number, i: number) => h - v.f.lo[i])], itemStyle: { color: c.accent2, opacity: 0.18, borderRadius: 6 }, barMaxWidth: 30, silent: true },
              { name: "2026", type: "bar", data: [...v.total.slice(12), null, null, null], itemStyle: { color: c.accent, borderRadius: [5, 5, 0, 0] }, barMaxWidth: 22, barGap: "-100%" },
              { name: tr("Pronóstico", "Forecast"), type: "line", data: [...Array(12).fill(null), ...v.f.fc], symbolSize: 8, lineStyle: { color: c.accent2, width: 3 }, itemStyle: { color: c.accent2 } },
            ] })} />
        </Card>
        <Card className="s5" title={["Pronóstico por canal y línea", "Forecast by channel and line"]} sub={tr("Ene–mar 2027 vs ene–mar 2026", "Jan–Mar 2027 vs Jan–Mar 2026")}
          what={tr("El mismo modelo aplicado a cada canal y a cada línea por separado.", "The same model applied to each channel and line separately.")}
          why={tr("Muestra dónde crecerá la demanda para reforzar stock y personal en el lugar correcto.", "Shows where demand will grow so stock and staff go to the right place.")}>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>{tr("Segmento", "Segment")}</th><th className="num">{tr("Pronóstico", "Forecast")}</th><th className="num">{tr("vs 2026", "vs 2026")}</th></tr></thead>
            <tbody>{[...v.byCh, ...v.byLn].map((x: any, i: number) => { const ly = x.f.fc.reduce((a: number, b: number) => a + b, 0) / Math.max(0.0001, x.f.growth); const fcv = sumArr(x.f.fc);
              return <tr key={x.name + i} style={i === v.byCh.length ? { borderTop: "2px solid var(--border-strong)" } : undefined}><td>{x.name}</td><td className="num">{fmt.money(fcv)}</td><td className={`num ${x.f.growth >= 1 ? "up" : "down"}`}>{fmt.signed(fcv / Math.max(1, ly) - 1)}</td></tr>; })}</tbody>
          </table></div>
        </Card>
      </div>
    </>
  );
}

function Simulate({ A, ins }: { A: any; ins: Insight[] }) {
  const { P, fmt, tr } = A;
  const imp = (id: string) => ins.find((x) => x.id === id)?.impact || 0;
  const base = useMemo(() => {
    const c5 = P.canales.findIndex((c: any) => c.id === "C5");
    const mkH2 = P.orders.filter((o: number[]) => o[OR.c] === c5 && o[OR.m] >= 18).reduce((a: number, o: number[]) => a + o[OR.venta], 0) * 2;
    const lost26 = P.inv.filter((r: number[]) => r[0] >= 12).reduce((a: number, r: number[]) => a + r[7] / 1.18, 0);
    const cu26 = P.cube.filter((r: number[]) => r[CU.m] >= 12); const v26 = cu26.reduce((a: number, r: number[]) => a + r[CU.venta], 0), c26 = cu26.reduce((a: number, r: number[]) => a + r[CU.costo], 0);
    return { mkH2, lost26, margin: (v26 - c26) / v26 };
  }, [P]);
  const [s, setS] = useState({ mk: 12, cc: 60, web: 80, stock: 60, war: 70, disc: 80, ret: 70, over: 50 });
  const L = [
    { k: "mk", t: [tr("Renegociar comisión del marketplace", "Renegotiate marketplace fee"), ""], unit: "%", min: 10, max: 16, step: 0.5, v: s.mk, note: tr("Comisión objetivo", "Target fee"), calc: () => Math.max(0, (16 - s.mk) / 100) * base.mkH2 * 0.85 },
    { k: "cc", t: [tr("Reforzar el call center en campañas", "Staff up the call center in campaigns")], unit: "%", min: 0, max: 100, step: 5, v: s.cc, note: tr("Llamadas perdidas recuperadas", "Lost calls recovered"), calc: () => imp("cc-abandon") * (s.cc / 100) * base.margin * 1.0 },
    { k: "web", t: [tr("Monitorear el checkout con alerta diaria", "Monitor checkout with a daily alert")], unit: "%", min: 0, max: 100, step: 5, v: s.web, note: tr("Caídas de conversión evitadas", "Conversion drops avoided"), calc: () => imp("web-conv") * (s.web / 100) * base.margin },
    { k: "stock", t: [tr("Reposición con pronóstico", "Forecast-driven replenishment")], unit: "%", min: 0, max: 90, step: 5, v: s.stock, note: tr("Quiebres evitados", "Stockouts avoided"), calc: () => base.lost26 * (s.stock / 100) * base.margin },
    { k: "war", t: [tr("Recuperar el guion de garantía en provincias", "Restore the warranty script in provinces")], unit: "%", min: 0, max: 100, step: 5, v: s.war, note: tr("Brecha de adjunto recuperada", "Attach gap recovered"), calc: () => imp("warranty") * (s.war / 100) * 0.7 },
    { k: "disc", t: [tr("Doble aprobación de descuentos", "Dual approval for discounts")], unit: "%", min: 0, max: 100, step: 5, v: s.disc, note: tr("Descuento fuera de política recuperado", "Off-policy discount recovered"), calc: () => imp("discount") * (s.disc / 100) },
    { k: "ret", t: [tr("Cambiar o auditar al operador de reparto", "Change or audit the delivery provider")], unit: "%", min: 0, max: 100, step: 5, v: s.ret, note: tr("Devoluciones extra evitadas", "Extra returns avoided"), calc: () => imp("returns") * (s.ret / 100) * base.margin },
    { k: "over", t: [tr("Transferir el exceso de stock", "Transfer excess stock")], unit: "%", min: 0, max: 100, step: 5, v: s.over, note: tr("Exceso liberado", "Excess released"), calc: () => imp("overstock") * (s.over / 100) },
  ];
  const vals = L.map((l) => l.calc());
  const total = sumArr(vals);
  return (
    <div className="grid">
      <div className="s7" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {L.map((l, i) => (
          <div key={l.k} className="lever glass">
            <div className="lever-head"><h4>{l.t[0]}</h4><span className="impact num">+{fmt.money(vals[i])}/{tr("año", "yr")}</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 64px", gap: 10, alignItems: "center" }}>
              <input type="range" min={l.min} max={l.max} step={l.step} value={l.v} aria-label={l.note} onChange={(e) => setS({ ...s, [l.k]: Number(e.target.value) })} />
              <span className="num small" style={{ textAlign: "right", fontWeight: 700 }}>{l.v}{l.unit}</span>
            </div>
            <span className="note">{l.note}</span>
          </div>))}
        <button type="button" className="btn" style={{ alignSelf: "flex-start" }} onClick={() => setS({ mk: 12, cc: 60, web: 80, stock: 60, war: 70, disc: 80, ret: 70, over: 50 })}>{tr("Restablecer valores recomendados", "Reset to recommended values")}</button>
      </div>
      <div className="s5" style={{ display: "flex", flexDirection: "column", gap: 14, position: "sticky", top: 90, alignSelf: "start" }}>
        <Kpi hero label={["Impacto anual en utilidad", "Annual profit impact"]} value={total} format={(x) => fmt.money(x)} />
        <Card title={["Impacto por palanca", "Impact by lever"]} sub={tr("Margen recuperado o costo evitado por año", "Margin recovered or cost avoided per year")}
          what={tr("Cuánto aporta cada decisión con los valores elegidos. Supuestos: margen bruto real de 2026 y costo de capital de 22% para el inventario.", "How much each decision adds with the chosen values. Assumptions: actual 2026 gross margin and 22% inventory carrying cost.")}
          why={tr("Permite priorizar con números y discutir supuestos con el cliente en la misma reunión.", "Lets you prioritize with numbers and discuss assumptions with the client in the same meeting.")}>
          <Chart label={tr("Impacto por palanca", "Impact by lever")} className="chart tall" deps={[vals.join()]} build={(c) => {
            const it = L.map((l, i) => ({ name: l.t[0], value: Math.round(vals[i]) })).sort((a, b) => a.value - b.value);
            return { grid: { left: 4, right: 70, top: 4, bottom: 4 }, xAxis: { type: "value", axisLabel: { formatter: fmt.axisMoney } }, yAxis: { type: "category", data: it.map((x) => x.name), axisLabel: { width: 150, overflow: "truncate" } },
              tooltip: { trigger: "item", formatter: (p: any) => rows(p.name, [{ name: "", value: fmt.money(p.value) }]) },
              series: [{ type: "bar", data: it.map((x) => x.value), barMaxWidth: 14, itemStyle: { color: c.good, borderRadius: 4 }, label: { show: true, position: "right", fontSize: 11, color: c.text2, formatter: (p: any) => fmt.money(p.value) } }] };
          }} />
        </Card>
      </div>
    </div>
  );
}

function Automate({ A, ins }: { A: any; ins: Insight[] }) {
  const { fmt, tr } = A;
  const imp = (id: string) => ins.find((x) => x.id === id)?.impact || 0;
  const items = [
    { id: "AUT-1", n: ["Alertas de reposición con pronóstico", "Forecast-based replenishment alerts"], wave: 1, weeks: 3, inv: 6000, impact: imp("stockout") * 0.6 * 0.14 + imp("overstock") * 0.5,
      flow: [tr("Cierre diario de ventas en la hoja", "Daily sales close in the sheet"), tr("Apps Script recalcula cobertura por SKU × tienda", "Apps Script recomputes cover per SKU × store"), tr("Si quedan < 10 días: alerta a Telegram", "If < 10 days left: Telegram alert"), tr("El comprador aprueba la orden sugerida", "Buyer approves the suggested order")], hitl: tr("El comprador aprueba", "Buyer approves"), stack: ["Google Sheets", "Apps Script", "Telegram"] },
    { id: "AUT-2", n: ["Agente de WhatsApp con IA", "AI WhatsApp agent"], wave: 2, weeks: 6, inv: 18000, impact: imp("cc-abandon") * 0.5 * 0.14 + 40000,
      flow: [tr("Cliente pregunta precio o stock", "Customer asks price or stock"), tr("El agente consulta la hoja en tiempo real", "Agent checks the sheet in real time"), tr("Responde y propone pago con Yape o enlace", "Replies and offers Yape or a payment link"), tr("Casos complejos pasan a un asesor", "Complex cases go to an advisor")], hitl: tr("Asesor humano en casos complejos", "Human advisor for complex cases"), stack: ["WhatsApp Business API", "LLM", "Cloudflare Workers"] },
    { id: "AUT-3", n: ["Guardián del checkout web", "Web checkout guardian"], wave: 1, weeks: 2, inv: 3000, impact: imp("web-conv") * 0.8 * 0.14,
      flow: [tr("Cada hora se mide la conversión", "Conversion measured every hour"), tr("Si cae 20% vs su patrón: alerta", "If it drops 20% vs its pattern: alert"), tr("Se revierte el último cambio del sitio", "Last site change is rolled back")], hitl: tr("El equipo web decide revertir", "Web team decides to roll back"), stack: ["Cloudflare Workers", "Telegram"] },
    { id: "AUT-4", n: ["Doble aprobación de descuentos", "Dual discount approval"], wave: 1, weeks: 2, inv: 2500, impact: imp("discount") * 0.8,
      flow: [tr("Vendedor registra un descuento > 5%", "Rep enters a discount > 5%"), tr("Se envía aprobación al jefe por Telegram", "Approval sent to the manager on Telegram"), tr("Aprobado o rechazado en un toque", "Approved or rejected in one tap")], hitl: tr("Jefe de tienda aprueba", "Store manager approves"), stack: ["Telegram", "Apps Script"] },
    { id: "AUT-5", n: ["Cobranza preventiva automática", "Automatic preventive collections"], wave: 1, weeks: 3, inv: 4000, impact: Math.max(imp("receivables") * 0.15, 15000),
      flow: [tr("3 días antes del vencimiento: recordatorio", "3 days before due date: reminder"), tr("Si vence: aviso al cliente y al vendedor", "If overdue: notice to customer and rep"), tr("Más de 15 días: se bloquea el crédito", "Over 15 days: credit is put on hold")], hitl: tr("Finanzas libera el crédito", "Finance releases credit"), stack: ["Gmail/WhatsApp", "Apps Script"] },
    { id: "AUT-6", n: ["Monitor de proveedores logísticos", "Delivery provider monitor"], wave: 2, weeks: 3, inv: 4000, impact: imp("returns") * 0.7 * 0.14 + imp("returns") * 0.3,
      flow: [tr("Cada devolución registra su motivo", "Each return logs its reason"), tr("Tasa por operador y tienda cada semana", "Weekly rate by provider and store"), tr("Penalidad o cambio si supera el 4%", "Penalty or change above 4%")], hitl: tr("Operaciones negocia con el proveedor", "Operations negotiates with provider"), stack: ["Google Sheets", "Apps Script"] },
    { id: "AUT-7", n: ["Resumen ejecutivo diario por Telegram", "Daily executive summary on Telegram"], wave: 1, weeks: 1, inv: 1500, impact: 24000,
      flow: [tr("7:30 a.m. se calculan los KPI del día anterior", "7:30 a.m. yesterday's KPIs are computed"), tr("Se envía resumen con alertas", "Summary with alerts is sent"), tr("Se responden consultas: /ventas, /stock", "Queries answered: /ventas, /stock")], hitl: tr("Gerencia decide", "Management decides"), stack: ["Telegram Bot", "Cloudflare Pages Functions"] },
  ].map((x) => ({ ...x, payback: x.inv / Math.max(1, x.impact / 12) }));
  const total = sumArr(items.map((x) => x.impact)), inv = sumArr(items.map((x) => x.inv));
  return (
    <>
      <section className="kpis">
        <Kpi hero label={["Impacto anual del plan", "Annual impact of the plan"]} value={total} format={(x) => fmt.money(x)} />
        <Kpi label={["Inversión estimada", "Estimated investment"]} value={inv} format={(x) => fmt.money(x)} />
        <Kpi label={["Recuperación", "Payback"]} value={inv / (total / 12)} format={(x) => `${fmt.num(x, 1)} ${tr("meses", "months")}`} />
        <Kpi label={["Automatizaciones", "Automations"]} value={items.length} format={(x) => fmt.num(x)} />
      </section>
      <div className="grid">
        {items.sort((a, b) => a.wave - b.wave || b.impact - a.impact).map((x) => (
          <Card key={x.id} className="s6" title={[x.n[0], x.n[1]]} sub={`${x.id} · ${tr("Ola", "Wave")} ${x.wave} · ${x.weeks} ${tr("semanas", "weeks")}`}
            what={tr("Flujo automatizado con el punto exacto donde decide una persona.", "Automated flow with the exact point where a person decides.")}
            why={tr("La automatización ejecuta lo repetitivo; la persona conserva las decisiones que importan.", "Automation runs the repetitive part; people keep the decisions that matter.")}
            right={<span className="num" style={{ fontWeight: 750, color: "var(--good)" }}>+{fmt.money(x.impact)}</span>}>
            <ol style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 4, fontSize: ".88rem" }}>{x.flow.map((f) => <li key={f}>{f}</li>)}</ol>
            <div className="legend"><span><b>{tr("Persona en el circuito:", "Human in the loop:")}</b>&nbsp;{x.hitl}</span></div>
            <Legend items={x.stack.map((s, i) => ({ color: `var(--c${i + 1})`, label: s }))} />
            <p className="xs muted">{tr("Inversión", "Investment")} {fmt.money(x.inv)} · {tr("recuperación", "payback")} {fmt.num(x.payback, 1)} {tr("meses", "months")}</p>
          </Card>))}
      </div>
    </>
  );
}
