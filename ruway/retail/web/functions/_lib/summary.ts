/** Resumen compacto del negocio para el bot de Telegram y el copiloto con IA (sin datos personales). */
import type { Payload } from "../../src/lib/types";
import { detect } from "../../src/lib/detect";

const money = (v: number) => (Math.abs(v) >= 1e6 ? `S/ ${(v / 1e6).toFixed(2)} M` : `S/ ${Math.round(v / 1000)} mil`);
const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;

export function summarize(P: Payload) {
  const last = P.months.length - 1;
  const lastYear = P.months[last].slice(0, 4);
  const prevYear = String(Number(lastYear) - 1);
  const yearOf = (m: number) => P.months[m].slice(0, 4);
  const acc = { y: 0, py: 0, cost: 0, lm: 0, lmPy: 0 };
  const byCh = new Map<number, number>(), byP = new Map<number, number>(), byM = new Map<number, number>();
  for (const r of P.cube) {
    const [m, , c, p, , venta, costo] = r;
    const y = yearOf(m);
    if (y === lastYear) { acc.y += venta; acc.cost += costo; byCh.set(c, (byCh.get(c) || 0) + venta); byP.set(p, (byP.get(p) || 0) + venta); }
    else if (y === prevYear) acc.py += venta;
    byM.set(m, (byM.get(m) || 0) + venta);
    if (m === last) acc.lm += venta;
    if (m === last - 12) acc.lmPy += venta;
  }
  const ins = detect(P);
  return {
    empresa: P.empresa?.nombre || "RUWAY Store",
    corte: P.months[last],
    anio: lastYear,
    venta_neta_anio: Math.round(acc.y),
    crecimiento_vs_anio_anterior: acc.py ? (acc.y - acc.py) / acc.py : null,
    margen_bruto: acc.y ? (acc.y - acc.cost) / acc.y : 0,
    venta_ultimo_mes: Math.round(acc.lm),
    crecimiento_ultimo_mes_vs_anio_anterior: acc.lmPy ? (acc.lm - acc.lmPy) / acc.lmPy : null,
    venta_por_canal: [...byCh].sort((a, b) => b[1] - a[1]).map(([c, v]) => ({ canal: P.canales[c]?.nombre, venta: Math.round(v), participacion: v / acc.y })),
    top_productos: [...byP].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([p, v]) => ({ producto: P.productos[p]?.nombre, venta: Math.round(v) })),
    venta_mensual: [...byM].sort((a, b) => a[0] - b[0]).map(([m, v]) => ({ mes: P.months[m], venta: Math.round(v) })),
    hallazgos: ins.map((x) => ({ severidad: x.sev, titulo: x.title[0], detalle: x.text[0], accion: x.action[0], impacto_anual: Math.round(x.impact) })),
    nota: "Cifras sin IGV, en soles. Datos ficticios de demostración salvo que la hoja maestra contenga datos reales.",
    fmt: { money, pct },
  };
}

export type Summary = ReturnType<typeof summarize>;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Textos HTML para Telegram (parse_mode=HTML, solo etiquetas permitidas). */
export const telegramText = {
  resumen(S: Summary) {
    const g = S.crecimiento_vs_anio_anterior;
    return [`<b>${esc(S.empresa)} · ${S.anio}</b>`, `Venta neta: <b>${money(S.venta_neta_anio)}</b>${g == null ? "" : ` (${g >= 0 ? "+" : ""}${pct(g)} vs ${Number(S.anio) - 1})`}`,
      `Margen bruto: ${pct(S.margen_bruto)}`, `Último mes (${S.corte}): ${money(S.venta_ultimo_mes)}`,
      `Canal líder: ${esc(String(S.venta_por_canal[0]?.canal))} (${pct(S.venta_por_canal[0]?.participacion || 0, 0)})`,
      `Hallazgos activos: ${S.hallazgos.filter((h) => h.severidad !== "good").length}`].join("\n");
  },
  alertas(S: Summary) {
    const icon: Record<string, string> = { critical: "🔴", serious: "🟠", warning: "🟡", good: "🟢" };
    const list = S.hallazgos.filter((h) => h.severidad !== "good").slice(0, 6);
    return [`<b>Alertas RUWAY (${list.length})</b>`, ...list.map((h) => `${icon[h.severidad] || "•"} <b>${esc(h.titulo)}</b>${h.impacto_anual ? ` · ${money(h.impacto_anual)}/año` : ""}\n${esc(h.accion)}`)].join("\n\n");
  },
  canales(S: Summary) {
    return [`<b>Venta por canal ${S.anio}</b>`, ...S.venta_por_canal.map((c) => `• ${esc(String(c.canal))}: ${money(c.venta)} (${pct(c.participacion, 0)})`)].join("\n");
  },
  top(S: Summary) {
    return [`<b>Top 5 productos ${S.anio}</b>`, ...S.top_productos.map((p, i) => `${i + 1}. ${esc(String(p.producto))}: ${money(p.venta)}`)].join("\n");
  },
  ayuda() {
    return ["<b>RUWAY Retail · comandos</b>", "/resumen – cifras clave del año", "/alertas – hallazgos y acciones", "/canales – venta por canal", "/top – productos más vendidos", "/ayuda – esta lista"].join("\n");
  },
};
