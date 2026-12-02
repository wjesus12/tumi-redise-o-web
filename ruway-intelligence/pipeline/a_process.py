"""PROCESOS · Minería de procesos order-to-cash sobre el event log (824k eventos)."""
from __future__ import annotations

import numpy as np
import pandas as pd

from common import CUTOFF, L12, T, con, money, money_en, save

ACT_EN = {
    "Pedido registrado": "Order created", "Validación automática de crédito": "Automatic credit check",
    "Bloqueo por crédito": "Credit hold", "Aprobación manual de crédito": "Manual credit approval",
    "Rechazo de crédito": "Credit rejected", "Picking y packing": "Picking & packing",
    "Emisión de factura electrónica": "E-invoice issued", "Anulación de factura": "Invoice voided",
    "Re-emisión de factura": "Invoice re-issued", "Despacho a ruta": "Dispatched to route",
    "Re-despacho a ruta": "Re-dispatched", "Entrega fallida": "Failed delivery",
    "Reprogramación de entrega": "Delivery rescheduled", "Entrega confirmada": "Delivery confirmed",
    "Cobro registrado": "Payment received",
}
HAPPY = ["Pedido registrado", "Validación automática de crédito", "Picking y packing", "Emisión de factura electrónica",
         "Despacho a ruta", "Entrega confirmada"]
MANUAL = {"Aprobación manual de crédito", "Rechazo de crédito", "Anulación de factura", "Re-emisión de factura",
          "Reprogramación de entrega"}


def run(ctx: dict) -> None:
    c = con()
    ev = c.execute("SELECT case_id, activity, ts, resource FROM fact_event_log ORDER BY case_id, ts").df()
    c.close()
    ev["ts"] = pd.to_datetime(ev.ts)
    ev = ev.sort_values(["case_id", "ts"], kind="stable")
    ev["next_act"] = ev.groupby("case_id").activity.shift(-1)
    ev["next_ts"] = ev.groupby("case_id").ts.shift(-1)
    ev["dur_h"] = (ev.next_ts - ev.ts).dt.total_seconds() / 3600
    n_cases = ev.case_id.nunique()

    # --------------------------------------------------------------- actividades y DFG
    acts = ev.activity.value_counts()
    nodes = [dict(id=a, en=ACT_EN[a], count=int(n), manual=a in MANUAL) for a, n in acts.items()]
    e = ev.dropna(subset=["next_act"])
    dfg = e.groupby(["activity", "next_act"]).agg(count=("dur_h", "size"), median_h=("dur_h", "median"),
                                                 mean_h=("dur_h", "mean"), total_h=("dur_h", "sum")).reset_index()
    dfg = dfg[dfg["count"] >= 50]
    edges = [dict(source=r.activity, target=r.next_act, count=int(r["count"]), median_h=r.median_h, mean_h=r.mean_h,
                  total_h=r.total_h) for _, r in dfg.iterrows()]

    # --------------------------------------------------------------- variantes (hasta la entrega)
    pre = ev[ev.activity != "Cobro registrado"]
    var = pre.groupby("case_id").activity.agg(lambda x: " → ".join(x))
    start = pre.groupby("case_id").ts.min()
    deliv = ev[ev.activity == "Entrega confirmada"].groupby("case_id").ts.max()
    lead = ((deliv - start).dt.total_seconds() / 3600).reindex(var.index)
    vc = var.value_counts()
    variants = []
    for i, (v, n) in enumerate(vc.head(10).items()):
        steps = v.split(" → ")
        variants.append(dict(rank=i + 1, steps=steps, steps_en=[ACT_EN[s] for s in steps], count=int(n), share=n / n_cases,
                             median_lead_h=float(lead[var == v].median()), happy=steps == HAPPY,
                             manual_steps=sum(s in MANUAL for s in steps)))
    happy_share = float((var == " → ".join(HAPPY)).mean())

    # --------------------------------------------------------------- cuellos de botella (horas-pedido de espera)
    # solo esperas que no agregan valor (fuera del camino ideal); el plazo de crédito y el corte nocturno son diseño
    nva = dfg[~dfg.activity.isin(HAPPY) | ~dfg.next_act.isin(HAPPY)]
    nva = nva[nva.next_act != "Cobro registrado"]
    bott = nva.assign(total_days=nva.total_h / 24).sort_values("total_h", ascending=False)
    bottlenecks = [dict(source=r.activity, target=r.next_act, count=int(r["count"]), median_h=r.median_h,
                        total_days=r.total_days) for _, r in bott.head(8).iterrows()]

    # --------------------------------------------------------------- touchless, lead time, retrabajo
    o = ctx["orders"]
    o = o.assign(touchless=(~o.credit_blocked) & (~o.reinvoiced) & (o.delivery_attempts == 1) & (o.status == "Entregado"))
    o["lead_h"] = lead.reindex(o.order_id).values
    tl = o.groupby("ym").touchless.mean()
    lead_m = o.groupby("ym").lead_h.median()
    bins = [0, 12, 18, 24, 30, 36, 42, 48, 60, 72, 96, 1e9]
    labels = ["<12h", "12-18h", "18-24h", "24-30h", "30-36h", "36-42h", "42-48h", "48-60h", "60-72h", "72-96h", "+96h"]
    dist_t = pd.cut(o[o.touchless].lead_h, bins, labels=labels).value_counts(normalize=True).reindex(labels).fillna(0)
    dist_m = pd.cut(o[~o.touchless & (o.status == "Entregado")].lead_h, bins, labels=labels).value_counts(normalize=True).reindex(labels).fillna(0)
    rework = o.groupby("capture_channel").agg(orders=("order_id", "size"), reinvoice=("reinvoiced", "mean"),
                                              touchless=("touchless", "mean"), blocked=("credit_blocked", "mean")).reset_index()

    # --------------------------------------------------------------- carga del equipo de créditos
    appr = ev[ev.activity.isin(["Aprobación manual de crédito", "Rechazo de crédito"])].copy()
    appr["day"] = appr.ts.dt.normalize()
    per_day = appr[appr.day.dt.dayofweek < 6].groupby("day").size()
    blk = o[o.credit_blocked]
    blk_l12 = blk[blk.date_key >= L12[0]]
    late_credit = o[(o.date_key >= L12[0]) & o.credit_blocked & ~o.on_time & (o.status == "Entregado")]
    wait = blk_l12.approval_hours
    by_hour = o[o.credit_blocked].assign(h=pd.to_datetime(o[o.credit_blocked].created_ts).dt.hour).groupby("h").agg(
        n=("order_id", "size"), late=("on_time", lambda x: 1 - x.mean())).reset_index()

    # --------------------------------------------------------------- cobro (entrega -> caja)
    inv = ctx["invoices"]
    paid = inv[inv.paid_date.notna() & (inv.credit_terms > 0)]
    d2c = (paid.paid_date - paid.issue_date).dt.days.groupby(paid.credit_terms).median()

    l12 = o[o.date_key >= L12[0]]
    touch_l12 = l12.touchless.mean()
    manual_events_l12 = int(ev[(ev.ts >= L12[0]) & ev.activity.isin(MANUAL)].shape[0])
    ctx["process"] = dict(blocked_l12=len(blk_l12), late_credit_l12=len(late_credit), orders_l12=len(l12),
                          approvals_per_day=float(per_day.mean()), wait_median=float(wait.median()))
    top_b = bottlenecks[0]
    out = dict(
        n_events=len(ev), n_cases=n_cases, n_variants=int(vc.size), happy_share=happy_share, nodes=nodes, edges=edges,
        variants=variants, bottlenecks=bottlenecks, months=list(tl.index), touchless=tl.tolist(), lead_median=lead_m.tolist(),
        lead_dist=dict(labels=labels, touchless=dist_t.tolist(), manual=dist_m.tolist()),
        rework=rework.to_dict("records"), happy=HAPPY, act_en=ACT_EN, manual=list(MANUAL),
        credit_team=dict(per_day_mean=float(per_day.mean()), per_day_p95=float(per_day.quantile(0.95)),
                         wait_median_h=float(wait.median()), wait_p90_h=float(wait.quantile(0.9)),
                         blocked_l12=len(blk_l12), approved_share=float(1 - blk_l12.credit_rejected.mean()),
                         late_due_to_credit_l12=len(late_credit), by_hour=by_hour.to_dict("records")),
        delivery_to_cash=[dict(terms=int(k), median_days=float(v)) for k, v in d2c.items()],
        touchless_l12=touch_l12, manual_events_l12=manual_events_l12,
        narrative=T(
            f"Solo {happy_share * 100:.0f}% de los {n_cases:,} pedidos sigue el camino ideal. Se observan {vc.size} variantes del proceso. "
            f"El mayor cuello de botella es «{top_b['source']} → {top_b['target']}»: {top_b['count']:,} pedidos esperaron en total "
            f"{top_b['total_days']:,.0f} días-pedido (mediana {top_b['median_h']:.1f} h). El equipo de créditos revisa "
            f"{per_day.mean():.0f} pedidos/día y aprueba el {(1 - blk_l12.credit_rejected.mean()) * 100:.0f}%: es un control que casi "
            f"nunca rechaza, pero retrasa {len(late_credit):,} entregas al año.",
            f"Only {happy_share * 100:.0f}% of {n_cases:,} orders follow the ideal path. {vc.size} process variants were found. "
            f"The biggest bottleneck is «{ACT_EN[top_b['source']]} → {ACT_EN[top_b['target']]}»: {top_b['count']:,} orders waited a "
            f"total of {top_b['total_days']:,.0f} order-days (median {top_b['median_h']:.1f} h). The credit team reviews "
            f"{per_day.mean():.0f} orders/day and approves {(1 - blk_l12.credit_rejected.mean()) * 100:.0f}%: a control that almost "
            f"never rejects but delays {len(late_credit):,} deliveries a year."))
    ctx["process_out"] = out
    save("process", out)
    print(f"  variantes {vc.size} · camino feliz {happy_share:.1%} · touchless L12 {touch_l12:.1%}")
