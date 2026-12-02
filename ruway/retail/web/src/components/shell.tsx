"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { slidePill, landCards } from "@/core/motion";
import { STYLES, useSettings, Bi, type StyleId } from "@/core/settings";
import { useData } from "@/lib/data";
import { useFilters } from "@/lib/filters";
import { Icon, MultiSelect, Segmented } from "./ui";
import { useInsights } from "@/lib/insights";

export const NAV = [
  { href: "/", icon: "home", es: "Resumen", en: "Overview", tEs: "Resumen ejecutivo", tEn: "Executive overview", group: 0 },
  { href: "/ventas/", icon: "sales", es: "Ventas", en: "Sales", tEs: "Ventas y margen", tEn: "Sales and margin", group: 0 },
  { href: "/canales/", icon: "channels", es: "Canales", en: "Channels", tEs: "Omnicanalidad", tEn: "Omnichannel", group: 0 },
  { href: "/mapa/", icon: "map", es: "Mapa", en: "Map", tEs: "Mapa comercial del Perú", tEn: "Commercial map of Peru", group: 0 },
  { href: "/inventario/", icon: "box", es: "Inventario", en: "Inventory", tEs: "Productos e inventario", tEn: "Products and inventory", group: 0 },
  { href: "/clientes/", icon: "users", es: "Clientes", en: "Customers", tEs: "Clientes y cobranza", tEn: "Customers and collections", group: 0 },
  { href: "/equipo/", icon: "team", es: "Equipo", en: "Team", tEs: "Equipo comercial", tEn: "Sales team", group: 0 },
  { href: "/inteligencia/", icon: "spark", es: "Inteligencia", en: "Intelligence", tEs: "Detectar · Predecir · Simular · Automatizar", tEn: "Detect · Predict · Simulate · Automate", group: 1 },
  { href: "/copiloto/", icon: "chat", es: "Copiloto", en: "Copilot", tEs: "Copiloto de datos", tEn: "Data copilot", group: 1 },
  { href: "/cargar/", icon: "upload", es: "Cargar datos", en: "Upload data", tEs: "Cargar datos", tEn: "Upload data", group: 2 },
  { href: "/ajustes/", icon: "gear", es: "Estilos y ayuda", en: "Styles & help", tEs: "Estilos, idioma y ayuda", tEn: "Styles, language and help", group: 2 },
];

function Rail() {
  const path = usePathname() || "/";
  const pill = useRef<HTMLSpanElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const { trc: tr } = useSettings();
  const { source } = useData();
  const ins = useInsights();
  useLayoutEffect(() => {
    const a = navRef.current?.querySelector<HTMLElement>('a[aria-current="page"]');
    slidePill(pill.current, a || null, "y");
  }, [path]);
  const groups = [tr("Análisis", "Analysis"), tr("Inteligencia artificial", "Artificial intelligence"), tr("Gestión", "Management")];
  return (
    <aside className="rail glass" aria-label={tr("Navegación principal", "Main navigation")}>
      <div className="brand">
        <span className="brand-mark">R</span>
        <span className="brand-text"><span className="brand-name">RUWAY</span><br /><span className="brand-sub">Retail · {tr("Centro de control", "Control center")}</span></span>
      </div>
      <nav className="nav" ref={navRef}>
        <span className="nav-pill" ref={pill} />
        {NAV.map((n, i) => (
          <div key={n.href} style={{ display: "contents" }}>
            {(i === 0 || NAV[i - 1].group !== n.group) && <span className="nav-group">{groups[n.group]}</span>}
            <Link href={n.href} aria-current={path === n.href || (n.href !== "/" && path.startsWith(n.href)) ? "page" : undefined} title={tr(n.es, n.en)}>
              <Icon name={n.icon} /><span className="lbl">{tr(n.es, n.en)}</span>
              {n.href === "/inteligencia/" && ins.length > 0 && <span className="count">{ins.filter((x) => x.sev !== "good").length}</span>}
              {n.href === "/cargar/" && <span className="count" title={tr("Área privada", "Private area")}><Icon name="lock" size={11} /></span>}
            </Link>
          </div>
        ))}
      </nav>
      <div className="rail-foot">
        <div className="data-chip" title={source.error || ""}>
          <span className={`dot ${source.kind === "demo" ? "demo" : ""}`} />
          <span className="txt">{source.kind === "live" ? tr("Conectado a Google Sheets", "Connected to Google Sheets") : tr("Datos de demostración", "Demo data")}</span>
        </div>
      </div>
    </aside>
  );
}

function StylePicker() {
  const { style, setStyle, trc: tr, mode } = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="popover-wrap" ref={ref} data-tour="styles">
      <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="palette" /><span><span className="lbl">{tr("Estilo", "Style")}: </span>{tr(STYLES.find((s) => s.id === style)!.es, STYLES.find((s) => s.id === style)!.en)}</span></button>
      {open && (
        <div className="popover right" style={{ width: 320 }}>
          <div className="popover-head"><span>{tr("Estilo visual del tablero", "Dashboard visual style")}</span><span>{mode === "dark" ? tr("Modo oscuro", "Dark mode") : tr("Modo claro", "Light mode")}</span></div>
          {STYLES.map((s) => (
            <button key={s.id} type="button" className="option" role="option" aria-checked={style === s.id} onClick={() => { setStyle(s.id as StyleId); }}>
              <span style={{ display: "flex", borderRadius: 6, overflow: "hidden", flex: "none" }}>{s.swatch.map((c) => <span key={c} style={{ width: 9, height: 22, background: c }} />)}</span>
              <span style={{ flex: 1 }}><b style={{ display: "block", fontSize: ".88rem" }}>{tr(s.es, s.en)}</b><span className="xs muted">{tr(s.descEs, s.descEn)}</span></span>
              {style === s.id && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Topbar({ onTour }: { onTour: () => void }) {
  const path = usePathname() || "/";
  const { trc: tr, mode, setMode, lang, setLang, setPresent } = useSettings();
  const page = NAV.find((n) => n.href === path || (n.href !== "/" && path.startsWith(n.href))) || NAV[0];
  const [hello, setHello] = useState("");
  useEffect(() => {
    const h = new Date().getHours();
    setHello(h < 12 ? tr("Buenos días", "Good morning") : h < 19 ? tr("Buenas tardes", "Good afternoon") : tr("Buenas noches", "Good evening"));
  }, [tr]);
  return (
    <header className="topbar glass">
      <div className="topbar-title">
        <p className="hello">{hello} · RUWAY Store – Technology Demo</p>
        <h1><Bi es={page.tEs} en={page.tEn} /></h1>
      </div>
      <div className="tools">
        <StylePicker />
        <button type="button" className="icon-btn" aria-label={tr("Cambiar a modo " + (mode === "dark" ? "claro" : "oscuro"), "Switch to " + (mode === "dark" ? "light" : "dark") + " mode")} onClick={() => setMode(mode === "dark" ? "light" : "dark")} data-tour="mode">
          <Icon name={mode === "dark" ? "sun" : "moon"} />
        </button>
        <Segmented label={tr("Idioma", "Language")} value={lang} onChange={setLang} options={[{ v: "es", l: "ES" }, { v: "en", l: "EN" }, { v: "bi", l: "ES+EN" }]} />
        <button type="button" className="icon-btn hide-xs" aria-label={tr("Tour guiado", "Guided tour")} title={tr("Tour guiado", "Guided tour")} onClick={onTour}><Icon name="compass" /></button>
        <button type="button" className="icon-btn hide-xs" aria-label={tr("Modo presentación", "Presentation mode")} title={tr("Modo presentación", "Presentation mode")} onClick={() => setPresent(true)} data-tour="present"><Icon name="play" /></button>
      </div>
    </header>
  );
}

export function FilterBar() {
  const { data } = useData();
  const { f, set, reset, active } = useFilters();
  const { trc: tr, lang } = useSettings();
  const months = lang === "en" ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const quarter = f.mFrom === 1 && f.mTo === 12 ? "y" : f.mFrom === f.mTo ? "m" : `${f.mFrom}-${f.mTo}`;
  if (!data) return null;
  const chColors = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)"];
  return (
    <div className="filterbar glass" role="region" aria-label={tr("Filtros", "Filters")} data-tour="filters">
      <span className="filter-label"><Icon name="sales" size={14} />{tr("Periodo", "Period")}</span>
      <Segmented label={tr("Año", "Year")} value={f.year} onChange={(v) => set({ year: v, compare: v === 2026 })}
        options={[{ v: 2026, l: "2026" }, { v: 2025, l: "2025" }, { v: "all", l: tr("2 años", "2 years") }]} />
      <Segmented label={tr("Meses", "Months")} value={quarter}
        onChange={(v) => { const q: Record<string, [number, number]> = { y: [1, 12], "1-3": [1, 3], "4-6": [4, 6], "7-9": [7, 9], "10-12": [10, 12] }; const r = q[v as string]; if (r) set({ mFrom: r[0], mTo: r[1] }); }}
        options={[{ v: "y", l: tr("Año", "Year") }, { v: "1-3", l: "T1" }, { v: "4-6", l: "T2" }, { v: "7-9", l: "T3" }, { v: "10-12", l: "T4" }]} />
      <div className="popover-wrap">
        <select aria-label={tr("Mes", "Month")} className="chip" value={f.mFrom === f.mTo ? f.mFrom : ""} onChange={(e) => { const m = Number(e.target.value); if (m) set({ mFrom: m, mTo: m }); else set({ mFrom: 1, mTo: 12 }); }}>
          <option value="">{tr("Mes: todos", "Month: all")}</option>
          {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </div>
      <span className="sep" />
      <MultiSelect label={tr("Tienda", "Store")} value={f.stores} onChange={(v) => set({ stores: v })}
        options={data.tiendas.map((t) => ({ v: t.id, l: t.id === "T00" ? tr("Centro online (Lurín)", "Online center (Lurín)") : t.nombre.replace("RUWAY ", ""), hint: t.departamento }))} />
      <MultiSelect label={tr("Canal", "Channel")} value={f.channels} onChange={(v) => set({ channels: v })}
        options={data.canales.map((c, i) => ({ v: c.id, l: chName(c.id, tr), color: chColors[i] }))} />
      <MultiSelect label={tr("Línea", "Line")} value={f.lines} onChange={(v) => set({ lines: v })}
        options={data.lineas.map((l, i) => ({ v: l, l: lineName(l, tr), color: chColors[i] }))} />
      <span className="sep" />
      <label className="switch" title={tr("Compara contra los mismos meses de 2025", "Compare against the same months of 2025")}>
        <input type="checkbox" checked={f.compare && f.year === 2026} disabled={f.year !== 2026} onChange={(e) => set({ compare: e.target.checked })} />
        {tr("Comparar con 2025", "Compare with 2025")}
      </label>
      {active > 0 && <button type="button" className="btn ghost" onClick={reset}><Icon name="refresh" size={14} />{tr("Limpiar filtros", "Clear filters")}</button>}
    </div>
  );
}

export const chName = (id: string, tr: (a: string, b: string) => string) =>
  ({ C1: tr("Tienda física", "Physical store"), C2: tr("Página web", "Website"), C3: tr("Call center", "Call center"), C4: "WhatsApp", C5: "Marketplace" } as Record<string, string>)[id] || id;
export const lineName = (l: string, tr: (a: string, b: string) => string) =>
  ({ "Línea blanca": tr("Línea blanca", "Home appliances"), "TV y audio": tr("TV y audio", "TV & audio"), "Telefonía y wearables": tr("Telefonía y wearables", "Phones & wearables"), "Cómputo": tr("Cómputo", "Computing"), "Accesorios y servicios": tr("Accesorios y servicios", "Accessories & services") } as Record<string, string>)[l] || l;

function Dock() {
  const path = usePathname() || "/";
  const { trc: tr } = useSettings();
  return (
    <nav className="dock glass" aria-label={tr("Navegación", "Navigation")}>
      {NAV.filter((n) => ["/", "/ventas/", "/canales/", "/inventario/", "/inteligencia/", "/copiloto/", "/ajustes/"].includes(n.href)).map((n) => (
        <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined}><Icon name={n.icon} size={18} />{tr(n.es, n.en)}</Link>
      ))}
    </nav>
  );
}

// ------------------------------------------------------------------ tour guiado
const STEPS = [
  { sel: '[data-tour="filters"]', es: ["Filtros que cruzan todo", "Cambia el año, el trimestre, la tienda, el canal o la línea: todos los gráficos y cifras se recalculan al instante y se comparan con 2025."], en: ["Filters that drive everything", "Change year, quarter, store, channel or line: every chart and figure recalculates instantly and compares with 2025."] },
  { sel: '[data-tour="kpis"]', es: ["Indicadores con contexto", "Cada cifra trae su variación contra el año anterior. Verde si mejora, rojo si empeora: no hay que interpretar nada."], en: ["Metrics with context", "Each figure shows its change versus last year. Green if it improves, red if it worsens."] },
  { sel: '[data-tour="trend"]', es: ["Tendencia y pronóstico", "La línea punteada es el pronóstico de enero a marzo de 2027, con su banda de confianza."], en: ["Trend and forecast", "The dotted line is the January–March 2027 forecast, with its confidence band."] },
  { sel: '[data-tour="insights"]', es: ["Lo que la IA encontró", "RUWAY revisa cientos de combinaciones y te muestra solo lo que cuesta o genera dinero, con la acción sugerida."], en: ["What the AI found", "RUWAY scans hundreds of combinations and shows only what costs or makes money, with the suggested action."] },
  { sel: '[data-tour="styles"]', es: ["8 estilos visuales", "Adapta el tablero a cada cliente: cristal, ejecutivo, corporativo, editorial, firma, océano, ámbar o proyector."], en: ["8 visual styles", "Adapt the dashboard to each client: glass, executive, corporate, editorial, signature, ocean, amber or projector."] },
  { sel: '[data-tour="present"]', es: ["Modo presentación", "Pantalla completa y sin distracciones para reuniones. Usa las flechas para avanzar entre secciones."], en: ["Presentation mode", "Full screen, distraction-free for meetings. Use the arrows to move between sections."] },
];
function Tour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const { tr, lang } = useSettings();
  useEffect(() => { if (open) setI(0); }, [open]);
  useEffect(() => {
    if (!open) return;
    const el = document.querySelector<HTMLElement>(STEPS[i].sel);
    if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); setTimeout(() => setRect(el.getBoundingClientRect()), 380); }
    else setRect(null);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") setI((x) => Math.min(STEPS.length - 1, x + 1)); if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1)); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, i, onClose]);
  if (!open) return null;
  const s = STEPS[i];
  const txt = lang === "en" ? s.en : s.es;
  const top = rect ? Math.min(window.innerHeight - 220, rect.bottom + 12) : window.innerHeight / 2 - 100;
  const left = rect ? Math.max(12, Math.min(window.innerWidth - 372, rect.left)) : window.innerWidth / 2 - 180;
  return (
    <div className="tour-mask" role="dialog" aria-modal="true" aria-label={tr("Tour guiado", "Guided tour")}>
      {rect && <div className="tour-ring" style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }} />}
      <div className="tour-card" style={{ top, left, pointerEvents: "auto" }}>
        <span className="xs muted">{i + 1} / {STEPS.length}</span>
        <h4>{txt[0]}</h4><p>{txt[1]}</p>
        <div className="tour-foot">
          <button type="button" className="btn ghost" onClick={onClose}>{tr("Salir", "Exit")}</button>
          <div style={{ display: "flex", gap: 8 }}>
            {i > 0 && <button type="button" className="btn" onClick={() => setI(i - 1)}>{tr("Anterior", "Back")}</button>}
            {i < STEPS.length - 1 ? <button type="button" className="btn primary" onClick={() => setI(i + 1)}>{tr("Siguiente", "Next")}</button>
              : <button type="button" className="btn primary" onClick={onClose}>{tr("Listo", "Done")}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function PresentBar() {
  const { present, setPresent, trc: tr } = useSettings();
  const router = useRouter();
  const path = usePathname() || "/";
  const order = NAV.filter((n) => n.group < 2).map((n) => n.href);
  const idx = Math.max(0, order.findIndex((h) => h === path));
  useEffect(() => {
    if (!present) return;
    try { document.documentElement.requestFullscreen?.(); } catch { /* opcional */ }
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresent(false);
      if (e.key === "ArrowRight") router.push(order[Math.min(order.length - 1, idx + 1)]);
      if (e.key === "ArrowLeft") router.push(order[Math.max(0, idx - 1)]);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [present, idx, order, router, setPresent]);
  useEffect(() => { if (!present && document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); }, [present]);
  if (!present) return null;
  return (
    <div className="present-bar glass">
      <button type="button" className="icon-btn" aria-label={tr("Anterior", "Previous")} disabled={idx === 0} onClick={() => router.push(order[idx - 1])}><span style={{ transform: "rotate(90deg)", display: "inline-grid" }}><Icon name="chev" /></span></button>
      <span className="small" style={{ padding: "0 8px", fontWeight: 650 }}>{idx + 1} / {order.length}</span>
      <button type="button" className="icon-btn" aria-label={tr("Siguiente", "Next")} disabled={idx === order.length - 1} onClick={() => router.push(order[idx + 1])}><span style={{ transform: "rotate(-90deg)", display: "inline-grid" }}><Icon name="chev" /></span></button>
      <button type="button" className="btn" onClick={() => setPresent(false)}><Icon name="close" size={14} />{tr("Salir", "Exit")}</button>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [tour, setTour] = useState(false);
  const path = usePathname();
  const main = useRef<HTMLDivElement>(null);
  const { data } = useData();
  const ready = useMemo(() => !!data, [data]);
  useEffect(() => { if (ready) requestAnimationFrame(() => landCards(main.current)); }, [path, ready]);
  return (
    <div className="app">
      <Rail />
      <div className="main" ref={main}>
        <Topbar onTour={() => setTour(true)} />
        {!/^\/(ajustes|cargar)/.test(path || "/") && <FilterBar />}
        {children}
      </div>
      <Dock />
      <Tour open={tour} onClose={() => setTour(false)} />
      <PresentBar />
    </div>
  );
}
