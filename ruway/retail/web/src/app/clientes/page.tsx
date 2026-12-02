"use client";
import { useMemo } from "react";
import { Chart, rows } from "@/core/chart";
import { Card, Kpi, Legend } from "@/components/ui";
import { donut } from "@/components/charts";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";

const SEG_EN: Record<string, string> = { Leales: "Loyal", Recurrentes: "Repeat", Nuevos: "New", Ocasionales: "Occasional", "En riesgo": "At risk", Empresas: "Businesses" };

export default function Clientes() {
  const A = useAnalysis();
  const v = useMemo(() => {
    if (!A) return null;
    const { P } = A;
    const cut = Date.parse("2026-12-31T00:00:00Z");
    const open = P.cxc.filter((r) => !r[4]);
    const age = (r: (string | number)[]) => (cut - Date.parse((r[2] as string) + "T00:00:00Z")) / 864e5;
    const buckets = [
      { k: [tr0("Por vencer"), "Not due"], f: (d: number) => d < 0 }, { k: ["1–15 días", "1–15 days"], f: (d: number) => d >= 0 && d <= 15 },
      { k: ["16–30 días", "16–30 days"], f: (d: number) => d > 15 && d <= 30 }, { k: ["31–60 días", "31–60 days"], f: (d: number) => d > 30 && d <= 60 }, { k: ["+60 días", "60+ days"], f: (d: number) => d > 60 },
    ].map((b) => ({ ...b, v: open.filter((r) => b.f(age(r))).reduce((a, r) => a + (r[3] as number), 0) }));
    const debt = new Map<string, { open: number; venc: number; late: number; n: number }>();
    P.cxc.forEach((r) => {
      const a = debt.get(r[0] as string) || { open: 0, venc: 0, late: 0, n: 0 };
      if (!r[4]) { a.open += r[3] as number; if (age(r) > 0) a.venc += r[3] as number; }
      if (r[4]) { a.n++; if ((Date.parse(r[4] as string) - Date.parse(r[2] as string)) / 864e5 > 15) a.late++; }
      debt.set(r[0] as string, a);
    });
    const dso = P.months.map((m) => { const end = Date.parse(m + "-28T00:00:00Z"); const ar = P.cxc.filter((r) => Date.parse(r[1] + "T00:00:00Z") <= end && (!r[4] || Date.parse(r[4] + "T00:00:00Z") > end)).reduce((a, r) => a + (r[3] as number), 0);
      const s90 = P.cxc.filter((r) => { const t = Date.parse(r[1] + "T00:00:00Z"); return t <= end && t > end - 90 * 864e5; }).reduce((a, r) => a + (r[3] as number), 0); return s90 ? (ar / s90) * 90 : 0; });
    const prov = new Map<string, number[]>();
    P.cxp.forEach((r) => { const a = prov.get(r[1] as string) || Array(24).fill(0); a[r[0] as number] += r[2] as number; prov.set(r[1] as string, a); });
    return { buckets, debt, dso, prov, openTotal: open.reduce((a, r) => a + (r[3] as number), 0) };
  }, [A]);
  if (!A || !v) return <Loading />;
  const { P, fmt, tr } = A;
  const segs = P.segments.map((s) => ({ name: s[0] as string, n: s[1] as number, venta: s[2] as number, ped: s[3] as number })).sort((a, b) => b.venta - a.venta);
  const totN = segs.reduce((a, s) => a + s.n, 0), totV = segs.reduce((a, s) => a + s.venta, 0);
  const club = segs.filter((s) => s.name === "Leales" || s.name === "Recurrentes").reduce((a, s) => a + s.venta, 0) / Math.max(1, totV);
  const cName = (id: string) => P.clientesB2B?.[id] || id;

  return (
    <div className="page">
      <section className="kpis">
        <Kpi label={["Clientes con compras", "Customers who bought"]} value={totN} format={(x) => fmt.num(x)} />
        <Kpi label={["Venta de clientes que repiten", "Sales from repeat customers"]} value={club} format={(x) => fmt.pct(x)} />
        <Kpi label={["Cartera por cobrar", "Open receivables"]} value={v.openTotal} format={(x) => fmt.money(x)} />
        <Kpi label={["Días de cobro (DSO) dic-26", "Days sales outstanding Dec-26"]} value={v.dso[23]} format={(x) => fmt.num(x, 1)} />
      </section>
      <div className="grid">
        <Card className="s5" title={["Segmentos de clientes", "Customer segments"]} sub={tr("Según frecuencia y antigüedad de la última compra", "By frequency and recency of last purchase")}
          what={tr("Leales: 3+ compras. Recurrentes: 2 en el último año. Nuevos: primera compra en 4 meses. En riesgo: más de 1 año sin comprar.", "Loyal: 3+ purchases. Repeat: 2 in the last year. New: first purchase in 4 months. At risk: over a year without buying.")}
          why={tr("Retener a un cliente cuesta menos que conseguir uno nuevo; cada segmento pide una acción distinta.", "Retaining a customer costs less than acquiring one; each segment needs a different action.")}>
          <Legend items={segs.map((s, i) => ({ color: `var(--c${i + 1})`, label: `${tr(s.name, SEG_EN[s.name] || s.name)} ${fmt.pct(s.venta / totV, 0)}` }))} />
          <Chart label={tr("Segmentos", "Segments")} deps={[v]} build={(c) => donut(c, fmt, segs.map((s, i) => ({ name: tr(s.name, SEG_EN[s.name] || s.name), value: Math.round(s.venta), color: c.s[i] })), { value: fmt.num(totN), label: tr("clientes", "customers") }, (x) => fmt.money(x))} />
        </Card>
        <Card className="s7" title={["Recompra por cohorte", "Repurchase by cohort"]} sub={tr("% de clientes de cada trimestre de primera compra que volvió a comprar", "% of customers from each first-purchase quarter who bought again")}
          what={tr("Agrupa a los clientes por el trimestre de su primera compra y mide cuántos regresaron.", "Groups customers by the quarter of their first purchase and measures how many returned.")}
          why={tr("En tecnología la recompra es baja: accesorios, garantía y RUWAY Club son la palanca para subirla.", "In tech, repurchase is low: accessories, warranty and RUWAY Club are the lever to lift it.")}>
          <Chart label={tr("Cohortes", "Cohorts")} className="chart tall" deps={[v]} build={(c) => {
            const co = P.cohorts.filter((x) => (x[0] as string) >= "2025");
            return { xAxis: { type: "category", data: co.map((x) => x[0] as string) }, yAxis: { type: "value", axisLabel: { formatter: (x: number) => fmt.pct(x, 0) } },
              tooltip: { formatter: (p: { axisValue: string; value: number; dataIndex: number }[]) => rows(p[0].axisValue, [{ name: tr("Clientes", "Customers"), value: fmt.num(co[p[0].dataIndex][1] as number) }, { name: tr("Volvieron", "Returned"), value: fmt.pct(p[0].value, 1) }]) },
              series: [{ type: "bar", barMaxWidth: 34, data: co.map((x) => (x[2] as number) / Math.max(1, x[1] as number)), itemStyle: { color: c.accent, borderRadius: [6, 6, 0, 0] }, label: { show: true, position: "top", color: c.text2, fontSize: 11, formatter: (p: { value: number }) => fmt.pct(p.value, 0) } }] };
          }} />
        </Card>

        <Card className="s5" title={["Antigüedad de la cartera", "Receivables aging"]} sub={tr("Facturas a crédito de clientes empresa, al 31-dic-2026", "Credit invoices of business customers, as of 31-Dec-2026")}
          what={tr("Cuánto dinero se debe y desde hace cuánto venció.", "How much is owed and how long it has been overdue.")}
          why={tr("Mientras más días vencida, menor la probabilidad de cobro: hay que actuar en los primeros 15 días.", "The longer overdue, the lower the chance of collecting: act within the first 15 days.")}>
          <Chart label={tr("Antigüedad", "Aging")} className="chart" deps={[v]} build={(c) => ({
            xAxis: { type: "category", data: v.buckets.map((b) => tr(b.k[0], b.k[1])) }, yAxis: { type: "value", axisLabel: { formatter: fmt.axisMoney } },
            tooltip: { trigger: "item", formatter: (p: { name: string; value: number }) => rows(p.name, [{ name: tr("Monto", "Amount"), value: fmt.money(p.value) }]) },
            series: [{ type: "bar", barMaxWidth: 44, data: v.buckets.map((b, i) => ({ value: Math.round(b.v), itemStyle: { color: [c.good, c.s[3], c.s[1], c.bad, c.bad][i], borderRadius: [6, 6, 0, 0] } })), label: { show: true, position: "top", fontSize: 11, color: c.text2, formatter: (p: { value: number }) => fmt.money(p.value) } }],
          })} />
        </Card>
        <Card className="s7" title={["Clientes empresa a vigilar", "Business customers to watch"]} sub={tr("Ordenados por deuda vencida", "Sorted by overdue debt")}
          what={tr("Deuda abierta, vencida y comportamiento de pago de los clientes con crédito.", "Open and overdue debt and payment behavior of credit customers.")}
          why={tr("Un cliente que empieza a pagar tarde es una alerta temprana de riesgo de incobrable.", "A customer who starts paying late is an early warning of bad-debt risk.")}>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>{tr("Cliente", "Customer")}</th><th className="num">{tr("Deuda abierta", "Open debt")}</th><th className="num">{tr("Vencida", "Overdue")}</th><th className="num">{tr("Pagos tardíos", "Late payments")}</th></tr></thead>
            <tbody>{[...v.debt.entries()].sort((a, b) => b[1].venc - a[1].venc || b[1].open - a[1].open).slice(0, 7).map(([id, a]) => (
              <tr key={id}><td><b>{cName(id)}</b></td><td className="num">{fmt.money(a.open)}</td>
                <td className="num"><span className="heat" style={{ background: a.venc > 0 ? "color-mix(in srgb, var(--bad) 13%, transparent)" : "transparent" }}>{fmt.money(a.venc)}</span></td>
                <td className="num">{a.late} / {a.n}</td></tr>))}</tbody>
          </table></div>
        </Card>

        <Card className="s6" title={["Días de cobro (DSO)", "Days sales outstanding"]} sub={tr("Cuántos días de venta a crédito están pendientes de cobro", "How many days of credit sales remain uncollected")}
          what={tr("Cartera abierta ÷ venta a crédito de los últimos 90 días × 90.", "Open receivables ÷ last 90 days of credit sales × 90.")}
          why={tr("Si sube, la empresa financia a sus clientes con su propia caja.", "If it rises, the company funds its customers with its own cash.")}>
          <Chart label="DSO" className="chart short" deps={[v]} build={(c) => ({
            xAxis: { type: "category", data: P.months.slice(3).map((m) => fmt.month(m)), boundaryGap: false }, yAxis: { type: "value", scale: true },
            tooltip: { formatter: (p: { axisValue: string; value: number }[]) => rows(p[0].axisValue, [{ name: "DSO", value: fmt.num(p[0].value, 1) + tr(" días", " days") }]) },
            series: [{ type: "line", data: v.dso.slice(3), symbol: "none", lineStyle: { color: c.accent, width: 2.5 }, areaStyle: { color: c.accent, opacity: 0.08 } }],
          })} />
        </Card>
        <Card className="s6" title={["Compras a proveedores", "Purchases from suppliers"]} sub={tr("Órdenes de compra por proveedor y mes (al costo)", "Purchase orders by supplier and month (at cost)")}
          what={tr("Cuánto se compró a cada proveedor cada mes.", "How much was bought from each supplier each month.")}
          why={tr("Muestra la dependencia de proveedores y prepara la negociación de plazos y costos.", "Shows supplier dependence and prepares term and cost negotiations.")}>
          <Legend items={P.proveedores.map((p, i) => ({ color: `var(--c${i + 1})`, label: p.nombre.replace(/ S\.A\.C\.| S\.A\.| E\.I\.R\.L\./g, "") }))} />
          <Chart label={tr("Compras", "Purchases")} className="chart short" deps={[v]} build={(c) => ({
            xAxis: { type: "category", data: P.months.map((m) => fmt.month(m)) }, yAxis: { type: "value", axisLabel: { formatter: fmt.axisMoney } },
            tooltip: { formatter: (p: { axisValue: string; seriesName: string; value: number; color: string }[]) => rows(p[0].axisValue, p.filter((s) => s.value).map((s) => ({ name: s.seriesName, value: fmt.money(s.value), color: s.color }))) },
            series: P.proveedores.map((pr, i) => ({ name: pr.nombre, type: "bar", stack: "p", barMaxWidth: 18, itemStyle: { color: c.s[i] }, data: (v.prov.get(pr.id) || Array(24).fill(0)).map(Math.round) })),
          })} />
        </Card>
      </div>
    </div>
  );
}
function tr0(s: string) { return s; }
