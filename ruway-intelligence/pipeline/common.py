"""Utilidades compartidas por la capa analítica de RUWAY."""
from __future__ import annotations

import json
import math
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
DB = ROOT / "data" / "qhatu.duckdb"
OUT = ROOT / "web" / "data"
CUTOFF = pd.Timestamp("2026-11-30")
YTD25 = (pd.Timestamp("2025-01-01"), pd.Timestamp("2025-11-30"))
YTD26 = (pd.Timestamp("2026-01-01"), pd.Timestamp("2026-11-30"))
L12 = (pd.Timestamp("2025-12-01"), pd.Timestamp("2026-11-30"))

# Supuestos de negocio (explícitos y editables en el simulador)
ASSUMPTIONS = {
    "analyst_cost_h": 32.0,          # S/ por hora de analista de créditos / facturación
    "manual_review_h": 0.35,         # horas por revisión manual de crédito (incl. seguimiento)
    "reinvoice_admin_h": 0.6,        # horas administrativas por anulación + re-emisión
    "cost_of_capital": 0.12,         # costo de capital anual
    "carrying_cost": 0.22,           # costo anual de mantener inventario
    "collection_effect": 0.35,       # reducción de atraso en facturas gestionadas proactivamente
    "retention_save_rate": 0.25,     # % de clientes en riesgo retenidos con campaña
    "discount_recovery": 0.80,       # % de descuento fuera de política recuperable
}


def T(es: str, en: str) -> dict:
    return {"es": es, "en": en}


def con() -> duckdb.DuckDBPyConnection:
    return duckdb.connect(str(DB), read_only=True)


def _clean(o):
    if isinstance(o, dict):
        return {str(k): _clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_clean(v) for v in o]
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.floating, float)):
        f = float(o)
        if math.isnan(f) or math.isinf(f):
            return None
        return round(f, 4) if abs(f) < 100 else round(f, 1)
    if isinstance(o, (np.bool_,)):
        return bool(o)
    if isinstance(o, (pd.Timestamp,)):
        return o.strftime("%Y-%m-%d")
    if isinstance(o, np.ndarray):
        return _clean(o.tolist())
    return o


def save(name: str, obj) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{name}.json"
    path.write_text(json.dumps(_clean(obj), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  -> {path.relative_to(ROOT)} ({path.stat().st_size / 1024:.0f} KB)")


def ym(s: pd.Series) -> pd.Series:
    return s.dt.strftime("%Y-%m")


def pct_change(a, b):
    return (a - b) / b if b else None


def money(x: float) -> str:
    """Formato compacto en soles para narrativas."""
    a = abs(x)
    if a >= 1e6:
        return f"S/ {x / 1e6:.2f} M"
    if a >= 1e3:
        return f"S/ {x / 1e3:.0f} mil"
    return f"S/ {x:.0f}"


def money_en(x: float) -> str:
    a = abs(x)
    if a >= 1e6:
        return f"PEN {x / 1e6:.2f}M"
    if a >= 1e3:
        return f"PEN {x / 1e3:.0f}K"
    return f"PEN {x:.0f}"


def load_all() -> dict:
    c = con()
    ctx = {}
    ctx["orders"] = c.execute("SELECT * FROM fact_order").df()
    ctx["lines"] = c.execute("""
        SELECT l.order_id, l.sku_id, l.cd_id, l.qty_req, l.qty_del, l.qty_ret, l.ret_reason, l.list_price, l.disc_pct,
               l.net_price, l.unit_cost, l.net_amount, l.cost_amount, l.gross_amount, l.lost_amount,
               l.date_key, l.customer_id, l.seller_id, l.zone_id, l.channel, p.category, p.sku, p.brand
        FROM fact_order_line l JOIN dim_product p USING (sku_id)""").df()
    ctx["invoices"] = c.execute("SELECT * FROM fact_invoice").df()
    ctx["customers"] = c.execute("SELECT * FROM dim_customer").df()
    ctx["customers_truth"] = pd.read_parquet(RAW / "customers.parquet")[["customer_id", "churn_date"]]
    ctx["products"] = c.execute("SELECT * FROM dim_product").df()
    ctx["sellers"] = c.execute("SELECT * FROM dim_seller").df()
    ctx["zones"] = c.execute("SELECT * FROM dim_zone").df()
    ctx["attempts"] = c.execute("SELECT * FROM fact_delivery_attempt").df()
    ctx["routes"] = c.execute("SELECT * FROM v_route_cost").df()
    ctx["dso"] = c.execute("SELECT * FROM v_dso_monthly").df()
    ctx["aging"] = c.execute("SELECT * FROM v_ar_aging").df()
    ctx["dq"] = c.execute("SELECT * FROM dq_results").df()
    ctx["table_counts"] = c.execute("""
        SELECT table_name, estimated_size FROM duckdb_tables() ORDER BY table_name""").df()
    for k in ("orders", "lines", "invoices", "attempts", "routes"):
        df = ctx[k]
        for col in ("date_key", "issue_date", "due_date", "paid_date", "promised_date", "start_date"):
            if col in df.columns:
                df[col] = pd.to_datetime(df[col])
    ctx["customers"]["start_date"] = pd.to_datetime(ctx["customers"]["start_date"])
    o = ctx["orders"]
    o["ym"] = ym(o.date_key)
    ctx["lines"]["ym"] = ym(ctx["lines"].date_key)
    ctx["zone_name"] = dict(zip(ctx["zones"].zone_id, ctx["zones"].zone))
    ctx["seller_name"] = dict(zip(ctx["sellers"].seller_id, ctx["sellers"].seller))
    ctx["months"] = sorted(o.ym.unique())
    c.close()
    return ctx
