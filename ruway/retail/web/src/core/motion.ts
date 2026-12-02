"use client";
/**
 * Movimiento de RUWAY (GSAP). Principios: el movimiento responde a una acción o marca un cambio;
 * duraciones cortas (0,25–0,55 s), curvas "power3", y todo se desactiva con "reducir movimiento".
 */
import gsap from "gsap";

export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Píldora "elástica" (navegación y controles segmentados): el borde que avanza llega primero y rápido,
 * el borde de atrás lo alcanza después, así la píldora se estira y se recoge como si tuviera masa.
 */
type Edges = { a: number; b: number };
const edges = new WeakMap<HTMLElement, Edges>();
export function slidePill(pill: HTMLElement | null, target: HTMLElement | null, axis: "x" | "y" = "x", animate = true) {
  if (!pill || !target) return;
  const parent = pill.parentElement as HTMLElement;
  const pr = parent.getBoundingClientRect(), tr = target.getBoundingClientRect();
  const to: Edges = axis === "x"
    ? { a: tr.left - pr.left - parent.clientLeft, b: tr.right - pr.left - parent.clientLeft }
    : { a: tr.top - pr.top - parent.clientTop + parent.scrollTop, b: tr.bottom - pr.top - parent.clientTop + parent.scrollTop };
  const paint = (e: Edges) => gsap.set(pill, axis === "x" ? { x: e.a, width: Math.max(0, e.b - e.a) } : { y: e.a, height: Math.max(0, e.b - e.a) });
  const prev = edges.get(pill);
  if (!animate || reduced() || !prev) { edges.set(pill, { ...to }); paint(to); return; }
  if (Math.abs(prev.a - to.a) < 0.5 && Math.abs(prev.b - to.b) < 0.5) { paint(to); return; }
  const fwd = to.a > prev.a;
  const lead = fwd ? "b" : "a", trail = fwd ? "a" : "b";
  gsap.killTweensOf(prev);
  gsap.to(prev, { [lead]: to[lead], duration: 0.36, ease: "power3.out", onUpdate: () => paint(prev) });
  gsap.to(prev, { [trail]: to[trail], duration: 0.55, ease: "power3.inOut", onUpdate: () => paint(prev) });
}

/** Las tarjetas de una página aterrizan en orden de lectura (un solo momento orquestado). */
export function landCards(root: HTMLElement | null) {
  if (!root || reduced()) return;
  const cards = root.querySelectorAll<HTMLElement>(".card");
  if (!cards.length) return;
  gsap.fromTo(cards, { opacity: 0, y: 14, scale: 0.99 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "expo.out", stagger: 0.035, clearProps: "transform,opacity" });
}

/** Cuenta animada para cifras clave. */
export function countUp(el: HTMLElement | null, to: number, format: (v: number) => string) {
  if (!el) return;
  if (reduced()) { el.textContent = format(to); return; }
  const from = Number(el.dataset.v || 0);
  const o = { v: from };
  gsap.to(o, { v: to, duration: 0.9, ease: "power3.out", onUpdate: () => { el.textContent = format(o.v); } });
  el.dataset.v = String(to);
}

/** Luz que sigue al cursor dentro de una tarjeta (variables CSS --mx/--my). */
export function spotlight(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget, r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
}
