"""Genera apps-script/Generado.gs a partir de web/schema.json, tools/seed.py y web/js/reglas.js.

Uso: python3 tools/build_gs.py
"""
import json
import os
import re
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
from seed import LISTAS, PARAMETROS, PENDIENTES  # noqa: E402

schema = json.load(open(os.path.join(RAIZ, "web", "schema.json"), encoding="utf-8"))
reglas = open(os.path.join(RAIZ, "web", "js", "reglas.js"), encoding="utf-8").read()
def limpiar(js):
    js = re.sub(r"^import .*;\s*$", "", js, flags=re.M)
    return re.sub(r"^export default \w+;\s*$", "", js, flags=re.M)


reglas = limpiar(reglas)
ia = limpiar(open(os.path.join(RAIZ, "web", "js", "ia_herramientas.js"), encoding="utf-8").read())
biblio = json.load(open(os.path.join(RAIZ, "web", "biblioteca.json"), encoding="utf-8"))
seed = {"parametros": PARAMETROS, "listas": LISTAS, "pendientes": PENDIENTES}

salida = (
    "/* ARCHIVO GENERADO por tools/build_gs.py — no editar a mano. */\n\n"
    f"var SCHEMA = {json.dumps(schema, ensure_ascii=False, indent=1)};\n\n"
    f"var SEED = {json.dumps(seed, ensure_ascii=False, indent=1)};\n\n"
    f"var BIBLIOTECA_SEED = {json.dumps(biblio, ensure_ascii=False, indent=1)};\n\n"
    + reglas + "\n" + ia
)
open(os.path.join(RAIZ, "apps-script", "Generado.gs"), "w", encoding="utf-8").write(salida)
open(os.path.join(RAIZ, "web", "js", "seed.js"), "w", encoding="utf-8").write(
    "/* ARCHIVO GENERADO por tools/build_gs.py — no editar a mano. */\n"
    f"export default {json.dumps(seed, ensure_ascii=False, indent=1)};\n")
print("apps-script/Generado.gs y web/js/seed.js actualizados")
