"""PREDECIR · Pronóstico de demanda, riesgo de pago, auto-aprobación de crédito, churn y flujo de cobranza."""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import Ridge
from sklearn.metrics import average_precision_score, roc_auc_score

from common import ASSUMPTIONS, CUTOFF, L12, RAW, T, money, money_en, save

RNG = np.random.default_rng(7)
HOLIDAYS = pd.to_datetime([
    "2025-01-01", "2025-04-17", "2025-04-18", "2025-05-01", "2025-06-07", "2025-06-29", "2025-07-23", "2025-07-28",
    "2025-07-29", "2025-08-06", "2025-08-30", "2025-10-08", "2025-11-01", "2025-12-08", "2025-12-09", "2025-12-25",
    "2026-01-01", "2026-04-02", "2026-04-03", "2026-05-01", "2026-06-07", "2026-06-29", "2026-07-23", "2026-07-28",
    "2026-07-29", "2026-08-06", "2026-08-30", "2026-10-08", "2026-11-01", "2026-12-08", "2026-12-25", "2027-01-01"])


# ============================================================================ pronóstico de demanda
def week_features(weeks: pd.DatetimeIndex) -> pd.DataFrame:
    woy = weeks.isocalendar().week.values.astype(float)
    f = pd.DataFrame(index=weeks)
    f["t"] = (weeks - pd.Timestamp("2025-01-06")).days / 7.0
    f["woy"] = woy
    f["month"] = weeks.month
    for k in (1, 2, 3):
        f[f"s{k}"] = np.sin(2 * np.pi * k * woy / 52.18)
        f[f"c{k}"] = np.cos(2 * np.pi * k * woy / 52.18)
    f["hol"] = [((HOLIDAYS >= w) & (HOLIDAYS < w + pd.Timedelta(days=6))).sum() for w in weeks]
    f["dec"] = ((weeks.month == 12) & (weeks.day >= 8)).astype(float)
    return f


def forecast(ctx: dict) -> dict:
    l = ctx["lines"]
    l = l.assign(week=l.date_key.dt.to_period("W-SUN").dt.start_time, dv=l.qty_req * l.net_price)
    l = l[(l.week >= "2025-01-06") & (l.week <= "2026-11-23")]
    y = l.groupby(["category", "cd_id", "week"]).dv.sum().unstack(["category", "cd_id"]).fillna(0)
    weeks = y.index
    split = pd.Timestamp("2026-08-31")
    tr, te = weeks[weeks < split], weeks[weeks >= split]
    F = week_features(weeks)

    def fit_harmonic(train_w, pred_w):
        out = {}
        cols = ["t", "s1", "c1", "s2", "c2", "s3", "c3", "hol", "dec"]
        for key in y.columns:
            m = Ridge(alpha=1.0).fit(F.loc[train_w, cols], np.log1p(y.loc[train_w, key]))
            Fp = week_features(pred_w)[cols]
            out[key] = np.expm1(m.predict(Fp))
        return pd.DataFrame(out, index=pred_w)

    def fit_gbm(train_w, pred_w):
        rows, targets = [], []
        keys = list(y.columns)
        scale = y.loc[train_w].mean()
        for i, key in enumerate(keys):
            f = F.loc[train_w].copy()
            f["series"] = i
            f["cat"] = sorted(set(k[0] for k in keys)).index(key[0])
            f["cd"] = ["CD-LUR", "CD-AQP", "CD-TRU"].index(key[1])
            rows.append(f); targets.append(y.loc[train_w, key] / scale[key])
        X = pd.concat(rows); Y = pd.concat(targets)
        m = HistGradientBoostingRegressor(max_iter=400, learning_rate=0.04, max_leaf_nodes=15, min_samples_leaf=8,
                                          l2_regularization=1.0, categorical_features=[X.columns.get_loc(c) for c in ("series", "cat", "cd")],
                                          random_state=1)
        m.fit(X, Y)
        Fp = week_features(pred_w)
        out = {}
        for i, key in enumerate(keys):
            f = Fp.copy(); f["series"] = i
            f["cat"] = sorted(set(k[0] for k in keys)).index(key[0]); f["cd"] = ["CD-LUR", "CD-AQP", "CD-TRU"].index(key[1])
            out[key] = m.predict(f) * scale[key]
        return pd.DataFrame(out, index=pred_w)

    def naive(train_w, pred_w):
        last = y.loc[train_w].iloc[-4:].mean()
        return pd.DataFrame({k: np.full(len(pred_w), last[k]) for k in y.columns}, index=pred_w)

    def snaive(train_w, pred_w):
        out = {}
        for k in y.columns:
            vals = []
            for w in pred_w:
                lw = w - pd.Timedelta(weeks=52)
                growth = y.loc[train_w, k].iloc[-13:].sum() / y.loc[train_w[-13] - pd.Timedelta(weeks=52):train_w[-1] - pd.Timedelta(weeks=52), k].sum()
                vals.append(y.loc[lw, k] * growth if lw in y.index else np.nan)
            out[k] = vals
        return pd.DataFrame(out, index=pred_w)

    preds = {"naive": naive(tr, te), "snaive": snaive(tr, te), "harmonic": fit_harmonic(tr, te), "gbm": fit_gbm(tr, te)}
    preds["ensemble"] = (preds["harmonic"] + preds["gbm"]) / 2
    actual = y.loc[te]

    def wape(p, a):
        return float((p - a).abs().sum().sum() / a.sum().sum())

    metrics = {k: wape(v, actual) for k, v in preds.items()}
    cats = sorted(set(k[0] for k in y.columns))
    by_cat = {k: {c: wape(v[[col for col in v.columns if col[0] == c]].sum(axis=1).to_frame(),
                          actual[[col for col in actual.columns if col[0] == c]].sum(axis=1).to_frame()) for c in cats}
              for k, v in preds.items()}
    champion = min(["harmonic", "gbm", "ensemble"], key=lambda k: metrics[k])
    ratio = np.log((actual + 1) / (preds[champion] + 1)).values.ravel()
    q10, q90 = np.quantile(ratio, [0.1, 0.9])

    # reentrenar con todo y proyectar 13 semanas
    fut = pd.date_range("2026-11-30", periods=13, freq="7D")
    fh, fg = fit_harmonic(weeks, fut), fit_gbm(weeks, fut)
    final = {"harmonic": fh, "gbm": fg, "ensemble": (fh + fg) / 2}[champion]
    h = np.arange(1, 14)[:, None]
    widen = np.sqrt(1 + h / 13)
    series = {}

    def pack(hist, fc, key):
        series[key] = dict(hist=hist.tolist(), fc=fc.tolist(), lo=(fc * np.exp(q10 * widen.ravel())).tolist(),
                           hi=(fc * np.exp(q90 * widen.ravel())).tolist(),
                           backtest=preds[champion][[c for c in preds[champion].columns if match(c, key)]].sum(axis=1).tolist())

    def match(col, key):
        cat, cd = key.split("|")
        return (cat == "ALL" or col[0] == cat) and (cd == "ALL" or col[1] == cd)

    for cat in cats + ["ALL"]:
        for cd in ["ALL", "CD-LUR", "CD-AQP", "CD-TRU"]:
            key = f"{cat}|{cd}"
            cols = [c for c in y.columns if match(c, key)]
            pack(y[cols].sum(axis=1).values, final[cols].sum(axis=1).values, key)
    total_fc = final.sum().sum()
    same_ly = y.loc["2025-12-01":"2026-02-23"].sum().sum()
    bev = final[[c for c in final.columns if c[0] == "Bebidas"]].sum().sum()
    bev_ly = y.loc["2025-12-01":"2026-02-23", [c for c in y.columns if c[0] == "Bebidas"]].sum().sum()
    names = {"naive": T("Promedio 4 semanas", "4-week average"), "snaive": T("Estacional ingenuo + tendencia", "Seasonal naive + trend"),
             "harmonic": T("Regresión armónica (Fourier + tendencia)", "Harmonic regression (Fourier + trend)"),
             "gbm": T("Gradient boosting global (18 series)", "Global gradient boosting (18 series)"),
             "ensemble": T("Ensamble armónico + boosting", "Harmonic + boosting ensemble")}
    ctx["forecast_wape"] = metrics[champion]
    ctx["forecast_final"] = final
    return dict(
        weeks=[w.strftime("%Y-%m-%d") for w in weeks], future=[w.strftime("%Y-%m-%d") for w in fut],
        backtest_weeks=[w.strftime("%Y-%m-%d") for w in te],
        metrics=[dict(model=k, name=names[k], wape=v, champion=(k == champion)) for k, v in metrics.items()],
        by_category={k: v for k, v in by_cat.items()}, champion=champion, series=series, categories=cats,
        narrative=T(
            f"El modelo campeón ({names[champion]['es'].lower()}) tiene un error WAPE de {metrics[champion] * 100:.1f}% en el backtest "
            f"de 13 semanas vs {metrics['naive'] * 100:.1f}% del método actual (promedio de 4 semanas). Para dic-feb proyecta "
            f"{money(total_fc)} de demanda ({(total_fc / same_ly - 1) * 100:+.1f}% vs el verano pasado); Bebidas "
            f"{(bev / bev_ly - 1) * 100:+.1f}%. Con la política de reorden actual, el pico de enero volverá a generar quiebres.",
            f"The champion model ({names[champion]['en'].lower()}) has a {metrics[champion] * 100:.1f}% WAPE in the 13-week backtest "
            f"vs {metrics['naive'] * 100:.1f}% for the current method (4-week average). For Dec–Feb it projects "
            f"{money_en(total_fc)} in demand ({(total_fc / same_ly - 1) * 100:+.1f}% vs last summer); Beverages "
            f"{(bev / bev_ly - 1) * 100:+.1f}%. Under the current reorder policy, the January peak will cause stockouts again."))


# ============================================================================ riesgo de pago
def payment_features(ctx: dict) -> pd.DataFrame:
    inv = ctx["invoices"]
    cust = ctx["customers"].set_index("customer_id")
    orders = ctx["orders"].set_index("order_id")
    inv = inv[inv.credit_terms > 0].copy()
    inv["days_late"] = (inv.paid_date - inv.due_date).dt.days
    inv = inv.sort_values("issue_date").reset_index(drop=True)
    pe = inv[inv.paid_date.notna()][["customer_id", "paid_date", "days_late"]].sort_values("paid_date").copy()
    g = pe.groupby("customer_id")
    pe["past_n"] = g.cumcount() + 1
    pe["past_mean_late"] = g.days_late.cumsum() / pe.past_n
    pe["l15"] = (pe.days_late > 15).astype(int)
    pe["past_l15_rate"] = g.l15.cumsum() / pe.past_n
    pe["past_ewm_late"] = g.days_late.transform(lambda x: x.ewm(halflife=4).mean())
    pe["past_max_late"] = g.days_late.cummax()
    X = pd.merge_asof(inv, pe.drop(columns=["days_late", "l15"]), left_on="issue_date", right_on="paid_date",
                      by="customer_id", allow_exact_matches=False, suffixes=("", "_pe"))
    dd = inv[["customer_id", "due_date"]].sort_values("due_date").copy()
    dd["n_due_before"] = dd.groupby("customer_id").cumcount() + 1
    X = pd.merge_asof(X.sort_values("issue_date"), dd.rename(columns={"due_date": "dd"}), left_on="issue_date", right_on="dd",
                      by="customer_id", allow_exact_matches=False)
    X["past_n"] = X.past_n.fillna(0)
    X["overdue_open_est"] = (X.n_due_before.fillna(0) - X.past_n).clip(lower=0)
    X["log_amount"] = np.log1p(X.amount)
    X["amount_to_limit"] = X.amount / cust.credit_limit.reindex(X.customer_id).replace(0, np.nan).values
    X["tenure_days"] = (X.issue_date - cust.start_date.reindex(X.customer_id).values).dt.days
    X["channel"] = cust.channel.reindex(X.customer_id).values
    X["zone_id"] = cust.zone_id.reindex(X.customer_id).values
    X["reinvoiced"] = orders.reinvoiced.reindex(X.order_id).astype(float).values
    X["blocked"] = orders.credit_blocked.reindex(X.order_id).astype(float).values
    X["month"] = X.issue_date.dt.month
    X["late15"] = ((X.days_late > 15) | (X.paid_date.isna() & ((CUTOFF - X.due_date).dt.days > 15))).astype(int)
    X["late30"] = ((X.days_late > 30) | (X.paid_date.isna() & ((CUTOFF - X.due_date).dt.days > 30))).astype(int)
    X["eligible"] = X.due_date + pd.Timedelta(days=15) <= CUTOFF
    return X


PAY_FEATS = ["credit_terms", "log_amount", "amount_to_limit", "past_n", "past_mean_late", "past_l15_rate", "past_ewm_late",
             "past_max_late", "overdue_open_est", "tenure_days", "reinvoiced", "blocked", "month", "ch", "zn"]
FEAT_NAMES = {
    "credit_terms": T("Plazo de crédito", "Credit terms"), "log_amount": T("Monto de la factura", "Invoice amount"),
    "amount_to_limit": T("Monto / línea de crédito", "Amount / credit line"), "past_n": T("Historial de pagos", "Payment history length"),
    "past_mean_late": T("Atraso promedio histórico", "Historical average days late"),
    "past_l15_rate": T("% facturas pagadas con +15 días", "% invoices paid 15+ days late"),
    "past_ewm_late": T("Tendencia reciente de atraso", "Recent lateness trend"), "past_max_late": T("Peor atraso histórico", "Worst historical delay"),
    "overdue_open_est": T("Facturas vencidas abiertas", "Open overdue invoices"), "tenure_days": T("Antigüedad del cliente", "Customer tenure"),
    "reinvoiced": T("Factura re-emitida", "Re-issued invoice"), "blocked": T("Pedido bloqueado por crédito", "Order on credit hold"),
    "month": T("Mes de emisión", "Issue month"), "ch": T("Canal", "Channel"), "zn": T("Zona", "Zone"),
}


def payment_model(ctx: dict) -> dict:
    X = payment_features(ctx)
    X["ch"] = X.channel.astype("category").cat.codes
    X["zn"] = X.zone_id.astype("category").cat.codes
    train = X[X.eligible & (X.issue_date < "2026-07-01")]
    test = X[X.eligible & (X.issue_date >= "2026-07-01")]
    m = HistGradientBoostingClassifier(max_iter=200, learning_rate=0.05, max_leaf_nodes=15, min_samples_leaf=80,
                                       l2_regularization=1.0, categorical_features=[PAY_FEATS.index("ch"), PAY_FEATS.index("zn")],
                                       random_state=3)
    m.fit(train[PAY_FEATS], train.late15)
    p = m.predict_proba(test[PAY_FEATS])[:, 1]
    auc = roc_auc_score(test.late15, p)
    ap = average_precision_score(test.late15, p)
    base_auc = roc_auc_score(test.late15, test.past_ewm_late.fillna(test.past_ewm_late.mean()))
    rule_auc = roc_auc_score(test.late15, test.blocked.fillna(0))
    order = np.argsort(-p)
    yv = test.late15.values[order]
    top10 = yv[: len(yv) // 10].mean()
    lift10 = top10 / test.late15.mean()
    # curva de ganancia sobre monto-días de atraso
    amtdays = (test.amount * test.days_late.fillna((CUTOFF - test.due_date).dt.days).clip(lower=0)).values[order]
    cum = np.cumsum(amtdays) / amtdays.sum()
    xs = np.linspace(0, 1, 21)
    gains = [dict(x=float(x), y=float(cum[max(0, int(x * len(cum)) - 1)]) if x > 0 else 0.0) for x in xs]
    # calibración
    bins = pd.qcut(p, 10, labels=False, duplicates="drop")
    calib = [dict(pred=float(p[bins == b].mean()), obs=float(test.late15.values[bins == b].mean())) for b in np.unique(bins)]
    sample = test.sample(min(6000, len(test)), random_state=1)
    pi = permutation_importance(m, sample[PAY_FEATS], sample.late15, scoring="roc_auc", n_repeats=3, random_state=1)
    imp = sorted([dict(feature=f, name=FEAT_NAMES[f], importance=float(v)) for f, v in zip(PAY_FEATS, pi.importances_mean)],
                 key=lambda d: -d["importance"])[:8]
    # ------------------------------------------------ cartera abierta priorizada
    open_ = X[X.paid_date.isna()].copy()
    open_["p"] = m.predict_proba(open_[PAY_FEATS])[:, 1]
    open_["days_overdue"] = (CUTOFF - open_.due_date).dt.days
    open_["expected_late_amount"] = open_.amount * open_.p
    cust = ctx["customers"].set_index("customer_id")
    byc = open_.groupby("customer_id").agg(amount=("amount", "sum"), invoices=("amount", "size"), p=("p", "max"),
                                           expected=("expected_late_amount", "sum"), due=("due_date", "min"),
                                           days_overdue=("days_overdue", "max"), zone_id=("zone_id", "first"), channel=("channel", "first"))
    top = byc.sort_values("expected", ascending=False).head(30)
    worklist = []
    for cid, r in top.iterrows():
        act = (T("Visita del vendedor + llamada de cobranza", "Sales rep visit + collections call") if r.p >= 0.6 else
               T("Recordatorio WhatsApp automatizado + llamada", "Automated WhatsApp reminder + call") if r.p >= 0.3 else
               T("Recordatorio WhatsApp automatizado", "Automated WhatsApp reminder"))
        worklist.append(dict(customer=cust.at[cid, "customer"], zone=r.zone_id, channel=r.channel, invoices=int(r.invoices),
                             amount=r.amount, due=r.due, days_overdue=int(r.days_overdue), p=float(r.p), expected=float(r.expected), action=act))
    # ------------------------------------------------ auto-aprobación de crédito
    test = test.assign(p=p)
    blk = test[test.blocked == 1]
    nonblk = test[test.blocked == 0]
    thr_grid = np.round(np.r_[np.arange(0.01, 0.10, 0.01), np.arange(0.10, 0.96, 0.05)], 2)
    curve = []
    for t in thr_grid:
        auto = blk[blk.p < t]
        curve.append(dict(thr=float(t), auto_share=len(auto) / len(blk),
                          bad_rate=float(auto.late30.mean()) if len(auto) else 0.0,
                          bad_amount=float((auto.amount * auto.late30).sum())))
    ref_bad = float(test.late30.mean())
    ok = [c for c in curve if c["bad_rate"] <= ref_bad * 0.5]
    rec = max(ok, key=lambda c: c["auto_share"]) if ok else curve[0]
    ctx["payment"] = dict(auc=auc, ap=ap, gains=gains, credit_curve=curve, credit_rec=rec, ref_bad=ref_bad,
                          test=test, open=open_)
    return dict(
        auc=auc, ap=ap, base_auc=base_auc, rule_auc=rule_auc, base_rate=float(test.late15.mean()), lift10=lift10, precision10=float(top10),
        n_train=len(train), n_test=len(test), gains=gains, calibration=calib, importance=imp, worklist=worklist,
        open_total=float(open_.amount.sum()), open_expected_late=float(open_.expected_late_amount.sum()),
        open_high_risk=float(open_[open_.p >= 0.5].amount.sum()),
        credit=dict(curve=curve, recommended=rec, reference_bad_rate=ref_bad, blocked_test=len(blk)),
        narrative=T(
            f"El modelo anticipa al emitir la factura si se pagará con más de 15 días de atraso (AUC {auc:.2f}; la regla de bloqueo "
            f"actual discrimina con AUC {rule_auc:.2f} y una heurística de atraso reciente con {base_auc:.2f}). El 10% de facturas con mayor score concentra {top10 * 100:.0f}% de atrasos "
            f"(lift {lift10:.1f}x). Aplicado a los pedidos bloqueados, permitiría auto-aprobar {rec['auto_share'] * 100:.0f}% de ellos "
            f"con una tasa de mora (+30 días) de {rec['bad_rate'] * 100:.1f}%, menos de la mitad del promedio de la cartera "
            f"({ref_bad * 100:.1f}%).",
            f"The model predicts at invoice time whether it will be paid 15+ days late (AUC {auc:.2f}; the current hold rule "
            f"discriminates with AUC {rule_auc:.2f} and a recent-lateness heuristic with {base_auc:.2f}). The top-scored 10% of invoices concentrates {top10 * 100:.0f}% late payments (lift {lift10:.1f}x). "
            f"Applied to held orders, it would auto-approve {rec['auto_share'] * 100:.0f}% of them while keeping a 30+ day delinquency "
            f"rate of {rec['bad_rate'] * 100:.1f}%, less than half the portfolio average ({ref_bad * 100:.1f}%)."))


# ============================================================================ churn
CHURN_FEATS = ["recency", "n30", "n90", "n90prev", "freq_ratio", "sales90", "sales_ratio", "lines_ratio", "failed90",
               "lost_share90", "blocked_share90", "late180", "tenure", "terms", "ch", "zn"]
CHURN_NAMES = {
    "recency": T("Días desde la última compra", "Days since last purchase"), "n30": T("Pedidos últimos 30 días", "Orders last 30 days"),
    "n90": T("Pedidos últimos 90 días", "Orders last 90 days"), "n90prev": T("Pedidos trimestre anterior", "Orders previous quarter"),
    "freq_ratio": T("Cambio de frecuencia (90d vs previo)", "Frequency change (90d vs prior)"),
    "sales90": T("Ventas últimos 90 días", "Sales last 90 days"), "sales_ratio": T("Cambio de ventas (90d vs previo)", "Sales change (90d vs prior)"),
    "lines_ratio": T("Cambio en surtido por pedido", "Change in lines per order"), "failed90": T("Entregas fallidas 90d", "Failed deliveries 90d"),
    "lost_share90": T("% del pedido no atendido (quiebres)", "% of order unfilled (stockouts)"),
    "blocked_share90": T("% pedidos bloqueados por crédito", "% orders on credit hold"), "late180": T("Atraso promedio de pago", "Average payment delay"),
    "tenure": T("Antigüedad", "Tenure"), "terms": T("Plazo de crédito", "Credit terms"), "ch": T("Canal", "Channel"), "zn": T("Zona", "Zone"),
}


def churn_snapshot(ctx: dict, s: pd.Timestamp, with_label: bool = True) -> pd.DataFrame:
    o = ctx["orders"]
    o = o[o.status == "Entregado"]
    cust = ctx["customers"].set_index("customer_id")
    h = o[o.date_key <= s]
    w90 = h[h.date_key > s - pd.Timedelta(days=90)]
    w90p = h[(h.date_key > s - pd.Timedelta(days=180)) & (h.date_key <= s - pd.Timedelta(days=90))]
    w30 = h[h.date_key > s - pd.Timedelta(days=30)]
    last = h.groupby("customer_id").date_key.max()
    f = pd.DataFrame(index=last.index)
    f["recency"] = (s - last).dt.days
    f["n30"] = w30.groupby("customer_id").size().reindex(f.index).fillna(0)
    f["n90"] = w90.groupby("customer_id").size().reindex(f.index).fillna(0)
    f["n90prev"] = w90p.groupby("customer_id").size().reindex(f.index).fillna(0)
    f["freq_ratio"] = (f.n90 + 1) / (f.n90prev + 1)
    f["sales90"] = w90.groupby("customer_id").net_amount.sum().reindex(f.index).fillna(0)
    sp = w90p.groupby("customer_id").net_amount.sum().reindex(f.index).fillna(0)
    f["sales_ratio"] = (f.sales90 + 100) / (sp + 100)
    lp = w90.groupby("customer_id").n_lines.mean().reindex(f.index)
    lpp = w90p.groupby("customer_id").n_lines.mean().reindex(f.index)
    f["lines_ratio"] = (lp / lpp).fillna(1)
    f["failed90"] = w90.groupby("customer_id").delivery_attempts.apply(lambda x: (x > 1).sum()).reindex(f.index).fillna(0)
    f["lost_share90"] = (w90.groupby("customer_id").lost_amount.sum() / w90.groupby("customer_id").req_amount.sum()).reindex(f.index).fillna(0)
    f["blocked_share90"] = w90.groupby("customer_id").credit_blocked.mean().reindex(f.index).fillna(0)
    inv = ctx["invoices"]
    iv = inv[(inv.paid_date <= s) & (inv.paid_date > s - pd.Timedelta(days=180)) & (inv.credit_terms > 0)]
    f["late180"] = (iv.paid_date - iv.due_date).dt.days.groupby(iv.customer_id).mean().reindex(f.index).fillna(0)
    f["tenure"] = (s - cust.start_date.reindex(f.index)).dt.days
    f["terms"] = cust.credit_terms.reindex(f.index)
    f["channel"] = cust.channel.reindex(f.index)
    f["zone_id"] = cust.zone_id.reindex(f.index)
    f = f[(f.recency <= 60) & (f.tenure >= 120)]
    if with_label:
        fut = o[(o.date_key > s + pd.Timedelta(days=30)) & (o.date_key <= s + pd.Timedelta(days=120))]
        f["churn"] = (~f.index.isin(fut.customer_id.unique())).astype(int)
    f["snapshot"] = s
    return f


def churn_model(ctx: dict) -> dict:
    train_s = pd.to_datetime(["2025-06-30", "2025-08-31", "2025-10-31", "2025-12-31", "2026-02-28", "2026-03-31"])
    tr = pd.concat([churn_snapshot(ctx, s) for s in train_s])
    te = churn_snapshot(ctx, pd.Timestamp("2026-07-31"))
    cur = churn_snapshot(ctx, CUTOFF, with_label=False)
    allc = pd.concat([tr, te, cur])
    chmap = {c: i for i, c in enumerate(sorted(allc.channel.unique()))}
    znmap = {c: i for i, c in enumerate(sorted(allc.zone_id.unique()))}
    for d in (tr, te, cur):
        d["ch"] = d.channel.map(chmap); d["zn"] = d.zone_id.map(znmap)
    m = HistGradientBoostingClassifier(max_iter=250, learning_rate=0.05, max_leaf_nodes=15, min_samples_leaf=30,
                                       l2_regularization=1.0, categorical_features=[CHURN_FEATS.index("ch"), CHURN_FEATS.index("zn")],
                                       random_state=5)
    m.fit(tr[CHURN_FEATS], tr.churn)
    p = m.predict_proba(te[CHURN_FEATS])[:, 1]
    auc = roc_auc_score(te.churn, p)
    ap = average_precision_score(te.churn, p)
    order = np.argsort(-p)
    yv = te.churn.values[order]
    k = len(yv) // 10
    recall_top20 = yv[: len(yv) // 5].sum() / yv.sum()
    pi = permutation_importance(m, te[CHURN_FEATS], te.churn, scoring="roc_auc", n_repeats=5, random_state=1)
    imp = sorted([dict(feature=f, name=CHURN_NAMES[f], importance=float(v)) for f, v in zip(CHURN_FEATS, pi.importances_mean)],
                 key=lambda d: -d["importance"])[:8]
    # puntuación actual
    cur["p"] = m.predict_proba(cur[CHURN_FEATS])[:, 1]
    o = ctx["orders"]
    s12 = o[(o.date_key >= L12[0]) & (o.status == "Entregado")].groupby("customer_id").net_amount.sum()
    cur["sales12"] = s12.reindex(cur.index).fillna(0)
    cur["at_risk"] = cur.sales12 * cur.p
    cust = ctx["customers"].set_index("customer_id")
    med_freq = cur.freq_ratio.median()

    def reasons(r):
        out = []
        if r.freq_ratio < 0.65:
            out.append(T(f"Frecuencia {(r.freq_ratio - 1) * 100:.0f}% vs trimestre anterior", f"Frequency {(r.freq_ratio - 1) * 100:.0f}% vs prior quarter"))
        if r.sales_ratio < 0.7:
            out.append(T(f"Ventas {(r.sales_ratio - 1) * 100:.0f}% vs trimestre anterior", f"Sales {(r.sales_ratio - 1) * 100:.0f}% vs prior quarter"))
        if r.recency > 21:
            out.append(T(f"{int(r.recency)} días sin comprar", f"{int(r.recency)} days without buying"))
        if r.failed90 >= 2:
            out.append(T(f"{int(r.failed90)} entregas fallidas en 90 días", f"{int(r.failed90)} failed deliveries in 90 days"))
        if r.lost_share90 > 0.02:
            out.append(T(f"{r.lost_share90 * 100:.1f}% de sus pedidos no atendidos por quiebre", f"{r.lost_share90 * 100:.1f}% of orders unfilled by stockouts"))
        if r.blocked_share90 > 0.5:
            out.append(T(f"{r.blocked_share90 * 100:.0f}% de pedidos bloqueados por crédito", f"{r.blocked_share90 * 100:.0f}% of orders on credit hold"))
        if r.late180 > 15:
            out.append(T(f"Paga con {r.late180:.0f} días de atraso", f"Pays {r.late180:.0f} days late"))
        if r.lines_ratio < 0.75:
            out.append(T("Redujo el surtido por pedido", "Reduced assortment per order"))
        return out[:3] or [T("Patrón combinado de señales débiles", "Combined pattern of weak signals")]

    top = cur.sort_values("at_risk", ascending=False).head(30)
    risk_list = [dict(id=i, customer=cust.at[i, "customer"], zone=r.zone_id, channel=r.channel, seller=cust.at[i, "seller_id"],
                      p=float(r.p), sales12=float(r.sales12), at_risk=float(r.at_risk), reasons=reasons(r))
                 for i, r in top.iterrows()]
    # validación contra la "verdad" del simulador: clientes que se irán en los próximos 75 días
    truth = ctx["customers_truth"].set_index("customer_id").churn_date
    future = truth.reindex(cur.index)
    will = (future > CUTOFF) & (future <= CUTOFF + pd.Timedelta(days=75))
    thr20 = cur.p.quantile(0.8)
    caught = (cur.p >= thr20)[will].mean() if will.sum() else np.nan
    seg = cur.groupby("zone_id").agg(at_risk=("at_risk", "sum"), n=("p", lambda x: int((x >= thr20).sum()))).reset_index()
    seg["zone"] = seg.zone_id.map(ctx["zone_name"])
    hist = np.histogram(cur.p, bins=10, range=(0, 1))[0].tolist()
    high = cur[cur.p >= 0.10]
    ctx["churn"] = dict(cur=cur, auc=auc, thr20=thr20)
    return dict(
        auc=auc, ap=ap, recall_top20=recall_top20, base_rate=float(te.churn.mean()), n_train=len(tr), n_test=len(te),
        importance=imp, risk_list=risk_list, histogram=hist, by_zone=seg.to_dict("records"),
        active=len(cur), high_risk=len(high), revenue_at_risk=float(cur.at_risk.sum()),
        high_risk_sales=float(high.sales12.sum()), truth_check=dict(future_churners=int(will.sum()), caught_top20=caught),
        narrative=T(
            f"De {len(cur)} clientes activos, {len(high)} tienen probabilidad de abandono ≥ 10% ({0.10 / te.churn.mean():.1f}x la tasa base) en los próximos 4 meses; representan "
            f"{money(high.sales12.sum())} de ventas anuales. El modelo (AUC {auc:.2f}) captura en su 20% superior al "
            f"{recall_top20 * 100:.0f}% de los abandonos reales del periodo de prueba. Las señales más fuertes: caída de frecuencia "
            f"y días sin comprar; en varios casos coinciden con quiebres, entregas fallidas o bloqueos de crédito: el cliente se va "
            f"por fricción operativa, no por precio.",
            f"Of {len(cur)} active customers, {len(high)} have ≥10% churn probability ({0.10 / te.churn.mean():.1f}x the base rate) in the next 4 months; they represent "
            f"{money_en(high.sales12.sum())} in annual sales. The model (AUC {auc:.2f}) captures {recall_top20 * 100:.0f}% of actual "
            f"churners in its top 20% during the test period. Strongest signals: falling frequency and days without purchases; many "
            f"cases coincide with stockouts, failed deliveries or credit holds: customers leave because of operational friction, not price."))


# ============================================================================ flujo de cobranza
def cash_forecast(ctx: dict) -> dict:
    inv = ctx["invoices"]
    cust = ctx["customers"].set_index("customer_id")
    cr = inv[inv.credit_terms > 0].copy()
    cr["late"] = (cr.paid_date - cr.due_date).dt.days
    paid = cr[cr.paid_date.notna() & (cr.paid_date > CUTOFF - pd.Timedelta(days=365))]
    by_c = paid.groupby("customer_id").late.apply(lambda x: x.values)
    paid = paid.assign(seg=cust.channel.reindex(paid.customer_id).values)
    by_seg = paid.groupby("seg").late.apply(lambda x: x.values)
    open_ = cr[cr.paid_date.isna()].copy()
    weeks = pd.date_range(CUTOFF + pd.Timedelta(days=1), periods=12, freq="7D")
    S = 300
    sims = np.zeros((S, 12))
    never = np.zeros(S)
    for r in open_.itertuples():
        dist = by_c.get(r.customer_id)
        if dist is None or len(dist) < 5:
            dist = by_seg[cust.at[r.customer_id, "channel"]]
        overdue = (CUTOFF - r.due_date).days
        tail = dist[dist > overdue]
        if len(tail) >= 3:
            draws = RNG.choice(tail, S)
        else:
            draws = overdue + RNG.integers(5, 90, S)
            draws = np.where(RNG.random(S) < (0.25 if overdue > 60 else 0.08), 9999, draws)
        pay = (r.due_date + pd.to_timedelta(np.minimum(draws, 5000), unit="D"))
        days_from = (pay - (CUTOFF + pd.Timedelta(days=1))).days.values
        wk = days_from // 7
        for s_ in range(S):
            w = wk[s_]
            if draws[s_] >= 9999:
                never[s_] += r.amount
            elif 0 <= w < 12:
                sims[s_, w] += r.amount
    p10, p50, p90 = np.percentile(sims, [10, 50, 90], axis=0)
    cum = np.cumsum(sims, axis=1)
    total = open_.amount.sum()
    return dict(weeks=[w.strftime("%Y-%m-%d") for w in weeks], p10=p10.tolist(), p50=p50.tolist(), p90=p90.tolist(),
                open_total=float(total), expected_30=float(np.median(cum[:, 3])), expected_90=float(np.median(cum[:, 11])),
                expected_uncollectible=float(np.median(never)),
                narrative=T(
                    f"De {money(total)} de cartera vigente, se espera cobrar {money(np.median(cum[:, 3]))} en 4 semanas y "
                    f"{money(np.median(cum[:, 11]))} en 12 semanas (P50). Se estima {money(np.median(never))} de difícil cobro.",
                    f"Of {money_en(total)} in open receivables, {money_en(np.median(cum[:, 3]))} is expected to be collected in 4 weeks "
                    f"and {money_en(np.median(cum[:, 11]))} in 12 weeks (P50). An estimated {money_en(np.median(never))} is doubtful."))


def run(ctx: dict) -> None:
    out = dict(forecast=forecast(ctx))
    print(f"  forecast WAPE campeón: {ctx['forecast_wape']:.3f}")
    out["payment"] = payment_model(ctx)
    print(f"  pago AUC {out['payment']['auc']:.3f} · auto-aprobación {out['payment']['credit']['recommended']}")
    out["churn"] = churn_model(ctx)
    print(f"  churn AUC {out['churn']['auc']:.3f} · recall@20 {out['churn']['recall_top20']:.2f} · verdad {out['churn']['truth_check']}")
    out["cash"] = cash_forecast(ctx)
    ctx["predict"] = out
    save("predict", out)
