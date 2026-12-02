"use client";
import { useSettings } from "@/core/settings";

export function Loading() {
  const { tr } = useSettings();
  return (
    <div className="page" aria-busy="true">
      <div className="kpis">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="kpi card glass" style={{ height: 112, opacity: 0.6 }} />)}</div>
      <p className="muted small" style={{ padding: 12 }}>{tr("Cargando datos de la hoja maestra…", "Loading master sheet data…")}</p>
    </div>
  );
}
