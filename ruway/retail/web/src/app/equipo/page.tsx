"use client";
import { useMemo } from "react";
import { Chart, rows } from "@/core/chart";
import { Card, Kpi } from "@/components/ui";
import { hbars } from "@/components/charts";
import { chName } from "@/components/shell";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";

export default function Equipo() {
  const A = useAnalysis();
  const v = useMemo(() => {
    if (!A) return null;
    const { P, S } = A;
    const ms = new Set(S.months);
    const by = new Map<string, { ped: number; venta: number; desc: number }>();
    P.team.forEach((r) => { if (!ms.has(r[0] as number)) return; const a = by.get(r[1] as string) || { ped: 0, venta: 0, desc: 0 }; a.ped += r[2] as number; a.venta += r[3] as number; a.desc += r[4] as number; by.set(r[1] as string, a); });
    const list = P.vendedores.map((s) => {
      const a = by.get(s.id) || { ped: 0, venta: 0, desc: 0 };
      const tIdx = P.tiendas.findIndex((t) => t.id === s.ubicacion);
      if (S.t && !S.t.has(tIdx)) return null;
      if (S.c && !S.c.has(P.canales.findIndex((c) => c.id === s.canal))) return null;
      return { s, ...a, descPct: a.desc / Math.max(1, a.venta + a.desc), meta: (a.venta * 1.18) / Math.max(1, s.meta * S.months.length), ticket: (a.venta * 1.18) / Math.max(1, a.ped) };
    }).filter(Boolean) as { s: { id: string; nombre: string; ubicacion: string; canal: string; meta: number }; ped: number; venta: number; desc: number; descPct: number; meta: number; ticket: number }[];
    const medDesc = [...list].map((x) => x.descPct).sort((a, b) => a - b)[Math.floor(list.length / 2)] || 0;
    return { list: list.sort((a, b) => b.venta - a.venta), medDesc };
  }, [A]);
  if (!A || !v) return <Loading />;
  const { P, fmt, tr } = A;
  const store = (id: string) => P.tiendas.find((t) => t.id === id);
  const onTarget = v.list.filter((x) => x.meta >= 1).length;
  const outliers = v.list.filter((x) => x.descPct > 0.06);

  return (
    <div className="page">
      <section className="kpis">
        <Kpi label={["Vendedores y agentes", "Reps and agents"]} value={v.list.length} format={(x) => fmt.num(x)} />
        <Kpi label={["Cumplen su meta", "Meeting their target"]} value={onTarget / Math.max(1, v.list.length)} format={(x) => fmt.pct(x, 0)} />
        <Kpi label={["Descuento mediano", "Median discount"]} value={v.medDesc} format={(x) => fmt.pct(x, 1)} />
        <Kpi label={["Fuera de política", "Off policy"]} value={outliers.length} format={(x) => fmt.num(x)} good="down" />
      </section>
      <div className="grid">
        <Card className="s7" title={["Venta vs descuento por vendedor", "Sales vs discount by rep"]} sub={tr("Cada punto es una persona; el tamaño es la cantidad de pedidos", "Each dot is a person; size is the number of orders")}
          what={tr("Cruza cuánto vende cada vendedor con cuánto descuento concede.", "Crosses how much each rep sells with how much discount they give.")}
          why={tr("Quien vende más dando más descuento puede estar regalando margen; quien vende mucho con poco descuento es el modelo a replicar.", "Selling more with bigger discounts may give away margin; selling a lot with little discount is the model to replicate.")}>
          <Chart label={tr("Dispersión de vendedores", "Rep scatter")} className="chart tall" deps={[v]} build={(c) => ({
            grid: { left: 6, right: 20, top: 16, bottom: 30 },
            xAxis: { type: "value", name: tr("Descuento promedio", "Average discount"), nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (x: number) => fmt.pct(x, 0) } },
            yAxis: { type: "value", name: tr("Venta neta", "Net sales"), axisLabel: { formatter: fmt.axisMoney } },
            tooltip: { trigger: "item", formatter: (p: { data: number[]; dataIndex: number }) => { const x = v.list[p.dataIndex]; return rows(x.s.nombre, [{ name: tr("Ubicación", "Location"), value: store(x.s.ubicacion)?.nombre || "" }, { name: tr("Venta", "Sales"), value: fmt.money(x.venta) }, { name: tr("Descuento", "Discount"), value: fmt.pct(x.descPct, 1) }, { name: tr("Pedidos", "Orders"), value: fmt.num(x.ped) }]); } },
            series: [{ type: "scatter", data: v.list.map((x) => [x.descPct, Math.round(x.venta), x.ped]), symbolSize: (d: number[]) => 8 + Math.sqrt(d[2]) * 0.9,
              itemStyle: { color: (p: { dataIndex: number }) => (outliers.includes(v.list[p.dataIndex]) ? c.bad : c.s[P.canales.findIndex((ch) => ch.id === v.list[p.dataIndex].s.canal)]), borderColor: c.surface, borderWidth: 1.5, opacity: 0.9 },
              markLine: { silent: true, symbol: "none", lineStyle: { color: c.text3, type: "dashed" }, label: { color: c.text3, fontSize: 10, formatter: tr("política 6%", "6% policy") }, data: [{ xAxis: 0.06 }] } }],
          })} />
        </Card>
        <Card className="s5" title={["Cumplimiento de meta", "Target achievement"]} sub={tr("Top 12 vendedores de tienda (venta con IGV / meta del periodo)", "Top 12 store reps (sales incl. VAT / period target)")}
          what={tr("Avance de cada vendedor de tienda frente a su meta mensual acumulada.", "Each store rep's progress against their cumulative monthly target.")}
          why={tr("Reconocer a tiempo a quien supera la meta y acompañar a quien no llega.", "Recognize who beats the target and coach who falls short, in time.")}>
          <Chart label={tr("Metas", "Targets")} className="chart tall" deps={[v]} build={(c) => hbars(c, v.list.filter((x) => x.s.canal === "C1").slice(0, 12).map((x) => ({ name: `${x.s.nombre} · ${(store(x.s.ubicacion)?.nombre || "").replace("RUWAY ", "")}`, value: x.meta, color: x.meta >= 1 ? c.good : c.accent })), (x) => fmt.pct(x, 0), (x) => fmt.pct(x, 0))} />
        </Card>
        <Card className="s12" title={["Tabla del equipo comercial", "Sales team table"]} sub={tr("Ordenada por venta · en rojo, descuentos por encima de la política", "Sorted by sales · red marks discounts above policy")}
          what={tr("Venta, pedidos, ticket, descuento y cumplimiento de cada persona.", "Sales, orders, ticket, discount and target achievement per person.")}
          why={tr("Base objetiva para comisiones, coaching y control de descuentos.", "An objective basis for commissions, coaching and discount control.")}>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>{tr("Nombre", "Name")}</th><th>{tr("Canal", "Channel")}</th><th>{tr("Ubicación", "Location")}</th><th className="num">{tr("Venta neta", "Net sales")}</th><th className="num">{tr("Pedidos", "Orders")}</th><th className="num">Ticket</th><th className="num">{tr("Descuento", "Discount")}</th><th className="num">{tr("Meta", "Target")}</th></tr></thead>
            <tbody>{v.list.slice(0, 20).map((x) => (
              <tr key={x.s.id}><td><b>{x.s.nombre}</b> <span className="muted xs">{x.s.id}</span></td><td>{chName(x.s.canal, tr)}</td><td>{(store(x.s.ubicacion)?.nombre || "").replace("RUWAY ", "")}</td>
                <td className="num">{fmt.money(x.venta)}</td><td className="num">{fmt.num(x.ped)}</td><td className="num">{fmt.moneyFull(x.ticket)}</td>
                <td className="num"><span className="heat" style={{ background: outliers.includes(x) ? "color-mix(in srgb, var(--bad) 14%, transparent)" : "transparent" }}>{fmt.pct(x.descPct, 1)}</span></td>
                <td className="num"><span className="heat" style={{ background: x.meta >= 1 ? "color-mix(in srgb, var(--good) 14%, transparent)" : "transparent" }}>{fmt.pct(x.meta, 0)}</span></td></tr>))}</tbody>
          </table></div>
        </Card>
      </div>
    </div>
  );
}
