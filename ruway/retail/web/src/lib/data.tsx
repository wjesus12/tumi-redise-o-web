"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Payload = {
  version: string; generated: string;
  empresa: { nombre: string; rubro: string; moneda: string; pais: string; corte: string; nota: string };
  months: string[]; days: string[];
  tiendas: { id: string; nombre: string; tipo: string; distrito: string; departamento: string; region: string; lat: number; lon: number; meta: number }[];
  productos: { sku: string; nombre: string; linea: string; marca: string; precio: number | string }[];
  lineas: string[];
  canales: { id: string; nombre: string; tipo: string }[];
  medios: string[];
  vendedores: { id: string; nombre: string; ubicacion: string; canal: string; meta: number }[];
  campanas: { id: string; nombre: string; inicio: string; fin: string; tipo: string }[];
  proveedores: { id: string; nombre: string }[];
  clientesB2B: Record<string, string>;
  departamentos: string[];
  cube: number[][]; orders: number[][]; geo: (number | string)[][]; pay: number[][]; daily: number[][]; heat: number[][];
  team: (number | string)[][]; attach: number[][]; segments: (number | string)[][]; cohorts: (number | string)[][];
  inv: number[][]; traffic: number[][]; web: number[][]; cc: number[][]; wa: number[][];
  cxc: (number | string)[][]; cxp: (number | string)[][];
};

export type Source = { kind: "live" | "demo"; updated?: string; error?: string };
type DataCtx = { data: Payload | null; source: Source; reload: () => void };
const Ctx = createContext<DataCtx>({ data: null, source: { kind: "demo" }, reload: () => {} });

/** Origen del servidor: mismo dominio (Cloudflare Pages Functions) si NEXT_PUBLIC_RUWAY_LIVE=1, o una URL explícita. */
const API = process.env.NEXT_PUBLIC_RUWAY_API || "";
const LIVE = !!API || process.env.NEXT_PUBLIC_RUWAY_LIVE === "1";

async function fetchJson(url: string, ms: number) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, credentials: "same-origin", headers: { accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

function valid(p: unknown): p is Payload {
  const x = p as Payload;
  return !!x && Array.isArray(x.months) && Array.isArray(x.cube) && Array.isArray(x.orders) && Array.isArray(x.tiendas);
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Payload | null>(null);
  const [source, setSource] = useState<Source>({ kind: "demo" });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (LIVE) {
        try {
          const r = await fetchJson(`${API}/api/retail/data`, 9000);
          if (r && r.ok && valid(r.data)) { if (alive) { setData(r.data); setSource({ kind: "live", updated: r.updated }); } return; }
          throw new Error(r && r.error ? r.error : "respuesta inválida");
        } catch (e) {
          if (alive) setSource({ kind: "demo", error: String((e as Error).message || e) });
        }
      }
      const d = await fetchJson(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/retail-demo.json`, 20000);
      if (alive && valid(d)) { setData(d); setSource((s) => ({ ...s, kind: "demo", updated: d.generated })); }
    })();
    return () => { alive = false; };
  }, [n]);
  const value = useMemo(() => ({ data, source, reload: () => setN((x) => x + 1) }), [data, source]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useData = () => useContext(Ctx);
