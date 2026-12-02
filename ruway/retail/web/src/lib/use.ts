"use client";
import { useMemo } from "react";
import { useData } from "./data";
import { useFilters } from "./filters";
import { useSettings } from "@/core/settings";
import { makeFmt } from "@/core/format";
import { kpis, selection } from "./analytics";

/** Contexto analítico de una página: datos, selección filtrada, KPIs actuales y comparables. */
export function useAnalysis() {
  const { data } = useData();
  const { f } = useFilters();
  const { lang, tr } = useSettings();
  const fmt = useMemo(() => makeFmt(lang), [lang]);
  return useMemo(() => {
    if (!data) return null;
    const S = selection(data, f);
    const cur = kpis(data, S, S.months);
    const prev = S.prev ? kpis(data, S, S.prev) : null;
    return { P: data, S, f, cur, prev, fmt, tr, lang };
  }, [data, f, fmt, tr, lang]);
}
