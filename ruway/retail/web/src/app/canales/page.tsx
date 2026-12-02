"use client";
import { useMemo } from "react";
import { Chart, rows } from "@/core/chart";
import { Card, Kpi, Legend } from "@/components/ui";
import { chName } from "@/components/shell";
import { hbars, onColor } from "@/components/charts";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";
import { CU, OR, delta, groupCube, groupOrders } from "@/lib/analytics";

export default function Canales() {
  const A = useAnalysis();
  const v = useMemo(() => {
    if (!A) return null;
    const { P, S } = A;
    const o = groupOrders(P, S, S.months, (r) => r[OR.c]);
    const o0 = S.prev ? groupOrders(P, S, S.prev, (r) => r[OR.c]) : null;
    const cu = groupCube(P, S, S.months, (r) => r[CU.c]);
    const ms = new Set(S.months);
    const sumF = (t: number[][], cols: number[]) => cols.map((i) => t.filter((r) => ms.has(r[0])).reduce((a, r) => a + r[i], 0));
    const web = sumF(P.web, [1, 2, 3, 4]), cc = sumF(P.cc, [1, 2, 5, 3]), wa = sumF(P.wa, [1, 2, 3]);
    const conv = P.web.map((r) => r[4] / Math.max(1, r[1]));
    const aband = P.cc.map((r) => r[3] / Math.max(1, r[1]));
    const tmo = P.cc.map((r) => r[4] / 30.4);
    const chan = P.canales.map((c, i) => {
      const a = o.get(i), b = cu.get(i), a0 = o0?.get(i);
      const venta = b?.venta || 0, mb = venta - (b?.costo || 0), com = (a?.com || 0) / 1.18, op = a?.op || 0, env = a?.env || 0;
      return { id: c.id, i, venta, mb, com, op, env, contrib: mb - com - op - env, ped: a?.ped || 0, g: a0 ? delta(a?.venta || 0, a0.venta) : null, desp: a ? a.desp / Math.max(1, a.ped) : 0, dias: a && a.desp ? a.dias / a.desp : 0 };
    });
    return { chan, web, cc, wa, conv, aband, tmo };
  }, [A]);
  if (!A || !v) return <Loading />;
  const { P, fmt, tr } = A;
  const best = [...v.chan].sort((a, b) => b.contrib / Math.max(1, b.venta) - a.contrib / Math.max(1, a.venta))[0];
  const totalC = v.chan.reduce((a, x) => a + x.contrib, 0), totalV = v.chan.reduce((a, x) => a + x.venta, 0);
  const mLabels = P.months.map((m) => fmt.month(m));

  return (
    <div className="page">
      <section className="kpis">
        <Kpi label={["Contribución total", "Total contribution"]} value={totalC} format={(x) => fmt.money(x)} />
        <Kpi label={["Contribución / venta", "Contribution / sales"]} value={totalV ? totalC / totalV : 0} format={(x) => fmt.pct(x)} />
        <Kpi label={["Conversión web", "Web conversion"]} value={v.web[0] ? v.web[3] / v.web[0] : 0} format={(x) => fmt.pct(x, 2)} />
        <Kpi label={["Abandono call center", "Call-center abandonment"]} value={v.cc[0] ? v.cc[3] / v.cc[0] : 0} format={(x) => fmt.pct(x, 1)} good="down" />
      </section>
      <div className="grid">
        <Card className="s7" title={["¿Cuánto deja cada canal?", "How much does each channel really earn?"]}
          sub={tr(`Margen después de comisiones, operación y envío. El más rentable: ${chName(best.id, tr)}.`, `Margin after fees, operations and shipping. Most profitable: ${chName(best.id, tr)}.`)}
          what={tr("Para cada canal: margen bruto menos comisión de plataforma, costo de atención y costo de envío.", "For each channel: gross margin minus platform fee, service cost and shipping cost.")}
          why={tr("Vender más en un canal caro puede bajar la utilidad. Esta vista muestra dónde conviene crecer.", "Selling more in an expensive channel can lower profit. This view shows where growth pays.")}>
          <Legend items={[{ color: "var(--c3)", label: tr("Contribución", "Contribution") }, { color: "var(--c2)", label: tr("Comisión", "Fee") }, { color: "var(--c4)", label: tr("Operación", "Operations") }, { color: "var(--c5)", label: tr("Envío", "Shipping") }]} />
          <Chart label={tr("Contribución por canal", "Contribution by channel")} className="chart tall" deps={[v]} build={(c) => ({
            grid: { left: 4, right: 20, top: 8, bottom: 4 },
            xAxis: { type: "value", max: 1, axisLabel: { formatter: (x: number) => fmt.pct(x, 0) } },
            yAxis: { type: "category", data: v.chan.map((x) => chName(x.id, tr)), inverse: true,
              axisLabel: { formatter: (name: string, i: number) => { const x = v.chan[i]; const r = x.mb ? x.contrib / x.mb : 0; return `{n|${name}}\n{${r < 0 ? "b" : "g"}|${r < 0 ? tr("pierde ", "loses ") : ""}${fmt.pct(r, Math.abs(r) < 0.05 ? 1 : 0)}}`; },
                rich: { n: { color: c.text2, fontSize: 11, align: "right" }, g: { color: c.good, fontSize: 10, fontWeight: 700, align: "right" }, b: { color: c.bad, fontSize: 10, fontWeight: 700, align: "right" } } } },
            tooltip: { formatter: (p: { axisValue: string; seriesName: string; value: number; color: string; dataIndex: number }[]) => { const x = v.chan[p[0].dataIndex]; return rows(p[0].axisValue, [{ name: tr("Margen bruto", "Gross margin"), value: fmt.money(x.mb) }, ...p.map((s) => ({ name: s.seriesName, value: fmt.pct(s.value), color: s.color })), { name: tr("Contribución", "Contribution"), value: fmt.money(x.contrib) }]); } },
            series: [["contrib", tr("Contribución", "Contribution"), 2], ["com", tr("Comisión", "Fee"), 1], ["op", tr("Operación", "Operations"), 3], ["env", tr("Envío", "Shipping"), 4]].map(([k, n, ci]) => ({
              name: n, type: "bar", stack: "s", barMaxWidth: 22, itemStyle: { color: c.s[ci as number], borderColor: c.surface, borderWidth: 1 },
              data: v.chan.map((x) => { const den = Math.max(0, x.contrib) + x.com + x.op + x.env; const val = (x as unknown as Record<string, number>)[k as string]; return den ? Math.max(0, val) / den : 0; }),
              label: k === "contrib" ? { show: true, position: "insideLeft", color: onColor(c.s[2]), fontSize: 11, fontWeight: 700, formatter: (p: { value: number }) => (p.value > 0.04 ? fmt.pct(p.value, 0) : "") } : undefined })),
          })} />
        </Card>
        <Card className="s5" title={["Detalle por canal", "Channel detail"]} sub={tr("Pedidos, crecimiento y entrega", "Orders, growth and delivery")}
          what={tr("Indicadores operativos de cada canal en el periodo.", "Operational metrics for each channel in the period.")}
          why={tr("El crecimiento y el tiempo de entrega anticipan la satisfacción del cliente.", "Growth and delivery time anticipate customer satisfaction.")}>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>{tr("Canal", "Channel")}</th><th className="num">{tr("Pedidos", "Orders")}</th><th className="num">{tr("Crec.", "Growth")}</th><th className="num">{tr("Despacho", "Delivery")}</th><th className="num">{tr("Días", "Days")}</th></tr></thead>
            <tbody>{v.chan.map((x) => (
              <tr key={x.id}><td><span className="sw" style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: `var(--c${x.i + 1})`, marginRight: 8 }} />{chName(x.id, tr)}</td>
                <td className="num">{fmt.num(x.ped)}</td><td className={`num ${x.g != null && x.g < 0 ? "down" : "up"}`}>{x.g == null ? "—" : fmt.signed(x.g)}</td>
                <td className="num">{fmt.pct(x.desp, 0)}</td><td className="num">{x.dias ? fmt.num(x.dias, 1) : "—"}</td></tr>))}</tbody>
          </table></div>
          <p className="small muted" style={{ marginTop: 4 }}>{tr("Ticket promedio con IGV por canal", "Average ticket incl. VAT by channel")}</p>
          <Chart label={tr("Ticket por canal", "Ticket by channel")} className="chart short" deps={[v]} build={(c) => hbars(c, v.chan.map((x) => ({ name: chName(x.id, tr), value: (x.venta * 1.18) / Math.max(1, x.ped), color: c.s[x.i] })), (x) => fmt.moneyFull(x), fmt.axisMoney)} />
        </Card>

        {[
          { k: "web", title: ["Embudo de la página web", "Website funnel"] as [string, string], steps: [tr("Sesiones", "Sessions"), tr("Agregó al carrito", "Added to cart"), tr("Inició el pago", "Started checkout"), tr("Pedido", "Order")], vals: v.web, color: 1 },
          { k: "cc", title: ["Embudo del call center", "Call-center funnel"] as [string, string], steps: [tr("Llamadas", "Calls"), tr("Atendidas", "Answered"), tr("Pedido", "Order")], vals: v.cc.slice(0, 3), color: 2 },
          { k: "wa", title: ["Embudo de WhatsApp", "WhatsApp funnel"] as [string, string], steps: [tr("Conversaciones", "Conversations"), tr("Respondidas < 5 min", "Answered < 5 min"), tr("Pedido", "Order")], vals: v.wa, color: 3 },
        ].map((fnl) => (
          <Card key={fnl.k} className="s4" title={fnl.title} sub={tr(`Conversión total: ${fmt.pct(fnl.vals[fnl.vals.length - 1] / Math.max(1, fnl.vals[0]), 2)}`, `Overall conversion: ${fmt.pct(fnl.vals[fnl.vals.length - 1] / Math.max(1, fnl.vals[0]), 2)}`)}
            what={tr("Cuántas personas avanzan en cada paso hasta comprar.", "How many people move through each step until they buy.")}
            why={tr("El paso con mayor caída es donde más rinde mejorar (atención, pago o stock).", "The step with the biggest drop is where improvements pay off most (service, payment or stock).")}>
            <Chart label={tr(fnl.title[0], fnl.title[1])} className="chart short" deps={[v]} build={(c) => ({
              tooltip: { trigger: "item", formatter: (p: { name: string; value: number; dataIndex: number }) => rows(p.name, [{ name: "", value: fmt.num(p.value) }, { name: tr("del paso anterior", "of previous step"), value: p.dataIndex ? fmt.pct(p.value / Math.max(1, fnl.vals[p.dataIndex - 1]), 1) : "100%" }]) },
              series: [{ type: "funnel", left: 4, right: 4, top: 4, bottom: 4, minSize: "46%", sort: "none", gap: 3, label: { position: "inside", color: onColor(c.s[fnl.color]), fontSize: 11, fontWeight: 650, formatter: (p: { name: string; value: number }) => `${p.name}  ${fmt.num(p.value)}` },
                itemStyle: { borderWidth: 0 }, data: fnl.steps.map((s, i) => ({ name: s, value: fnl.vals[i], itemStyle: { color: c.s[fnl.color], opacity: 1 - i * 0.07 } })) }],
            })} />
          </Card>
        ))}

        <Card className="s6" title={["Conversión de la web por mes", "Monthly website conversion"]} sub={tr("Pedidos / sesiones · la caída de mar–abr 2026 coincide con el cambio del pago", "Orders / sessions · the Mar–Apr 2026 drop matches the checkout change")}
          what={tr("Porcentaje de visitas que terminan en pedido, mes a mes.", "Share of visits that end in an order, month by month.")}
          why={tr("Un cambio en el sitio puede costar cientos de pedidos sin que nadie lo note.", "A site change can cost hundreds of orders without anyone noticing.")}>
          <Chart label={tr("Conversión web", "Web conversion")} className="chart short" deps={[v]} build={(c) => ({
            xAxis: { type: "category", data: mLabels, boundaryGap: false }, yAxis: { type: "value", scale: true, axisLabel: { formatter: (x: number) => fmt.pct(x, 1) } },
            tooltip: { formatter: (p: { axisValue: string; value: number }[]) => rows(p[0].axisValue, [{ name: tr("Conversión", "Conversion"), value: fmt.pct(p[0].value, 2) }]) },
            series: [{ type: "line", data: v.conv, symbol: "none", lineStyle: { color: c.s[1], width: 2.5 }, areaStyle: { color: c.s[1], opacity: 0.08 }, markArea: { silent: true, itemStyle: { color: c.bad, opacity: 0.08 }, data: [[{ xAxis: mLabels[14] }, { xAxis: mLabels[16] }]] } }],
          })} />
        </Card>
        <Card className="s6" title={["Llamadas abandonadas por mes", "Monthly abandoned calls"]} sub={tr("Oct–nov 2026: menos agentes, más abandono y menos ventas", "Oct–Nov 2026: fewer agents, more abandonment and fewer sales")}
          what={tr("Porcentaje de llamadas en las que el cliente colgó antes de ser atendido.", "Share of calls where the customer hung up before being answered.")}
          why={tr("Cada llamada abandonada es una venta probable que se va a la competencia.", "Each abandoned call is a likely sale lost to a competitor.")}>
          <Chart label={tr("Abandono de llamadas", "Call abandonment")} className="chart short" deps={[v]} build={(c) => ({
            xAxis: { type: "category", data: mLabels }, yAxis: { type: "value", axisLabel: { formatter: (x: number) => fmt.pct(x, 0) } },
            tooltip: { formatter: (p: { axisValue: string; value: number }[]) => rows(p[0].axisValue, [{ name: tr("Abandono", "Abandonment"), value: fmt.pct(p[0].value, 1) }]) },
            series: [{ type: "bar", barMaxWidth: 16, data: v.aband.map((x) => ({ value: x, itemStyle: { color: x > 0.15 ? c.bad : c.s[2], borderRadius: [4, 4, 0, 0] } })),
              markLine: { silent: true, symbol: "none", lineStyle: { color: c.text3, type: "dashed" }, label: { color: c.text3, fontSize: 10, formatter: tr("umbral 15%", "15% threshold") }, data: [{ yAxis: 0.15 }] } }],
          })} />
        </Card>
      </div>
    </div>
  );
}
