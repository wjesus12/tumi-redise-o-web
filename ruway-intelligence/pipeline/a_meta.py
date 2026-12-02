"""METODOLOGÍA · Catálogo de datos, calidad, fichas de modelos y supuestos (transparencia para el lector técnico)."""
from __future__ import annotations

import pandas as pd

from common import ASSUMPTIONS, T, con, save

TABLE_DESC = {
    "dim_date": T("Calendario (día, semana ISO, mes)", "Calendar (day, ISO week, month)"),
    "dim_zone": T("10 zonas comerciales y su CD", "10 sales zones and their DC"),
    "dim_cd": T("3 centros de distribución", "3 distribution centers"),
    "dim_seller": T("36 vendedores", "36 sales reps"),
    "dim_product": T("Catálogo de SKUs (6 categorías)", "SKU catalog (6 categories)"),
    "dim_customer": T("Clientes, canal, plazo y línea de crédito", "Customers, channel, terms and credit line"),
    "fact_order": T("Cabecera de pedido con hitos de servicio", "Order header with service milestones"),
    "fact_order_line": T("Líneas: pedido, entregado, devuelto, precio, costo", "Lines: requested, delivered, returned, price, cost"),
    "fact_invoice": T("Facturas, vencimientos y cobros", "Invoices, due dates and payments"),
    "fact_inventory_daily": T("Stock y demanda diaria por SKU × CD", "Daily stock and demand per SKU × DC"),
    "fact_delivery_attempt": T("Intentos de entrega y motivo de falla", "Delivery attempts and failure reason"),
    "fact_event_log": T("Event log order-to-cash (process mining)", "Order-to-cash event log (process mining)"),
}


def run(ctx: dict, elapsed: float) -> None:
    c = con()
    tables = []
    for name, desc in TABLE_DESC.items():
        n = c.execute(f"SELECT COUNT(*) FROM {name}").fetchone()[0]
        cols = c.execute(f"SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '{name}'").fetchall()
        tables.append(dict(name=name, desc=desc, rows=int(n), kind="dim" if name.startswith("dim") else "fact",
                           columns=[dict(name=a, type=b) for a, b in cols]))
    views = [r[0] for r in c.execute("SELECT view_name FROM duckdb_views() WHERE NOT internal ORDER BY 1").fetchall()]
    c.close()
    dq = ctx["dq"]
    pred = ctx.get("predict", {})
    models = []
    if pred:
        f = pred["forecast"]
        champ = next(m for m in f["metrics"] if m["champion"])
        naive = next(m for m in f["metrics"] if m["model"] == "naive")
        models.append(dict(name=T("Pronóstico de demanda", "Demand forecast"), algo=champ["name"],
                           target=T("Demanda semanal S/ por categoría × CD (18 series)", "Weekly PEN demand per category × DC (18 series)"),
                           validation=T("Backtest 13 semanas (sep–nov 2026)", "13-week backtest (Sep–Nov 2026)"),
                           metric=f"WAPE {champ['wape'] * 100:.1f}% (baseline {naive['wape'] * 100:.1f}%)"))
        p = pred["payment"]
        models.append(dict(name=T("Riesgo de pago", "Payment risk"), algo=T("Gradient boosting (HistGBM)", "Gradient boosting (HistGBM)"),
                           target=T("Factura pagada con +15 días de atraso", "Invoice paid 15+ days late"),
                           validation=T(f"Temporal: entrena hasta jun-26, prueba jul–nov ({p['n_test']:,} facturas)",
                                        f"Temporal: train to Jun-26, test Jul–Nov ({p['n_test']:,} invoices)"),
                           metric=f"AUC {p['auc']:.3f} · lift@10% {p['lift10']:.1f}x"))
        ch = pred["churn"]
        models.append(dict(name=T("Abandono de clientes", "Customer churn"), algo=T("Gradient boosting (HistGBM)", "Gradient boosting (HistGBM)"),
                           target=T("Sin compras entre el día 30 y 120 posteriores", "No purchases between day 30 and 120 after"),
                           validation=T(f"6 cortes de entrenamiento, prueba en jul-26 ({ch['n_test']} clientes)",
                                        f"6 training snapshots, test at Jul-26 ({ch['n_test']} customers)"),
                           metric=f"AUC {ch['auc']:.3f} · recall@20% {ch['recall_top20'] * 100:.0f}%"))
    models.append(dict(name=T("Detección de anomalías", "Anomaly detection"),
                       algo=T("z robusto (mediana/MAD) + pares + Poisson + punto de cambio", "Robust z (median/MAD) + peers + Poisson + change point"),
                       target=T("376 series operativas", "376 operational series"),
                       validation=T("Recupera los 9 problemas sembrados en el simulador", "Recovers all 9 problems seeded in the simulator"),
                       metric=T("9/9 detectados", "9/9 detected")))
    models.append(dict(name=T("Minería de procesos", "Process mining"), algo=T("Grafo directo de seguimiento + variantes", "Directly-follows graph + variants"),
                       target=T("Event log order-to-cash", "Order-to-cash event log"), validation=T("Conformidad vs camino ideal", "Conformance vs happy path"),
                       metric=T(f"{ctx['process_out']['n_variants']} variantes", f"{ctx['process_out']['n_variants']} variants") if "process_out" in ctx else ""))
    save("meta", dict(
        tables=tables, views=views,
        dq=[dict(dimension=r.dimension, check=r.check_name, failures=int(r.failures), total=int(r.total)) for r in dq.itertuples()],
        models=models, assumptions=ASSUMPTIONS, runtime_s=elapsed,
        pipeline=[
            dict(step="1", name=T("Generación", "Generation"), tech="Python · NumPy", desc=T("Simulador causal de la operación (23 meses)", "Causal operations simulator (23 months)")),
            dict(step="2", name=T("Data warehouse", "Data warehouse"), tech="DuckDB · SQL", desc=T("Modelo estrella, vistas KPI, 13 controles de calidad", "Star schema, KPI views, 13 data-quality checks")),
            dict(step="3", name=T("Analítica e IA", "Analytics & AI"), tech="pandas · scikit-learn · SciPy", desc=T("Anomalías, puentes, pronóstico, riesgo, churn, process mining", "Anomalies, bridges, forecast, risk, churn, process mining")),
            dict(step="4", name=T("Simulación", "Simulation"), tech="Python", desc=T("Frontera de inventario y palancas calibradas", "Inventory frontier and calibrated levers")),
            dict(step="5", name=T("Producto", "Product"), tech="HTML · JS · ECharts", desc=T("Aplicación web estática bilingüe", "Bilingual static web app")),
        ]))
