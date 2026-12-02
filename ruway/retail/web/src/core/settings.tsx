"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type StyleId = "cristal" | "ejecutivo" | "corporativo" | "editorial" | "firma" | "oceano" | "ambar" | "proyector";
export type Mode = "light" | "dark";
export type Lang = "es" | "en" | "bi";

export const STYLES: { id: StyleId; es: string; en: string; descEs: string; descEn: string; swatch: string[] }[] = [
  { id: "cristal", es: "Cristal", en: "Glass", descEs: "Capas translúcidas, inspirado en Apple", descEn: "Translucent layers, Apple-inspired", swatch: ["#eef1f6", "#ffffff", "#0a6cff", "#111318"] },
  { id: "ejecutivo", es: "Ejecutivo", en: "Executive", descEs: "Grafito sobrio para gerencia", descEn: "Sober graphite for leadership", swatch: ["#1b1b1e", "#f4f4f5", "#ff7a45", "#6b6b74"] },
  { id: "corporativo", es: "Corporativo", en: "Corporate", descEs: "Nítido, azul marino, tipo banca", descEn: "Crisp navy, bank-like", swatch: ["#f3f5f9", "#ffffff", "#0b3b8c", "#0f8b8d"] },
  { id: "editorial", es: "Editorial", en: "Editorial", descEs: "Como un informe impreso", descEn: "Like a printed report", swatch: ["#ffffff", "#151515", "#1f3a93", "#e4e4e0"] },
  { id: "firma", es: "Firma", en: "Signature", descEs: "Blanco, negro y azul con plata, oro y aguamarina", descEn: "White, black and blue with silver, gold and aqua", swatch: ["#ffffff", "#0a0a0a", "#1446ff", "#b8912b"] },
  { id: "oceano", es: "Océano", en: "Ocean", descEs: "Azules profundos con vidrio", descEn: "Deep blues with glass", swatch: ["#050b1f", "#0c1d47", "#4d86ff", "#22d3ee"] },
  { id: "ambar", es: "Ámbar", en: "Amber", descEs: "Cálido y elegante, luz baja", descEn: "Warm and elegant, low light", swatch: ["#15100c", "#34241a", "#f0a33a", "#7cc4a8"] },
  { id: "proyector", es: "Proyector", en: "Projector", descEs: "Alto contraste para salas", descEn: "High contrast for rooms", swatch: ["#ffffff", "#000000", "#0033cc", "#ffd400"] },
];

type Settings = {
  style: StyleId; mode: Mode; lang: Lang; present: boolean;
  setStyle: (s: StyleId) => void; setMode: (m: Mode) => void; setLang: (l: Lang) => void; setPresent: (p: boolean) => void;
  tr: (es: string, en: string) => string;
  /** Traductor compacto para la interfaz (menú, filtros): en modo ES+EN muestra solo español. */
  trc: (es: string, en: string) => string;
};
const Ctx = createContext<Settings | null>(null);

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [style, setStyleS] = useState<StyleId>("cristal");
  const [mode, setModeS] = useState<Mode>("light");
  const [lang, setLangS] = useState<Lang>("es");
  const [present, setPresentS] = useState(false);

  useEffect(() => {
    const s = read("ruway-style") as StyleId | null; if (s && STYLES.some((x) => x.id === s)) setStyleS(s);
    const m = read("ruway-mode") as Mode | null; if (m === "light" || m === "dark") setModeS(m);
    const l = read("ruway-lang") as Lang | null; if (l === "es" || l === "en" || l === "bi") setLangS(l);
  }, []);
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.style = style; el.dataset.mode = mode; el.dataset.present = present ? "1" : "0";
    el.lang = lang === "en" ? "en" : "es";
  }, [style, mode, lang, present]);

  const setStyle = useCallback((s: StyleId) => { setStyleS(s); write("ruway-style", s); }, []);
  const setMode = useCallback((m: Mode) => { setModeS(m); write("ruway-mode", m); }, []);
  const setLang = useCallback((l: Lang) => { setLangS(l); write("ruway-lang", l); }, []);
  const setPresent = useCallback((p: boolean) => setPresentS(p), []);
  const tr = useCallback((es: string, en: string) => (lang === "en" ? en : lang === "bi" ? `${es} · ${en}` : es), [lang]);
  const trc = useCallback((es: string, en: string) => (lang === "en" ? en : es), [lang]);
  const value = useMemo(() => ({ style, mode, lang, present, setStyle, setMode, setLang, setPresent, tr, trc }), [style, mode, lang, present, setStyle, setMode, setLang, setPresent, tr, trc]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const c = useContext(Ctx);
  if (!c) throw new Error("SettingsProvider faltante");
  return c;
}

/** Texto bilingüe para títulos: en modo ES+EN muestra el inglés en pequeño debajo. */
export function Bi({ es, en }: { es: string; en: string }) {
  const { lang } = useSettings();
  if (lang === "en") return <>{en}</>;
  if (lang === "bi") return <>{es}<span className="bi-en" lang="en">{en}</span></>;
  return <>{es}</>;
}
