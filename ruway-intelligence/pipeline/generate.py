"""
RUWAY · Generador de datos sintéticos de Distribuidora Qhatu S.A.C. (empresa ficticia)

Simula 23 meses (ene-2025 a nov-2026) de una distribuidora peruana de consumo masivo:
clientes, vendedores, catálogo, pedidos, líneas, inventario diario por centro de
distribución, proceso order-to-cash (event log), entregas, facturas y cobranza.

Los datos NO son aleatorios planos: incluyen mecanismos causales realistas y
problemas de negocio "sembrados" que la capa analítica debe descubrir por sí misma:
  1. Límites de crédito desactualizados -> bloqueos manuales -> pedidos fuera de corte.
  2. Pedidos capturados por WhatsApp / televenta -> errores de facturación -> re-trabajo.
  3. Política de reposición estática (sin estacionalidad) -> quiebres en verano.
  4. Deterioro de pago de mayoristas de Lima Norte desde may-2026 -> DSO al alza.
  5. Vendedor con descuentos fuera de política desde mar-2026 -> fuga de margen.
  6. Entregas fallidas en ventana tarde de bodegas de Lima Sur -> costo logístico.
  7. Lote de yogurt con falla de cadena de frío en CD Trujillo (ago-2026) -> devoluciones.
  8. Alza de costos de abarrotes (abr-2026) no trasladada a precio -> margen comprimido.
  9. Clientes que se apagan gradualmente antes de abandonar -> churn predecible.
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 20261130
RNG = np.random.default_rng(SEED)
START = pd.Timestamp("2025-01-01")
END = pd.Timestamp("2026-11-30")
DATES = pd.date_range(START, END, freq="D")
ND = len(DATES)
ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"

HOLIDAYS = pd.to_datetime([
    "2025-01-01", "2025-04-17", "2025-04-18", "2025-05-01", "2025-06-07", "2025-06-29",
    "2025-07-23", "2025-07-28", "2025-07-29", "2025-08-06", "2025-08-30", "2025-10-08",
    "2025-11-01", "2025-12-08", "2025-12-09", "2025-12-25",
    "2026-01-01", "2026-04-02", "2026-04-03", "2026-05-01", "2026-06-07", "2026-06-29",
    "2026-07-23", "2026-07-28", "2026-07-29", "2026-08-06", "2026-08-30", "2026-10-08",
    "2026-11-01",
])

# ----------------------------------------------------------------------------- zonas
ZONES = pd.DataFrame([
    # code, name, cd, growth/yr, km/drop, base km, region
    ("LN", "Lima Norte", "CD-LUR", 0.07, 3.2, 70, "Lima"),
    ("LS", "Lima Sur", "CD-LUR", 0.08, 7.4, 30, "Lima"),
    ("LE", "Lima Este", "CD-LUR", 0.10, 3.8, 60, "Lima"),
    ("LC", "Lima Centro", "CD-LUR", 0.04, 2.1, 55, "Lima"),
    ("CAL", "Callao", "CD-LUR", 0.07, 3.0, 65, "Lima"),
    ("AQP", "Arequipa", "CD-AQP", 0.10, 4.0, 22, "Sur"),
    ("CUS", "Cusco", "CD-AQP", 0.12, 5.5, 30, "Sur"),
    ("TRU", "Trujillo", "CD-TRU", 0.09, 3.6, 24, "Norte"),
    ("CIX", "Chiclayo", "CD-TRU", 0.11, 3.9, 28, "Norte"),
    ("PIU", "Piura", "CD-TRU", 0.18, 4.8, 32, "Norte"),
], columns=["zone_id", "zone", "cd_id", "growth", "km_per_drop", "base_km", "region"])
ZONE_WEIGHTS = np.array([0.15, 0.11, 0.14, 0.10, 0.08, 0.11, 0.06, 0.10, 0.08, 0.07])
CDS = pd.DataFrame([
    ("CD-LUR", "CD Lurín (Lima)"), ("CD-AQP", "CD Arequipa"), ("CD-TRU", "CD Trujillo"),
], columns=["cd_id", "cd_name"])

CHANNELS = pd.DataFrame([
    # channel, share, orders/week, lines/order, qty/line, disc_lo, disc_hi, policy_max
    ("Bodega", 0.55, 0.95, 5, 1.8, 0.00, 0.02, 0.03),
    ("Minimarket", 0.20, 1.20, 9, 3.0, 0.02, 0.04, 0.05),
    ("Mayorista", 0.09, 1.50, 14, 9.0, 0.04, 0.07, 0.08),
    ("Autoservicio", 0.04, 2.10, 22, 8.0, 0.05, 0.08, 0.10),
    ("HORECA", 0.12, 0.85, 7, 2.5, 0.01, 0.03, 0.04),
], columns=["channel", "share", "freq", "lines", "qty", "disc_lo", "disc_hi", "disc_max"]).set_index("channel")

# ----------------------------------------------------------------------------- catálogo
CATALOG = {
    "Bebidas": dict(margin=(0.15, 0.21), season=[1.38, 1.42, 1.25, 1.02, 0.86, 0.80, 0.86, 0.80, 0.86, 0.96, 1.10, 1.32], items=[
        ("Andes Cola", "Gaseosa", ["500ml x12", "1.5L x6", "3L x4", "Zero 500ml x12"], (14, 32)),
        ("Andes Cola", "Gaseosa sabor naranja", ["500ml x12", "1.5L x6"], (14, 28)),
        ("Qocha", "Agua sin gas", ["625ml x15", "2.5L x6", "7L bidón"], (12, 22)),
        ("Qocha", "Agua con gas", ["625ml x15"], (14, 18)),
        ("Tika", "Néctar de durazno", ["1L x6", "300ml x12"], (16, 26)),
        ("Tika", "Néctar de mango", ["1L x6", "300ml x12"], (16, 26)),
        ("Volta", "Bebida energizante", ["400ml x12", "Sugar free 400ml x12"], (28, 36)),
        ("Puna", "Té helado limón", ["500ml x12"], (20, 24)),
        ("Puna", "Bebida rehidratante", ["500ml x12", "1L x6"], (22, 30)),
    ]),
    "Abarrotes": dict(margin=(0.07, 0.11), season=[0.98, 0.95, 1.00, 1.00, 0.98, 0.97, 1.10, 1.00, 0.98, 1.00, 1.04, 1.22], items=[
        ("Sumaq", "Arroz extra", ["5kg", "Saco 49kg", "750g x10"], (22, 165)),
        ("Sumaq", "Arroz superior", ["5kg", "Saco 49kg"], (20, 150)),
        ("Allin", "Aceite vegetal", ["1L x12", "900ml x12", "Bidón 5L"], (55, 98)),
        ("Dulzura", "Azúcar rubia", ["1kg x10", "Saco 50kg"], (32, 160)),
        ("Dulzura", "Azúcar blanca", ["1kg x10"], (36, 40)),
        ("Pacha", "Fideo spaghetti", ["500g x20", "1kg x10"], (38, 46)),
        ("Pacha", "Fideo tallarín", ["500g x20"], (38, 42)),
        ("Mar Azul", "Atún en aceite", ["170g x24", "140g x48"], (95, 160)),
        ("Wari", "Harina sin preparar", ["1kg x10", "Saco 50kg"], (30, 140)),
        ("Wari", "Avena", ["900g x12"], (48, 56)),
        ("Allin", "Mayonesa", ["400g x12", "Sachet 100g x24"], (36, 62)),
        ("Mar Azul", "Sardina en salsa", ["425g x24"], (110, 125)),
    ]),
    "Lácteos": dict(margin=(0.12, 0.16), season=[0.94, 0.94, 0.98, 1.00, 1.04, 1.07, 1.08, 1.06, 1.02, 1.00, 0.98, 0.98], items=[
        ("Killa", "Leche evaporada", ["400g x24", "170g x48"], (78, 98)),
        ("Killa", "Yogurt fresa", ["1L x6", "180g x12"], (26, 30)),
        ("Killa", "Yogurt durazno", ["1L x6", "180g x12"], (26, 30)),
        ("Pampa", "Queso fresco", ["500g x6"], (60, 70)),
        ("Pampa", "Mantequilla", ["200g x12"], (66, 74)),
        ("Killa", "Leche UHT entera", ["1L x12"], (52, 58)),
    ]),
    "Snacks y Galletas": dict(margin=(0.18, 0.24), season=[1.04, 1.04, 1.06, 0.98, 0.96, 0.95, 1.08, 0.98, 0.97, 1.02, 1.02, 1.20], items=[
        ("Chaska", "Galleta de soda", ["6 pack x10", "Familiar x12"], (24, 40)),
        ("Chaska", "Galleta rellena vainilla", ["6 pack x12"], (28, 32)),
        ("Chaska", "Galleta de chocolate", ["6 pack x12", "Familiar x12"], (30, 44)),
        ("Crunchy Andes", "Papas fritas clásicas", ["45g x24", "Familiar x12"], (36, 52)),
        ("Crunchy Andes", "Chifles salados", ["45g x24"], (34, 38)),
        ("Crunchy Andes", "Maní salado", ["40g x24"], (26, 30)),
        ("Tutti", "Caramelos surtidos", ["Bolsa 100u x12"], (40, 46)),
        ("Tutti", "Chocolate con maní", ["30g x24"], (38, 44)),
        ("Tutti", "Chicle menta", ["Display x20"], (22, 26)),
    ]),
    "Limpieza": dict(margin=(0.13, 0.18), season=[1.00, 0.97, 1.00, 0.99, 1.00, 0.98, 1.04, 0.98, 0.99, 1.00, 1.02, 1.12], items=[
        ("Brillo Max", "Detergente en polvo", ["900g x12", "4kg x4", "160g x36"], (48, 96)),
        ("Brillo Max", "Lavavajillas pasta", ["450g x12"], (40, 46)),
        ("Nube", "Lejía tradicional", ["1L x12", "4L x4"], (26, 38)),
        ("Suave Pluma", "Papel higiénico", ["4 rollos x12", "24 rollos x2"], (60, 90)),
        ("Suave Pluma", "Papel toalla", ["2 rollos x12"], (46, 52)),
        ("Nube", "Limpiatodo lavanda", ["900ml x12"], (34, 40)),
    ]),
    "Cuidado Personal": dict(margin=(0.18, 0.26), season=[1.00, 0.98, 1.02, 1.00, 1.10, 0.98, 1.00, 0.98, 0.99, 1.00, 1.02, 1.20], items=[
        ("Aura", "Shampoo", ["400ml x12", "Sachet x48"], (70, 110)),
        ("Aura", "Acondicionador", ["400ml x12"], (72, 80)),
        ("Dentix", "Pasta dental", ["75ml x24", "Triple acción 90ml x24"], (90, 130)),
        ("Frescura", "Jabón de tocador", ["90g x24", "Pack 3u x12"], (44, 60)),
        ("Frescura", "Desodorante roll-on", ["50ml x12"], (80, 92)),
        ("Aura", "Toallas higiénicas", ["10u x24"], (70, 82)),
    ]),
}

SELLER_NAMES = [
    "Luis Quispe", "Rosa Huamán", "Carlos Mamani", "Milagros Flores", "Jorge Ccori", "Patricia Rojas",
    "Miguel Condori", "Ana Chávez", "Ricardo Salazar", "Lucía Paredes", "José Vargas", "Karina Torres",
    "Fernando Apaza", "Gloria Ramos", "Víctor Mendoza", "Sofía Cárdenas", "Raúl Huanca", "Diana Ríos",
    "Héctor Calla", "Elena Ponce", "Marco Gutiérrez", "Verónica Llanos", "Iván Choque", "Silvia Medina",
    "Óscar Inga", "Pilar Cueva", "Andrés Ticona", "Mónica Saavedra", "Daniel Puma", "Carmen Yupanqui",
    "Hugo Tello", "Rocío Alvarado", "Walter Cusi", "Liliana Soto", "Edwin Pari", "Nancy Vilca",
]
SELLERS_PER_ZONE = {"LN": 5, "LS": 4, "LE": 5, "LC": 4, "CAL": 3, "AQP": 4, "CUS": 2, "TRU": 3, "CIX": 3, "PIU": 3}
LEAKY_SELLER = "V-002"          # Lima Norte, descuentos fuera de política desde mar-2026
LEAK_START = pd.Timestamp("2026-03-01")
LN_STRESS_START = pd.Timestamp("2026-05-01")
PRICE_UP = pd.Timestamp("2026-01-15")
COST_UP_ABARROTES = pd.Timestamp("2026-04-01")
YOGURT_ISSUE = (pd.Timestamp("2026-08-08"), pd.Timestamp("2026-08-31"))
EDI_OUTAGE = pd.Timestamp("2026-06-10")
CREDIT_LIMIT: dict = {}

NAME_A = ["Don Lucho", "Santa Rosa", "El Sol", "Doña Carmen", "San Martín", "La Esperanza", "Mi Barrio", "El Progreso",
          "Los Andes", "Virgen de Chapi", "Señor de Luren", "La Económica", "El Chalán", "Las Flores", "San Judas",
          "La Bendición", "El Paisa", "Doña Juana", "Los Olivos", "Mi Tiendita", "El Ahorro", "La Norteñita", "El Misti",
          "El Inca", "La Huerta", "Sarita", "El Puerto", "La Cumbre", "Los Pinos", "Don Pepe", "La Familia", "Santa Elena"]
NAME_B = ["Huamán", "Quispe", "Ramírez", "Torres", "Gonzales", "Castillo", "Mendoza", "Rojas", "Paredes", "Salas",
          "Vega", "Chávez", "Cruz", "Navarro", "Zapata", "Córdova", "Arias", "Benites", "Ccahuana", "Sánchez"]


def month_idx(dates: pd.DatetimeIndex) -> np.ndarray:
    return (dates.year - START.year) * 12 + dates.month - 1


def build_products() -> pd.DataFrame:
    rows = []
    n = 0
    for cat, spec in CATALOG.items():
        for brand, prod, presentations, (plo, phi) in spec["items"]:
            for k, pres in enumerate(presentations):
                n += 1
                price = round(float(RNG.uniform(plo, phi)) if len(presentations) > 1 else (plo + phi) / 2, 1)
                margin = float(RNG.uniform(*spec["margin"]))
                rows.append(dict(
                    sku_id=f"SKU-{n:03d}", sku=f"{brand} {prod} {pres}", brand=brand, product=prod,
                    category=cat, list_price=price, unit_cost=round(price * (1 - margin), 2),
                    lead_time_days=int(RNG.choice([3, 4, 5, 6, 7, 10], p=[.15, .25, .25, .15, .12, .08])),
                    popularity=float(RNG.pareto(1.3) + 0.25) * (1.6 if k == 0 else 1.0),
                    qty_factor=float(np.clip(RNG.lognormal(0, 0.35), 0.4, 2.2)),
                ))
    df = pd.DataFrame(rows)
    df.loc[df["sku"].str.contains("Saco|Bidón 5L|4kg"), "qty_factor"] *= 0.35
    # ABC por popularidad*precio
    val = (df.popularity * df.list_price).sort_values(ascending=False)
    cum = val.cumsum() / val.sum()
    df["abc"] = pd.Series(np.where(cum <= 0.8, "A", np.where(cum <= 0.95, "B", "C")), index=cum.index).reindex(df.index)
    return df


def build_sellers() -> pd.DataFrame:
    rows, k = [], 0
    for z, n in SELLERS_PER_ZONE.items():
        for _ in range(n):
            rows.append(dict(seller_id=f"V-{k + 1:03d}", seller=SELLER_NAMES[k], zone_id=z))
            k += 1
    return pd.DataFrame(rows)


def build_customers(sellers: pd.DataFrame, n: int = 1100) -> pd.DataFrame:
    zone_ids = RNG.choice(ZONES.zone_id, size=n, p=ZONE_WEIGHTS)
    channels = RNG.choice(CHANNELS.index, size=n, p=CHANNELS.share.values)
    rows, used = [], set()
    for i in range(n):
        ch, z = channels[i], zone_ids[i]
        while True:
            if ch == "Bodega":
                name = f"Bodega {RNG.choice(NAME_A)}"
            elif ch == "Minimarket":
                name = f"Minimarket {RNG.choice(NAME_A)}"
            elif ch == "Mayorista":
                name = f"Comercial {RNG.choice(NAME_B)} E.I.R.L."
            elif ch == "Autoservicio":
                name = f"Autoservicios {RNG.choice(['Qhapaq', 'Ñan', 'Kusi', 'Tambo Real', 'Precio Justo', 'Market Andino', 'SuperAhorro', 'Mercadito'])}"
            else:
                name = f"{RNG.choice(['Restaurante', 'Pollería', 'Cevichería', 'Hotel', 'Chifa', 'Cafetería'])} {RNG.choice(NAME_A)}"
            name = f"{name} {ZONES.set_index('zone_id').loc[z, 'zone'].split()[-1]}"
            if name not in used:
                break
            name = f"{name} {RNG.integers(2, 99)}"
            if name not in used:
                break
        used.add(name)
        cand = sellers[sellers.zone_id == z].seller_id.values
        risk = float(RNG.beta(2.0, 6.0))
        if ch == "Bodega":
            terms = int(RNG.choice([0, 7, 15], p=[0.62, 0.18, 0.20]))
        elif ch == "Minimarket":
            terms = int(RNG.choice([0, 15, 30], p=[0.25, 0.45, 0.30]))
        elif ch == "Mayorista":
            terms = int(RNG.choice([30, 45], p=[0.55, 0.45]))
        elif ch == "Autoservicio":
            terms = int(RNG.choice([45, 60], p=[0.6, 0.4]))
        else:
            terms = int(RNG.choice([0, 15, 30], p=[0.4, 0.35, 0.25]))
        start = START - pd.Timedelta(days=int(RNG.integers(30, 2000))) if RNG.random() < 0.88 else \
            START + pd.Timedelta(days=int(RNG.integers(15, ND - 60)))
        rows.append(dict(
            customer_id=f"C{i + 1:05d}", customer=name, channel=ch, zone_id=z,
            seller_id=str(RNG.choice(cand)), credit_terms=terms, risk_latent=risk,
            size=float(np.clip(RNG.lognormal(0, 0.45), 0.35, 3.5)),
            growth=float(RNG.normal(ZONES.set_index("zone_id").loc[z, "growth"] * 0.85, 0.05)),
            start_date=start,
        ))
    df = pd.DataFrame(rows)
    # churn: abandonos graduales
    df["churn_date"] = pd.NaT
    elig = df.index[(df.start_date < pd.Timestamp("2026-05-01"))]
    p = np.full(len(elig), 0.10)
    ln_may = ((df.loc[elig, "zone_id"] == "LN") & (df.loc[elig, "channel"].isin(["Mayorista", "Minimarket"]))).values
    p[ln_may] = 0.33
    p += df.loc[elig, "risk_latent"].values * 0.12
    churners = elig[RNG.random(len(elig)) < p]
    for i in churners:
        lo = max(df.at[i, "start_date"], START) + pd.Timedelta(days=120)
        if ln_may[list(elig).index(i)]:
            lo = max(lo, pd.Timestamp("2026-06-15"))
        hi = END + pd.Timedelta(days=60)  # algunos aún no terminan de irse -> riesgo actual
        if lo >= hi:
            continue
        df.at[i, "churn_date"] = lo + pd.Timedelta(days=int(RNG.integers(0, (hi - lo).days)))
    return df


def customer_activity(c: pd.Series) -> np.ndarray:
    """Multiplicador diario de actividad: crecimiento, inicio y decaimiento previo al churn."""
    t = np.arange(ND) / 365.0
    act = (1 + c.growth) ** t
    act[DATES < c.start_date] = 0.0
    if pd.notna(c.churn_date):
        d = (c.churn_date - DATES).days.values.astype(float)
        decay = np.clip(d / 80.0, 0, 1)  # 80 días de apagado gradual
        act *= np.where(d > 80, 1.0, decay)
    return act


def generate():
    RAW.mkdir(parents=True, exist_ok=True)
    products = build_products()
    sellers = build_sellers()
    customers = build_customers(sellers)
    zones = ZONES.copy()
    zcd = zones.set_index("zone_id").cd_id
    customers["cd_id"] = customers.zone_id.map(zcd)

    dow = DATES.dayofweek.values
    dow_f = np.array([1.18, 1.0, 1.05, 0.98, 1.08, 0.86, 0.10])[dow]
    hol = DATES.isin(HOLIDAYS)
    mi = DATES.month.values - 1
    general_season = np.array([1.02, 1.0, 1.0, 0.98, 0.98, 0.95, 1.07, 0.97, 0.97, 1.0, 1.03, 1.16])[mi]
    day_factor = dow_f * general_season * np.where(hol, 0.25, 1.0)

    # ---------------------------------------------------------------- pedidos (cabecera)
    order_rows = []
    for c in customers.itertuples(index=False):
        ch = CHANNELS.loc[c.channel]
        act = customer_activity(pd.Series(c._asdict()))
        lam = ch.freq / 6.0 * day_factor * act * (0.75 + 0.25 * c.size)
        if c.seller_id == LEAKY_SELLER:
            lam = lam * np.where(DATES >= LEAK_START, 1.12, 1.0)
        p = 1 - np.exp(-lam)
        hits = np.nonzero(RNG.random(ND) < p)[0]
        for d in hits:
            order_rows.append((c.customer_id, d, act[d]))
    orders = pd.DataFrame(order_rows, columns=["customer_id", "day", "act"])
    orders = orders.merge(customers[["customer_id", "channel", "zone_id", "cd_id", "seller_id", "credit_terms", "size", "risk_latent"]],
                          on="customer_id")
    orders["order_date"] = DATES[orders.day.values]
    # canal de captura
    yr = (orders.order_date >= pd.Timestamp("2026-01-01")).values
    cap = np.empty(len(orders), dtype=object)
    for chn in CHANNELS.index:
        m = (orders.channel == chn).values
        if chn == "Autoservicio":
            cap[m] = "EDI"
            continue
        if chn == "Mayorista":
            opts, p25, p26 = ["App vendedor", "Portal B2B", "WhatsApp", "Televenta"], [.45, .20, .20, .15], [.45, .28, .16, .11]
        else:
            opts, p25, p26 = ["App vendedor", "WhatsApp", "Televenta"], [.62, .22, .16], [.66, .21, .13]
        cap[m & ~yr] = RNG.choice(opts, size=(m & ~yr).sum(), p=p25)
        cap[m & yr] = RNG.choice(opts, size=(m & yr).sum(), p=p26)
    orders["capture_channel"] = cap
    # hora de creación
    hrs = np.where(orders.capture_channel == "EDI", RNG.uniform(5.5, 7.5, len(orders)),
                   np.clip(RNG.normal(12.2, 3.0, len(orders)), 7.5, 20.5))
    # caída EDI: pedidos del 10-jun-2026 llegan el 11-jun 09:00
    edi_out = (orders.capture_channel == "EDI") & (orders.order_date == EDI_OUTAGE)
    orders.loc[edi_out, "day"] += 1
    orders.loc[edi_out, "order_date"] = EDI_OUTAGE + pd.Timedelta(days=1)
    hrs[edi_out.values] = 9.0
    orders["created_ts"] = orders.order_date + pd.to_timedelta(hrs, unit="h")
    orders = orders.sort_values(["created_ts"]).reset_index(drop=True)
    orders["order_id"] = [f"P{i + 1:06d}" for i in range(len(orders))]
    print(f"pedidos: {len(orders):,}")

    # ---------------------------------------------------------------- líneas
    ncat = products.category.values
    season_mat = np.stack([np.array(CATALOG[c]["season"]) for c in ncat])  # sku x 12
    pop = products.popularity.values
    affinity = {
        "Bodega": {"Bebidas": 1.2, "Abarrotes": 1.0, "Snacks y Galletas": 1.3, "Lácteos": 1.0, "Limpieza": 0.9, "Cuidado Personal": 0.8},
        "Minimarket": {"Bebidas": 1.0, "Abarrotes": 1.0, "Snacks y Galletas": 1.1, "Lácteos": 1.0, "Limpieza": 1.0, "Cuidado Personal": 1.1},
        "Mayorista": {"Bebidas": 0.9, "Abarrotes": 1.6, "Snacks y Galletas": 0.8, "Lácteos": 1.0, "Limpieza": 1.0, "Cuidado Personal": 0.9},
        "Autoservicio": {"Bebidas": 1.0, "Abarrotes": 1.0, "Snacks y Galletas": 1.0, "Lácteos": 1.1, "Limpieza": 1.1, "Cuidado Personal": 1.2},
        "HORECA": {"Bebidas": 1.7, "Abarrotes": 1.4, "Snacks y Galletas": 0.4, "Lácteos": 0.9, "Limpieza": 0.8, "Cuidado Personal": 0.2},
    }
    o_month = orders.order_date.dt.month.values - 1
    line_order, line_sku, line_qty = [], [], []
    for chn in CHANNELS.index:
        aff = np.array([affinity[chn][c] for c in ncat])
        for m in range(12):
            idx = np.nonzero(((orders.channel == chn).values) & (o_month == m))[0]
            if len(idx) == 0:
                continue
            w = pop * aff * season_mat[:, m]
            w = w / w.sum()
            nl = np.clip(1 + RNG.poisson(CHANNELS.loc[chn, "lines"] - 1, len(idx)), 1, len(products) - 1)
            for oi, k in zip(idx, nl):
                skus = RNG.choice(len(products), size=k, replace=False, p=w)
                line_order.append(np.full(k, oi))
                line_sku.append(skus)
    line_order = np.concatenate(line_order)
    line_sku = np.concatenate(line_sku)
    o = orders.iloc[line_order]
    base_q = CHANNELS.qty.reindex(o.channel).values * products.qty_factor.values[line_sku] * \
        (0.6 + 0.4 * o["size"].values) * np.maximum(o.act.values, 0.05) ** 0.25
    seas = season_mat[line_sku, o.order_date.dt.month.values - 1]
    qty = np.maximum(1, np.round(RNG.lognormal(np.log(base_q * seas ** 1.0), 0.45))).astype(int)
    lines = pd.DataFrame(dict(order_idx=line_order, sku_idx=line_sku, qty_req=qty))
    lines["day"] = orders.day.values[line_order]
    lines["cd_id"] = orders.cd_id.values[line_order]
    print(f"líneas: {len(lines):,}")

    # ---------------------------------------------------------------- inventario (política estática actual)
    cd_list = list(CDS.cd_id)
    cd_i = pd.Series(range(3), index=cd_list)
    lines["cd_i"] = cd_i.reindex(lines.cd_id).values
    demand = np.zeros((len(products), 3, ND))
    np.add.at(demand, (lines.sku_idx.values, lines.cd_i.values, lines.day.values), lines.qty_req.values)
    lt = products.lead_time_days.values
    inv = simulate_inventory(demand, lt, policy="static")
    fill = inv["fill"]
    lines["fill"] = fill[lines.sku_idx.values, lines.cd_i.values, lines.day.values]
    lines["qty_del"] = np.floor(lines.qty_req * lines.fill + 1e-9).astype(int)

    # ---------------------------------------------------------------- precios, descuentos, costos
    od = orders.order_date.values[line_order]
    od = pd.DatetimeIndex(od)
    price = products.list_price.values[line_sku] * np.where(od >= PRICE_UP, 1.04, 1.0)
    cost = products.unit_cost.values[line_sku] * np.where(od >= pd.Timestamp("2026-01-01"), 1.03, 1.0)
    is_ab = (products.category.values[line_sku] == "Abarrotes")
    cost = cost * np.where(is_ab & (od >= COST_UP_ABARROTES), 1.04, 1.0)
    chs = o.channel.values
    dlo = CHANNELS.disc_lo.reindex(chs).values
    dhi = CHANNELS.disc_hi.reindex(chs).values
    disc = RNG.uniform(dlo, dhi)
    leak = (o.seller_id.values == LEAKY_SELLER) & (od >= LEAK_START) & np.isin(chs, ["Mayorista", "Minimarket", "Bodega"])
    disc = np.where(leak, disc + RNG.uniform(0.08, 0.12, len(disc)), disc)
    lines["list_price"] = np.round(price, 2)
    lines["disc_pct"] = np.round(disc, 4)
    lines["net_price"] = np.round(price * (1 - disc), 2)
    lines["unit_cost"] = np.round(cost, 2)
    # devoluciones
    ret_p = np.full(len(lines), 0.004)
    yog = products["product"].values[line_sku] == "Yogurt fresa"
    yog_issue = yog & (lines.cd_id.values == "CD-TRU") & (od >= YOGURT_ISSUE[0]) & (od <= YOGURT_ISSUE[1])
    ret_p[yog_issue] = 0.42
    ret = RNG.random(len(lines)) < ret_p
    lines["qty_ret"] = np.where(ret, np.maximum(1, np.round(lines.qty_del * RNG.uniform(0.2, 1.0, len(lines)))), 0).astype(int)
    lines.loc[lines.qty_del == 0, "qty_ret"] = 0
    lines["ret_reason"] = np.where(yog_issue & ret, "Producto en mal estado", np.where(ret, RNG.choice(
        ["Producto dañado", "Pedido duplicado", "Vencimiento cercano", "Error de despacho"], len(lines)), ""))
    lines["net_amount"] = np.round((lines.qty_del - lines.qty_ret) * lines.net_price, 2)
    lines["cost_amount"] = np.round((lines.qty_del - lines.qty_ret) * lines.unit_cost, 2)
    lines["gross_amount"] = np.round((lines.qty_del - lines.qty_ret) * lines.list_price, 2)
    lines["lost_amount"] = np.round((lines.qty_req - lines.qty_del) * lines.net_price, 2)
    lines["order_id"] = orders.order_id.values[line_order]
    lines["sku_id"] = products.sku_id.values[line_sku]

    agg = lines.groupby("order_idx").agg(net_amount=("net_amount", "sum"), cost_amount=("cost_amount", "sum"),
                                         gross_amount=("gross_amount", "sum"), lost_amount=("lost_amount", "sum"),
                                         qty_req=("qty_req", "sum"), qty_del=("qty_del", "sum"), n_lines=("sku_id", "size"))
    for col in agg.columns:
        orders[col] = agg[col].reindex(range(len(orders))).fillna(0).values
    orders["req_amount"] = orders.net_amount + orders.lost_amount

    # ---------------------------------------------------------------- proceso order-to-cash
    events, invoices, attempts = simulate_o2c(orders, customers)

    # ---------------------------------------------------------------- persistencia
    customers_out = customers.drop(columns=["risk_latent", "size", "growth"]).copy()
    customers_out["credit_limit"] = pd.Series(CREDIT_LIMIT).reindex(customers_out.customer_id).fillna(0).round(-2).values
    customers_out["churn_date"] = customers_out["churn_date"]  # verdad terreno (solo para auditoría del modelo)
    orders_out = orders.drop(columns=["day", "act", "size", "risk_latent"])
    # pedidos rechazados por crédito: no se despachan -> líneas en cero y demanda perdida
    rej_ids = set(orders.loc[orders.credit_rejected, "order_id"])
    rj = lines.order_id.isin(rej_ids)
    lines = lines[~rj]  # nunca se despachan: su demanda queda registrada en la cabecera (lost_amount)
    lines_out = lines[["order_id", "sku_id", "cd_id", "qty_req", "qty_del", "qty_ret", "ret_reason", "list_price",
                       "disc_pct", "net_price", "unit_cost", "net_amount", "cost_amount", "gross_amount", "lost_amount"]]
    inv_df = inventory_frame(inv, products, cd_list)

    products.drop(columns=["popularity", "qty_factor"]).to_parquet(RAW / "products.parquet")
    sellers.to_parquet(RAW / "sellers.parquet")
    customers_out.to_parquet(RAW / "customers.parquet")
    zones.to_parquet(RAW / "zones.parquet")
    CDS.to_parquet(RAW / "cds.parquet")
    orders_out.to_parquet(RAW / "orders.parquet")
    lines_out.to_parquet(RAW / "order_lines.parquet")
    inv_df.to_parquet(RAW / "inventory_daily.parquet")
    events.to_parquet(RAW / "event_log.parquet")
    invoices.to_parquet(RAW / "invoices.parquet")
    attempts.to_parquet(RAW / "delivery_attempts.parquet")
    np.save(RAW / "demand.npy", demand)
    print("ok ->", RAW)


# =============================================================================== inventario
def simulate_inventory(demand: np.ndarray, lead_time: np.ndarray, policy: str = "static", z: float = 1.40,
                       forecast: np.ndarray | None = None, review: int = 7, cover_days: int = 14) -> dict:
    """Simulación diaria (s, Q) con ventas perdidas. demand: sku x cd x día.

    static : s y Q fijos calculados con la demanda promedio anual (sin estacionalidad),
             como hace hoy la empresa (parámetros revisados una vez al año).
    dynamic: s y Q se recalculan cada semana con el pronóstico de las próximas semanas.
    """
    S, C, T = demand.shape
    lt = lead_time[:, None].astype(int) * np.ones((1, C), dtype=int)
    base = demand[:, :, :365].mean(axis=2) * 1.02      # parámetros fijados con la demanda promedio anual
    sd = demand[:, :, :365].std(axis=2)
    s_static = base * lt + z * sd * np.sqrt(lt)
    q_static = np.maximum(base * cover_days, 1)
    stock = s_static + q_static * 0.6
    pipeline = np.zeros((S, C, T + 30))
    fill = np.ones((S, C, T))
    stock_end = np.zeros((S, C, T))
    sold = np.zeros((S, C, T))
    s_cur, q_cur = s_static.copy(), q_static.copy()
    for t in range(T):
        stock = stock + pipeline[:, :, t]
        if policy == "dynamic" and t % review == 0 and forecast is not None:
            hz = min(T, t + 28)
            fmean = forecast[:, :, t:hz].mean(axis=2)
            fsd = np.maximum(forecast[:, :, t:hz].std(axis=2), sd * 0.6)
            s_cur = fmean * lt + z * fsd * np.sqrt(lt)
            q_cur = np.maximum(fmean * cover_days, 1)
        d = demand[:, :, t]
        s_ = np.minimum(stock, d)
        with np.errstate(divide="ignore", invalid="ignore"):
            fill[:, :, t] = np.where(d > 0, s_ / d, 1.0)
        sold[:, :, t] = s_
        stock = stock - s_
        on_order = pipeline[:, :, t + 1:].sum(axis=2)
        need = (stock + on_order) <= s_cur
        if need.any():
            si, ci = np.nonzero(need)
            arr = t + lt[si, ci]
            ok = arr < T + 30
            np.add.at(pipeline, (si[ok], ci[ok], arr[ok]), q_cur[si[ok], ci[ok]])
        stock_end[:, :, t] = stock
    return dict(fill=fill, stock_end=stock_end, sold=sold, demand=demand)


def inventory_frame(inv: dict, products: pd.DataFrame, cd_list: list) -> pd.DataFrame:
    S, C, T = inv["demand"].shape
    si, ci, ti = np.meshgrid(np.arange(S), np.arange(C), np.arange(T), indexing="ij")
    df = pd.DataFrame(dict(
        sku_id=products.sku_id.values[si.ravel()], cd_id=np.array(cd_list)[ci.ravel()], date=DATES[ti.ravel()],
        demand_units=inv["demand"].ravel(), sold_units=inv["sold"].ravel(), stock_end_units=inv["stock_end"].ravel(),
    ))
    df["unit_cost"] = products.unit_cost.values[si.ravel()]
    return df


# =============================================================================== order to cash
def add_work_hours(ts: pd.Timestamp, hours: float) -> pd.Timestamp:
    """Suma horas hábiles (L-S 08:00-18:00)."""
    cur = ts
    if cur.hour < 8:
        cur = cur.normalize() + pd.Timedelta(hours=8)
    if cur.hour >= 18:
        cur = cur.normalize() + pd.Timedelta(days=1, hours=8)
    remaining = hours
    while remaining > 0:
        if cur.dayofweek == 6 or cur.normalize() in HOLIDAYS:
            cur = cur.normalize() + pd.Timedelta(days=1, hours=8)
            continue
        end_day = cur.normalize() + pd.Timedelta(hours=18)
        avail = (end_day - cur).total_seconds() / 3600
        if remaining <= avail:
            return cur + pd.Timedelta(hours=remaining)
        remaining -= avail
        cur = cur.normalize() + pd.Timedelta(days=1, hours=8)
    return cur


def next_business_day(d: pd.Timestamp, n: int = 1) -> pd.Timestamp:
    d = d.normalize()
    k = 0
    while k < n:
        d = d + pd.Timedelta(days=1)
        if d.dayofweek != 6 and d not in HOLIDAYS:
            k += 1
    return d


def simulate_o2c(orders: pd.DataFrame, customers: pd.DataFrame):
    cust = customers.set_index("customer_id")
    reinv_p = {"App vendedor": 0.015, "Portal B2B": 0.012, "EDI": 0.008, "WhatsApp": 0.115, "Televenta": 0.072}
    cutoff_h = 16
    zone_fail = {"LS": 0.135, "LE": 0.075, "LN": 0.05, "CUS": 0.06}
    zone_tbl = ZONES.set_index("zone_id")

    # límite de crédito: definido al alta (compras mensuales esperadas 2024) y no actualizado
    first_year = orders[orders.order_date < pd.Timestamp("2025-04-01")]
    monthly = first_year.groupby("customer_id").net_amount.sum() / 3
    credit_limit = {}
    for cid, c in cust.iterrows():
        if c.credit_terms == 0:
            continue
        m = monthly.get(cid, np.nan)
        if np.isnan(m) or m <= 0:
            m = orders.loc[orders.customer_id == cid, "net_amount"].head(4).sum()
        credit_limit[cid] = max(1500.0, m * max(c.credit_terms, 15) / 30 * 1.55)
    CREDIT_LIMIT.clear(); CREDIT_LIMIT.update(credit_limit)

    ev = []  # (case, activity, ts, resource)
    inv_rows, att_rows = [], []
    o = orders
    n = len(o)
    blocked = np.zeros(n, bool); approval_h = np.zeros(n); rejected = np.zeros(n, bool)
    reinv = np.zeros(n, bool); reinv_stage = np.empty(n, dtype=object)
    promised = np.empty(n, dtype="datetime64[ns]"); delivered = np.empty(n, dtype="datetime64[ns]")
    attempts_n = np.zeros(n, int); window = np.empty(n, dtype=object); fail_reason = np.empty(n, dtype=object)
    paid_date = np.empty(n, dtype="datetime64[ns]"); due_date = np.empty(n, dtype="datetime64[ns]")
    block_reason = np.empty(n, dtype=object)

    rnd = RNG.random((n, 12))
    open_inv: dict[str, list] = {}
    analysts = ["Analista Créditos 1", "Analista Créditos 2"]
    for i in range(n):
        r = o.iloc[i] if False else None
        cid = o.customer_id.iat[i]; ch = o.channel.iat[i]; z = o.zone_id.iat[i]
        ts = o.created_ts.iat[i]; amt = o.net_amount.iat[i]; terms = o.credit_terms.iat[i]
        cap = o.capture_channel.iat[i]; risk = o.risk_latent.iat[i]
        case = o.order_id.iat[i]
        ev.append((case, "Pedido registrado", ts, cap))
        t = ts + pd.Timedelta(minutes=2)
        ev.append((case, "Validación automática de crédito", t, "Sistema ERP"))
        # ---- crédito
        if terms > 0:
            lst = open_inv.setdefault(cid, [])
            lst[:] = [x for x in lst if x[1] > ts]          # pendientes de pago a la fecha
            exposure = sum(x[0] for x in lst)
            overdue = any((x[2] + pd.Timedelta(days=15) < ts) for x in lst)
            lim = credit_limit.get(cid, 1e12)
            if exposure + amt > lim or overdue:
                blocked[i] = True
                block_reason[i] = "Deuda vencida" if overdue else "Excede línea de crédito"
                ev.append((case, "Bloqueo por crédito", t + pd.Timedelta(minutes=1), "Sistema ERP"))
                base = np.exp(np.log(3.2) + 0.75 * RNG.standard_normal())
                if ts.dayofweek == 0:
                    base *= 1.6
                if ts.day >= 26:
                    base *= 1.4
                approval_h[i] = base
                t = add_work_hours(t, base)
                rejected[i] = rnd[i, 0] < (0.03 + 0.10 * risk)
                ev.append((case, "Rechazo de crédito" if rejected[i] else "Aprobación manual de crédito", t,
                           analysts[int(rnd[i, 1] * 2)]))
                if rejected[i]:
                    continue
        # ---- promesa y picking
        eff = ts.normalize() if ts.hour < cutoff_h else ts.normalize() + pd.Timedelta(days=1)
        if eff.dayofweek == 6 or eff in HOLIDAYS:
            eff = next_business_day(eff, 0) if False else eff
        prom = next_business_day(eff - pd.Timedelta(days=1), 1) if (eff.dayofweek == 6 or eff in HOLIDAYS) else eff
        prom = next_business_day(prom, 1)
        promised[i] = prom
        pick_day = t.normalize() if t.hour < cutoff_h else t.normalize() + pd.Timedelta(days=1)
        while pick_day.dayofweek == 6 or pick_day in HOLIDAYS:
            pick_day += pd.Timedelta(days=1)
        if pick_day < eff:
            pick_day = eff if eff.dayofweek != 6 else eff + pd.Timedelta(days=1)
        pick_ts = pick_day + pd.Timedelta(hours=float(20 + rnd[i, 2] * 4.5))
        ev.append((case, "Picking y packing", pick_ts, o.cd_id.iat[i]))
        inv_ts = pick_ts + pd.Timedelta(minutes=float(20 + rnd[i, 3] * 40))
        ev.append((case, "Emisión de factura electrónica", inv_ts, "Facturación"))
        disp_day = next_business_day(pick_day, 1)
        reinv[i] = rnd[i, 4] < reinv_p[cap]
        if reinv[i]:
            if rnd[i, 5] < 0.6:
                reinv_stage[i] = "Pre-despacho"
                a_ts = disp_day + pd.Timedelta(hours=float(6 + rnd[i, 6]))
                ev.append((case, "Anulación de factura", a_ts, "Facturación"))
                ev.append((case, "Re-emisión de factura", a_ts + pd.Timedelta(hours=float(1 + rnd[i, 7] * 3)), "Facturación"))
                disp_day = next_business_day(disp_day, 1)
            else:
                reinv_stage[i] = "En entrega"
        # ---- despacho y entregas
        if ch == "Bodega":
            win = "PM" if rnd[i, 8] < 0.55 else "AM"
        else:
            win = "PM" if rnd[i, 8] < 0.25 else "AM"
        window[i] = win
        fail_p = 0.025
        if win == "PM" and ch == "Bodega":
            fail_p = zone_fail.get(z, 0.045)
        if terms == 0:
            fail_p += 0.015
        k = 0
        d_day = disp_day
        delivered_ok = None
        while k < 4:
            k += 1
            ev.append((case, "Despacho a ruta" if k == 1 else "Re-despacho a ruta",
                       d_day + pd.Timedelta(hours=float(6.3 + RNG.random() * 1.5)), f"Flota {z}"))
            dts = d_day + pd.Timedelta(hours=float((8.5 if win == "AM" else 13.2) + RNG.random() * 4.3))
            fail = RNG.random() < fail_p
            reason = None
            if k == 1 and reinv[i] and reinv_stage[i] == "En entrega":
                fail, reason = True, "Factura con error"
            elif fail:
                reason = RNG.choice(["Cliente cerrado", "Sin efectivo / no recibe", "Dirección no ubicada", "Rechazo por producto"],
                                    p=[0.62, 0.18, 0.08, 0.12] if win == "PM" else [0.35, 0.30, 0.15, 0.20])
            att_rows.append((case, k, d_day, z, win, ch, "Fallida" if fail else "Entregada", reason or ""))
            if fail:
                ev.append((case, "Entrega fallida", dts, f"Flota {z}"))
                if reason == "Factura con error":
                    ev.append((case, "Anulación de factura", dts + pd.Timedelta(hours=2), "Facturación"))
                    ev.append((case, "Re-emisión de factura", dts + pd.Timedelta(hours=4), "Facturación"))
                fail_reason[i] = reason
                ev.append((case, "Reprogramación de entrega", dts + pd.Timedelta(minutes=30), "Torre de control"))
                d_day = next_business_day(d_day, 1)
                fail_p = 0.03
                continue
            delivered_ok = dts
            ev.append((case, "Entrega confirmada", dts, f"Flota {z}"))
            break
        attempts_n[i] = k
        if delivered_ok is None:
            delivered_ok = dts
        delivered[i] = delivered_ok
        # ---- factura y cobro
        inv_date = delivered_ok.normalize()
        due = inv_date + pd.Timedelta(days=int(terms))
        due_date[i] = due
        if terms == 0:
            pay = inv_date + pd.Timedelta(days=int(RNG.random() < 0.03) * int(RNG.integers(1, 6)))
        else:
            mu = -3 + 34 * risk ** 1.6
            if z == "LN" and ch in ("Mayorista", "Minimarket") and inv_date >= LN_STRESS_START:
                mu += 16 + 14 * ((inv_date - LN_STRESS_START).days / 200)
            if ch == "Mayorista" and inv_date >= LN_STRESS_START:
                mu += 6
            if reinv[i] and reinv_stage[i] == "En entrega":
                mu += 6
            delay = max(-6, round(RNG.normal(mu, 5 + 6 * risk)))
            if RNG.random() < 0.0012 * (1 + 10 * risk ** 2):
                delay = 400  # incobrable
            pay = due + pd.Timedelta(days=int(delay))
        paid_date[i] = pay
        if terms > 0:
            open_inv.setdefault(cid, []).append((amt, pay, due))
        if pay <= END:
            pay_ts = (delivered_ok + pd.Timedelta(minutes=float(5 + RNG.random() * 40))) if pay == inv_date \
                else pay + pd.Timedelta(hours=float(9 + RNG.random() * 8))
            ev.append((case, "Cobro registrado", pay_ts, "Cobranza en ruta" if pay == inv_date else "Tesorería"))
        inv_rows.append((f"F{i + 1:06d}", case, cid, inv_date, due, amt, pay if pay <= END else pd.NaT, terms))

    o["credit_blocked"] = blocked
    o["block_reason"] = block_reason
    o["approval_hours"] = np.round(approval_h, 2)
    o["credit_rejected"] = rejected
    o["reinvoiced"] = reinv
    o["reinvoice_stage"] = reinv_stage
    o["delivery_window"] = window
    o["promised_date"] = promised
    o["delivered_ts"] = delivered
    o["delivery_attempts"] = attempts_n
    o["fail_reason"] = fail_reason
    o["status"] = np.where(rejected, "Cancelado", "Entregado")
    o.loc[rejected, ["net_amount", "cost_amount", "gross_amount", "qty_del"]] = 0
    o.loc[rejected, "lost_amount"] = o.loc[rejected, "req_amount"]
    dd = pd.to_datetime(o.delivered_ts).dt.normalize()
    o["on_time"] = (~rejected) & (dd <= pd.to_datetime(o.promised_date))
    o["in_full"] = (~rejected) & (o.qty_del >= 0.98 * o.qty_req)
    o["otif"] = o.on_time & o.in_full
    events = pd.DataFrame([e for e in ev if e is not None], columns=["case_id", "activity", "ts", "resource"])
    events = events[events.ts <= END + pd.Timedelta(days=1)]
    invoices = pd.DataFrame(inv_rows, columns=["invoice_id", "order_id", "customer_id", "issue_date", "due_date", "amount",
                                               "paid_date", "credit_terms"])
    attempts = pd.DataFrame(att_rows, columns=["order_id", "attempt", "date", "zone_id", "window", "channel", "result", "reason"])
    print(f"eventos: {len(events):,} · facturas: {len(invoices):,} · intentos: {len(attempts):,}")
    return events, invoices, attempts


if __name__ == "__main__":
    generate()
