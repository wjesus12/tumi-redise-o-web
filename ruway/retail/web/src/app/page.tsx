"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Chart, rows } from "@/core/chart";
import { Bi } from "@/core/settings";
import { Badge, Card, Kpi, Legend } from "@/components/ui";
import { chName, lineName } from "@/components/shell";
import { useAnalysis } from "@/lib/use";
import { CU, delta, forecast3, groupCube, groupOrders, monthlySeries, mVenta, sumArr } from "@/lib/analytics";
import { useInsights } from "@/lib/insights";
import { Loading } from "@/components/loading";
import { donut, onColor, peruMap } from "@/components/charts";

export default function Home() {
  const A = useAnalysis();
  const ins = useInsights();
  const view = useMemo(() => {
    if (!A) return null;
    const { P, S } = A;
    const series = monthlySeries(P, S, mVenta);
    const fc = forecast3(series);
    const byCh = groupOrders(P, S, S.months, (r) => r[2]);
    const byLine = groupCube(P, S, S.months, (r) => P.productos[r[CU.p]].linea);
    const bySku = groupCube(P, S, S.months, (r) => r[CU.p]);
    const byStore = groupOrders(P, S, S.months, (r) => r[1]);
    const geo = new Map<string, number>();
    const ms = new Set(S.months);
    P.geo.forEach((g) => { if (ms.has(g[0] as number) && (!S.c || S.c.has(g[2] as number))) geo.set(g[1] as string, (geo.get(g[1] as string) || 0) + (g[4] as number)); });
    const meta = P.tiendas.reduce((a, t, i) => a + (S.t && !S.t.has(i) ? 0 : t.meta), 0) * S.months.length / 1.18;
    const storeSales = [...byStore.entries()].filter(([t]) => P.tiendas[t as number].tipo === "Tienda").reduce((a, [, v]) => a + v.venta, 0);
    return { series, fc, byCh, byLine, bySku, byStore, geo, meta, storeSales };
  }, [A]);
  if (!A || !view) return <Loading />;
  const { P, S, cur, prev, fmt, tr } = A;
  const d = (a: number, b?: number) => (prev ? delta(a, b) : null);
  const growth = prev ? delta(cur.venta, prev.venta) : null;
  const top = ins.filter((x) => x.sev !== "good").slice(0, 5);
  const totalImpact = sumArr(ins.filter((x) => x.sev !== "good").map((x) => x.impact));
  const mLabels = P.months.slice(0, 12).map((m) => fmt.monthName(+m.slice(5)));

  return (
    <div className="page">
      <div className="page-intro">
        <p>
          {growth != null
            ? tr(`En ${S.label} RUWAY Store vendió ${fmt.money(cur.venta)} sin IGV, ${fmt.signed(growth)} vs 2025, con un margen bruto de ${fmt.pct(cur.margenPct)} (${fmt.pp(cur.margenPct - (prev?.margenPct || 0))}). RUWAY detectó ${top.length} focos que suman ${fmt.money(totalImpact)} en impacto anual.`,
              `In ${S.label} RUWAY Store sold ${fmt.money(cur.venta)} excluding VAT, ${fmt.signed(growth)} vs 2025, with a ${fmt.pct(cur.margenPct)} gross margin (${fmt.pp(cur.margenPct - (prev?.margenPct || 0))}). RUWAY found ${top.length} issues worth ${fmt.money(totalImpact)} a year.`)
            : tr(`Periodo ${S.label}: ${fmt.money(cur.venta)} en ventas sin IGV y ${fmt.pct(cur.margenPct)} de margen bruto.`, `Period ${S.label}: ${fmt.money(cur.venta)} in sales excluding VAT and ${fmt.pct(cur.margenPct)} gross margin.`)}
        </p>
      </div>

      <section className="kpis" data-tour="kpis" aria-label="KPIs">
        <Kpi hero label={["Venta neta", "Net sales"]} value={cur.venta} format={(v) => fmt.money(v)} delta={d(cur.venta, prev?.venta)} />
        <Kpi label={["Margen bruto", "Gross margin"]} value={cur.margenPct} format={(v) => fmt.pct(v)} delta={prev ? cur.margenPct - prev.margenPct : null} note="pp" />
        <Kpi label={["Pedidos", "Orders"]} value={cur.pedidos} format={(v) => fmt.num(v)} delta={d(cur.pedidos, prev?.pedidos)} />
        <Kpi label={["Ticket promedio (con IGV)", "Average ticket (incl. VAT)"]} value={cur.ticket} format={(v) => fmt.moneyFull(v)} delta={d(cur.ticket, prev?.ticket)} />
        <Kpi label={["Margen de contribución", "Contribution margin"]} value={cur.contribPct} format={(v) => fmt.pct(v)} delta={prev ? cur.contribPct - prev.contribPct : null} note="pp" />
        <Kpi label={["Pedidos fuera de tienda", "Off-store orders"]} value={cur.online} format={(v) => fmt.pct(v)} delta={prev ? cur.online - prev.online : null} note="pp" />
        <Kpi label={["Conversión en tienda", "In-store conversion"]} value={cur.conversion} format={(v) => fmt.pct(v, 2)} delta={prev ? cur.conversion - prev.conversion : null} note="pp" />
        <Kpi label={["Venta perdida por quiebre", "Sales lost to stockouts"]} value={cur.perdida} format={(v) => fmt.money(v)} delta={d(cur.perdida, prev?.perdida)} good="down" />
      </section>

      <div className="grid">
        <Card className="s8" id="trend" title={["Venta neta mensual y pronóstico", "Monthly net sales and forecast"]}
          sub={tr(`2025 vs 2026 · pronóstico ene–mar 2027 (error de prueba ${fmt.pct(view.fc.mape)})`, `2025 vs 2026 · Jan–Mar 2027 forecast (test error ${fmt.pct(view.fc.mape)})`)}
          what={tr("La venta sin IGV de cada mes de 2025 y 2026, y la proyección para los próximos 3 meses con su rango probable.", "Net sales for each month of 2025 and 2026, and the projection for the next 3 months with its likely range.")}
          why={tr("Ver la estacionalidad (Cyber, Navidad, Mundial) y anticipar compras, personal y caja del primer trimestre.", "See seasonality (Cyber, Christmas, World Cup) and plan purchases, staff and cash for Q1.")}>
          <Legend items={[{ color: "var(--axis)", label: "2025" }, { color: "var(--accent)", label: "2026" }, { color: "var(--accent-2)", label: tr("Pronóstico 2027", "2027 forecast") }]} />
          <Chart label={tr("Venta mensual", "Monthly sales")} className="chart tall" deps={[view]} build={(c) => {
            const x = [...mLabels, ...mLabels.slice(0, 3).map((m) => `${m} 27`)];
            const pad = (a: (number | null)[]) => [...a, ...Array(15 - a.length).fill(null)].slice(0, 15);
            const y26 = view.series.slice(12, 24);
            return {
              xAxis: { type: "category", data: x, boundaryGap: false },
              yAxis: { type: "value", axisLabel: { formatter: fmt.axisMoney } },
              tooltip: { formatter: (p: { axisValue: string; seriesName: string; value: number; color: string }[]) => rows(p[0].axisValue, p.filter((s) => s.value != null && !String(s.seriesName).startsWith("_")).map((s) => ({ name: s.seriesName, value: fmt.money(s.value), color: s.color }))) },
              series: [
                { name: "_lo", type: "line", data: [...Array(12).fill(null), ...view.fc.lo], stack: "band", symbol: "none", lineStyle: { opacity: 0 }, silent: true },
                { name: "_band", type: "line", data: [...Array(12).fill(null), ...view.fc.hi.map((h, i) => h - view.fc.lo[i])], stack: "band", symbol: "none", lineStyle: { opacity: 0 }, areaStyle: { color: c.accent2, opacity: 0.16 }, silent: true },
                { name: "2025", type: "line", data: pad(view.series.slice(0, 12)), symbol: "none", lineStyle: { width: 2, color: c.axis }, itemStyle: { color: c.axis } },
                { name: "2026", type: "line", data: pad(y26), symbol: "circle", symbolSize: 6, lineStyle: { width: 3, color: c.accent }, itemStyle: { color: c.accent }, areaStyle: { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: c.accent + "33" }, { offset: 1, color: c.accent + "00" }] } } },
                { name: tr("Pronóstico", "Forecast"), type: "line", data: [...Array(11).fill(null), y26[11], ...view.fc.fc], symbol: "circle", symbolSize: 6, lineStyle: { width: 2.5, type: "dashed", color: c.accent2 }, itemStyle: { color: c.accent2 } },
              ],
            };
          }} />
        </Card>

        <Card className="s4" title={["Mezcla de canales", "Channel mix"]} sub={tr("Participación en la venta neta", "Share of net sales")}
          what={tr("Cuánto aporta cada canal a la venta del periodo.", "How much each channel contributes to sales in the period.")}
          why={tr("Los canales tienen costos distintos: crecer en el canal correcto mejora el margen.", "Channels have different costs: growing in the right one improves margin.")}>
          <Legend items={P.canales.map((ch, i) => ({ color: `var(--c${i + 1})`, label: `${chName(ch.id, tr)} ${fmt.pct((view.byCh.get(i)?.venta || 0) / Math.max(1, [...view.byCh.values()].reduce((a, x) => a + x.venta, 0)), 0)}` }))} />
          <Chart label={tr("Mezcla de canales", "Channel mix")} deps={[view]} build={(c) => {
            const data = P.canales.map((ch, i) => ({ name: chName(ch.id, tr), value: Math.round(view.byCh.get(i)?.venta || 0), color: c.s[i] })).filter((x) => x.value > 0);
            return donut(c, fmt, data, { value: fmt.money(data.reduce((a, x) => a + x.value, 0)), label: tr("venta neta", "net sales") }, (v) => fmt.money(v));
          }} />
        </Card>

        <Card className="s7" id="insights" title={["Lo que RUWAY detectó", "What RUWAY detected"]} sub={tr("Ordenado por impacto anual estimado", "Sorted by estimated annual impact")}
          what={tr("Problemas y oportunidades encontrados automáticamente en todos los datos, con su impacto en soles.", "Issues and opportunities found automatically across all data, with their PEN impact.")}
          why={tr("Ahorra horas de revisión: solo aparece lo que mueve dinero, con la acción recomendada.", "Saves hours of review: only what moves money shows up, with the recommended action.")}
          foot={<Link href="/inteligencia/">{tr("Ver todos los hallazgos, el pronóstico y el simulador", "See all findings, the forecast and the simulator")}</Link>}>
          <div className="insights">
            {top.map((x) => (
              <Link key={x.id} href={x.href} className="insight" style={{ color: "inherit" }}>
                <Badge sev={x.sev} />
                <div><h4>{tr(x.title[0], x.title[1])}</h4><p>{tr(x.text[0], x.text[1])}</p></div>
                <span className="imp num">{fmt.money(x.impact)}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="s5" title={["Dónde se vende", "Where we sell"]} sub={tr("Venta por departamento y tiendas (burbuja = venta)", "Sales by department and stores (bubble = sales)")}
          what={tr("Los departamentos se colorean según la venta del periodo; las burbujas son las tiendas físicas.", "Departments are shaded by sales; bubbles are physical stores.")}
          why={tr("Revela demanda online en regiones sin tienda: candidatas a nueva apertura o a punto de recojo.", "Reveals online demand in regions without stores: candidates for a new store or pickup point.")}
          foot={<Link href="/mapa/">{tr("Abrir el mapa completo", "Open the full map")}</Link>}>
          <Chart map label={tr("Mapa de ventas", "Sales map")} className="chart tall" deps={[view]} build={(c) =>
            peruMap(c, fmt, tr, view.geo, P.tiendas.filter((t) => t.tipo === "Tienda").map((t) => ({ name: t.nombre, lon: t.lon, lat: t.lat, value: Math.round(view.byStore.get(P.tiendas.indexOf(t))?.venta || 0) })))} />
        </Card>

        <Card className="s6" title={["Peso de cada línea y producto", "Weight of each line and product"]} sub={tr("Área = venta neta del periodo", "Area = net sales in the period")}
          what={tr("Cada bloque es un producto, agrupado en su línea; el tamaño es su venta.", "Each block is a product grouped by line; size is its sales.")}
          why={tr("Muestra de un vistazo de qué depende el negocio (telefonía) y dónde diversificar.", "Shows at a glance what the business depends on (phones) and where to diversify.")}>
          <Chart label={tr("Treemap de productos", "Product treemap")} deps={[view]} build={(c) => ({
            tooltip: { trigger: "item", formatter: (p: { name: string; value: number }) => rows(p.name, [{ name: tr("Venta", "Sales"), value: fmt.money(p.value) }]) },
            series: [{ type: "treemap", roam: false, nodeClick: false, breadcrumb: { show: false }, width: "100%", height: "100%", top: 0, left: 0,
              itemStyle: { borderColor: c.surface, borderWidth: 2, gapWidth: 2, borderRadius: 6 },
              label: { show: true, fontSize: 11, fontFamily: c.font, overflow: "truncate", formatter: (p: { name: string; value: number }) => `${p.name}\n${fmt.money(p.value)}` },
              upperLabel: { show: false },
              levels: [{ itemStyle: { gapWidth: 3 } }, { itemStyle: { gapWidth: 2, borderWidth: 0 } }],
              data: (() => {
                const tot = Array.from(view.bySku.values()).reduce((a, b) => a + b.venta, 0) || 1;
                return P.lineas.map((l, li) => ({ name: lineName(l, tr), itemStyle: { color: c.s[li] }, label: { color: onColor(c.s[li]) },
                  children: P.productos.map((p, pi) => ({ p, pi })).filter((x) => x.p.linea === l).map((x) => { const val = Math.round(view.bySku.get(x.pi)?.venta || 0); return { name: x.p.nombre, value: val, itemStyle: { color: c.s[li] }, label: { show: val / tot > 0.025, color: onColor(c.s[li]) } }; }).filter((x) => x.value > 0) }));
              })() }],
          })} />
        </Card>

        <Card className="s3" title={["Meta de tiendas", "Store target"]} sub={tr("Venta de tiendas vs meta sin IGV", "Store sales vs target excl. VAT")}
          what={tr("Avance de la venta de tiendas físicas frente a la suma de sus metas mensuales.", "Physical store sales progress against the sum of their monthly targets.")}
          why={tr("Indica si el equipo de tienda va encaminado sin revisar tienda por tienda.", "Tells whether store teams are on track without checking store by store.")}>
          <Chart label={tr("Cumplimiento de meta", "Target achievement")} className="chart short" deps={[view]} build={(c) => {
            const v = view.meta ? view.storeSales / view.meta : 0;
            return { series: [{ type: "gauge", startAngle: 210, endAngle: -30, min: 0, max: 1.2, radius: "100%", center: ["50%", "60%"], progress: { show: true, width: 14, roundCap: true, itemStyle: { color: v >= 1 ? c.good : c.accent } },
              axisLine: { lineStyle: { width: 14, color: [[1, c.grid]] }, roundCap: true }, pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
              detail: { valueAnimation: true, offsetCenter: [0, "8%"], formatter: () => fmt.pct(v, 0), color: c.text, fontSize: 26, fontWeight: 700, fontFamily: c.font },
              title: { offsetCenter: [0, "38%"], color: c.text3, fontSize: 11 }, data: [{ value: v, name: fmt.money(view.storeSales) }] }] };
          }} />
        </Card>

        <Card className="s3" title={["Cómo pagan", "How customers pay"]} sub={tr("Pedidos por medio de pago", "Orders by payment method")}
          what={tr("Participación de cada medio de pago en los pedidos.", "Share of each payment method in orders.")}
          why={tr("Yape y Plin cuestan menos que la tarjeta y se cobran al instante: impactan la caja.", "Yape and Plin cost less than cards and settle instantly: they impact cash.")}>
          {(() => {
            const ms = new Set(S.months); const g = new Map<number, number>();
            P.pay.forEach((r) => { if (ms.has(r[0]) && (!S.c || S.c.has(r[1]))) g.set(r[2], (g.get(r[2]) || 0) + r[3]); });
            const arr = [...g.entries()].sort((a, b) => b[1] - a[1]);
            const tot = arr.reduce((a, x) => a + x[1], 0) || 1;
            const main = arr.slice(0, 4), rest = arr.slice(4).reduce((a, x) => a + x[1], 0);
            const items = [...main.map(([k, v], i) => ({ name: P.medios[k], value: v, color: `var(--c${i + 1})`, i })), ...(rest ? [{ name: tr("Otros", "Other"), value: rest, color: "var(--axis)", i: -1 }] : [])];
            return (<>
              <Legend items={items.map((x) => ({ color: x.color, label: `${x.name} ${fmt.pct(x.value / tot, 0)}` }))} />
              <Chart label={tr("Medios de pago", "Payment methods")} className="chart short" deps={[view]} build={(c) =>
                donut(c, fmt, items.map((x) => ({ name: x.name, value: x.value, color: x.i >= 0 ? c.s[x.i] : c.axis })), { value: fmt.num(tot), label: tr("pedidos", "orders") }, (v) => fmt.num(v))} />
            </>);
          })()}
        </Card>
      </div>
      <p className="xs muted" style={{ textAlign: "center", padding: "6px 0 18px" }}><Bi es="Empresa y datos 100% ficticios, generados por RUWAY para demostración. Cifras sin IGV salvo indicación." en="Company and data are 100% fictional, generated by RUWAY for demonstration. Figures exclude VAT unless stated." /></p>
    </div>
  );
}
