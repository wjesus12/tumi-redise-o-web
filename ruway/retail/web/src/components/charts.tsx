"use client";
/* Constructores de gráficos reutilizables (opciones ECharts) */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { rows, type Palette } from "@/core/chart";
import type { Fmt } from "@/core/format";

type Tr = (es: string, en: string) => string;

/** Mapa del Perú: departamentos coloreados (escala logarítmica para que Lima no aplaste al resto) + burbujas de tiendas. */
export function peruMap(c: Palette, fmt: Fmt, tr: Tr, depValues: Map<string, number>, stores: { name: string; lon: number; lat: number; value: number }[], opts: { metric?: (v: number) => string; label?: string } = {}) {
  const f = opts.metric || ((v: number) => fmt.money(v));
  const vals = [...depValues.values()].filter((v) => v > 0);
  const lmin = Math.log10(Math.max(1, Math.min(...vals, 1e9))), lmax = Math.log10(Math.max(10, ...vals));
  const maxStore = Math.max(1, ...stores.map((s) => s.value));
  return {
    tooltip: { trigger: "item", formatter: (p: any) => p.seriesType === "scatter" ? rows(p.name, [{ name: opts.label || tr("Venta", "Sales"), value: f(p.value[2]) }]) : rows(p.name, [{ name: opts.label || tr("Venta", "Sales"), value: p.data ? f(p.data.real) : "—" }]) },
    visualMap: { type: "continuous", min: lmin, max: lmax, show: false, seriesIndex: 0, inRange: { color: [c.grid, c.accent] } },
    geo: { map: "peru", roam: false, layoutCenter: ["50%", "50%"], layoutSize: "96%", itemStyle: { borderColor: c.surface, borderWidth: 0.8, areaColor: c.grid }, emphasis: { itemStyle: { areaColor: c.accent2 }, label: { show: false } }, select: { disabled: true } },
    series: [
      { type: "map", geoIndex: 0, data: [...depValues.entries()].map(([name, v]) => ({ name, value: Math.log10(Math.max(1, v)), real: v })) },
      { type: "scatter", coordinateSystem: "geo", symbolSize: (v: number[]) => 7 + 13 * Math.sqrt(v[2] / maxStore), z: 5,
        itemStyle: { color: c.accent2, borderColor: c.surface, borderWidth: 1.5, shadowBlur: 8, shadowColor: "rgba(0,0,0,.25)" },
        data: stores.map((s) => ({ name: s.name, value: [s.lon, s.lat, s.value] })) },
    ],
  };
}

/** Dona con total al centro (sin leyenda interna: la leyenda va en HTML, siempre legible). */
export function donut(c: Palette, fmt: Fmt, data: { name: string; value: number; color: string }[], center: { value: string; label: string }, valueFmt: (v: number) => string) {
  return {
    tooltip: { trigger: "item", formatter: (p: any) => rows(p.name, [{ name: "", value: valueFmt(p.value) }, { name: "%", value: `${p.percent}%` }]) },
    graphic: [
      { type: "text", left: "center", top: "40%", style: { text: center.value, fill: c.text, fontSize: 17, fontWeight: 700, fontFamily: c.font, textAlign: "center" } },
      { type: "text", left: "center", top: "53%", style: { text: center.label, fill: c.text3, fontSize: 11, fontFamily: c.font, textAlign: "center" } },
    ],
    series: [{ type: "pie", radius: ["62%", "86%"], center: ["50%", "50%"], padAngle: 2, itemStyle: { borderRadius: 6, borderColor: c.surface, borderWidth: 2 }, label: { show: false },
      emphasis: { scale: true, scaleSize: 4 }, data: data.map((d) => ({ name: d.name, value: d.value, itemStyle: { color: d.color } })) }],
  };
}

/** Barras horizontales ordenadas con etiqueta de valor al final. */
export function hbars(c: Palette, items: { name: string; value: number; color?: string }[], valueFmt: (v: number) => string, axisFmt?: (v: number) => string) {
  const it = [...items].reverse();
  return {
    grid: { left: 4, right: 64, top: 4, bottom: 4 },
    xAxis: { type: "value", axisLabel: { formatter: axisFmt || valueFmt }, splitLine: { show: true } },
    yAxis: { type: "category", data: it.map((x) => x.name), axisLabel: { width: 150, overflow: "truncate" } },
    tooltip: { trigger: "item", formatter: (p: any) => rows(p.name, [{ name: "", value: valueFmt(p.value) }]) },
    series: [{ type: "bar", data: it.map((x) => ({ value: x.value, itemStyle: { color: x.color || c.accent, borderRadius: 5 } })), barMaxWidth: 16,
      label: { show: true, position: "right", color: c.text2, fontSize: 11, formatter: (p: any) => valueFmt(p.value) } }],
  };
}

/** texto legible sobre un color (blanco u oscuro) */
export function onColor(hex: string) {
  const h = hex.replace("#", "");
  if (h.length < 6) return "#fff";
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#111" : "#fff";
}
