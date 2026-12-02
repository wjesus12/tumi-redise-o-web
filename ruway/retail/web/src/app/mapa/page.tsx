"use client";
import { useMemo, useState } from "react";
import { Chart } from "@/core/chart";
import { Card, Segmented } from "@/components/ui";
import { hbars, peruMap } from "@/components/charts";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";
import { OR, groupOrders } from "@/lib/analytics";

export default function Mapa() {
  const A = useAnalysis();
  const [metric, setMetric] = useState<"venta" | "pedidos" | "ticket">("venta");
  const v = useMemo(() => {
    if (!A) return null;
    const { P, S } = A;
    const ms = new Set(S.months);
    const dep = new Map<string, { ped: number; venta: number }>();
    P.geo.forEach((g) => { if (ms.has(g[0] as number) && (!S.c || S.c.has(g[2] as number))) { const a = dep.get(g[1] as string) || { ped: 0, venta: 0 }; a.ped += g[3] as number; a.venta += g[4] as number; dep.set(g[1] as string, a); } });
    const stores = groupOrders(P, S, S.months, (r) => r[OR.t]);
    return { dep, stores };
  }, [A]);
  if (!A || !v) return <Loading />;
  const { P, fmt, tr } = A;
  const val = (a: { ped: number; venta: number }) => (metric === "venta" ? a.venta : metric === "pedidos" ? a.ped : (a.venta * 1.18) / Math.max(1, a.ped));
  const f = (x: number) => (metric === "pedidos" ? fmt.num(x) : metric === "ticket" ? fmt.moneyFull(x) : fmt.money(x));
  const depVals = new Map([...v.dep.entries()].map(([k, a]) => [k, val(a)]));
  const noStore = [...v.dep.entries()].filter(([k]) => !P.tiendas.some((t) => t.departamento === k)).sort((a, b) => b[1].venta - a[1].venta);
  const total = [...v.dep.values()].reduce((a, x) => a + x.venta, 0);
  const noStoreShare = noStore.reduce((a, [, x]) => a + x.venta, 0) / Math.max(1, total);

  return (
    <div className="page">
      <div className="grid">
        <Card className="s7" title={["Mapa comercial del Perú", "Commercial map of Peru"]}
          sub={tr(`${fmt.pct(noStoreShare, 0)} de la venta llega a departamentos sin tienda propia`, `${fmt.pct(noStoreShare, 0)} of sales go to departments without an own store`)}
          what={tr("Color = valor de la métrica por departamento de entrega (escala logarítmica). Puntos = tiendas físicas.", "Color = metric value by delivery department (log scale). Dots = physical stores.")}
          why={tr("Identifica dónde abrir una tienda o un punto de recojo con datos reales de demanda.", "Identifies where to open a store or pickup point with real demand data.")}
          right={<Segmented label={tr("Métrica", "Metric")} value={metric} onChange={setMetric} options={[{ v: "venta", l: tr("Venta", "Sales") }, { v: "pedidos", l: tr("Pedidos", "Orders") }, { v: "ticket", l: "Ticket" }]} />}>
          <Chart map label={tr("Mapa", "Map")} className="chart" deps={[v, metric]} build={(c) => ({ ...peruMap(c, fmt, tr, depVals,
            P.tiendas.filter((t) => t.tipo === "Tienda").map((t) => { const a = v.stores.get(P.tiendas.indexOf(t)); return { name: t.nombre, lon: t.lon, lat: t.lat, value: a ? val({ ped: a.ped, venta: a.venta }) : 0 }; }),
            { metric: f, label: metric === "venta" ? tr("Venta", "Sales") : metric === "pedidos" ? tr("Pedidos", "Orders") : "Ticket" }) })} />
        </Card>
        <Card className="s5" title={["Ranking de departamentos", "Department ranking"]} sub={tr("Top 12 por la métrica elegida", "Top 12 by the chosen metric")}
          what={tr("Departamentos de entrega ordenados por la métrica seleccionada.", "Delivery departments sorted by the selected metric.")}
          why={tr("Complementa el mapa con cifras exactas para decidir campañas regionales.", "Complements the map with exact figures to decide regional campaigns.")}>
          <Chart label={tr("Departamentos", "Departments")} className="chart" deps={[v, metric]} build={(c) =>
            hbars(c, [...depVals.entries()].map(([name, value]) => ({ name, value: Math.round(value), color: P.tiendas.some((t) => t.departamento === name) ? c.accent : c.accent2 })).sort((a, b) => b.value - a.value).slice(0, 12), f, metric === "pedidos" ? (x) => fmt.num(x) : fmt.axisMoney)} />
          <div className="legend"><span><i style={{ background: "var(--accent)" }} />{tr("Con tienda propia", "With own store")}</span><span><i style={{ background: "var(--accent-2)" }} />{tr("Sin tienda: solo online", "No store: online only")}</span></div>
        </Card>
        <Card className="s12" title={["Oportunidades de expansión", "Expansion opportunities"]} sub={tr("Departamentos sin tienda con más demanda online", "Departments without a store with the most online demand")}
          what={tr("Pedidos, venta y ticket de los departamentos que hoy se atienden solo por despacho.", "Orders, sales and ticket of departments served only by delivery today.")}
          why={tr("Un punto de recojo reduce el costo de envío (S/ 42–77 por pedido) y acelera la entrega.", "A pickup point cuts shipping cost (S/ 42–77 per order) and speeds up delivery.")}>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>{tr("Departamento", "Department")}</th><th className="num">{tr("Pedidos", "Orders")}</th><th className="num">{tr("Venta neta", "Net sales")}</th><th className="num">{tr("Ticket (con IGV)", "Ticket (incl. VAT)")}</th><th className="num">{tr("Participación", "Share")}</th></tr></thead>
            <tbody>{noStore.slice(0, 8).map(([k, a]) => (
              <tr key={k}><td><b>{k}</b></td><td className="num">{fmt.num(a.ped)}</td><td className="num">{fmt.money(a.venta)}</td><td className="num">{fmt.moneyFull((a.venta * 1.18) / Math.max(1, a.ped))}</td><td className="num">{fmt.pct(a.venta / Math.max(1, total), 1)}</td></tr>))}</tbody>
          </table></div>
        </Card>
      </div>
    </div>
  );
}
