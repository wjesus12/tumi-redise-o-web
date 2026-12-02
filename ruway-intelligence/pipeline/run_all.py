"""Orquestador: datos sintéticos -> DWH DuckDB -> analítica/IA -> JSON para la web."""
import sys
import time

import a_core
from common import load_all

STEPS = sys.argv[1:] or ["core", "detect", "predict", "process", "simulate", "meta"]

if __name__ == "__main__":
    t0 = time.time()
    if "gen" in STEPS:
        import generate; generate.generate()
    if "dwh" in STEPS or "gen" in STEPS:
        import warehouse; warehouse.build()
    ctx = load_all()
    print(f"datos cargados ({time.time() - t0:.0f}s)")
    bad = ctx["dq"][ctx["dq"].failures > 0]
    if len(bad):  # compuerta de calidad: no se publica nada si falla un control
        raise SystemExit(f"Controles de calidad fallidos:\n{bad.to_string()}")
    a_core.run(ctx)
    if "detect" in STEPS:
        import a_detect; a_detect.run(ctx)
    if "predict" in STEPS or "simulate" in STEPS:
        import a_predict; a_predict.run(ctx)
    if "process" in STEPS or "simulate" in STEPS:
        import a_process; a_process.run(ctx)
    if "simulate" in STEPS:
        import a_simulate; a_simulate.run(ctx)
    if "meta" in STEPS:
        import a_meta; a_meta.run(ctx, time.time() - t0)
    print(f"listo en {time.time() - t0:.0f}s")
