/**
 * Motor analítico del navegador: aplica filtros al paquete y calcula KPIs, comparaciones,
 * desgloses y pronósticos. Todo es determinístico y auditable (sin cajas negras).
 */
import type { Payload } from "./data";
import type { Filters } from "./filters";

export type Sel = { months: number[]; prev: number[] | null; t: Set<number> | null; c: Set<number> | null; p: Set<number> | null; label: string };
// columnas del paquete
export const CU = { m: 0, t: 1, c: 2, p: 3, unid: 4, venta: 5, costo: 6, desc: 7, devU: 8, devV: 9 } as const;
export const OR = { m: 0, t: 1, c: 2, ped: 3, venta: 4, com: 5, op: 6, env: 7, dev: 8, dias: 9, desp: 10 } as const;

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const mi = (y: number, m: number) => (y - 2025) * 12 + (m - 1);

export function selection(P: Payload, F: Filters): Sel {
  const idxSet = <T,>(arr: T[], pred: (x: T) => boolean) => new Set(arr.map((x, i) => (pred(x) ? i : -1)).filter((i) => i >= 0));
  let months: number[];
  if (F.year === "all") months = [...range(mi(2025, F.mFrom), mi(2025, F.mTo)), ...range(mi(2026, F.mFrom), mi(2026, F.mTo))];
  else months = range(mi(F.year, F.mFrom), mi(F.year, F.mTo));
  const prev = F.year === 2026 && F.compare ? months.map((m) => m - 12) : null;
  return {
    months, prev,
    t: F.stores.length ? idxSet(P.tiendas, (x) => F.stores.includes(x.id)) : null,
    c: F.channels.length ? idxSet(P.canales, (x) => F.channels.includes(x.id)) : null,
    p: F.lines.length ? idxSet(P.productos, (x) => F.lines.includes(x.linea)) : null,
    label: F.year === "all" ? "2025–2026" : String(F.year),
  };
}
const ok = (s: Set<number> | null, v: number) => !s || s.has(v);

export function cubeRows(P: Payload, S: Sel, months: number[] | null) {
  const ms = months ? new Set(months) : null;
  return P.cube.filter((r) => (!ms || ms.has(r[0])) && ok(S.t, r[1]) && ok(S.c, r[2]) && ok(S.p, r[3]));
}
export function orderRows(P: Payload, S: Sel, months: number[] | null) {
  const ms = months ? new Set(months) : null;
  return P.orders.filter((r) => (!ms || ms.has(r[0])) && ok(S.t, r[1]) && ok(S.c, r[2]));
}
const sum = (rows: number[][], i: number) => rows.reduce((a, r) => a + r[i], 0);

export type Kpis = {
  venta: number; costo: number; margen: number; margenPct: number; desc: number; descPct: number; unid: number;
  pedidos: number; ticket: number; contrib: number; contribPct: number; online: number; devPct: number; perdida: number;
  conversion: number; visitantes: number;
};
export function kpis(P: Payload, S: Sel, months: number[]): Kpis {
  const cu = cubeRows(P, S, months), od = orderRows(P, S, months);
  const venta = sum(cu, CU.venta), costo = sum(cu, CU.costo), desc = sum(cu, CU.desc), devV = sum(cu, CU.devV);
  const pedidos = sum(od, OR.ped), ventaO = sum(od, OR.venta);
  const share = ventaO ? venta / ventaO : 0;
  const costs = (sum(od, OR.com) + sum(od, OR.op) + sum(od, OR.env)) * share;
  const online = pedidos ? od.filter((r) => r[OR.c] !== 0).reduce((a, r) => a + r[OR.ped], 0) / pedidos : 0;
  const ms = new Set(months);
  const perdida = P.inv.filter((r) => ms.has(r[0]) && ok(S.t, r[1]) && ok(S.p, r[2])).reduce((a, r) => a + r[7], 0) / 1.18;
  const tr = P.traffic.filter((r) => ms.has(r[0]) && ok(S.t, r[1]));
  const visitantes = sum(tr, 2), tickets = sum(tr, 3);
  return {
    venta, costo, margen: venta - costo, margenPct: venta ? (venta - costo) / venta : 0, desc, descPct: venta + desc ? desc / (venta + desc) : 0,
    unid: sum(cu, CU.unid), pedidos, ticket: pedidos ? (ventaO * 1.18) / pedidos : 0,
    contrib: venta - costo - costs, contribPct: venta ? (venta - costo - costs) / venta : 0,
    online, devPct: venta ? devV / venta : 0, perdida, conversion: visitantes ? tickets / visitantes : 0, visitantes,
  };
}

/** serie mensual (24 meses) de una métrica del cubo con los filtros de tienda/canal/línea */
export function monthlySeries(P: Payload, S: Sel, metric: (rows: number[][]) => number) {
  const out: number[] = [];
  for (let m = 0; m < 24; m++) out.push(metric(cubeRows(P, S, [m])));
  return out;
}
export const mVenta = (rows: number[][]) => sum(rows, CU.venta);
export const mMargenPct = (rows: number[][]) => { const v = sum(rows, CU.venta); return v ? (v - sum(rows, CU.costo)) / v : 0; };

export function groupCube(P: Payload, S: Sel, months: number[], key: (r: number[]) => number | string) {
  const g = new Map<number | string, { venta: number; costo: number; unid: number; desc: number; devV: number; devU: number }>();
  for (const r of cubeRows(P, S, months)) {
    const k = key(r);
    const a = g.get(k) || { venta: 0, costo: 0, unid: 0, desc: 0, devV: 0, devU: 0 };
    a.venta += r[CU.venta]; a.costo += r[CU.costo]; a.unid += r[CU.unid]; a.desc += r[CU.desc]; a.devV += r[CU.devV]; a.devU += r[CU.devU];
    g.set(k, a);
  }
  return g;
}
export function groupOrders(P: Payload, S: Sel, months: number[], key: (r: number[]) => number | string) {
  const g = new Map<number | string, { ped: number; venta: number; com: number; op: number; env: number; dias: number; desp: number; dev: number }>();
  for (const r of orderRows(P, S, months)) {
    const k = key(r);
    const a = g.get(k) || { ped: 0, venta: 0, com: 0, op: 0, env: 0, dias: 0, desp: 0, dev: 0 };
    a.ped += r[OR.ped]; a.venta += r[OR.venta]; a.com += r[OR.com]; a.op += r[OR.op]; a.env += r[OR.env]; a.dias += r[OR.dias]; a.desp += r[OR.desp]; a.dev += r[OR.dev];
    g.set(k, a);
  }
  return g;
}

/** variación relativa segura */
export const delta = (cur: number, prev: number | null | undefined) => (prev == null || !prev ? null : (cur - prev) / Math.abs(prev));

/**
 * Pronóstico estacional con tendencia: mismo mes del año anterior × crecimiento interanual reciente.
 * Simple, explicable y validado con backtest (oct–dic 2026 pronosticado con datos hasta sep 2026).
 */
export function forecast3(series24: number[]) {
  const y1 = series24.slice(0, 12), y2 = series24.slice(12, 24);
  const s1 = y1.reduce((a, b) => a + b, 0), s2 = y2.reduce((a, b) => a + b, 0);
  const g = s1 ? s2 / s1 : 1;
  const ratios = y2.map((v, i) => (y1[i] ? v / y1[i] : g));
  const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  const sd = Math.sqrt(ratios.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, ratios.length - 1));
  const fc = [0, 1, 2].map((h) => y2[h] * g);
  const lo = [0, 1, 2].map((h) => y2[h] * Math.max(0, g - 1.28 * sd));
  const hi = [0, 1, 2].map((h) => y2[h] * (g + 1.28 * sd));
  // backtest
  const gb = y2.slice(0, 9).reduce((a, b) => a + b, 0) / Math.max(1, y1.slice(0, 9).reduce((a, b) => a + b, 0));
  const bt = [9, 10, 11].map((m) => y1[m] * gb);
  const mape = [9, 10, 11].reduce((a, m, i) => a + Math.abs(bt[i] - y2[m]) / Math.max(1, y2[m]), 0) / 3;
  return { fc, lo, hi, growth: g, mape, backtest: bt };
}

export const sumArr = (a: number[]) => a.reduce((x, y) => x + y, 0);
