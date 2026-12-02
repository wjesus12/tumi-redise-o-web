"use client";
import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart, ScatterChart, EffectScatterChart, HeatmapChart, TreemapChart, FunnelChart, GaugeChart, MapChart, CustomChart } from "echarts/charts";
import { GraphicComponent, GridComponent, TooltipComponent, LegendComponent, VisualMapComponent, GeoComponent, MarkLineComponent, MarkAreaComponent, MarkPointComponent, DatasetComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { useSettings } from "./settings";

echarts.use([BarChart, LineChart, PieChart, ScatterChart, EffectScatterChart, HeatmapChart, TreemapChart, FunnelChart, GaugeChart, MapChart, CustomChart,
  GraphicComponent, GridComponent, TooltipComponent, LegendComponent, VisualMapComponent, GeoComponent, MarkLineComponent, MarkAreaComponent, MarkPointComponent, DatasetComponent, SVGRenderer]);

export type Palette = {
  text: string; text2: string; text3: string; grid: string; axis: string; surface: string; accent: string; accent2: string; good: string; bad: string;
  s: string[]; font: string; gold?: string;
};
export function palette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    text: v("--text"), text2: v("--text-2"), text3: v("--text-3"), grid: v("--grid"), axis: v("--axis"), surface: v("--surface-solid"),
    accent: v("--accent"), accent2: v("--accent-2"), good: v("--good"), bad: v("--bad"), gold: v("--gold") || v("--accent-2"),
    s: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => v(`--c${i}`)), font: v("--font-body"),
  };
}

let mapReady: Promise<void> | null = null;
export function ensurePeruMap() {
  if (!mapReady) {
    mapReady = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/geo/peru-departamentos.json`).then((r) => r.json()).then((g) => {
      echarts.registerMap("peru", g);
    });
  }
  return mapReady;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function base(c: Palette, o: any) {
  const axis = (a: any) => ({
    axisLine: { show: true, lineStyle: { color: c.axis } }, axisTick: { show: false },
    axisLabel: { color: c.text3, fontSize: 11, fontFamily: c.font, hideOverlap: true, ...(a?.axisLabel || {}) },
    splitLine: { lineStyle: { color: c.grid } }, nameTextStyle: { color: c.text3, fontSize: 11 }, ...a,
    ...(a?.axisLabel ? { axisLabel: { color: c.text3, fontSize: 11, fontFamily: c.font, hideOverlap: true, ...a.axisLabel } } : {}),
  });
  const { grid, tooltip, legend, xAxis, yAxis, ...rest } = o;
  const arr = (x: any) => (Array.isArray(x) ? x : x ? [x] : x);
  return {
    animationDuration: 600, animationEasing: "cubicOut", animationDurationUpdate: 450,
    textStyle: { fontFamily: c.font, color: c.text2 },
    grid: { left: 6, right: 14, top: 18, bottom: 6, containLabel: true, ...(grid || {}) },
    tooltip: {
      trigger: "axis", backgroundColor: c.surface, borderColor: c.axis, borderWidth: 1, padding: [8, 12],
      textStyle: { color: c.text, fontSize: 12, fontFamily: c.font }, extraCssText: "border-radius:12px;box-shadow:0 12px 30px -12px rgba(0,0,0,.35);",
      axisPointer: { type: "line", lineStyle: { color: c.text3, width: 1, type: "dashed" } }, confine: true, ...(tooltip || {}),
    },
    legend: legend ? { textStyle: { color: c.text2, fontSize: 11 }, icon: "roundRect", itemWidth: 10, itemHeight: 10, top: 0, left: 0, ...legend } : undefined,
    xAxis: xAxis ? arr(xAxis).map(axis) : undefined,
    yAxis: yAxis ? arr(yAxis).map(axis) : undefined,
    ...rest,
  };
}

/** Escapa texto para los tooltips HTML: los nombres vienen de la hoja maestra y no son de confianza. */
export const escHtml = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string);
const safeColor = (c?: string) => (c && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|var\(--[a-z0-9-]+\))$/i.test(c) ? c : "");

export function rows(title: string, items: { name: string; value: string; color?: string }[]) {
  return `<div style="font-weight:700;margin-bottom:6px">${escHtml(title)}</div>` + items.map((r) => {
    const col = safeColor(r.color);
    return `<div style="display:flex;justify-content:space-between;gap:16px;align-items:center;line-height:1.7"><span>${col ? `<i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${col};margin-right:6px"></i>` : ""}${escHtml(r.name)}</span><b style="font-variant-numeric:tabular-nums">${escHtml(r.value)}</b></div>`;
  }).join("");
}

type Props = { build: (c: Palette) => any; className?: string; deps?: unknown[]; label: string; map?: boolean; onClick?: (p: any) => void };
export function Chart({ build, className = "chart", deps = [], label, map, onClick }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inst = useRef<echarts.ECharts | null>(null);
  const { style, mode, lang } = useSettings();
  useEffect(() => {
    let alive = true;
    const el = ref.current; if (!el) return;
    const draw = () => {
      if (!alive) return;
      if (!inst.current) inst.current = echarts.init(el, undefined, { renderer: "svg" });
      inst.current.setOption(base(palette(), build(palette())), true);
      if (onClick) { inst.current.off("click"); inst.current.on("click", onClick); }
    };
    // espera un cuadro para que las variables CSS del nuevo estilo estén aplicadas
    const raf = requestAnimationFrame(() => { if (map) ensurePeruMap().then(draw); else draw(); });
    return () => { alive = false; cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style, mode, lang, ...deps]);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => inst.current?.resize());
    ro.observe(el);
    return () => { ro.disconnect(); inst.current?.dispose(); inst.current = null; };
  }, []);
  return <div ref={ref} className={className} role="img" aria-label={label} />;
}
