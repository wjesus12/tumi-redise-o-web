import type { Lang } from "./settings";

const loc = (lang: Lang) => (lang === "en" ? "en-US" : "es-PE");
export const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function makeFmt(lang: Lang) {
  const nf = (d: number) => new Intl.NumberFormat(loc(lang), { maximumFractionDigits: d, minimumFractionDigits: d });
  const num = (v: number | null | undefined, d = 0) => (v == null || !isFinite(v) ? "—" : nf(d).format(v));
  const money = (v: number | null | undefined, d?: number) => {
    if (v == null || !isFinite(v)) return "—";
    const a = Math.abs(v), s = v < 0 ? "−" : "";
    if (a >= 1e6) return `${s}S/ ${num(a / 1e6, d ?? 2)} M`;
    if (a >= 1e3) return `${s}S/ ${num(a / 1e3, d ?? 0)} ${lang === "en" ? "K" : "mil"}`;
    return `${s}S/ ${num(a, d ?? 0)}`;
  };
  return {
    num, money,
    moneyFull: (v: number) => `S/ ${num(v, 0)}`,
    pct: (v: number | null | undefined, d = 1) => (v == null || !isFinite(v) ? "—" : `${num(v * 100, d)}%`),
    pp: (v: number, d = 1) => `${v >= 0 ? "+" : "−"}${num(Math.abs(v * 100), d)} pp`,
    signed: (v: number | null | undefined, d = 1) => (v == null || !isFinite(v) ? "—" : `${v >= 0 ? "+" : "−"}${num(Math.abs(v * 100), d)}%`),
    month: (ym: string) => { const [y, m] = ym.split("-"); return `${(lang === "en" ? MONTHS_EN : MONTHS_ES)[+m - 1]} ${y.slice(2)}`; },
    monthName: (m: number) => (lang === "en" ? MONTHS_EN : MONTHS_ES)[m - 1],
    date: (s: string) => { const d = new Date(s + "T00:00:00"); return `${d.getDate()} ${(lang === "en" ? MONTHS_EN : MONTHS_ES)[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; },
    axisMoney: (v: number) => { const a = Math.abs(v); return a >= 1e6 ? `${num(v / 1e6, 1)}M` : a >= 1e3 ? `${num(v / 1e3, 0)}k` : num(v, 0); },
  };
}
export type Fmt = ReturnType<typeof makeFmt>;
