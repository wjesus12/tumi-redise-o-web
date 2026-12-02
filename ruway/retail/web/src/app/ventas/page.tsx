"use client";
import { useMemo, useState } from "react";
import { Chart, rows } from "@/core/chart";
import { Card, Kpi, Legend, Segmented } from "@/components/ui";
import { chName, lineName } from "@/components/shell";
import { hbars } from "@/components/charts";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";
import { CU, OR, delta, groupCube, groupOrders, cubeRows, kpis } from "@/lib/analytics";

export default function Ventas() {
  const A = useAnalysis();
  const [stack, setStack] = useState<"abs" | "pct">("abs");
  const [rank, setRank] = useState<"venta" | "margen" | "unid">("venta");
  const v = useMemo(() => {
    if (!A) return null;
    const { P, S } = A;
    // ventas por mes y canal
    const byMC = new Map<string, number>();
    cubeRows(P, S, S.months).forEach((r) => { const k = r[CU.m] + "|" + r[CU.c]; byMC.set(k, (byMC.get(k) || 0) + r[CU.venta]); });
    const bySku = groupCube(P, S, S.months, (r) => r[CU.p]);
    // puente de margen
    type BridgeRow = { name: [string, string]; value: number; total?: boolean };
    let bridge: BridgeRow[] | null = null;
    if (S.prev) {
      const g0 = groupCube(P, S, S.prev, (r) => r[CU.p]), g1 = bySku;
      let M0 = 0, M1 = 0, Q0 = 0, Q1 = 0, mixA = 0, price = 0, cost = 0, base0 = 0;
      g0.forEach((a) => { M0 += a.venta - a.costo; Q0 += a.unid; });
      g1.forEach((a) => { M1 += a.venta - a.costo; Q1 += a.unid; });
      g1.forEach((a1, k) => {
        const a0 = g0.get(k); if (!a0 || !a0.unid || !a1.unid) return;
        const p0 = a0.venta / a0.unid, c0 = a0.costo / a0.unid, p1 = a1.venta / a1.unid, c1 = a1.costo / a1.unid;
        mixA += a1.unid * (p0 - c0); base0 += a0.unid * (p0 - c0);
        price += a1.unid * (p1 - p0); cost -= a1.unid * (c1 - c0);
      });
      const volume = (Q1 / Math.max(1, Q0) - 1) * M0;
      const mix = mixA - (Q1 / Math.max(1, Q0)) * base0;
      const other = M1 - M0 - volume - mix - price - cost;
      bridge = ([
        { name: ["Margen 2025", "2025 margin"], value: M0, total: true }, { name: ["Volumen", "Volume"], value: volume }, { name: ["Mix de productos", "Product mix"], value: mix },
        { name: ["Precio neto", "Net price"], value: price }, { name: ["Costo unitario", "Unit cost"], value: cost }, { name: ["Otros", "Other"], value: other }, { name: ["Margen 2026", "2026 margin"], value: M1, total: true },
      ] as BridgeRow[]).filter((x) => x.total || Math.abs(x.value) > 1);
    }
    // tiendas
    const byStore = groupOrders(P, S, S.months, (r) => r[OR.t]);
    const byStorePrev = S.prev ? groupOrders(P, S, S.prev, (r) => r[OR.t]) : null;
    const storeCube = groupCube(P, S, S.months, (r) => r[CU.t]);
    const ms = new Set(S.months);
    const traffic = new Map<number, number[]>();
    P.traffic.forEach((r) => { if (ms.has(r[0])) { const a = traffic.get(r[1]) || [0, 0]; a[0] += r[2]; a[1] += r[3]; traffic.set(r[1], a); } });
    // calor
    const years = A.f.year === "all" ? [2025, 2026] : [A.f.year as number];
    const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
    P.heat.forEach((h) => { if (years.includes(h[0]) && (!S.c || S.c.has(h[1]))) heat[h[2]][h[3]] += h[4]; });
    return { byMC, bySku, bridge, byStore, byStorePrev, storeCube, traffic, heat };
  }, [A]);
  if (!A || !v) return <Loading />;
  const { P, S, cur, prev, fmt, tr } = A;
  const d = (a: number, b?: number) => (prev ? delta(a, b) : null);
  const mLabel = S.months.map((m) => fmt.month(P.months[m]));
  const days = tr("lun,mar,mié,jue,vie,sáb,dom", "Mon,Tue,Wed,Thu,Fri,Sat,Sun").split(",");

  return (
    <div className="page">
      <section className="kpis">
        <Kpi label={["Venta neta", "Net sales"]} value={cur.venta} format={(x) => fmt.money(x)} delta={d(cur.venta, prev?.venta)} />
        <Kpi label={["Unidades vendidas", "Units sold"]} value={cur.unid} format={(x) => fmt.num(x)} delta={d(cur.unid, prev?.unid)} />
        <Kpi label={["Descuento promedio", "Average discount"]} value={cur.descPct} format={(x) => fmt.pct(x)} delta={prev ? cur.descPct - prev.descPct : null} note="pp" good="down" />
        <Kpi label={["Devoluciones", "Returns"]} value={cur.devPct} format={(x) => fmt.pct(x, 2)} delta={prev ? cur.devPct - prev.devPct : null} note="pp" good="down" />
      </section>
      <div className="grid">
        <Card className="s8" title={["Venta mensual por canal", "Monthly sales by channel"]} sub={tr("Columnas apiladas · cambia a 100% para ver la participación", "Stacked columns · switch to 100% to see share")}
          what={tr("La venta de cada mes dividida por canal.", "Each month's sales split by channel.")}
          why={tr("Permite ver qué canal empuja los picos de campaña y cuál gana peso en el tiempo.", "Shows which channel drives campaign peaks and which gains weight over time.")}
          right={<Segmented label={tr("Escala", "Scale")} value={stack} onChange={setStack} options={[{ v: "abs", l: "S/" }, { v: "pct", l: "100%" }]} />}>
          <Legend items={P.canales.map((c, i) => ({ color: `var(--c${i + 1})`, label: chName(c.id, tr) }))} />
          <Chart label={tr("Venta por canal", "Sales by channel")} className="chart tall" deps={[v, stack]} build={(c) => {
            const tot = S.months.map((m) => P.canales.reduce((a, _, ci) => a + (v.byMC.get(m + "|" + ci) || 0), 0));
            return {
              xAxis: { type: "category", data: mLabel }, yAxis: { type: "value", max: stack === "pct" ? 1 : undefined, axisLabel: { formatter: stack === "pct" ? (x: number) => fmt.pct(x, 0) : fmt.axisMoney } },
              tooltip: { formatter: (p: { axisValue: string; seriesName: string; value: number; color: string; dataIndex: number }[]) => rows(p[0].axisValue, p.map((s) => ({ name: s.seriesName, value: stack === "pct" ? fmt.pct(s.value) : fmt.money(s.value), color: s.color }))) },
              series: P.canales.map((ch, ci) => ({ name: chName(ch.id, tr), type: "bar", stack: "x", barMaxWidth: 30, itemStyle: { color: c.s[ci], borderColor: c.surface, borderWidth: 1 },
                data: S.months.map((m, i) => { const x = v.byMC.get(m + "|" + ci) || 0; return stack === "pct" ? (tot[i] ? x / tot[i] : 0) : Math.round(x); }) })),
            };
          }} />
        </Card>
        <Card className="s4" title={["Puente de margen", "Margin bridge"]} sub={tr("Qué explica el cambio del margen bruto vs 2025", "What explains the gross margin change vs 2025")}
          what={tr("Descompone la diferencia de margen bruto en volumen, mix, precio neto (con descuentos) y costo, producto por producto.", "Breaks down the gross margin change into volume, mix, net price (with discounts) and cost, product by product.")}
          why={tr("Separa lo que depende del mercado (volumen) de lo que depende de la gestión (precio, costo, descuentos).", "Separates what depends on the market (volume) from what depends on management (price, cost, discounts).")}>
          {v.bridge ? <Chart label={tr("Puente de margen", "Margin bridge")} className="chart tall" deps={[v]} build={(c) => {
            const b = v.bridge!; let run = 0; const base: (number | string)[] = [], up: (number | string)[] = [], down: (number | string)[] = [], tot: (number | string)[] = [];
            b.forEach((x) => { if (x.total) { base.push("-"); tot.push(x.value); up.push("-"); down.push("-"); run = x.value; } else if (x.value >= 0) { base.push(run); up.push(x.value); down.push("-"); tot.push("-"); run += x.value; } else { run += x.value; base.push(run); down.push(-x.value); up.push("-"); tot.push("-"); } });
            const minV = Math.min(...b.filter((x) => x.total).map((x) => x.value)) * 0.8;
            return { grid: { bottom: 4, top: 22 }, xAxis: { type: "category", data: b.map((x) => tr(x.name[0], x.name[1])), axisLabel: { interval: 0, width: 62, overflow: "break", fontSize: 10 } },
              yAxis: { type: "value", min: Math.floor(minV / 1e6) * 1e6, axisLabel: { formatter: fmt.axisMoney } },
              tooltip: { trigger: "item", formatter: (p: { dataIndex: number }) => rows(tr(b[p.dataIndex].name[0], b[p.dataIndex].name[1]), [{ name: "S/", value: fmt.money(b[p.dataIndex].value) }]) },
              series: [{ type: "bar", stack: "w", data: base, itemStyle: { color: "transparent" }, silent: true },
                { type: "bar", stack: "w", data: tot, itemStyle: { color: c.axis, borderRadius: [5, 5, 0, 0] }, barMaxWidth: 38 },
                { type: "bar", stack: "w", data: up, itemStyle: { color: c.good, borderRadius: 3 }, barMaxWidth: 38, label: { show: true, position: "top", fontSize: 10, color: c.text2, formatter: (p: { value: number }) => (p.value > Math.abs(b[0].value) * 0.02 ? "+" + fmt.money(p.value) : "") } },
                { type: "bar", stack: "w", data: down, itemStyle: { color: c.bad, borderRadius: 3 }, barMaxWidth: 38, label: { show: true, position: "bottom", fontSize: 10, color: c.text2, formatter: (p: { value: number }) => (p.value > Math.abs(b[0].value) * 0.02 ? "−" + fmt.money(p.value) : "") } }] };
          }} /> : <p className="notice">{tr("Elige 2026 y activa «Comparar con 2025» para ver el puente.", "Choose 2026 and enable “Compare with 2025” to see the bridge.")}</p>}
        </Card>

        <Card className="s6" title={["Ranking de productos", "Product ranking"]} sub={tr("Los 20 productos del catálogo", "All 20 catalog products")}
          what={tr("Productos ordenados por venta, margen bruto o unidades.", "Products sorted by sales, gross margin or units.")}
          why={tr("Un producto puede vender mucho y ganar poco (iPhone) o vender poco y ganar mucho (garantía).", "A product can sell a lot and earn little (iPhone) or sell little and earn a lot (warranty).")}
          right={<Segmented label={tr("Métrica", "Metric")} value={rank} onChange={setRank} options={[{ v: "venta", l: tr("Venta", "Sales") }, { v: "margen", l: tr("Margen", "Margin") }, { v: "unid", l: tr("Unid.", "Units") }]} />}>
          <Chart label={tr("Ranking de productos", "Product ranking")} className="chart" deps={[v, rank]} build={(c) => {
            const items = P.productos.map((p, i) => { const a = v.bySku.get(i); const val = !a ? 0 : rank === "venta" ? a.venta : rank === "margen" ? a.venta - a.costo : a.unid; return { name: p.nombre, value: Math.round(val), color: c.s[P.lineas.indexOf(p.linea)] }; })
              .sort((a, b) => b.value - a.value).slice(0, 12);
            return hbars(c, items, rank === "unid" ? (x) => fmt.num(x) : (x) => fmt.money(x), rank === "unid" ? (x) => fmt.num(x) : fmt.axisMoney);
          }} />
          <Legend items={P.lineas.map((l, i) => ({ color: `var(--c${i + 1})`, label: lineName(l, tr) }))} />
        </Card>
        <Card className="s6" title={["¿Cuándo compran?", "When do customers buy?"]} sub={tr("Pedidos por día de la semana y hora", "Orders by weekday and hour")}
          what={tr("Mapa de calor: más oscuro = más pedidos en esa franja.", "Heatmap: darker = more orders in that slot.")}
          why={tr("Sirve para programar turnos, campañas en redes y la atención por WhatsApp y call center.", "Helps schedule shifts, social campaigns and WhatsApp and call-center coverage.")}>
          <Chart label={tr("Mapa de calor", "Heatmap")} className="chart" deps={[v]} build={(c) => {
            const data: number[][] = []; let max = 0;
            v.heat.forEach((row, d) => row.forEach((val, h) => { data.push([h, d, val]); max = Math.max(max, val); }));
            return { grid: { left: 4, right: 10, top: 6, bottom: 6 }, tooltip: { trigger: "item", formatter: (p: { value: number[] }) => rows(`${days[p.value[1]]} ${p.value[0]}:00`, [{ name: tr("Pedidos", "Orders"), value: fmt.num(p.value[2]) }]) },
              xAxis: { type: "category", data: Array.from({ length: 24 }, (_, i) => `${i}h`), splitArea: { show: false }, axisLabel: { interval: 2 } },
              yAxis: { type: "category", data: days, inverse: true },
              visualMap: { min: 0, max, show: false, inRange: { color: [c.grid, c.accent] } },
              series: [{ type: "heatmap", data, itemStyle: { borderColor: c.surface, borderWidth: 2, borderRadius: 4 } }] };
          }} />
        </Card>

        <Card className="s12" title={["Resultados por tienda", "Results by store"]} sub={tr("Incluye el centro online. Colores: verde mejor, rojo peor que el resto.", "Includes the online center. Colors: green better, red worse than the rest.")}
          what={tr("Venta, crecimiento, margen, ticket, conversión de visitantes y devoluciones de cada ubicación.", "Sales, growth, margin, ticket, visitor conversion and returns per location.")}
          why={tr("Compara tiendas en una sola vista para decidir dónde intervenir primero.", "Compares stores in one view to decide where to act first.")}>
          <StoreTable A={A} v={v} />
        </Card>
      </div>
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function StoreTable({ A, v }: { A: any; v: any }) {
  const { P, S, fmt, tr } = A;
  const rowsT = P.tiendas.map((t: any, i: number) => {
    const o = v.byStore.get(i), o0 = v.byStorePrev?.get(i), cu = v.storeCube.get(i), tf = v.traffic.get(i);
    return { t, venta: cu?.venta || 0, g: o0 ? delta(o?.venta || 0, o0.venta) : null, margen: cu ? (cu.venta - cu.costo) / Math.max(1, cu.venta) : 0,
      ticket: o ? (o.venta * 1.18) / Math.max(1, o.ped) : 0, conv: tf ? tf[1] / Math.max(1, tf[0]) : null, dev: cu ? cu.devV / Math.max(1, cu.venta) : 0, ped: o?.ped || 0,
      meta: t.meta ? (cu?.venta || 0) * 1.18 / (t.meta * S.months.length) : null };
  }).filter((r: any) => r.venta > 0).sort((a: any, b: any) => b.venta - a.venta);
  const med = (k: string) => { const a = rowsT.map((r: any) => r[k]).filter((x: any) => x != null).sort((x: number, y: number) => x - y); return a[Math.floor(a.length / 2)]; };
  const heat = (val: number | null, k: string, better: "up" | "down") => {
    if (val == null) return {};
    const m = med(k); const good = better === "up" ? val > m * 1.03 : val < m * 0.97; const bad = better === "up" ? val < m * 0.97 : val > m * 1.03;
    return { background: good ? "color-mix(in srgb, var(--good) 14%, transparent)" : bad ? "color-mix(in srgb, var(--bad) 13%, transparent)" : "transparent" };
  };
  const maxV = Math.max(...rowsT.map((r: any) => r.venta));
  return (
    <div className="table-wrap"><table className="tbl">
      <thead><tr><th>{tr("Ubicación", "Location")}</th><th>{tr("Región", "Region")}</th><th className="num">{tr("Venta neta", "Net sales")}</th><th className="num">{tr("Crec.", "Growth")}</th><th className="num">{tr("Margen", "Margin")}</th><th className="num">{tr("Pedidos", "Orders")}</th><th className="num">{tr("Ticket", "Ticket")}</th><th className="num">{tr("Conversión", "Conversion")}</th><th className="num">{tr("Meta", "Target")}</th><th className="num">{tr("Devol.", "Returns")}</th></tr></thead>
      <tbody>{rowsT.map((r: any) => (
        <tr key={r.t.id}>
          <td><b>{r.t.id === "T00" ? tr("Centro online (Lurín)", "Online center (Lurín)") : r.t.nombre.replace("RUWAY ", "")}</b></td>
          <td className="muted">{r.t.region}</td>
          <td className="num bar-cell"><span className="bar" style={{ width: `calc(${(r.venta / maxV) * 100}% - 20px)` }} /><span>{fmt.money(r.venta)}</span></td>
          <td className="num"><span className="heat" style={heat(r.g, "g", "up")}>{r.g == null ? "—" : fmt.signed(r.g)}</span></td>
          <td className="num"><span className="heat" style={heat(r.margen, "margen", "up")}>{fmt.pct(r.margen)}</span></td>
          <td className="num">{fmt.num(r.ped)}</td>
          <td className="num">{fmt.moneyFull(r.ticket)}</td>
          <td className="num"><span className="heat" style={heat(r.conv, "conv", "up")}>{r.conv == null ? "—" : fmt.pct(r.conv, 2)}</span></td>
          <td className="num"><span className="heat" style={heat(r.meta, "meta", "up")}>{r.meta == null ? "—" : fmt.pct(r.meta, 0)}</span></td>
          <td className="num"><span className="heat" style={heat(r.dev, "dev", "down")}>{fmt.pct(r.dev, 2)}</span></td>
        </tr>))}</tbody>
    </table></div>
  );
}
