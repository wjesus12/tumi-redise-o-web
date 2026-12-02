"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { slidePill, spotlight, countUp } from "@/core/motion";
import { Bi, useSettings } from "@/core/settings";

// ------------------------------------------------------------------ íconos (trazo 1.8, 20px)
const P: Record<string, string> = {
  home: "M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z",
  sales: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  channels: "M4 6h16M4 12h10M4 18h7M18 15l3 3-3 3",
  map: "M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20",
  box: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9",
  users: "M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1.5a4 4 0 0 0-3-3.9M15 3.6a3.5 3.5 0 0 1 0 6.8",
  team: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  chat: "M4 5h16v11H8l-4 4z",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  play: "M6 4l14 8-14 8z",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M15.5 8.5l-2 5-5 2 2-5z",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16v-4M12 8h.01",
  close: "M18 6 6 18M6 6l12 12",
  check: "M5 12.5 10 17 19 7",
  chev: "M6 9l6 6 6-6",
  palette: "M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3 3h-2a2 2 0 0 0-1.5 3.3A1.5 1.5 0 0 1 12 21M7.5 11h.01M10 7.5h.01M14 7.5h.01M16.5 11h.01",
  refresh: "M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
};
export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name] || ""} /></svg>;
}
export function SevIcon({ sev }: { sev: string }) {
  if (sev === "critical") return <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .8 11.4 10.6H.6z" fill="currentColor" /></svg>;
  if (sev === "serious") return <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="1.8" y="1.8" width="8.4" height="8.4" rx="1" transform="rotate(45 6 6)" fill="currentColor" /></svg>;
  if (sev === "good") return <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.3 4.8 9 10 3.2" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;
  return <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.6" fill="currentColor" /></svg>;
}
export function Badge({ sev }: { sev: "critical" | "serious" | "warning" | "good" }) {
  const { tr } = useSettings();
  const lbl = { critical: tr("Crítico", "Critical"), serious: tr("Alto", "High"), warning: tr("Medio", "Medium"), good: tr("Oportunidad", "Opportunity") }[sev];
  return <span className={`badge sev-${sev}`}><SevIcon sev={sev} />{lbl}</span>;
}

// ------------------------------------------------------------------ explicación de cada tarjeta
export function InfoTip({ title, what, why }: { title: string; what: string; why: string }) {
  const [open, setOpen] = useState(false);
  const { tr } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" className="info-btn" aria-expanded={open} aria-label={tr("¿Qué muestra?", "What does it show?")} onClick={() => setOpen(!open)}><Icon name="info" size={14} /></button>
      {open && <div className="tip" role="dialog"><b>{title}</b><p><strong>{tr("Qué muestra: ", "What it shows: ")}</strong>{what}</p><p style={{ marginTop: 6 }}><strong>{tr("Por qué importa: ", "Why it matters: ")}</strong>{why}</p></div>}
    </div>
  );
}

export function Card({ title, sub, what, why, children, className = "", right, foot, id }: {
  title: [string, string]; sub?: string; what: string; why: string; children: ReactNode; className?: string; right?: ReactNode; foot?: ReactNode; id?: string;
}) {
  const { tr } = useSettings();
  return (
    <section className={`card glass ${className}`} onPointerMove={spotlight} id={id} data-tour={id}>
      <div className="card-head">
        <div className="ch-title"><h3><Bi es={title[0]} en={title[1]} /></h3>{sub && <p className="sub">{sub}</p>}</div>
        {right && <div className="ch-right">{right}</div>}
        <InfoTip title={tr(title[0], title[1])} what={what} why={why} />
      </div>
      {children}
      {foot && <div className="why">{foot}</div>}
    </section>
  );
}

// ------------------------------------------------------------------ KPI
export function Kpi({ label, value, format, delta, good = "up", note, hero, spark }: {
  label: [string, string]; value: number; format: (v: number) => string; delta?: number | null; good?: "up" | "down"; note?: string; hero?: boolean; spark?: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const { tr, lang } = useSettings();
  useEffect(() => { countUp(ref.current, value, format); }, [value, format, lang]);
  const isGood = delta == null ? null : good === "up" ? delta >= 0 : delta <= 0;
  return (
    <article className={`kpi card glass ${hero ? "hero" : ""}`} onPointerMove={spotlight}>
      <div className="label"><span><Bi es={label[0]} en={label[1]} /></span></div>
      <span className="value num" ref={ref}>{format(value)}</span>
      <div className="foot">
        {delta != null && <span className={`delta ${isGood ? "up" : "down"}`}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta * 100).toFixed(1)}{note === "pp" ? " pp" : "%"}</span>}
        <span>{delta != null ? tr("vs año anterior", "vs prior year") : note && note !== "pp" ? note : ""}</span>
      </div>
      {spark}
    </article>
  );
}

// ------------------------------------------------------------------ control segmentado con píldora deslizante
export function Segmented<T extends string | number>({ value, options, onChange, label }: {
  value: T; options: { v: T; l: string; disabled?: boolean }[]; onChange: (v: T) => void; label: string;
}) {
  const pill = useRef<HTMLSpanElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const btn = wrap.current?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    slidePill(pill.current, btn || null, "x");
  });
  useEffect(() => {
    const ro = new ResizeObserver(() => slidePill(pill.current, wrap.current?.querySelector<HTMLElement>('button[aria-pressed="true"]') || null, "x", false));
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="seg" role="group" aria-label={label} ref={wrap}>
      <span className="seg-pill" ref={pill} />
      {options.map((o) => (
        <button key={String(o.v)} type="button" aria-pressed={o.v === value} disabled={o.disabled} onClick={() => onChange(o.v)}>{o.l}</button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ selector múltiple
export function MultiSelect({ label, options, value, onChange, align }: {
  label: string; options: { v: string; l: string; color?: string; hint?: string }[]; value: string[]; onChange: (v: string[]) => void; align?: "right";
}) {
  const [open, setOpen] = useState(false);
  const { trc: tr } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const summary = value.length === 0 ? tr("Todas", "All") : value.length === 1 ? options.find((o) => o.v === value[0])?.l : `${value.length} ${tr("selecc.", "selected")}`;
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className="popover-wrap" ref={ref}>
      <button type="button" className={`chip ${value.length ? "active" : ""}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {label}: <span className="val">{summary}</span><Icon name="chev" size={14} />
      </button>
      {open && (
        <div className={`popover ${align === "right" ? "right" : ""}`} id={id} role="listbox" aria-multiselectable="true">
          <div className="popover-head"><span>{label}</span>{value.length > 0 && <button type="button" className="btn ghost" style={{ height: 26, padding: "0 8px" }} onClick={() => onChange([])}>{tr("Limpiar", "Clear")}</button>}</div>
          {options.map((o) => (
            <button key={o.v} type="button" className="option" role="option" aria-checked={value.includes(o.v)} onClick={() => toggle(o.v)}>
              <span className="check">{value.includes(o.v) && <Icon name="check" size={12} />}</span>
              {o.color && <span className="sw" style={{ background: o.color }} />}
              <span style={{ flex: 1 }}>{o.l}</span>
              {o.hint && <span className="xs muted">{o.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return <div className="legend">{items.map((i) => <span key={i.label}><i style={{ background: i.color }} />{i.label}</span>)}</div>;
}
