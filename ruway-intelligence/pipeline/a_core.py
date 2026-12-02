"""Resumen ejecutivo, análisis explicativo (puentes y causa raíz) y cubo semántico del copiloto."""
from __future__ import annotations

import numpy as np
import pandas as pd

from common import CUTOFF, L12, T, YTD25, YTD26, money, money_en, save


def in_range(s: pd.Series, r) -> pd.Series:
    return (s >= r[0]) & (s <= r[1])


# ============================================================================ métricas mensuales
def monthly_kpis(ctx: dict) -> pd.DataFrame:
    o, l, att, routes, dso = ctx["orders"], ctx["lines"], ctx["attempts"], ctx["routes"], ctx["dso"]
    g = o.groupby("ym")
    m = pd.DataFrame({
        "net_sales": g.net_amount.sum(),
        "cogs": g.cost_amount.sum(),
        "orders": g.size(),
        "active_customers": g.customer_id.nunique(),
        "otif": g.otif.mean(),
        "on_time": g.on_time.mean(),
        "in_full": g.in_full.mean(),

        "reinvoice_rate": g.reinvoiced.mean(),
    })
    cr = o[o.credit_terms > 0].groupby("ym")
    m["credit_block_rate"] = cr.credit_blocked.mean()
    m["touchless_rate"] = g.apply(lambda d: ((~d.credit_blocked) & (~d.reinvoiced) & (d.delivery_attempts == 1)
                                             & (d.status == "Entregado")).mean())
    lg = l.groupby("ym")
    m["fill_rate"] = lg.qty_del.sum() / lg.qty_req.sum()
    m["lost_sales"] = lg.lost_amount.sum()  # solo quiebres de stock (líneas despachadas)
    m["discount_rate"] = 1 - lg.net_amount.sum() / lg.gross_amount.sum()
    m["returns_value"] = l.assign(v=l.qty_ret * l.net_price).groupby("ym").v.sum()
    att = att.assign(ym=att.date_key.dt.strftime("%Y-%m"))
    a = att.groupby("ym")
    m["failed_delivery_rate"] = a.apply(lambda d: (d.result == "Fallida").mean())
    routes = routes.assign(ym=pd.to_datetime(routes.date_key).dt.strftime("%Y-%m"))
    rc = routes.groupby("ym").agg(cost=("route_cost", "sum"), drops=("drops", "sum"), failed=("failed", "sum"))
    m["logistics_cost"] = rc.cost
    m["cost_per_delivery"] = rc.cost / (rc.drops - rc.failed)
    m["dso"] = dso.set_index("year_month").dso
    m["ar_overdue"] = dso.set_index("year_month").ar_overdue
    m["gross_margin"] = m.net_sales - m.cogs
    m["margin_pct"] = m.gross_margin / m.net_sales
    m = m.loc[ctx["months"]]
    return m


def overview(ctx: dict, mk: pd.DataFrame) -> dict:
    o = ctx["orders"]
    y25 = mk.loc["2025-01":"2025-11"]
    y26 = mk.loc["2026-01":"2026-11"]

    def ratio(col, num, den, frame):
        return frame[num].sum() / frame[den].sum()

    def wavg(col, frame, w="orders"):
        return (frame[col] * frame[w]).sum() / frame[w].sum()

    kpis = []

    def add(key, label, v26, v25, fmt, good="up", series=None, note=None):
        kpis.append(dict(key=key, label=label, value=v26, prev=v25, delta=(v26 - v25), fmt=fmt, good=good,
                         series=[None if pd.isna(x) else x for x in (series if series is not None else mk[key]).values],
                         note=note))

    add("net_sales", T("Ventas netas", "Net sales"), y26.net_sales.sum(), y25.net_sales.sum(), "money")
    add("margin_pct", T("Margen bruto", "Gross margin"), y26.gross_margin.sum() / y26.net_sales.sum(),
        y25.gross_margin.sum() / y25.net_sales.sum(), "pct")
    add("otif", T("OTIF (a tiempo y completo)", "OTIF (on time, in full)"), wavg("otif", y26), wavg("otif", y25), "pct")
    add("dso", T("DSO (días de cobro)", "DSO (days sales outstanding)"), mk.dso.iloc[-1], mk.loc["2025-11", "dso"], "days",
        good="down", note=T("Cierre nov-26 vs nov-25", "Nov-26 vs Nov-25 close"))
    add("fill_rate", T("Fill rate (unidades)", "Fill rate (units)"), (y26.fill_rate * y26.orders).sum() / y26.orders.sum(),
        (y25.fill_rate * y25.orders).sum() / y25.orders.sum(), "pct")
    add("lost_sales", T("Ventas perdidas por quiebre", "Sales lost to stockouts"), y26.lost_sales.sum(), y25.lost_sales.sum(),
        "money", good="down")
    add("credit_block_rate", T("Pedidos bloqueados por crédito", "Orders on credit hold"),
        y26.credit_block_rate.mean(), y25.credit_block_rate.mean(), "pct", good="down")
    add("touchless_rate", T("Pedidos sin intervención manual", "Touchless orders"), wavg("touchless_rate", y26),
        wavg("touchless_rate", y25), "pct")
    add("cost_per_delivery", T("Costo por entrega", "Cost per delivery"), y26.logistics_cost.sum() / (y26.orders.sum()),
        y25.logistics_cost.sum() / y25.orders.sum(), "money2", good="down")
    add("active_customers", T("Clientes activos (mes)", "Active customers (month)"), y26.active_customers.iloc[-1],
        y25.active_customers.iloc[-1], "int", note=T("Nov-26 vs nov-25", "Nov-26 vs Nov-25"))

    # salud por zona (YTD26 vs YTD25)
    zrows = []
    for z, d in o.groupby("zone_id"):
        d25 = d[(d.date_key >= YTD25[0]) & (d.date_key <= YTD25[1])]
        d26 = d[(d.date_key >= YTD26[0]) & (d.date_key <= YTD26[1])]
        cr26 = d26[d26.credit_terms > 0]
        zrows.append(dict(
            zone_id=z, zone=ctx["zone_name"][z],
            sales=d26.net_amount.sum(), growth=d26.net_amount.sum() / d25.net_amount.sum() - 1,
            margin=1 - d26.cost_amount.sum() / d26.net_amount.sum(),
            otif=d26.otif.mean(), blocked=cr26.credit_blocked.mean(),
            failed=(d26.delivery_attempts > 1).mean(), reinvoice=d26.reinvoiced.mean(),
        ))
    inv = ctx["invoices"].merge(ctx["customers"][["customer_id", "zone_id"]], on="customer_id")
    open_ = inv[(inv.paid_date.isna() | (inv.paid_date > CUTOFF)) & (inv.credit_terms > 0)]
    od = open_[open_.due_date < CUTOFF].groupby("zone_id").amount.sum()
    tot = open_.groupby("zone_id").amount.sum()
    for r in zrows:
        r["overdue_share"] = od.get(r["zone_id"], 0) / tot.get(r["zone_id"], 1)
    return dict(months=list(mk.index), kpis=kpis, zones=zrows,
                period=T("Ene–Nov 2026 vs Ene–Nov 2025", "Jan–Nov 2026 vs Jan–Nov 2025"),
                cutoff="2026-11-30")


# ============================================================================ explicar
def margin_bridge(ctx: dict) -> dict:
    l = ctx["lines"]
    l = l.assign(units=l.qty_del - l.qty_ret)
    l = l[l.units > 0]

    def agg(r):
        d = l[(l.date_key >= r[0]) & (l.date_key <= r[1])]
        g = d.groupby("sku_id").agg(Q=("units", "sum"), G=("gross_amount", "sum"), N=("net_amount", "sum"),
                                    C=("cost_amount", "sum"))
        g["P"] = g.G / g.Q
        g["d"] = 1 - g.N / g.G
        g["c"] = g.C / g.Q
        return g, d

    g0, d0 = agg(YTD25)
    g1, d1 = agg(YTD26)
    j = g0.join(g1, lsuffix="0", rsuffix="1", how="inner")
    M0 = (g0.N - g0.C).sum()
    M1 = (g1.N - g1.C).sum()
    Q0, Q1 = j.Q0.sum(), j.Q1.sum()
    m0 = j.P0 * (1 - j.d0) - j.c0
    volume = (Q1 / Q0 - 1) * (j.Q0 * m0).sum()
    mix = (j.Q1 * m0).sum() - Q1 / Q0 * (j.Q0 * m0).sum()
    price = (j.Q1 * (j.P1 - j.P0) * (1 - j.d0)).sum()
    disc = (j.Q1 * j.P1 * (j.d0 - j.d1)).sum()
    cost = -(j.Q1 * (j.c1 - j.c0)).sum()
    other = (M1 - M0) - (volume + mix + price + disc + cost)

    # contribuciones por categoría para costo y descuento
    prods = ctx["products"].set_index("sku_id")
    j["category"] = prods.category.reindex(j.index)
    cost_by_cat = (-(j.Q1 * (j.c1 - j.c0))).groupby(j.category).sum().sort_values()
    price_by_cat = (j.Q1 * (j.P1 - j.P0) * (1 - j.d0)).groupby(j.category).sum()
    # descuento por vendedor (exceso vs año previo)
    def seller_disc(d):
        g = d.groupby("seller_id").agg(G=("gross_amount", "sum"), N=("net_amount", "sum"))
        return 1 - g.N / g.G
    s0, s1 = seller_disc(d0), seller_disc(d1)
    g1s = d1.groupby("seller_id").gross_amount.sum()
    disc_by_seller = (-(s1 - s0) * g1s).sort_values()
    steps = [
        dict(key="m0", label=T("Margen Ene–Nov 2025", "Margin Jan–Nov 2025"), value=M0, kind="total"),
        dict(key="volume", label=T("Volumen", "Volume"), value=volume, kind="delta"),
        dict(key="mix", label=T("Mix de productos", "Product mix"), value=mix, kind="delta"),
        dict(key="price", label=T("Precio de lista", "List price"), value=price, kind="delta"),
        dict(key="discount", label=T("Descuentos", "Discounts"), value=disc, kind="delta"),
        dict(key="cost", label=T("Costo unitario", "Unit cost"), value=cost, kind="delta"),
        dict(key="other", label=T("Otros (SKU nuevos/discont.)", "Other (new/discontinued SKUs)"), value=other, kind="delta"),
        dict(key="m1", label=T("Margen Ene–Nov 2026", "Margin Jan–Nov 2026"), value=M1, kind="total"),
    ]
    top_seller = disc_by_seller.index[0]
    sname = ctx["seller_name"][top_seller]
    share_top = disc_by_seller.iloc[0] / disc_by_seller[disc_by_seller < 0].sum()
    ab = cost_by_cat.get("Abarrotes", 0)
    narrative = T(
        f"El margen bruto pasó de {money(M0)} a {money(M1)} ({(M1 / M0 - 1) * 100:+.1f}%). El volumen aportó {money(volume)} "
        f"y el alza de precios de enero {money(price)}, pero el mayor costo unitario restó {money(-cost)} "
        f"(Abarrotes explica {ab / cost * 100:.0f}%: el alza de costos de abril no se trasladó a precio) y los descuentos "
        f"restaron {money(-disc)}; el {share_top * 100:.0f}% del deterioro en descuentos viene de un solo vendedor ({sname}, {top_seller}).",
        f"Gross margin moved from {money_en(M0)} to {money_en(M1)} ({(M1 / M0 - 1) * 100:+.1f}%). Volume added {money_en(volume)} "
        f"and January's list-price increase {money_en(price)}, but higher unit costs took away {money_en(-cost)} "
        f"(Groceries explain {ab / cost * 100:.0f}%: April's cost increase was not passed through to price) and discounts "
        f"took away {money_en(-disc)}; {share_top * 100:.0f}% of the discount erosion comes from a single sales rep ({sname}, {top_seller}).")
    return dict(steps=steps, narrative=narrative,
                cost_by_category=[dict(category=k, value=v) for k, v in cost_by_cat.items()],
                price_by_category=[dict(category=k, value=v) for k, v in price_by_cat.items()],
                discount_by_seller=[dict(seller_id=k, seller=ctx["seller_name"][k], value=v)
                                    for k, v in disc_by_seller.head(8).items()])


def otif_root_cause(ctx: dict) -> dict:
    o = ctx["orders"]
    o = o[o.status == "Entregado"].copy()
    cause = np.where(o.otif, "ok",
             np.where(~o.on_time & o.credit_blocked, "credit",
             np.where(~o.on_time & o.reinvoiced & (o.reinvoice_stage == "Pre-despacho"), "reinvoice",
             np.where(~o.on_time & (o.delivery_attempts > 1), "failed",
             np.where(~o.on_time, "other", "stockout")))))
    o["cause"] = cause
    tab = pd.crosstab(o.ym, o.cause, normalize="index")
    labels = {"credit": T("Bloqueo de crédito", "Credit hold"), "stockout": T("Quiebre de stock (incompleto)", "Stockout (not in full)"),
              "failed": T("Entrega fallida", "Failed delivery"), "reinvoice": T("Error de facturación", "Invoicing error"),
              "other": T("Otros", "Other")}
    series = {k: [float(tab.loc[m, k]) if k in tab.columns else 0.0 for m in tab.index] for k in labels}
    y26 = o[(o.date_key >= YTD26[0])]
    share = y26[y26.cause != "ok"].cause.value_counts(normalize=True)
    lost_pp = {k: float((y26.cause == k).mean()) for k in labels}
    top = share.index[0]
    allo = ctx["orders"]
    blk = allo[allo.credit_blocked & (allo.date_key >= YTD26[0])]
    appr = 1 - blk.credit_rejected.mean()
    narrative = T(
        f"En 2026 el {(1 - y26.otif.mean()) * 100:.1f}% de los pedidos no fue OTIF. La causa n.º 1 es "
        f"{labels[top]['es'].lower()} ({share.iloc[0] * 100:.0f}% de los incumplimientos), seguida de "
        f"{labels[share.index[1]]['es'].lower()} ({share.iloc[1] * 100:.0f}%). Los bloqueos de crédito no son riesgo real: "
        f"el {appr * 100:.0f}% de los pedidos bloqueados termina aprobándose, pero la revisión manual los saca del corte de despacho de las 16:00.",
        f"In 2026, {(1 - y26.otif.mean()) * 100:.1f}% of orders were not OTIF. Cause #1 is "
        f"{labels[top]['en'].lower()} ({share.iloc[0] * 100:.0f}% of failures), followed by "
        f"{labels[share.index[1]]['en'].lower()} ({share.iloc[1] * 100:.0f}%). Credit holds are not real risk: "
        f"{appr * 100:.0f}% of held orders end up approved, but manual review pushes them past the 4 pm dispatch cutoff.")
    return dict(months=list(tab.index), labels=labels, series=series, share_2026={k: float(share.get(k, 0)) for k in labels},
                pp_2026=lost_pp, approval_rate=appr, narrative=narrative)


def growth_tree(ctx: dict) -> dict:
    o = ctx["orders"]
    o = o[o.status == "Entregado"]

    def parts(d):
        S = d.net_amount.sum(); C = d.customer_id.nunique(); N = len(d)
        return S, C, N / C, S / N

    def decompose(d0, d1):
        S0, C0, F0, T0 = parts(d0)
        S1, C1, F1, T1 = parts(d1)
        L = (S1 - S0) / (np.log(S1) - np.log(S0)) if S1 != S0 else S0
        return dict(S0=S0, S1=S1, customers=L * np.log(C1 / C0), frequency=L * np.log(F1 / F0), ticket=L * np.log(T1 / T0),
                    C0=C0, C1=C1, F0=F0, F1=F1, T0=T0, T1=T1)

    d0 = o[(o.date_key >= YTD25[0]) & (o.date_key <= YTD25[1])]
    d1 = o[(o.date_key >= YTD26[0]) & (o.date_key <= YTD26[1])]
    total = decompose(d0, d1)
    by_zone = []
    for z in sorted(o.zone_id.unique()):
        r = decompose(d0[d0.zone_id == z], d1[d1.zone_id == z])
        r["zone_id"] = z; r["zone"] = ctx["zone_name"][z]
        by_zone.append(r)
    by_channel = []
    for ch in sorted(o.channel.unique()):
        r = decompose(d0[d0.channel == ch], d1[d1.channel == ch])
        r["channel"] = ch
        by_channel.append(r)
    return dict(total=total, by_zone=by_zone, by_channel=by_channel)


def dso_drivers(ctx: dict) -> dict:
    inv = ctx["invoices"].merge(ctx["customers"][["customer_id", "zone_id", "channel"]], on="customer_id")
    inv = inv[inv.credit_terms > 0]
    rows = []
    for eom in [pd.Timestamp("2025-11-30"), CUTOFF]:
        open_ = inv[(inv.issue_date <= eom) & (inv.paid_date.isna() | (inv.paid_date > eom))]
        sales = inv[(inv.issue_date > eom - pd.Timedelta(days=90)) & (inv.issue_date <= eom)].amount.sum()
        g = open_.groupby(["zone_id", "channel"]).amount.sum() / sales * 90
        rows.append(g.rename(eom.strftime("%Y-%m")))
    t = pd.concat(rows, axis=1).fillna(0)
    t["delta"] = t.iloc[:, 1] - t.iloc[:, 0]
    t = t.sort_values("delta", ascending=False)
    top = [dict(zone_id=z, zone=ctx["zone_name"][z], channel=ch, dso_prev=r.iloc[0], dso_now=r.iloc[1], delta=r.delta)
           for (z, ch), r in t.head(10).iterrows()]
    total_delta = t.delta.sum()
    ln = t.loc[("LN", slice(None)), "delta"].sum() if "LN" in t.index.get_level_values(0) else 0
    aging = ctx["aging"].groupby("bucket").amount.sum().sort_index()
    narrative = T(
        f"El DSO subió {total_delta:+.1f} días en 12 meses. Lima Norte explica {ln:+.1f} días "
        f"({ln / total_delta * 100:.0f}% del deterioro), concentrado en mayoristas y minimarkets desde mayo-2026.",
        f"DSO rose {total_delta:+.1f} days in 12 months. Lima Norte explains {ln:+.1f} days "
        f"({ln / total_delta * 100:.0f}% of the deterioration), concentrated in wholesalers and minimarkets since May 2026.")
    return dict(top=top, total_delta=total_delta, narrative=narrative,
                aging=[dict(bucket=k[2:], amount=v) for k, v in aging.items()])


def pareto(ctx: dict) -> dict:
    o = ctx["orders"]
    d = o[(o.date_key >= L12[0])]
    s = d.groupby("customer_id").net_amount.sum().sort_values(ascending=False)
    cum = (s.cumsum() / s.sum()).values
    n = len(s)
    pts = [dict(x=(i + 1) / n, y=float(cum[i])) for i in np.unique(np.linspace(0, n - 1, 60).astype(int))]
    top20 = cum[int(n * 0.2) - 1]
    l = ctx["lines"]
    sk = l[l.date_key >= L12[0]].groupby(["sku_id", "sku", "category"]).agg(sales=("net_amount", "sum"),
                                                                        margin=("cost_amount", "sum")).reset_index()
    sk["margin"] = sk.sales - sk.margin
    sk = sk.sort_values("sales", ascending=False)
    sk["cum"] = sk.sales.cumsum() / sk.sales.sum()
    sk["abc"] = np.where(sk.cum <= 0.8, "A", np.where(sk.cum <= 0.95, "B", "C"))
    return dict(curve=pts, top20_share=top20, customers=n,
                sku_abc=sk.groupby("abc").agg(skus=("sku_id", "size"), sales=("sales", "sum")).reset_index().to_dict("records"),
                sku_scatter=[dict(sku=r.sku, category=r.category, sales=r.sales, margin_pct=r.margin / r.sales, abc=r.abc)
                             for r in sk.itertuples()])


# ============================================================================ cubo del copiloto
def copilot_cube(ctx: dict) -> dict:
    l = ctx["lines"]
    g = l.groupby(["ym", "zone_id", "channel", "category"]).agg(
        s=("net_amount", "sum"), c=("cost_amount", "sum"), g=("gross_amount", "sum"), lo=("lost_amount", "sum"),
        q=("qty_del", "sum")).reset_index()
    months = ctx["months"]
    zones = sorted(l.zone_id.unique()); chans = sorted(l.channel.unique()); cats = sorted(l.category.unique())
    rows = [[months.index(r.ym), zones.index(r.zone_id), chans.index(r.channel), cats.index(r.category),
             round(r.s), round(r.c), round(r.g), round(r.lo), int(r.q)] for r in g.itertuples()]
    o = ctx["orders"]
    og = o.groupby(["ym", "zone_id", "channel"]).agg(
        n=("order_id", "size"), otif=("otif", "sum"), blk=("credit_blocked", "sum"), rei=("reinvoiced", "sum"),
        fail=("delivery_attempts", lambda x: int((x > 1).sum())), cust=("customer_id", "nunique")).reset_index()
    orows = [[months.index(r.ym), zones.index(r.zone_id), chans.index(r.channel), int(r.n), int(r.otif), int(r.blk),
              int(r.rei), int(r.fail), int(r.cust)] for r in og.itertuples()]
    # top clientes y SKUs (L12)
    d = o[o.date_key >= L12[0]]
    tc = d.groupby("customer_id").agg(s=("net_amount", "sum"), n=("order_id", "size")).sort_values("s", ascending=False).head(40)
    cust = ctx["customers"].set_index("customer_id")
    top_customers = [dict(id=i, name=cust.at[i, "customer"], zone=cust.at[i, "zone_id"], channel=cust.at[i, "channel"],
                          sales=r.s, orders=r.n) for i, r in tc.iterrows()]
    ls = l[l.date_key >= L12[0]].groupby(["sku", "category"]).agg(s=("net_amount", "sum"), c=("cost_amount", "sum"),
                                                                 lo=("lost_amount", "sum")).sort_values("s", ascending=False)
    top_skus = [dict(sku=k[0], category=k[1], sales=r.s, margin=r.s - r.c, lost=r.lo) for k, r in ls.head(40).iterrows()]
    return dict(months=months, zones=zones, zone_names=[ctx["zone_name"][z] for z in zones], channels=chans,
                categories=cats, cols=["m", "z", "ch", "cat", "sales", "cogs", "gross", "lost", "units"], rows=rows,
                ocols=["m", "z", "ch", "orders", "otif", "blocked", "reinvoiced", "failed", "customers"], orows=orows,
                top_customers=top_customers, top_skus=top_skus)


def run(ctx: dict) -> None:
    mk = monthly_kpis(ctx)
    ctx["mk"] = mk
    save("overview", overview(ctx, mk) | {"monthly": {c: mk[c].tolist() for c in mk.columns}})
    explain = dict(bridge=margin_bridge(ctx), otif=otif_root_cause(ctx), growth=growth_tree(ctx),
                   dso=dso_drivers(ctx), pareto=pareto(ctx), months=ctx["months"])
    ctx["explain"] = explain
    save("explain", explain)
    save("cube", copilot_cube(ctx))
