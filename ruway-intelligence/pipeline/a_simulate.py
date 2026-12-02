"""SIMULAR + AUTOMATIZAR · Palancas calibradas con datos reales del negocio y backlog priorizado de automatización.

El simulador web recalcula en el navegador; aquí se precomputan las curvas que dependen de modelos
o simulaciones pesadas (frontera de inventario, curva de auto-aprobación, curva de ganancia de cobranza).
"""
from __future__ import annotations

import numpy as np
import pandas as pd

import generate as gen
from common import ASSUMPTIONS, CUTOFF, L12, RAW, T, money, money_en, save


# ============================================================================ frontera de inventario
def inventory_frontier(ctx: dict) -> dict:
    demand = np.load(RAW / "demand.npy")
    prods = ctx["products"].sort_values("sku_id").reset_index(drop=True)
    lt = prods.lead_time_days.values
    l = ctx["lines"]
    price = (l.groupby("sku_id").net_amount.sum() / (l.groupby("sku_id").qty_del.sum() - l.groupby("sku_id").qty_ret.sum())
             ).reindex(prods.sku_id).fillna(prods.list_price).values
    cost = prods.unit_cost.values
    S, C, Tn = demand.shape
    # pronóstico simulado: nivel suavizado (28 días centrado) con error multiplicativo semanal
    sm = pd.DataFrame(demand.reshape(S * C, Tn).T).rolling(28, center=True, min_periods=7).mean().T.values.reshape(S, C, Tn)
    rng = np.random.default_rng(11)
    noise = np.repeat(rng.lognormal(0, 0.18, (S, C, Tn // 7 + 1)), 7, axis=2)[:, :, :Tn]
    fc = sm * noise
    wk = lambda a: a[:, :, : (Tn // 7) * 7].reshape(S, C, -1, 7).sum(axis=3)
    fc_wape = float(np.abs(wk(fc) - wk(demand)).sum() / wk(demand).sum())
    l12 = slice(Tn - 365, Tn)

    def metrics(r):
        d, s, st = r["demand"][:, :, l12], r["sold"][:, :, l12], r["stock_end"][:, :, l12]
        lost = ((d - s) * price[:, None, None]).sum()
        inv = (st * cost[:, None, None]).sum(axis=(0, 1)).mean()
        fr = s.sum() / d.sum()
        return dict(lost=float(lost), inventory=float(inv), fill=float(fr))

    zs = [1.04, 1.28, 1.40, 1.65, 2.05, 2.33]
    static, dynamic = [], []
    for z in zs:
        rs = gen.simulate_inventory(demand, lt, policy="static", z=z)
        static.append(dict(z=z, **metrics(rs)))
        rd = gen.simulate_inventory(demand, lt, policy="dynamic", z=z, forecast=fc)
        dynamic.append(dict(z=z, **metrics(rd)))
        print(f"   z={z}: estática {static[-1]['lost']:,.0f}/{static[-1]['inventory']:,.0f} · dinámica {dynamic[-1]['lost']:,.0f}/{dynamic[-1]['inventory']:,.0f}")
    cur = next(p for p in static if p["z"] == 1.40)
    # punto recomendado: dinámica con menor costo total (margen perdido + costo de mantener inventario)
    margin = ctx["mk"].margin_pct.iloc[-12:].mean()
    # punto recomendado: política dinámica con menos ventas perdidas sin aumentar el inventario actual
    feasible = [p for p in dynamic if p["inventory"] <= cur["inventory"]] or dynamic
    rec = min(feasible, key=lambda p: p["lost"])
    return dict(static=static, dynamic=dynamic, current=cur, recommended=rec, forecast_wape_sku=fc_wape,
                margin_pct=margin, carrying=ASSUMPTIONS["carrying_cost"])


# ============================================================================ parámetros de palancas
def levers(ctx: dict, inv_frontier: dict) -> dict:
    o, l, att, routes = ctx["orders"], ctx["lines"], ctx["attempts"], ctx["routes"]
    pay, proc = ctx["payment"], ctx["process"]
    o12 = o[o.date_key >= L12[0]]
    l12 = l[l.date_key >= L12[0]]
    orders_l12 = len(o12)
    margin = float(ctx["mk"].margin_pct.iloc[-12:].mean())
    cpd = float(routes[pd.to_datetime(routes.date_key) >= L12[0]].route_cost.sum() / routes[pd.to_datetime(routes.date_key) >= L12[0]].drops.sum())

    # 1. crédito
    credit = dict(curve=pay["credit_curve"], recommended=pay["credit_rec"]["thr"], blocked_l12=proc["blocked_l12"],
                  late_credit_l12=proc["late_credit_l12"], review_h=ASSUMPTIONS["manual_review_h"],
                  analyst_cost=ASSUMPTIONS["analyst_cost_h"], test_months=5, lgd=0.10)

    # 2. captura de pedidos con IA
    cap = o12.groupby("capture_channel").agg(n=("order_id", "size"), rate=("reinvoiced", "mean"),
                                             amount=("net_amount", "mean")).reset_index()
    stage_delivery = (o12[o12.reinvoiced].reinvoice_stage == "En entrega").mean()
    late_reinv = int((o12.reinvoiced & ~o12.on_time & ~o12.credit_blocked).sum())
    reinv_cost = ASSUMPTIONS["reinvoice_admin_h"] * ASSUMPTIONS["analyst_cost_h"] + stage_delivery * cpd * 1.35 + \
        stage_delivery * float(o12.net_amount.mean()) * 6 / 365 * ASSUMPTIONS["cost_of_capital"]
    capture = dict(channels=cap.to_dict("records"), target_rate=0.015, cost_per_reinvoice=reinv_cost,
                   late_reinvoice_l12=late_reinv, manual_channels=["WhatsApp", "Televenta"])

    # 3. inventario
    inventory = inv_frontier
    stock_late = int((o12.status.eq("Entregado") & ~o12.in_full).sum())

    # 4. cobranza
    inv = ctx["invoices"]
    due12 = inv[(inv.credit_terms > 0) & (inv.due_date >= L12[0]) & (inv.due_date <= CUTOFF)]
    late_days = (due12.paid_date.fillna(CUTOFF) - due12.due_date).dt.days.clip(lower=0)
    amount_days = float((due12.amount * late_days).sum())
    credit_sales = float(inv[(inv.credit_terms > 0) & (inv.issue_date >= L12[0])].amount.sum())
    collections = dict(gains=pay["gains"], amount_days=amount_days, credit_sales=credit_sales,
                       effect=ASSUMPTIONS["collection_effect"], cost_of_capital=ASSUMPTIONS["cost_of_capital"],
                       dso_now=float(ctx["mk"].dso.iloc[-1]))

    # 5. entregas
    a12 = att[att.date_key >= L12[0]]
    fails = a12[a12.result == "Fallida"].groupby("reason").size()
    reducible = {"Cliente cerrado": 0.70, "Sin efectivo / no recibe": 0.50, "Dirección no ubicada": 0.80,
                 "Rechazo por producto": 0.10, "Factura con error": 0.0}
    late_failed = int((o12.delivery_attempts > 1).sum())
    delivery = dict(fails=[dict(reason=k, count=int(v), reducible=reducible.get(k, 0)) for k, v in fails.items()],
                    cost_per_attempt=cpd * 1.35, late_failed_l12=late_failed,
                    reason_en={"Cliente cerrado": "Customer closed", "Sin efectivo / no recibe": "No cash / not receiving",
                               "Dirección no ubicada": "Address not found", "Rechazo por producto": "Product rejected",
                               "Factura con error": "Invoice error"})

    # 6. descuentos fuera de política
    pol = gen.CHANNELS.disc_max
    excess = (l12.disc_pct - l12.channel.map(pol)).clip(lower=0) * l12.gross_amount / (1 - l12.disc_pct)
    by_s = excess.groupby(l12.seller_id).sum().sort_values(ascending=False)
    discounts = dict(excess_l12=float(excess.sum()), by_seller=[dict(seller_id=k, seller=ctx["seller_name"][k], value=float(v))
                                                              for k, v in by_s.head(6).items()],
                     recovery=ASSUMPTIONS["discount_recovery"])

    # 7. retención
    ch = ctx["churn"]["cur"]
    retention = dict(revenue_at_risk=float(ch.at_risk.sum()), save_rate=ASSUMPTIONS["retention_save_rate"], margin=margin,
                     customers=int((ch.p >= 0.10).sum()))

    # 8. precios (traslado de costo en abarrotes)
    ab = l12[l12.category == "Abarrotes"]
    pre = l[(l.category == "Abarrotes") & (l.date_key >= "2025-10-01") & (l.date_key < "2026-04-01")]
    m_pre = 1 - pre.cost_amount.sum() / pre.net_amount.sum()
    post = l[(l.category == "Abarrotes") & (l.date_key >= "2026-04-13")]
    m_post = 1 - post.cost_amount.sum() / post.net_amount.sum()
    pricing = dict(sales_l12=float(ab.net_amount.sum()), margin_pre=m_pre, margin_post=m_post, elasticity=-0.8,
                   gap=float(ab.net_amount.sum() * (m_pre - m_post)))

    return dict(credit=credit, capture=capture, inventory=inventory, collections=collections, delivery=delivery,
                discounts=discounts, retention=retention, pricing=pricing,
                base=dict(orders_l12=orders_l12, otif_l12=float(o12.otif.mean()), margin=margin,
                          sales_l12=float(o12.net_amount.sum()), dso=float(ctx["mk"].dso.iloc[-1]),
                          stock_incomplete_l12=stock_late, cost_per_drop=cpd),
                assumptions=ASSUMPTIONS)


# ============================================================================ impacto con valores por defecto (para backlog)
def default_impacts(L: dict) -> dict:
    out = {}
    c = L["credit"]
    rec = next(p for p in c["curve"] if p["thr"] == c["recommended"])
    hours = c["blocked_l12"] * rec["auto_share"] * c["review_h"]
    risk = rec["bad_amount"] * 12 / c["test_months"] * c["lgd"]
    out["credit"] = dict(value=hours * c["analyst_cost"] - risk, hours=hours, risk=risk, otif_pp=c["late_credit_l12"] * rec["auto_share"] * 0.85 / L["base"]["orders_l12"],
                         extra=T(f"{hours:,.0f} horas/año liberadas; {c['late_credit_l12'] * rec['auto_share']:,.0f} entregas a tiempo adicionales (neto de riesgo de mora)",
                                 f"{hours:,.0f} hours/year freed; {c['late_credit_l12'] * rec['auto_share']:,.0f} additional on-time deliveries (net of delinquency risk)"))
    k = L["capture"]
    avoided = sum(ch["n"] * max(ch["rate"] - k["target_rate"], 0) for ch in k["channels"] if ch["capture_channel"] in k["manual_channels"])
    avoided *= 0.8  # adopción esperada del 80%
    out["capture"] = dict(value=avoided * k["cost_per_reinvoice"], avoided=avoided,
                          otif_pp=k["late_reinvoice_l12"] * 0.8 * 0.85 / L["base"]["orders_l12"],
                          extra=T(f"{avoided:,.0f} re-facturaciones evitadas al año", f"{avoided:,.0f} invoice re-issues avoided per year"))
    inv = L["inventory"]
    cur, rec_i = inv["current"], inv["recommended"]
    lost_rec = cur["lost"] - rec_i["lost"]
    inv_freed = cur["inventory"] - rec_i["inventory"]
    out["inventory"] = dict(value=lost_rec * inv["margin_pct"] + inv_freed * inv["carrying"], lost_recovered=lost_rec,
                            inventory_freed=inv_freed, otif_pp=L["base"]["stock_incomplete_l12"] * (1 - rec_i["lost"] / max(cur["lost"], 1)) / L["base"]["orders_l12"],
                            extra=T(f"{money(lost_rec)} en ventas recuperadas y {money(inv_freed)} de inventario liberado",
                                    f"{money_en(lost_rec)} in recovered sales and {money_en(inv_freed)} of inventory released"))
    col = L["collections"]
    cov = 0.30
    g = np.interp(cov, [p["x"] for p in col["gains"]], [p["y"] for p in col["gains"]])
    saved_ad = col["amount_days"] * g * col["effect"]
    wc = saved_ad / 365
    out["collections"] = dict(value=wc * col["cost_of_capital"], wc=wc, dso_days=saved_ad / col["credit_sales"],
                              extra=T(f"DSO −{saved_ad / col['credit_sales']:.1f} días; {money(wc)} de capital de trabajo liberado",
                                      f"DSO −{saved_ad / col['credit_sales']:.1f} days; {money_en(wc)} working capital released"))
    d = L["delivery"]
    avoided_f = sum(f["count"] * f["reducible"] for f in d["fails"]) * 0.8
    out["delivery"] = dict(value=avoided_f * d["cost_per_attempt"], avoided=avoided_f,
                           otif_pp=d["late_failed_l12"] * 0.8 * 0.6 / L["base"]["orders_l12"],
                           extra=T(f"{avoided_f:,.0f} visitas fallidas evitadas al año", f"{avoided_f:,.0f} failed visits avoided per year"))
    ds = L["discounts"]
    out["discounts"] = dict(value=ds["excess_l12"] * ds["recovery"],
                            extra=T("Margen recuperado por descuentos fuera de política", "Margin recovered from off-policy discounts"))
    r = L["retention"]
    out["retention"] = dict(value=r["revenue_at_risk"] * r["save_rate"] * r["margin"],
                            extra=T(f"{money(r['revenue_at_risk'] * r['save_rate'])} en ventas retenidas", f"{money_en(r['revenue_at_risk'] * r['save_rate'])} in retained sales"))
    p = L["pricing"]
    pt = 0.6
    vol_loss = p["sales_l12"] * (p["margin_pre"] - p["margin_post"]) * pt * abs(p["elasticity"]) * p["margin_post"]
    out["pricing"] = dict(value=p["gap"] * pt - vol_loss,
                          extra=T("Traslado del 60% del alza de costo con elasticidad −0.8", "60% cost pass-through with −0.8 elasticity"))
    return out


def backlog(ctx: dict, L: dict, imp: dict) -> dict:
    alerts = {a["type"]: a for a in ctx.get("alerts", [])}
    mk = ctx["mk"]
    blk26 = mk.loc["2026-01":, "credit_block_rate"].mean()
    appr = ctx["process_out"]["credit_team"]["approved_share"]
    cap = {c["capture_channel"]: c["rate"] for c in L["capture"]["channels"]}
    att = ctx["attempts"]
    a26 = att[att.date_key >= "2026-01-01"]
    ls_pm = (a26[(a26.zone_id == "LS") & (a26.delivery_window == "PM")].result == "Fallida").mean()
    oth = (a26[a26.zone_id != "LS"].result == "Fallida").mean()
    edi_imp = alerts.get("ingest", {}).get("impact", 15000) * 4
    items = [
        dict(id="AUT-01", lever="credit", wave=2, invest=45000, weeks=8, effort="M",
             name=T("Motor de crédito con IA (auto-aprobación)", "AI credit engine (auto-approval)"),
             process=T("Order-to-cash · Créditos", "Order-to-cash · Credit"),
             problem=T(f"El {blk26 * 100:.0f}% de pedidos a crédito se bloquea; el {appr * 100:.0f}% termina aprobado tras horas de espera.",
                       f"{blk26 * 100:.0f}% of credit orders are held; {appr * 100:.0f}% end up approved after hours of waiting."),
             stack=["Python · scikit-learn", "API REST (FastAPI)", "ERP webhook", "Power Automate / n8n"],
             kpi=T("Pedidos bloqueados < 10% · OTIF +", "Held orders < 10% · OTIF +"),
             flow=[T("Pedido excede línea o tiene deuda", "Order exceeds line or has overdue debt"),
                   T("Score de riesgo en < 1 s (modelo AUC 0,94)", "Risk score in < 1 s (AUC 0.94 model)"),
                   T("Score bajo → liberación automática", "Low score → automatic release"),
                   T("Score alto → bandeja del analista con factores explicados", "High score → analyst queue with explained drivers"),
                   T("Auditoría y monitoreo mensual de mora", "Audit log and monthly delinquency monitoring")],
             hitl=T("El analista decide solo los casos de alto riesgo", "The analyst only decides high-risk cases")),
        dict(id="AUT-02", lever="capture", wave=3, invest=60000, weeks=10, effort="M",
             name=T("Agente de captura de pedidos (WhatsApp → ERP)", "Order-capture agent (WhatsApp → ERP)"),
             process=T("Toma de pedidos · Facturación", "Order taking · Invoicing"),
             problem=T(f"Los pedidos por WhatsApp tienen {cap['WhatsApp'] * 100:.1f}% de error de facturación y televenta {cap['Televenta'] * 100:.1f}%, vs {cap['App vendedor'] * 100:.1f}% en la app.",
                       f"WhatsApp orders have a {cap['WhatsApp'] * 100:.1f}% invoicing error rate and phone orders {cap['Televenta'] * 100:.1f}%, vs {cap['App vendedor'] * 100:.1f}% in the app."),
             stack=["LLM (extracción estructurada)", "WhatsApp Business API", "Validación RUC (SUNAT)", "ERP API"],
             kpi=T("Error de facturación < 1,5%", "Invoicing error < 1.5%"),
             flow=[T("Mensaje/audio del cliente", "Customer message/voice note"),
                   T("LLM extrae SKU, cantidades y datos fiscales", "LLM extracts SKUs, quantities and tax data"),
                   T("Validación contra catálogo, precios y RUC", "Validation against catalog, prices and tax ID"),
                   T("Confirmación al cliente por WhatsApp", "Confirmation to customer via WhatsApp"),
                   T("Pedido creado en ERP sin digitación", "Order created in ERP with no typing")],
             hitl=T("Revisión humana solo si la confianza < 90%", "Human review only if confidence < 90%")),
        dict(id="AUT-03", lever="inventory", wave=3, invest=70000, weeks=12, effort="L",
             name=T("Reposición dinámica basada en pronóstico", "Forecast-driven dynamic replenishment"),
             process=T("Planeamiento · Compras", "Planning · Purchasing"),
             problem=T("El punto de reorden es fijo y anual: quiebres en picos y exceso en valles.",
                       "The reorder point is fixed yearly: stockouts at peaks, excess in troughs."),
             stack=["Python (pronóstico global)", "DuckDB / dbt", "Orquestador (Airflow/Prefect)", "Power BI"],
             kpi=T("Fill rate ≥ 99,5% con menos inventario", "Fill rate ≥ 99.5% with less inventory"),
             flow=[T("Cierre semanal de ventas", "Weekly sales close"),
                   T("Pronóstico 13 semanas por SKU × CD", "13-week forecast per SKU × DC"),
                   T("Recalcula stock de seguridad y punto de reorden", "Recomputes safety stock and reorder point"),
                   T("Propuesta de orden de compra", "Purchase-order proposal"),
                   T("Comprador aprueba y se envía al proveedor", "Buyer approves and it is sent to the supplier")],
             hitl=T("El comprador aprueba las órdenes sugeridas", "The buyer approves suggested orders")),
        dict(id="AUT-04", lever="collections", wave=1, invest=35000, weeks=6, effort="S",
             name=T("Cobranza predictiva + recordatorios automáticos", "Predictive collections + automated reminders"),
             process=T("Cobranza · Tesorería", "Collections · Treasury"),
             problem=T("La cobranza se gestiona por antigüedad, no por riesgo; DSO al alza en Lima Norte.",
                       "Collections are worked by age, not risk; DSO rising in Lima Norte."),
             stack=["Modelo de riesgo de pago", "WhatsApp Business API", "CRM / bandeja de tareas"],
             kpi=T("DSO −2 días · vencido > 30 días −25%", "DSO −2 days · 30+ days overdue −25%"),
             flow=[T("Factura emitida → score de atraso", "Invoice issued → lateness score"),
                   T("Riesgo bajo: recordatorio automático 3 días antes", "Low risk: automated reminder 3 days before"),
                   T("Riesgo alto: tarea al gestor + visita del vendedor", "High risk: task to collector + rep visit"),
                   T("Promesa de pago registrada", "Payment promise recorded"),
                   T("Conciliación automática del abono", "Automatic payment reconciliation")],
             hitl=T("El gestor negocia los casos de alto riesgo", "The collector negotiates high-risk cases")),
        dict(id="AUT-05", lever="delivery", wave=1, invest=25000, weeks=5, effort="S",
             name=T("Confirmación de entrega y ventanas dinámicas", "Delivery confirmation and dynamic windows"),
             process=T("Distribución · Última milla", "Distribution · Last mile"),
             problem=T(f"Lima Sur falla {ls_pm * 100:.1f}% de las visitas de la tarde vs {oth * 100:.1f}% en otras zonas; 'cliente cerrado' es el motivo principal.",
                       f"Lima Sur fails {ls_pm * 100:.1f}% of afternoon visits vs {oth * 100:.1f}% in other zones; 'customer closed' is the main reason."),
             stack=["WhatsApp Business API", "Ruteador (OR-Tools)", "App de conductor"],
             kpi=T("Entregas fallidas < 3%", "Failed deliveries < 3%"),
             flow=[T("Ruta del día siguiente generada", "Next-day route generated"),
                   T("Mensaje de confirmación con ventana", "Confirmation message with window"),
                   T("Sin respuesta / cerrado → re-secuencia la ruta", "No answer / closed → re-sequence route"),
                   T("Conductor recibe ruta optimizada", "Driver receives optimized route"),
                   T("Prueba de entrega digital", "Digital proof of delivery")],
             hitl=T("Torre de control resuelve excepciones", "Control tower resolves exceptions")),
        dict(id="AUT-06", lever="discounts", wave=1, invest=12000, weeks=3, effort="S",
             name=T("Guardrail de descuentos en la app de ventas", "Discount guardrail in the sales app"),
             process=T("Ventas · Pricing", "Sales · Pricing"),
             problem=T("Un vendedor concentra la mayor parte del descuento fuera de política desde marzo.",
                       "One sales rep concentrates most off-policy discounting since March."),
             stack=["Regla en app de ventas", "Flujo de aprobación (Power Automate)", "Alerta en tablero"],
             kpi=T("Descuento fuera de política = 0", "Off-policy discount = 0"),
             flow=[T("Vendedor ingresa descuento", "Rep enters discount"),
                   T("¿Supera la política del canal?", "Above channel policy?"),
                   T("Sí → aprobación del jefe con justificación", "Yes → manager approval with justification"),
                   T("Registro y tablero de excepciones", "Exception log and dashboard")],
             hitl=T("El jefe de ventas aprueba excepciones", "The sales manager approves exceptions")),
        dict(id="AUT-07", lever="retention", wave=2, invest=20000, weeks=5, effort="S",
             name=T("Alerta temprana de abandono de clientes", "Early customer-churn alert"),
             process=T("Ventas · Gestión de clientes", "Sales · Account management"),
             problem=T("Los clientes se apagan durante ~80 días antes de irse y nadie lo nota.",
                       "Customers fade for ~80 days before leaving and nobody notices."),
             stack=["Modelo de churn (AUC 0,81)", "CRM", "Campañas WhatsApp"],
             kpi=T("Retención del 25% de clientes en riesgo", "Retain 25% of at-risk customers"),
             flow=[T("Score semanal de abandono", "Weekly churn score"),
                   T("Causa probable (quiebre, falla, crédito)", "Likely cause (stockout, failure, credit)"),
                   T("Tarea al vendedor con guion sugerido", "Task to rep with suggested script"),
                   T("Seguimiento de recuperación", "Recovery follow-up")],
             hitl=T("El vendedor visita y registra el resultado", "The rep visits and logs the outcome")),
        dict(id="AUT-08", lever="pricing", wave=2, invest=30000, weeks=6, effort="M",
             name=T("Monitor de margen y propuesta de precios", "Margin monitor and price proposals"),
             process=T("Comercial · Pricing", "Commercial · Pricing"),
             problem=T("El alza de costo de abarrotes de abril no se trasladó a precio.", "April's grocery cost increase was not passed to price."),
             stack=["Detección de cambios estructurales", "Elasticidad por SKU", "Power BI"],
             kpi=T("Margen de abarrotes al nivel previo", "Grocery margin back to prior level"),
             flow=[T("Nueva lista de costos del proveedor", "New supplier cost list"),
                   T("Simula impacto en margen por SKU", "Simulates margin impact per SKU"),
                   T("Propone precio con elasticidad", "Proposes price using elasticity"),
                   T("Comité comercial aprueba", "Commercial committee approves")],
             hitl=T("Comité comercial decide el precio final", "Commercial committee sets the final price")),
        dict(id="AUT-09", lever=None, wave=1, invest=8000, weeks=2, effort="S",
             name=T("Observabilidad de integraciones (EDI)", "Integration observability (EDI)"),
             process=T("TI · Integraciones", "IT · Integrations"),
             problem=T("Una caída EDI de 1 día pasó desapercibida hasta el día siguiente.", "A one-day EDI outage went unnoticed until the next day."),
             stack=["Heartbeat + alertas", "Teams/Slack", "Runbook"],
             kpi=T("Detección < 30 min", "Detection < 30 min"),
             flow=[T("Conector EDI emite latido", "EDI connector heartbeat"),
                   T("30 min sin mensajes → alerta", "30 min without messages → alert"),
                   T("Runbook de reintento", "Retry runbook")],
             hitl=T("TI ejecuta el runbook", "IT runs the runbook")),
    ]
    for it in items:
        if it["lever"]:
            it["impact"] = imp[it["lever"]]["value"]
            it["impact_note"] = imp[it["lever"]]["extra"]
        else:
            it["impact"] = edi_imp
            it["impact_note"] = T("Penalidades SLA evitadas (estimado)", "SLA penalties avoided (estimate)")
        it["payback_months"] = it["invest"] / max(it["impact"] / 12, 1)
        it["roi"] = (it["impact"] - it["invest"]) / it["invest"]
        it["score"] = it["impact"] / {"S": 1, "M": 2, "L": 3}[it["effort"]]
    items.sort(key=lambda x: -x["score"])
    for i, it in enumerate(items):
        it["priority"] = i + 1
    total = sum(it["impact"] for it in items)
    invest = sum(it["invest"] for it in items)
    return dict(items=items, total_impact=total, total_invest=invest, payback_months=invest / (total / 12),
                waves=[dict(wave=1, label=T("Ola 1 · 0–30 días: quick wins", "Wave 1 · 0–30 days: quick wins")),
                       dict(wave=2, label=T("Ola 2 · 30–75 días: decisiones con IA", "Wave 2 · 30–75 days: AI decisions")),
                       dict(wave=3, label=T("Ola 3 · 75–150 días: transformación", "Wave 3 · 75–150 days: transformation"))])


def run(ctx: dict) -> None:
    print("  simulando políticas de inventario…")
    fr = inventory_frontier(ctx)
    L = levers(ctx, fr)
    imp = default_impacts(L)
    bl = backlog(ctx, L, imp)
    ctx["backlog"] = bl
    ctx["impacts"] = imp
    save("simulate", dict(levers=L, defaults=imp))
    save("automate", bl)
    print(f"  oportunidad total {money(bl['total_impact'])} · inversión {money(bl['total_invest'])} · payback {bl['payback_months']:.1f} meses")
    for it in bl["items"]:
        print(f"   {it['priority']}. {it['id']} {it['name']['es'][:50]:<50} {money(it['impact'])}  payback {it['payback_months']:.1f}m")
