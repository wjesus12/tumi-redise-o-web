"""Construye el data warehouse DuckDB (modelo estrella + vistas KPI + controles de calidad)."""
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
DB = ROOT / "data" / "qhatu.duckdb"
SQL = ROOT / "sql"


def build() -> duckdb.DuckDBPyConnection:
    if DB.exists():
        DB.unlink()
    con = duckdb.connect(str(DB))
    for f in sorted(SQL.glob("*.sql")):
        con.execute(f.read_text(encoding="utf-8").replace("{RAW}", RAW.as_posix()))
        print("ejecutado", f.name)
    for (t,) in con.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='main' ORDER BY 1").fetchall():
        n = con.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
        print(f"  {t:<24} {n:>10,}")
    return con


if __name__ == "__main__":
    c = build()
    print(c.execute("SELECT * FROM dq_results").df().to_string())
    print(c.execute("SELECT * FROM v_dso_monthly").df().round(1).to_string())
