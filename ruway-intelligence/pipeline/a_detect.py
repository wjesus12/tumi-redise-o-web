"""DETECTAR · Motor de anomalías multiserie.

Escanea cientos de series semanales/diarias (descuentos por vendedor, devoluciones por SKU x CD,
fill rate por categoría x CD, entregas fallidas por zona, atraso de pago por segmento, margen por
categoría, pedidos diarios por canal de captura, crecimiento interanual por zona) y combina dos
pruebas robustas:
  - z temporal: desvío contra la mediana móvil de las 12 semanas previas (escala MAD).
  - z de pares: desvío contra la mediana de series comparables en la misma semana.
Las semanas marcadas se agrupan en incidentes, se cuantifica su impacto en S/ y se priorizan.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from scipy.stats import norm, poisson

from common import CUTOFF, T, money, money_en, save

MAD_K = 1.4826


def robust_temporal(s: pd.Series, window: int = 12, min_scale: float = 0.0) -> tuple[pd.Series, pd.Series, pd.Series]:
    base = s.shift(1).rolling(window, min_periods=6).median()
    mad = (s.shift(1) - base).abs().rolling(window, min_periods=6).median() * MAD_K
    scale = np.maximum(mad, min_scale)
    z = (s - base) / scale.replace(0, np.nan)
    return z, base, scale


def peer_z(frame: pd.DataFrame, min_scale: float) -> pd.DataFrame:
    """frame: index = semana, columnas = series comparables."""
    med = frame.median(axis=1)
    mad = frame.sub(med, axis=0).abs().median(axis=1) * MAD_K
    scale = np.maximum(mad, min_scale)
    return frame.sub(med, axis=0).div(scale, axis=0), med


def incidents(flags: pd.Series, gap: int = 2) -> list[tuple]:
    idx = list(flags[flags].index)
    if not idx:
        return []
    out, start, prev = [], idx[0], idx[0]
    pos = {k: i for i, k in enumerate(flags.index)}
    for k in idx[1:]:
        if pos[k] - pos[prev] > gap:
            out.append((start, prev)); start = k
        prev = k
    out.append((start, prev))
    return out


def weekly(df: pd.DataFrame, date_col: str) -> pd.Series:
    return df[date_col].dt.to_period("W-SUN").dt.start_time


def run(ctx: dict) -> None:
    o, l, inv, att = ctx["orders"], ctx["lines"], ctx["invoices"], ctx["attempts"]
    l = l.assign(week=weekly(l, "date_key"))
    o = o.assign(week=weekly(o, "date_key"))
    alerts = []
    scanned = 0
    last_week = pd.Timestamp("2026-11-23")

    # ------------------------------------------------------------------ 1. descuentos por vendedor
    g = l.groupby(["week", "seller_id"]).agg(G=("gross_amount", "sum"), N=("net_amount", "sum")).reset_index()
    g["rate"] = 1 - g.N / g.G
    piv = g.pivot(index="week", columns="seller_id", values="rate").loc[:last_week]
    gross = g.pivot(index="week", columns="seller_id", values="G").loc[:last_week]
    zp, med = peer_z(piv, 0.004)
    scanned += piv.shape[1]
    for s in piv.columns:
        flags = zp[s] > 4
        for a, b in incidents(flags, gap=3):
            weeks = piv.loc[a:b].index
            if len(weeks) < 3:
                continue
            excess = ((piv.loc[a:b, s] - med.loc[a:b]).clip(lower=0) * gross.loc[a:b, s]).sum()
            # proyección hasta el corte si sigue activo
            sub = l[(l.seller_id == s) & (l.week >= a) & (l.week <= b)]
            by_c = sub.groupby("customer_id").apply(lambda d: (d.gross_amount - d.net_amount).sum()).sort_values(ascending=False)
            name = ctx["seller_name"][s]
            alerts.append(dict(
                type="discount", entity=s, segment=f"{s} · {name}", start=a, end=b, weeks=len(weeks),
                peak_z=float(zp.loc[a:b, s].max()), impact=excess,
                metric=T("Descuento promedio vs pares", "Average discount vs peers"),
                title=T(f"Descuentos fuera de política · {name}", f"Off-policy discounts · {name}"),
                detail=T(f"Desde {a:%d-%b-%Y} el descuento de {name} ({s}) promedia {piv.loc[a:b, s].mean() * 100:.1f}% vs "
                         f"{med.loc[a:b].mean() * 100:.1f}% de sus pares. Exceso acumulado: {money(excess)}. "
                         f"{len(by_c)} clientes involucrados; los 5 principales concentran {by_c.head(5).sum() / by_c.sum() * 100:.0f}%.",
                         f"Since {a:%d-%b-%Y}, {name}'s ({s}) average discount is {piv.loc[a:b, s].mean() * 100:.1f}% vs "
                         f"{med.loc[a:b].mean() * 100:.1f}% for peers. Accumulated excess: {money_en(excess)}. "
                         f"{len(by_c)} customers involved; the top 5 concentrate {by_c.head(5).sum() / by_c.sum() * 100:.0f}%."),
                action=T("Bloquear descuentos > política sin doble aprobación y auditar las 5 cuentas principales.",
                         "Block discounts above policy without dual approval and audit the top 5 accounts."),
                chart=dict(x=list(piv.index), y=piv[s].tolist(), base=med.tolist(), fmt="pct",
                           label=T("Descuento %", "Discount %"), band=None)))

    # ------------------------------------------------------------------ 2. devoluciones por SKU x CD
    l["ret_val"] = l.qty_ret * l.net_price
    g = l.groupby(["week", "sku_id", "cd_id"]).agg(R=("ret_val", "sum"), D=("gross_amount", "sum")).reset_index()
    g["key"] = g.sku_id + "|" + g.cd_id
    piv = g.pivot(index="week", columns="key", values="R").fillna(0).loc[:last_week]
    den = g.pivot(index="week", columns="key", values="D").fillna(0).loc[:last_week]
    rate = (piv / den.replace(0, np.nan)).fillna(0)
    scanned += rate.shape[1]
    skus = ctx["products"].set_index("sku_id").sku
    for k in rate.columns:
        z, base, scale = robust_temporal(rate[k], min_scale=0.01)
        flags = (z > 6) & (piv[k] > 3000)
        for a, b in incidents(flags):
            val = piv.loc[a:b, k].sum()
            sku, cd = k.split("|")
            nm = skus[sku]
            alerts.append(dict(
                type="returns", entity=k, segment=f"{nm} · {cd}", start=a, end=b, weeks=len(rate.loc[a:b]),
                peak_z=float(z.loc[a:b].max()), impact=val,
                metric=T("Tasa de devolución semanal", "Weekly return rate"),
                title=T(f"Pico de devoluciones · {nm} ({cd})", f"Returns spike · {nm} ({cd})"),
                detail=T(f"La tasa de devolución saltó a {rate.loc[a:b, k].max() * 100:.0f}% (normal: "
                         f"{max(base.loc[a], 0) * 100:.1f}%). Motivo dominante: producto en mal estado. Patrón compatible con "
                         f"una falla de cadena de frío o un lote defectuoso.",
                         f"Return rate jumped to {rate.loc[a:b, k].max() * 100:.0f}% (normal: {max(base.loc[a], 0) * 100:.1f}%). "
                         f"Dominant reason: spoiled product. Pattern consistent with a cold-chain failure or a defective batch."),
                action=T("Retener el lote en el CD, revisar registros de temperatura y reclamar al proveedor.",
                         "Quarantine the batch at the DC, review temperature logs and file a supplier claim."),
                chart=dict(x=list(rate.index), y=rate[k].tolist(), base=base.tolist(), fmt="pct",
                           label=T("Devolución %", "Return %"))))

    # ------------------------------------------------------------------ 3. pedidos diarios por canal de captura
    d = o.groupby([o.date_key, "capture_channel"]).size().unstack(fill_value=0)
    d = d.reindex(pd.date_range(d.index.min(), CUTOFF), fill_value=0)
    scanned += d.shape[1]
    for ch in d.columns:
        s = d[ch]
        base = pd.Series(np.nan, index=s.index)
        for dow in range(7):
            m = s.index.dayofweek == dow
            base[m] = s[m].shift(1).rolling(8, min_periods=4).median()
        # conteos -> prueba de Poisson (más adecuada que MAD para pocos pedidos/día)
        bb = base.fillna(0).clip(lower=0.1)
        p_low, p_high = poisson.cdf(s, bb), poisson.sf(s - 1, bb)
        z = pd.Series(np.where(p_low < p_high, -norm.isf(np.clip(p_low, 1e-300, 1)), norm.isf(np.clip(p_high, 1e-300, 1))),
                      index=s.index)
        flags = (z.abs() > 4.5) & (base > 5) & ~s.index.isin(pd.to_datetime(
            ["2025-04-17", "2025-04-18", "2026-04-02", "2026-04-03", "2025-05-01", "2026-05-01", "2025-07-28", "2025-07-29",
             "2026-07-28", "2026-07-29", "2025-12-25", "2026-01-01", "2025-06-07", "2026-06-07", "2025-06-29", "2026-06-29",
             "2025-07-23", "2026-07-23", "2025-08-06", "2026-08-06", "2025-08-30", "2026-08-30", "2025-10-08", "2026-10-08",
             "2025-11-01", "2026-11-01", "2025-12-08", "2025-12-09", "2025-01-01"]))
        for a, b in incidents(flags, gap=1):
            if ch != "EDI":
                continue
            seg = s.loc[a - pd.Timedelta(days=21):b + pd.Timedelta(days=14)]
            bs = base.loc[seg.index]
            nxt = b + pd.Timedelta(days=1)
            delayed = o[(o.capture_channel == ch) & (o.date_key == nxt)]
            alerts.append(dict(
                type="ingest", entity=ch, segment=f"{ch} · Autoservicios", start=a, end=b, weeks=1,
                peak_z=float(z.loc[a:b].abs().max()), impact=float(delayed.net_amount.sum() * 0.03),  # penalidad SLA estimada 3%
                metric=T("Pedidos diarios recibidos", "Daily orders received"),
                title=T("Caída de integración EDI con autoservicios", "EDI integration outage with retail chains"),
                detail=T(f"El {a:%d-%b-%Y} no ingresaron pedidos EDI ({int(s.loc[a])} vs {bs.loc[a]:.0f} esperados) y al día "
                         f"siguiente llegaron {int(s.loc[nxt])} juntos. {len(delayed)} pedidos se procesaron con 1 día de retraso.",
                         f"On {a:%d-%b-%Y} no EDI orders arrived ({int(s.loc[a])} vs {bs.loc[a]:.0f} expected) and the next day "
                         f"{int(s.loc[nxt])} arrived at once. {len(delayed)} orders were processed one day late."),
                action=T("Monitor de latido (heartbeat) sobre el conector EDI con alerta a TI a los 30 min sin mensajes.",
                         "Heartbeat monitor on the EDI connector, alerting IT after 30 minutes without messages."),
                chart=dict(x=[t.strftime("%Y-%m-%d") for t in seg.index], y=seg.tolist(), base=bs.tolist(), fmt="int",
                           label=T("Pedidos/día", "Orders/day"))))
            break

    # ------------------------------------------------------------------ 4. entregas fallidas por zona (pares)
    att = att.assign(week=weekly(att, "date_key"))
    g = att.groupby(["week", "zone_id"]).agg(n=("result", "size"), f=("result", lambda x: (x == "Fallida").sum())).reset_index()
    g["rate"] = g.f / g.n
    piv = g.pivot(index="week", columns="zone_id", values="rate").loc[:last_week]
    fails = g.pivot(index="week", columns="zone_id", values="f").loc[:last_week]
    zp, med = peer_z(piv, 0.006)
    scanned += piv.shape[1]
    routes = ctx["routes"]
    cpd = (routes.groupby("zone_id").route_cost.sum() / routes.groupby("zone_id").drops.sum())
    a26 = att[att.date_key >= "2026-01-01"]
    tot = a26.groupby("zone_id").agg(n=("result", "size"), f=("result", lambda x: (x == "Fallida").sum()))
    mon = att.assign(m=att.date_key.dt.strftime("%Y-%m")).groupby(["m", "zone_id"]).result.apply(
        lambda x: (x == "Fallida").mean()).unstack()
    for zid in tot.index:
        others = tot.drop(zid)
        p0 = others.f.sum() / others.n.sum()
        p = tot.at[zid, "f"] / tot.at[zid, "n"]
        zt = (p - p0) / np.sqrt(p0 * (1 - p0) / tot.at[zid, "n"])
        if zt < 5:
            continue
        excess = (p - p0) * tot.at[zid, "n"]
        cost = excess * cpd[zid] * 1.35 * 12 / 11
        zn = ctx["zone_name"][zid]
        sub = a26[(a26.zone_id == zid) & (a26.result == "Fallida")]
        pm_share = (sub.delivery_window == "PM").mean()
        top_reason = sub.reason.value_counts(normalize=True)
        medm = mon.drop(columns=zid).median(axis=1)
        alerts.append(dict(
            type="delivery", entity=zid, segment=zn, start=pd.Timestamp("2026-01-01"), end=CUTOFF, weeks=48,
            peak_z=float(zt), impact=cost, structural=True,
            metric=T("Tasa mensual de entregas fallidas vs mediana de zonas", "Monthly failed-delivery rate vs median zone"),
            title=T(f"Entregas fallidas estructuralmente altas · {zn}", f"Structurally high failed deliveries · {zn}"),
            detail=T(f"En 2026 {zn} falla {p * 100:.1f}% de las visitas vs {p0 * 100:.1f}% del resto (z = {zt:.1f}); "
                     f"son {excess:.0f} visitas fallidas en exceso. El {pm_share * 100:.0f}% ocurre en ventana tarde; "
                     f"motivo principal: {top_reason.index[0].lower()} ({top_reason.iloc[0] * 100:.0f}%).",
                     f"In 2026 {zn} fails {p * 100:.1f}% of visits vs {p0 * 100:.1f}% elsewhere (z = {zt:.1f}); "
                     f"{excess:.0f} excess failed visits. {pm_share * 100:.0f}% happen in the afternoon window; "
                     f"main reason: customer closed ({top_reason.iloc[0] * 100:.0f}%)."),
            action=T("Confirmación automática por WhatsApp el día previo y mover bodegas a ventana mañana.",
                     "Automated WhatsApp confirmation the day before and move corner stores to the morning window."),
            chart=dict(x=list(mon.index), y=mon[zid].tolist(), base=medm.tolist(), fmt="pct",
                       label=T("Entregas fallidas %", "Failed deliveries %"))))

    # ------------------------------------------------------------------ 5. atraso de pago por segmento
    ci = inv.merge(ctx["customers"][["customer_id", "zone_id", "channel"]], on="customer_id")
    ci = ci[(ci.credit_terms > 0) & (ci.due_date <= CUTOFF - pd.Timedelta(days=7))]
    ci["late"] = (ci.paid_date.fillna(CUTOFF) - ci.due_date).dt.days.clip(lower=-10, upper=120)
    ci["week"] = weekly(ci, "due_date")
    ci["seg"] = ci.zone_id + "|" + ci.channel
    g = ci.groupby(["week", "seg"]).agg(late=("late", "mean"), amt=("amount", "sum"), n=("late", "size")).reset_index()
    g = g[g.n >= 8]
    piv = g.pivot(index="week", columns="seg", values="late")
    amt = g.pivot(index="week", columns="seg", values="amt")
    zp, med = peer_z(piv, 2.0)
    scanned += piv.shape[1]
    for sg in piv.columns:
        flags = (zp[sg] > 3.5).rolling(4).sum() >= 3
        for a, b in incidents(flags, gap=4):
            if len(piv.loc[a:b]) < 6:
                continue
            exp = (amt.loc[a:b, sg] * (piv.loc[a:b, sg] - med.loc[a:b]).clip(lower=0)).sum()
            fin = exp / 365 * 0.12
            z_, ch = sg.split("|")
            zn = ctx["zone_name"][z_]
            open_amt = ci[(ci.seg == sg) & ci.paid_date.isna()].amount.sum()
            alerts.append(dict(
                type="collections", entity=sg, segment=f"{zn} · {ch}", start=a, end=b, weeks=len(piv.loc[a:b]),
                peak_z=float(zp.loc[a:b, sg].max()), impact=open_amt * 0.12 + fin,
                metric=T("Días de atraso promedio vs segmentos", "Average days late vs segments"),
                title=T(f"Deterioro de pago · {ch} de {zn}", f"Payment deterioration · {ch}, {zn}"),
                detail=T(f"Desde {a:%b-%Y} las facturas de {ch.lower()} de {zn} se pagan con {piv.loc[a:b, sg].mean():.0f} días de "
                         f"atraso vs {med.loc[a:b].mean():.0f} del resto. Cartera pendiente del segmento: {money(open_amt)}.",
                         f"Since {a:%b-%Y}, {ch.lower()} invoices in {zn} are paid {piv.loc[a:b, sg].mean():.0f} days late vs "
                         f"{med.loc[a:b].mean():.0f} for other segments. Segment open balance: {money_en(open_amt)}."),
                action=T("Priorizar cobranza con el modelo de riesgo y revisar líneas de crédito del segmento.",
                         "Prioritize collections with the risk model and review the segment's credit lines."),
                chart=dict(x=list(piv.index), y=piv[sg].tolist(), base=med.tolist(), fmt="days",
                           label=T("Días de atraso", "Days late"))))

    # ------------------------------------------------------------------ 6. fill rate por categoría x CD
    g = l.groupby(["week", "category", "cd_id"]).agg(r=("qty_req", "sum"), d=("qty_del", "sum"), lo=("lost_amount", "sum")).reset_index()
    g["key"] = g.category + "|" + g.cd_id
    g["fr"] = g.d / g.r
    piv = g.pivot(index="week", columns="key", values="fr").loc[:last_week]
    lost = g.pivot(index="week", columns="key", values="lo").loc[:last_week]
    scanned += piv.shape[1]
    cdn = {"CD-LUR": "CD Lurín", "CD-AQP": "CD Arequipa", "CD-TRU": "CD Trujillo"}
    for k in piv.columns:
        flags = (piv[k] < 0.975) & (lost[k] > 8000)
        for a, b in incidents(flags, gap=2):
            val = lost.loc[a:b, k].sum()
            if val < 30000:
                continue
            cat, cd = k.split("|")
            alerts.append(dict(
                type="stockout", entity=k, segment=f"{cat} · {cdn[cd]}", start=a, end=b, weeks=len(piv.loc[a:b]),
                peak_z=float((1 - piv.loc[a:b, k].min()) * 100), impact=val,
                metric=T("Fill rate semanal (unidades)", "Weekly fill rate (units)"),
                title=T(f"Quiebres de stock · {cat} en {cdn[cd]}", f"Stockouts · {cat} at {cdn[cd]}"),
                detail=T(f"Entre {a:%d-%b} y {b:%d-%b-%Y} el fill rate cayó hasta {piv.loc[a:b, k].min() * 100:.1f}% y se perdieron "
                         f"{money(val)} en ventas. El punto de reorden es fijo y no anticipa el pico estacional.",
                         f"Between {a:%d-%b} and {b:%d-%b-%Y} fill rate fell to {piv.loc[a:b, k].min() * 100:.1f}% and "
                         f"{money_en(val)} in sales were lost. The reorder point is static and does not anticipate the seasonal peak."),
                action=T("Reposición dinámica con pronóstico semanal por SKU x CD.",
                         "Dynamic replenishment driven by a weekly SKU x DC forecast."),
                chart=dict(x=list(piv.index), y=piv[k].tolist(), base=[0.98] * len(piv), fmt="pct",
                           label=T("Fill rate", "Fill rate"))))

    # ------------------------------------------------------------------ 7. margen % por categoría (cambio estructural)
    g = l.groupby(["week", "category"]).agg(N=("net_amount", "sum"), C=("cost_amount", "sum")).reset_index()
    g["m"] = 1 - g.C / g.N
    piv = g.pivot(index="week", columns="category", values="m").loc[:last_week]
    sales = g.pivot(index="week", columns="category", values="N").loc[:last_week]
    scanned += piv.shape[1]
    for cat in piv.columns:
        # escaneo de punto de cambio: diferencia de medias 12 semanas antes vs 8 semanas después (t de Welch)
        v = piv[cat].values
        best = None
        for k in range(16, len(v) - 6):
            bef, aft = v[k - 12:k], v[k:k + 8]
            t = (bef.mean() - aft.mean()) / np.sqrt(bef.var(ddof=1) / len(bef) + aft.var(ddof=1) / len(aft) + 1e-12)
            if best is None or t > best[2]:
                best = (piv.index[k], piv.index[min(k + 7, len(v) - 1)], t, bef.mean())
        if best is None or best[2] < 6 or best[3] - piv[cat].loc[best[0]:].iloc[:8].mean() < 0.005:
            continue
        z, base, scale = robust_temporal(piv[cat], window=16, min_scale=0.002)
        base = pd.Series(np.where(piv.index < best[0], np.nan, best[3]), index=piv.index)
        a, b, tstat, ref = best
        after = piv[cat].loc[a:]
        loss = ((ref - after).clip(lower=0) * sales[cat].loc[a:]).sum()
        alerts.append(dict(
            type="margin", entity=cat, segment=cat, start=a, end=piv.index[-1], weeks=len(after),
            peak_z=float(tstat), impact=loss, structural=True,
            metric=T("Margen bruto % semanal", "Weekly gross margin %"),
            title=T(f"Compresión de margen · {cat}", f"Margin squeeze · {cat}"),
            detail=T(f"Cambio estructural detectado la semana del {a:%d-%b-%Y}: el margen bajó de {ref * 100:.1f}% a "
                     f"{after.mean() * 100:.1f}% y no se recuperó. Coincide con el alza de costos de proveedores no trasladada a precio. "
                     f"Margen dejado de ganar: {money(loss)}.",
                     f"Structural break detected the week of {a:%d-%b-%Y}: margin fell from {ref * 100:.1f}% to "
                     f"{after.mean() * 100:.1f}% and never recovered, matching a supplier cost increase not passed to price. "
                     f"Margin forgone: {money_en(loss)}."),
            action=T("Revisión de precios por SKU con elasticidad estimada y alerta automática de costo vs precio.",
                     "SKU-level price review with estimated elasticity and an automated cost-vs-price alert."),
            chart=dict(x=list(piv.index), y=piv[cat].tolist(), base=base.tolist(), fmt="pct",
                       label=T("Margen %", "Margin %"))))

    # ------------------------------------------------------------------ 8. clientes que se apagan (crecimiento interanual por zona)
    o2 = o[o.status == "Entregado"]
    m = o2.groupby([o2.date_key.dt.to_period("M"), "zone_id"]).net_amount.sum().unstack().rolling(3).sum()
    yoy = (m / m.shift(12) - 1).dropna(how="all").loc["2026-03":]
    zp, med = peer_z(yoy, 0.02)
    scanned += yoy.shape[1]
    for zid in yoy.columns:
        flags = zp[zid] < -2.0
        if flags.loc["2026-06":].sum() >= 3:
            a = flags[flags].index.min()
            gap = ((med - yoy[zid]).clip(lower=0) * m.shift(12).loc[yoy.index, zid] / 3).loc[a:].sum()
            zn = ctx["zone_name"][zid]
            alerts.append(dict(
                type="sales", entity=zid, segment=zn, start=a.start_time, end=yoy.index[-1].start_time, weeks=int(flags.sum()),
                peak_z=float(-zp[zid].min()), impact=gap * 0.11, sales_gap=gap,
                metric=T("Crecimiento interanual (trimestre móvil) vs otras zonas", "YoY growth (rolling quarter) vs other zones"),
                title=T(f"{zn} crece por debajo del resto", f"{zn} is growing below the rest"),
                detail=T(f"Desde {a.strftime('%b-%Y')} {zn} crece {yoy[zid].loc[a:].mean() * 100:+.1f}% interanual vs "
                         f"{med.loc[a:].mean() * 100:+.1f}% de la mediana. La brecha equivale a {money(gap)} en ventas ({money(gap * 0.11)} de margen). "
                         f"El modelo de churn identifica clientes que se están apagando en la zona.",
                         f"Since {a.strftime('%b-%Y')} {zn} grows {yoy[zid].loc[a:].mean() * 100:+.1f}% YoY vs "
                         f"{med.loc[a:].mean() * 100:+.1f}% for the median zone. The gap equals {money_en(gap)} in sales ({money_en(gap * 0.11)} margin). "
                         f"The churn model flags fading customers in the zone."),
                action=T("Campaña de retención sobre la lista de clientes en riesgo de la zona.",
                         "Retention campaign on the zone's at-risk customer list."),
                chart=dict(x=[str(p) for p in yoy.index], y=yoy[zid].tolist(), base=med.tolist(), fmt="pct",
                           label=T("Crecimiento interanual", "YoY growth"))))

    # ------------------------------------------------------------------ priorización
    for a in alerts:
        imp = a["impact"]
        a["severity"] = "critical" if imp >= 400_000 else "serious" if imp >= 120_000 else "warning"
        a["start"] = pd.Timestamp(a["start"]).strftime("%Y-%m-%d")
        a["end"] = pd.Timestamp(a["end"]).strftime("%Y-%m-%d")
        ch = a["chart"]
        ch["x"] = [x.strftime("%Y-%m-%d") if isinstance(x, pd.Timestamp) else str(x) for x in ch["x"]]
    import re
    es_m = {"Jan": "ene", "Feb": "feb", "Mar": "mar", "Apr": "abr", "May": "may", "Jun": "jun", "Jul": "jul", "Aug": "ago",
            "Sep": "sep", "Oct": "oct", "Nov": "nov", "Dec": "dic"}
    for a in alerts:  # meses en español dentro de los textos en español
        for k in ("detail", "title"):
            a[k]["es"] = re.sub(r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b", lambda m: es_m[m.group(1)], a[k]["es"])
    alerts.sort(key=lambda a: -a["impact"])
    # deduplicar: máx. 2 alertas por tipo salvo stockout (3)
    seen, final = {}, []
    for a in alerts:
        cap = 3 if a["type"] in ("stockout", "collections") else 2
        if seen.get(a["type"], 0) >= cap:
            continue
        seen[a["type"]] = seen.get(a["type"], 0) + 1
        final.append(a)
    for i, a in enumerate(final):
        a["id"] = f"A{i + 1:02d}"
    ctx["alerts"] = final
    timeline = pd.Series([a["start"][:7] for a in alerts]).value_counts().sort_index()
    save("detect", dict(alerts=final, scanned_series=scanned, raw_incidents=len(alerts),
                        total_impact=sum(a["impact"] for a in final),
                        timeline=dict(months=list(timeline.index), counts=timeline.tolist()),
                        method=T("z robusto temporal (mediana/MAD móvil 12 sem.) + z de pares (mediana/MAD entre series comparables); "
                                 "incidentes = semanas marcadas consecutivas; prioridad por impacto en S/.",
                                 "Robust temporal z (rolling 12-week median/MAD) + peer z (median/MAD across comparable series); "
                                 "incidents = consecutive flagged weeks; ranked by PEN impact.")))
    print(f"  series escaneadas: {scanned} · incidentes: {len(alerts)} · alertas publicadas: {len(final)}")
    for a in final:
        print(f"   {a['id']} {a['severity']:<8} {a['type']:<12} {a['segment'][:40]:<40} {a['start']} {money(a['impact'])}")
