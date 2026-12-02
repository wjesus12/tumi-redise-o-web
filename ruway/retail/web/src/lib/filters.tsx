"use client";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type Year = 2025 | 2026 | "all";
export type Filters = {
  year: Year; mFrom: number; mTo: number; compare: boolean;
  stores: string[]; channels: string[]; lines: string[];
};
export const DEFAULT_FILTERS: Filters = { year: 2026, mFrom: 1, mTo: 12, compare: true, stores: [], channels: [], lines: [] };

type FCtx = { f: Filters; set: (p: Partial<Filters>) => void; reset: () => void; active: number };
const Ctx = createContext<FCtx | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [f, setF] = useState<Filters>(DEFAULT_FILTERS);
  const value = useMemo(() => ({
    f,
    set: (p: Partial<Filters>) => setF((x) => ({ ...x, ...p })),
    reset: () => setF(DEFAULT_FILTERS),
    active: (f.stores.length ? 1 : 0) + (f.channels.length ? 1 : 0) + (f.lines.length ? 1 : 0) + (f.mFrom !== 1 || f.mTo !== 12 ? 1 : 0) + (f.year !== 2026 ? 1 : 0),
  }), [f]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useFilters() {
  const c = useContext(Ctx);
  if (!c) throw new Error("FiltersProvider faltante");
  return c;
}
