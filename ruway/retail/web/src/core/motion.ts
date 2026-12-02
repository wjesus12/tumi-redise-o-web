"use client";
/**
 * Movimiento de RUWAY (GSAP). Principios: el movimiento responde a una acción o marca un cambio;
 * duraciones cortas (0,25–0,55 s), curvas "power3", y todo se desactiva con "reducir movimiento".
 */
import gsap from "gsap";

export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Desliza una píldora hasta el elemento activo (navegación y controles segmentados). */
export function slidePill(pill: HTMLElement | null, target: HTMLElement | null, axis: "x" | "y" = "x", animate = true) {
  if (!pill || !target) return;
  const parent = pill.parentElement as HTMLElement;
  const pr = parent.getBoundingClientRect(), tr = target.getBoundingClientRect();
  const props = axis === "x"
    ? { x: tr.left - pr.left - parent.clientLeft, width: tr.width }
    : { y: tr.top - pr.top - parent.clientTop + parent.scrollTop, height: tr.height };
  if (!animate || reduced() || !pill.dataset.ready) {
    gsap.set(pill, props); pill.dataset.ready = "1"; return;
  }
  gsap.to(pill, { ...props, duration: 0.42, ease: "power3.out", overwrite: true });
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
