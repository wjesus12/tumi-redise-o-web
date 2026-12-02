"use client";
import { useMemo } from "react";
import { Chart, rows } from "@/core/chart";
import { Card, Kpi, Legend } from "@/components/ui";
import { hbars } from "@/components/charts";
import { lineName } from "@/components/shell";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";
import { CU, groupCube } from "@/lib/analytics";

export default function Inventario() {
  const A = useAnalysis();
  const v = useMemo(() => {
    if (!A) return null;
    const { P, S } = A;
    const ms = new Set(S.months);
    const ok = (s: Set<number> | null, x: number) => !s || s.has(x);
    const inv = P.inv.filter((r) => ms.has(r[0]) && ok(S.t, r[1]) && ok(S.p, r[2]));
    const lastM = Math.max(...S.months);
    const last = P.inv.filter((r) => r[0] === lastM && ok(S.t, r[1]) && ok(S.p, r[2]));
    const lostBy = new Map<number, number>(); inv.forEach((r) => lostBy.set(r[2], (lostBy.get(r[2]) || 0) + r[7] / 1.18));
    const daysBy = new Map<string, number>(); inv.forEach((r) => { const k = r[0] + "|" + r[2]; daysBy.set(k, Math.max(daysBy.get(k) || 0, r[5])); });
    const value = last.reduce((a, r) => a + r[4], 0);
    const sold = inv.reduce((a, r) => a + r[8], 0);
    const cover = last.map((r) => { const s3 = P.inv.filter((x) => x[1] === r[1] && x[2] === r[2] && x[0] <= lastM && x[0] > lastM - 3).reduce((a, x) => a + x[8], 0) / 3; return { r, cover: s3 ? r[3] / s3 : r[3] > 0 ? 99 : 0 }; })
      .filter((x) => x.cover > 2 && x.r[4] > 5000).sort((a, b) => b.r[4] - a.r[4]);
    // devoluciones por línea
    const ret = groupCube(P, S, S.months, (r) => P.productos[r[CU.p]].linea);
    // tasa de adjunto mensual Lima vs provincias
    const prov = new Set(P.tiendas.map((t, i) => (t.region !== "Lima" ? i : -1)).filter((i) => i >= 0));
    const att = (pred: (t: number) => boolean) => P.months.map((_, m) => { const r = P.attach.filter((a) => a[0] === m && pred(a[1]) && ok(S.c, a[2])); const e = r.reduce((s, a) => s + a[3], 0); return e ? r.reduce((s, a) => s + a[4], 0) / e : 0; });
    return { inv, lostBy, daysBy, value, sold, cover, ret, attLima: att((t) => !prov.has(t)), attProv: att((t) => prov.has(t)), lostTotal: [...lostBy.values()].reduce((a, b) => a + b, 0), daysTotal: inv.reduce((a, r) => a + r[5], 0), lastM };
  }, [A]);
  if (!A || !v) return <Loading />;
  const { P, S, fmt, tr } = A;
  const stockProducts = P.productos.map((p, i) => ({ p, i })).filter((x) => !["P19", "P20"].includes(x.p.sku));

  return (
    <div className="page">
      <section className="kpis">
        <Kpi label={["Inventario al cierre (costo)", "Closing inventory (cost)"]} value={v.value} format={(x) => fmt.money(x)} note={fmt.month(P.months[v.lastM])} />
        <Kpi label={["Venta perdida por quiebre", "Sales lost to stockouts"]} value={v.lostTotal} format={(x) => fmt.money(x)} />
        <Kpi label={["Días-producto sin stock", "Product-days out of stock"]} value={v.daysTotal} format={(x) => fmt.num(x)} />
        <Kpi label={["Capital en exceso de stock", "Capital in excess stock"]} value={v.cover.reduce((a, x) => a + x.r[4], 0)} format={(x) => fmt.money(x)} />
      </section>
      <div className="grid">
        <Card className="s5" title={["Venta perdida por producto", "Lost sales by product"]} sub={tr("Pedidos que no se concretaron por falta de stock", "Orders not completed due to lack of stock")}
          what={tr("Valor de la demanda que no se pudo atender porque el producto estaba agotado.", "Value of demand that could not be served because the product was out of stock.")}
          why={tr("Es dinero que el cliente quería gastar y se fue a otra tienda.", "It is money the customer wanted to spend and took elsewhere.")}>
          <Chart label={tr("Venta perdida", "Lost sales")} className="chart tall" deps={[v]} build={(c) => hbars(c, [...v.lostBy.entries()].map(([i, x]) => ({ name: P.productos[i].nombre, value: Math.round(x), color: c.bad })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value).slice(0, 10), (x) => fmt.money(x), fmt.axisMoney)} />
        </Card>
        <Card className="s7" title={["Días sin stock por producto y mes", "Days out of stock by product and month"]} sub={tr("Máximo de días sin stock en cualquier ubicación", "Maximum days out of stock in any location")}
          what={tr("Cada celda muestra cuántos días del mes el producto estuvo agotado en su peor ubicación.", "Each cell shows how many days of the month the product was out of stock at its worst location.")}
          why={tr("Las celdas rojas en campañas indican compras que llegaron tarde: se previenen con el pronóstico.", "Red cells during campaigns signal late purchases: the forecast prevents them.")}>
          <Chart label={tr("Mapa de quiebres", "Stockout map")} className="chart tall" deps={[v]} build={(c) => {
            const data: number[][] = []; let max = 1;
            stockProducts.forEach((x, yi) => S.months.forEach((m, xi) => { const d = v.daysBy.get(m + "|" + x.i) || 0; data.push([xi, yi, d]); max = Math.max(max, d); }));
            return { grid: { left: 4, right: 8, top: 4, bottom: 4 }, tooltip: { trigger: "item", formatter: (p: { value: number[] }) => rows(`${stockProducts[p.value[1]].p.nombre} · ${fmt.month(P.months[S.months[p.value[0]]])}`, [{ name: tr("Días sin stock", "Days out of stock"), value: String(p.value[2]) }]) },
              xAxis: { type: "category", data: S.months.map((m) => fmt.month(P.months[m])), axisLabel: { interval: 0, rotate: 0, fontSize: 9 } },
              yAxis: { type: "category", data: stockProducts.map((x) => x.p.nombre), axisLabel: { width: 130, overflow: "truncate", fontSize: 10 } },
              visualMap: { min: 0, max, show: false, inRange: { color: [c.grid, c.s[3], c.bad] } },
              series: [{ type: "heatmap", data, itemStyle: { borderColor: c.surface, borderWidth: 1.5, borderRadius: 3 } }] };
          }} />
        </Card>
        <Card className="s7" title={["Exceso de inventario", "Excess inventory"]} sub={tr("Más de 2 meses de cobertura al cierre del periodo", "More than 2 months of cover at period end")}
          what={tr("Productos y ubicaciones cuyo stock alcanza para más de 2 meses de venta.", "Products and locations whose stock covers more than 2 months of sales.")}
          why={tr("El stock inmovilizado cuesta (≈22% anual) y puede liberarse transfiriéndolo a otra tienda.", "Idle stock costs (≈22% a year) and can be freed by transferring it to another store.")}>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>{tr("Producto", "Product")}</th><th>{tr("Ubicación", "Location")}</th><th className="num">{tr("Stock", "Stock")}</th><th className="num">{tr("Meses de cobertura", "Months of cover")}</th><th className="num">{tr("Valor", "Value")}</th></tr></thead>
            <tbody>{v.cover.slice(0, 8).map((x) => (
              <tr key={x.r[1] + "-" + x.r[2]}><td><b>{P.productos[x.r[2]].nombre}</b></td><td>{P.tiendas[x.r[1]].nombre}</td><td className="num">{fmt.num(x.r[3])}</td>
                <td className="num"><span className="heat" style={{ background: "color-mix(in srgb, var(--bad) 13%, transparent)" }}>{x.cover > 50 ? "∞" : fmt.num(x.cover, 1)}</span></td><td className="num">{fmt.money(x.r[4])}</td></tr>))}
              {!v.cover.length && <tr><td colSpan={5} className="muted">{tr("Sin excesos en el periodo seleccionado.", "No excess in the selected period.")}</td></tr>}</tbody>
          </table></div>
        </Card>
        <Card className="s5" title={["Devoluciones por línea", "Returns by line"]} sub={tr("Porcentaje de la venta devuelta", "Share of sales returned")}
          what={tr("Qué parte de la venta de cada línea volvió a la tienda.", "What part of each line's sales came back.")}
          why={tr("Una línea con devoluciones altas suele esconder un problema de calidad o de transporte.", "A line with high returns usually hides a quality or transport problem.")}>
          <Chart label={tr("Devoluciones", "Returns")} className="chart" deps={[v]} build={(c) => hbars(c, P.lineas.map((l, i) => { const a = v.ret.get(l); return { name: lineName(l, tr), value: a ? a.devV / Math.max(1, a.venta) : 0, color: c.s[i] }; }).sort((a, b) => b.value - a.value), (x) => fmt.pct(x, 2), (x) => fmt.pct(x, 1))} />
        </Card>
        <Card className="s12" title={["Venta adjunta: garantía extendida", "Attach rate: extended warranty"]} sub={tr("% de productos elegibles que salen con garantía · Lima vs provincias", "% of eligible products sold with a warranty · Lima vs provinces")}
          what={tr("Mes a mes, qué proporción de televisores, línea blanca, celulares y cómputo se vendió con garantía extendida.", "Month by month, the share of TVs, appliances, phones and computers sold with an extended warranty.")}
          why={tr("La garantía deja 70% de margen: es el indicador comercial más rentable de mejorar.", "The warranty earns a 70% margin: it is the most profitable sales metric to improve.")}>
          <Legend items={[{ color: "var(--c1)", label: "Lima" }, { color: "var(--c2)", label: tr("Provincias", "Provinces") }]} />
          <Chart label={tr("Tasa de garantía", "Warranty rate")} className="chart short" deps={[v]} build={(c) => ({
            xAxis: { type: "category", data: P.months.map((m) => fmt.month(m)), boundaryGap: false }, yAxis: { type: "value", axisLabel: { formatter: (x: number) => fmt.pct(x, 0) } },
            tooltip: { formatter: (p: { axisValue: string; seriesName: string; value: number; color: string }[]) => rows(p[0].axisValue, p.map((s) => ({ name: s.seriesName, value: fmt.pct(s.value, 1), color: s.color }))) },
            series: [{ name: "Lima", type: "line", data: v.attLima, symbol: "none", lineStyle: { color: c.s[0], width: 2.5 } }, { name: tr("Provincias", "Provinces"), type: "line", data: v.attProv, symbol: "none", lineStyle: { color: c.s[1], width: 2.5 }, markArea: { silent: true, itemStyle: { color: c.bad, opacity: 0.07 }, data: [[{ xAxis: fmt.month(P.months[19]) }, { xAxis: fmt.month(P.months[23]) }]] } }],
          })} />
        </Card>
      </div>
    </div>
  );
}
