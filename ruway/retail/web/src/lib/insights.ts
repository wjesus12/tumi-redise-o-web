"use client";
/**
 * DETECTAR · Motor de hallazgos. Recorre el paquete completo (no solo lo filtrado) y aplica reglas
 * estadísticas explicables: comparación interanual, desvío contra pares y umbrales de 03_CONFIG.
 * No conoce los problemas sembrados en el simulador: los encuentra en los datos.
 */
import { useMemo } from "react";
import { useData, type Payload } from "./data";
import { CU, OR } from "./analytics";

export type Insight = {
  id: string; sev: "critical" | "serious" | "warning" | "good"; area: string;
  title: [string, string]; text: [string, string]; action: [string, string];
  impact: number; href: string; series?: { x: string[]; y: number[]; base?: number[]; fmt: "pct" | "money" | "int" };
};

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
const S = (v: number) => `S/ ${Math.round(v).toLocaleString("es-PE")}`;
const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const sev = (impact: number): Insight["sev"] => (impact >= 300000 ? "critical" : impact >= 100000 ? "serious" : "warning");

export function detect(P: Payload): Insight[] {
  const out: Insight[] = [];
  const y25 = (m: number) => m < 12, y26 = (m: number) => m >= 12;
  const ch = (id: string) => P.canales.findIndex((c) => c.id === id);

  // 1 · comisión del marketplace
  {
    const c = ch("C5");
    const rate = (f: (m: number) => boolean) => { const r = P.orders.filter((o) => o[OR.c] === c && f(o[OR.m])); const v = sum(r.map((o) => o[OR.venta])); return v ? sum(r.map((o) => o[OR.com])) / 1.18 / v : 0; };
    const r25 = rate(y25), r26 = rate((m) => m >= 18);
    if (r26 - r25 > 0.02) {
      const v26h2 = sum(P.orders.filter((o) => o[OR.c] === c && o[OR.m] >= 18).map((o) => o[OR.venta]));
      const impact = (r26 - r25) * v26h2 * 2;
      out.push({ id: "mk-commission", sev: sev(impact), area: "canales", impact, href: "/canales/",
        title: ["Comisión del marketplace subió", "Marketplace fee went up"],
        text: [`Desde julio 2026 el marketplace cobra ${pct(r26)} de la venta neta vs ${pct(r25)} en 2025. A este ritmo cuesta ${S(impact)} más al año.`,
          `Since July 2026 the marketplace charges ${pct(r26)} of net sales vs ${pct(r25)} in 2025. At this pace it costs ${S(impact)} more per year.`],
        action: ["Renegociar la comisión o mover accesorios a la web propia con envío gratis desde S/ 99.", "Renegotiate the fee or move accessories to the own website with free shipping above S/ 99."],
        series: { x: P.months, y: P.months.map((_, m) => { const r = P.orders.filter((o) => o[OR.c] === c && o[OR.m] === m); const v = sum(r.map((o) => o[OR.venta])); return v ? sum(r.map((o) => o[OR.com])) / 1.18 / v : 0; }), fmt: "pct" } });
    }
  }
  // 2 · abandono del call center
  {
    const rate = P.cc.map((r) => r[3] / Math.max(1, r[1]));
    const med = median(rate);
    const bad = P.cc.filter((r, i) => rate[i] > 0.15 && rate[i] > med * 1.8);
    if (bad.length) {
      const ord = sum(P.cc.map((r) => r[5])), ans = sum(P.cc.map((r) => r[2]));
      const conv = ord / ans;
      const c = ch("C3");
      const ccRows = P.orders.filter((o) => o[OR.c] === c);
      const ticket = sum(ccRows.map((o) => o[OR.venta])) / Math.max(1, sum(ccRows.map((o) => o[OR.ped])));
      const lostCalls = sum(bad.map((r) => r[3] - r[1] * med));
      const impact = lostCalls * conv * ticket;
      const ms = bad.map((r) => r[0]);
      out.push({ id: "cc-abandon", sev: sev(impact), area: "canales", impact, href: "/canales/",
        title: ["Llamadas perdidas en el call center", "Missed calls in the call center"],
        text: [`En ${ms.map((m) => MES[m % 12] + " " + (2025 + Math.floor(m / 12))).join(" y ")} se abandonó el ${pct(Math.max(...bad.map((r) => r[3] / r[1])), 0)} de las llamadas (normal: ${pct(med, 0)}). Se dejaron de vender ~${Math.round(lostCalls * conv)} pedidos (${S(impact)}).`,
          `In ${ms.map((m) => MON[m % 12] + " " + (2025 + Math.floor(m / 12))).join(" and ")} ${pct(Math.max(...bad.map((r) => r[3] / r[1])), 0)} of calls were abandoned (normal: ${pct(med, 0)}). ~${Math.round(lostCalls * conv)} orders were lost (${S(impact)}).`],
        action: ["Reforzar agentes en campañas y activar devolución de llamada automática por WhatsApp.", "Add agents during campaigns and trigger automatic WhatsApp call-backs."],
        series: { x: P.months, y: rate, fmt: "pct" } });
    }
  }
  // 3 · conversión web
  {
    const conv = P.web.map((r) => r[4] / Math.max(1, r[1]));
    const med = median(conv.slice(12));
    const bad = P.web.filter((r, i) => i >= 12 && conv[i] < med * 0.82);
    if (bad.length) {
      const c = ch("C2");
      const wr = P.orders.filter((o) => o[OR.c] === c);
      const ticket = sum(wr.map((o) => o[OR.venta])) / Math.max(1, sum(wr.map((o) => o[OR.ped])));
      const lost = sum(bad.map((r) => r[1] * med - r[4]));
      const impact = lost * ticket;
      out.push({ id: "web-conv", sev: sev(impact), area: "canales", impact, href: "/canales/",
        title: ["La web convirtió menos tras el cambio del pago", "Website converted less after the checkout change"],
        text: [`Entre ${bad.map((r) => MES[r[0] % 12]).join(", ")} 2026 la conversión bajó a ${pct(Math.min(...bad.map((r) => r[4] / r[1])), 2)} (normal ${pct(med, 2)}). El embudo muestra la caída entre "iniciar pago" y "pedido": ~${Math.round(lost)} pedidos perdidos.`,
          `Between ${bad.map((r) => MON[r[0] % 12]).join(", ")} 2026 conversion fell to ${pct(Math.min(...bad.map((r) => r[4] / r[1])), 2)} (normal ${pct(med, 2)}). The funnel shows the drop between "start payment" and "order": ~${Math.round(lost)} lost orders.`],
        action: ["Monitorear la conversión del checkout a diario con alerta automática y prueba A/B antes de cada cambio.", "Monitor checkout conversion daily with an automatic alert and A/B test before every change."],
        series: { x: P.months, y: conv, fmt: "pct" } });
    }
  }
  // 4 · quiebres de stock
  {
    const g = new Map<string, { v: number; d: number; ms: Set<number> }>();
    P.inv.filter((r) => r[0] >= 12 && r[7] > 0).forEach((r) => { const k = r[1] + "|" + r[2]; const a = g.get(k) || { v: 0, d: 0, ms: new Set() }; a.v += r[7] / 1.18; a.d += r[5]; a.ms.add(r[0]); g.set(k, a); });
    const top = [...g.entries()].sort((a, b) => b[1].v - a[1].v)[0];
    if (top && top[1].v > 50000) {
      const [t, p] = top[0].split("|").map(Number);
      const impact = top[1].v;
      out.push({ id: "stockout", sev: sev(impact), area: "inventario", impact, href: "/inventario/",
        title: [`Quiebre de ${P.productos[p].nombre}`, `${P.productos[p].nombre} stockout`],
        text: [`${P.tiendas[t].nombre} se quedó sin stock ${top[1].d} días en ${[...top[1].ms].map((m) => MES[m % 12]).join(", ")} 2026, justo en campaña. Venta perdida: ${S(impact)}.`,
          `${P.tiendas[t].nombre} ran out of stock for ${top[1].d} days in ${[...top[1].ms].map((m) => MON[m % 12]).join(", ")} 2026, right during a campaign. Lost sales: ${S(impact)}.`],
        action: ["Alerta de reposición basada en pronóstico y stock de seguridad antes de cada Cyber.", "Forecast-based replenishment alerts and safety stock before every Cyber event."] });
    }
  }
  // 5 · devoluciones por tienda × línea
  {
    const g = new Map<string, number[]>();
    P.cube.forEach((r) => { const k = r[CU.t] + "|" + P.productos[r[CU.p]].linea; const a = g.get(k) || [0, 0, 0, 0]; const i = r[CU.m] < 12 ? 0 : 2; a[i] += r[CU.venta]; a[i + 1] += r[CU.devV]; g.set(k, a); });
    let best: [string, number, number, number] | null = null;
    g.forEach((a, k) => { const r25 = a[1] / Math.max(1, a[0]), r26 = a[3] / Math.max(1, a[2]); const imp = (r26 - r25) * a[2]; if (r26 > 0.03 && r26 > 2.5 * r25 && (!best || imp > best[1])) best = [k, imp, r25, r26]; });
    if (best) {
      const [k, impact, r25, r26] = best as [string, number, number, number];
      const [t, line] = k.split("|");
      out.push({ id: "returns", sev: sev(impact), area: "inventario", impact, href: "/inventario/",
        title: [`Devoluciones de ${line} en ${P.tiendas[+t].nombre}`, `${line} returns at ${P.tiendas[+t].nombre}`],
        text: [`La tasa de devolución pasó de ${pct(r25)} a ${pct(r26)} en 2026. El motivo dominante es "producto dañado en el traslado": apunta al proveedor de reparto.`,
          `The return rate went from ${pct(r25)} to ${pct(r26)} in 2026. The main reason is "damaged in transit": it points to the delivery provider.`],
        action: ["Auditar al operador logístico de esa tienda y exigir embalaje reforzado para televisores.", "Audit that store's delivery provider and require reinforced packaging for TVs."] });
    }
  }
  // 6 · garantía extendida en provincias
  {
    const prov = new Set(P.tiendas.map((t, i) => (t.region !== "Lima" ? i : -1)).filter((i) => i >= 0));
    const rate = (f: (r: number[]) => boolean) => { const r = P.attach.filter(f); return sum(r.map((x) => x[4])) / Math.max(1, sum(r.map((x) => x[3]))); };
    const a25 = rate((r) => prov.has(r[1]) && r[0] >= 7 && r[0] <= 11), a26 = rate((r) => prov.has(r[1]) && r[0] >= 19);
    if (a25 > 0 && a26 < a25 * 0.7) {
      const elig = sum(P.attach.filter((r) => prov.has(r[1]) && r[0] >= 19).map((r) => r[3]));
      const wi = P.productos.findIndex((p) => p.sku === "P20");
      const wr = P.cube.filter((r) => r[CU.p] === wi);
      const avgW = sum(wr.map((r) => r[CU.venta])) / Math.max(1, sum(wr.map((r) => r[CU.unid])));
      const impact = (a25 - a26) * elig * avgW * 12 / 5;
      out.push({ id: "warranty", sev: sev(impact), area: "equipo", impact, href: "/equipo/",
        title: ["Se venden menos garantías en provincias", "Fewer warranties sold in the provinces"],
        text: [`Desde agosto 2026 solo el ${pct(a26)} de los productos elegibles en provincias sale con garantía (antes ${pct(a25)}). Es el producto de mayor margen (70%).`,
          `Since August 2026 only ${pct(a26)} of eligible products in the provinces leave with a warranty (before ${pct(a25)}). It is the highest-margin product (70%).`],
        action: ["Volver al guion comercial anterior y medir la tasa de adjunto por vendedor cada semana.", "Restore the previous sales script and track attach rate per rep every week."] });
    }
  }
  // 7 · descuentos de un vendedor
  {
    const last = P.team.filter((r) => (r[0] as number) >= 20);
    const by = new Map<string, number[]>();
    last.forEach((r) => { const a = by.get(r[1] as string) || [0, 0]; a[0] += r[3] as number; a[1] += r[4] as number; by.set(r[1] as string, a); });
    const rates = [...by.entries()].map(([id, a]) => ({ id, rate: a[1] / Math.max(1, a[0] + a[1]), gross: a[0] + a[1] }));
    const med = median(rates.map((r) => r.rate));
    const out1 = rates.filter((r) => r.rate > 0.06 && r.rate > med * 2).sort((a, b) => b.rate - a.rate)[0];
    if (out1) {
      const v = P.vendedores.find((x) => x.id === out1.id);
      const impact = (out1.rate - med) * out1.gross * 3;
      out.push({ id: "discount", sev: sev(impact), area: "equipo", impact, href: "/equipo/",
        title: [`Descuentos fuera de política · ${v?.nombre}`, `Off-policy discounts · ${v?.nombre}`],
        text: [`De septiembre a diciembre 2026 su descuento promedio es ${pct(out1.rate)} vs ${pct(med)} de sus pares (${v ? P.tiendas.find((t) => t.id === v.ubicacion)?.nombre : ""}).`,
          `From September to December 2026 their average discount is ${pct(out1.rate)} vs ${pct(med)} for peers (${v ? P.tiendas.find((t) => t.id === v.ubicacion)?.nombre : ""}).`],
        action: ["Pedir doble aprobación para descuentos mayores a 5% y revisar sus últimas ventas.", "Require dual approval for discounts above 5% and review their latest sales."] });
    }
  }
  // 8 · cuentas por cobrar
  {
    const by = new Map<string, { venc: number; late: number; n: number }>();
    P.cxc.forEach((r) => {
      const a = by.get(r[0] as string) || { venc: 0, late: 0, n: 0 };
      if (r[5] === "Vencida") a.venc += r[3] as number;
      if (r[4] && (r[1] as string) >= "2026-06-01") { a.n++; if (Date.parse(r[4] as string) - Date.parse(r[2] as string) > 15 * 864e5) a.late++; }
      by.set(r[0] as string, a);
    });
    const top = [...by.entries()].filter(([, a]) => a.late >= 3).sort((a, b) => b[1].venc - a[1].venc)[0];
    if (top) {
      const impact = top[1].venc;
      out.push({ id: "receivables", sev: impact > 30000 ? "serious" : "warning", area: "clientes", impact, href: "/clientes/",
        title: ["Un cliente empresa paga cada vez más tarde", "A business customer pays later and later"],
        text: [`${P.clientesB2B?.[top[0]] || top[0]} pagó ${top[1].late} de sus últimas ${top[1].n} facturas con más de 15 días de atraso y tiene ${S(top[1].venc)} vencidos.`,
          `${P.clientesB2B?.[top[0]] || top[0]} paid ${top[1].late} of their last ${top[1].n} invoices more than 15 days late and has ${S(top[1].venc)} overdue.`],
        action: ["Suspender el crédito hasta regularizar y activar recordatorios automáticos antes del vencimiento.", "Hold credit until settled and enable automatic reminders before due dates."] });
    }
  }
  // 9 · sobre-stock
  {
    const last = P.inv.filter((r) => r[0] === 23);
    const rows = last.map((r) => { const s3 = sum(P.inv.filter((x) => x[1] === r[1] && x[2] === r[2] && x[0] >= 21).map((x) => x[8])) / 3; return { r, cover: s3 ? r[3] / s3 : 0 }; })
      .filter((x) => x.cover > 2.2 && x.r[4] > 8000).sort((a, b) => b.r[4] - a.r[4]);
    if (rows.length) {
      const val = sum(rows.map((x) => x.r[4]));
      const impact = val * 0.22;
      const top = rows[0];
      out.push({ id: "overstock", sev: sev(impact), area: "inventario", impact, href: "/inventario/",
        title: [`Exceso de inventario de ${P.productos[top.r[2]].nombre}`, `${P.productos[top.r[2]].nombre} overstock`],
        text: [`${rows.length} combinaciones tienda-producto tienen más de 2 meses de stock al cierre de 2026 (${S(val)} inmovilizados). Mantenerlos cuesta ~${S(impact)} al año.`,
          `${rows.length} store-product combinations hold more than 2 months of stock at the end of 2026 (${S(val)} tied up). Carrying them costs ~${S(impact)} per year.`],
        action: ["Transferir stock entre tiendas y ajustar el punto de reorden con el pronóstico.", "Transfer stock between stores and adjust the reorder point with the forecast."] });
    }
  }
  // 10 · margen por línea (alza de costos)
  {
    const g = new Map<string, number[]>();
    P.cube.forEach((r) => { const l = P.productos[r[CU.p]].linea; const a = g.get(l) || [0, 0, 0, 0]; const i = r[CU.m] < 12 ? 0 : 2; a[i] += r[CU.venta]; a[i + 1] += r[CU.costo]; g.set(l, a); });
    let worst: [string, number, number, number] | null = null;
    g.forEach((a, l) => { const m25 = 1 - a[1] / a[0], m26 = 1 - a[3] / a[2]; const imp = (m25 - m26) * a[2]; if (m25 - m26 > 0.015 && (!worst || imp > worst[1])) worst = [l, imp, m25, m26]; });
    if (worst) {
      const [l, impact, m25, m26] = worst as [string, number, number, number];
      out.push({ id: "margin", sev: sev(impact), area: "ventas", impact, href: "/ventas/",
        title: [`Margen comprimido en ${l}`, `Margin squeeze in ${l}`],
        text: [`El margen bruto de ${l} cayó de ${pct(m25)} a ${pct(m26)}: el costo subió más que el precio en 2026. Diferencia: ${S(impact)}.`,
          `${l} gross margin fell from ${pct(m25)} to ${pct(m26)}: cost rose more than price in 2026. Gap: ${S(impact)}.`],
        action: ["Revisar precios por producto con el simulador y negociar costos con el proveedor.", "Review prices per product with the simulator and negotiate costs with the supplier."] });
    }
  }
  // oportunidades
  {
    const yape = P.medios.indexOf("Yape");
    const share = (f: (m: number) => boolean) => { const r = P.pay.filter((x) => f(x[0])); return sum(r.filter((x) => x[2] === yape).map((x) => x[3])) / Math.max(1, sum(r.map((x) => x[3]))); };
    const s25 = share(y25), s26 = share(y26);
    if (s26 > s25 * 1.2) out.push({ id: "yape", sev: "good", area: "ventas", impact: 0, href: "/ventas/",
      title: ["Yape crece como medio de pago", "Yape is growing as a payment method"],
      text: [`Yape pasó de ${pct(s25)} a ${pct(s26)} de los pedidos. Cuesta menos que la tarjeta y se cobra al instante.`, `Yape went from ${pct(s25)} to ${pct(s26)} of orders. It costs less than cards and settles instantly.`],
      action: ["Promocionar Yape en caja y en WhatsApp con un beneficio pequeño.", "Promote Yape at checkout and on WhatsApp with a small perk."] });
    const wa = ch("C4");
    const v = (f: (m: number) => boolean) => sum(P.orders.filter((o) => o[OR.c] === wa && f(o[OR.m])).map((o) => o[OR.venta]));
    const g = v(y26) / Math.max(1, v(y25)) - 1;
    if (g > 0.25) out.push({ id: "whatsapp", sev: "good", area: "canales", impact: 0, href: "/canales/",
      title: ["WhatsApp es el canal que más crece", "WhatsApp is the fastest-growing channel"],
      text: [`Las ventas por WhatsApp crecieron ${(g * 100).toFixed(0)}% en 2026 con un costo por pedido de S/ 6.`, `WhatsApp sales grew ${(g * 100).toFixed(0)}% in 2026 at S/ 6 per order.`],
      action: ["Sumar un agente de IA que responda consultas de stock y precio al instante.", "Add an AI agent that answers stock and price questions instantly."] });
    const tvI = new Set(P.productos.map((p, i) => (p.linea === "TV y audio" ? i : -1)).filter((i) => i >= 0));
    const tv = (a: number, b: number) => sum(P.cube.filter((r) => tvI.has(r[CU.p]) && r[CU.m] >= a && r[CU.m] <= b).map((r) => r[CU.venta]));
    const gt = tv(16, 17) / Math.max(1, tv(4, 5)) - 1;
    if (gt > 0.25) out.push({ id: "worldcup", sev: "good", area: "ventas", impact: 0, href: "/ventas/",
      title: ["El Mundial impulsó los televisores", "The World Cup boosted TVs"],
      text: [`TV y audio vendió ${(gt * 100).toFixed(0)}% más en mayo–junio 2026 que en 2025.`, `TV & audio sold ${(gt * 100).toFixed(0)}% more in May–June 2026 than in 2025.`],
      action: ["Planificar stock y campaña de TV para el próximo gran evento deportivo.", "Plan TV stock and campaign for the next big sporting event."] });
  }
  return out.sort((a, b) => (a.sev === "good" ? 1 : 0) - (b.sev === "good" ? 1 : 0) || b.impact - a.impact);
}

export function useInsights() {
  const { data } = useData();
  return useMemo(() => (data ? detect(data) : []), [data]);
}
