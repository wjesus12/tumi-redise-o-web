#!/usr/bin/env python3
"""
Agrega (o quita) un modelo Invicta del catálogo de AURUM TEMPO con solo su referencia.

Hace todo el proceso automáticamente:
  1. Busca el modelo en invicta.com.pe (foto oficial, precio, especificaciones).
  2. Busca la foto FRONTAL oficial en invictawatch.com. Si no existe, el reloj entra al
     catálogo y al buscador, pero NO al probador (no luciría bien en la muñeca).
  3. Recorta el fondo y calcula el centro y tamaño de la caja para el probador.
  4. Actualiza js/productos.js, js/probador-datos.js y supabase/02-semilla.sql.

Uso:
  python3 herramientas/agregar_modelo.py 47182
  python3 herramientas/agregar_modelo.py 47182 --precio 899 --bf 20 --etiquetas mas-vendido --unidades 2
  python3 herramientas/agregar_modelo.py 47182 --simular        # muestra el resultado sin guardar
  python3 herramientas/agregar_modelo.py --quitar 47182         # retira el modelo del catálogo

Requisitos: Python 3 con Pillow, numpy y scipy  (pip install pillow numpy scipy)
"""
import argparse, html, io, json, re, subprocess, sys, urllib.parse, urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

RAIZ = Path(__file__).resolve().parent.parent
PERU = 'https://invicta.com.pe'
GLOBAL = 'https://www.invictawatch.com/storage/products'
UA = {'User-Agent': 'Mozilla/5.0 catalogo-aurum'}

DESC = {
    'Pro Diver': 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca.',
    'Bolt': 'El icónico cable trenzado de la línea Bolt: una escultura de acero para quien no pasa desapercibido.',
    'Speedway': 'Inspirado en las pistas: taquímetro, subesferas y espíritu de alta velocidad.',
    'Racing': 'Diseño de competición con colores de pista: deportivo, liviano y con actitud.',
    'Specialty': 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter.',
    'Vintage': 'Inspiración retro con proporciones elegantes: el reloj del hombre que ya no tiene nada que demostrar.',
}
DESC_GENERICA = 'Diseño audaz con el sello Invicta: construcción robusta y presencia que se nota en la muñeca.'
OUTFITS = {'Pro Diver': ['casual', 'deportivo', 'aventura'], 'Bolt': ['elegante', 'semiformal', 'casual'],
           'Speedway': ['deportivo', 'casual', 'semiformal'], 'Racing': ['deportivo', 'casual', 'aventura'],
           'Specialty': ['formal', 'elegante', 'semiformal'], 'Vintage': ['formal', 'elegante', 'semiformal']}
FORMALES = {'Specialty', 'Vintage', 'Objet D Art', 'Lupah', 'Angel', 'Wildflower'}
COLORES = {'blue': 'Azul', 'green': 'Verde', 'steel': 'Acero', 'black': 'Negro', 'white': 'Blanco', 'red': 'Rojo',
           'gold': 'Oro', 'silver': 'Plateado', 'grey': 'Gris', 'gray': 'Gris', 'brown': 'Marrón', 'yellow': 'Amarillo',
           'orange': 'Naranja', 'rose': 'Rosa', 'purple': 'Morado'}
HEX = {'black': '#0d0d10', 'negro': '#0d0d10', 'blue': '#123a7a', 'azul': '#123a7a', 'green': '#2f4a2a', 'verde': '#2f4a2a',
       'red': '#8b1520', 'rojo': '#8b1520', 'white': '#eeeae2', 'blanco': '#eeeae2', 'silver': '#d9dde2', 'gold': '#d9c48f',
       'oro': '#d9c48f', 'dorado': '#d9c48f', 'grey': '#3a3d42', 'gray': '#3a3d42', 'gris': '#3a3d42', 'yellow': '#d9b21a'}


# ─────────────── utilidades ───────────────
def leer_url(url, binario=False):
    req = urllib.request.Request(url, headers=UA)
    datos = urllib.request.urlopen(req, timeout=40).read()
    return datos if binario else datos.decode('utf-8', 'replace')


def leer_js(ruta, marcador):
    s = ruta.read_text()
    i = s.index(marcador) + len(marcador)
    j = s.rindex(']') + 1
    return s, i, j, json.loads(s[i:j])


def escribir_js(ruta, s, i, j, datos):
    ruta.write_text(s[:i] + json.dumps(datos, ensure_ascii=False, indent=1) + s[j:])


def traducir(t):
    for en, es in COLORES.items():
        t = re.sub(rf'\b{en}\b', es, t, flags=re.I)
    return t


# ─────────────── 1. datos de invicta.com.pe ───────────────
def buscar_en_peru(ref):
    q = urllib.parse.urlencode({'q': ref, 'resources[type]': 'product', 'resources[limit]': 10})
    res = json.loads(leer_url(f'{PERU}/search/suggest.json?{q}'))['resources']['results']['products']
    for r in res:
        if re.search(rf'\b{re.escape(ref)}\b', r['title'], re.I) and 'HOMBRE' in r['title'].upper():
            return json.loads(leer_url(f"{PERU}/products/{r['handle']}.json"))['product']
    for r in res:
        if re.search(rf'\b{re.escape(ref)}\b', r['title'], re.I):
            return json.loads(leer_url(f"{PERU}/products/{r['handle']}.json"))['product']
    return None


def especificaciones(body):
    t = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' | ', body or '')))
    d = {}
    for m in re.finditer(r'\|\s*([A-Za-zÁÉÍÓÚáéíóúñ ()]+?)\s*:\s*\|\s*([^|]+?)\s*\|', t):
        d.setdefault(m.group(1).strip(), m.group(2).strip())
    return d


def armar_producto(p, ref, args):
    titulo = p['title']
    m = re.search(r'INVICTA\s+(?:INVICTA\s+)?(.+?)\s+' + re.escape(ref.upper()), titulo.upper())
    linea = m.group(1).title() if m else 'Invicta'
    color = titulo.split(' - ')[-1].strip().title() if ' - ' in titulo else ''
    s = especificaciones(p.get('body_html'))
    tags = [t.upper() for t in p.get('tags', [])]
    tono = (s.get('Tono de la Caja') or '').lower()
    caja = 'oro' if any(k in tono for k in ('gold', 'oro', 'dorad')) and 'rose' not in tono else 'rosa' if ('rose' in tono or 'rosa' in tono) else 'negro' if any(k in tono for k in ('black', 'negro', 'gun')) else 'acero'
    correa_m = (s.get('Material del la Correa') or s.get('Material de la Correa') or '').lower()
    correa = 'cuero' if ('leather' in correa_m or 'cuero' in correa_m) else 'silicona' if any(k in correa_m for k in ('silicon', 'polyurethane', 'rubber', 'caucho')) else 'brazalete'
    try:
        tam = int(float(re.sub(r'[^\d.]', '', s.get('Tamaño Caja (mm)', '44')) or 44))
    except ValueError:
        tam = 44
    mov = (s.get('Tipo de Movimiento') or '').lower()
    crono = any(k in (s.get('Cronógrafo') or '').lower() for k in ('segundo', 'hora', 'minuto'))
    esfera_txt = s.get('Color del Tablero') or ''
    agua = s.get('Resistencia al Agua (metros)')
    precio = args.precio or round(float(p['variants'][0]['price']))
    pid = f"{linea.lower().replace(' ', '-')}-{ref.lower()}"
    nombre = traducir(f'{linea} {ref}' + (f' {color}' if color else '')).replace(', ', ' / ')
    return {
        'id': pid, 'nombre': nombre, 'linea': linea, 'ref': ref.upper(),
        'categoria': args.categoria or ('formal' if linea in FORMALES else 'deportivo'),
        'movimiento': 'Automático' if ('auto' in mov or 'AUTOMATIC' in tags) else 'Cuarzo',
        'precio': precio, 'bf': args.bf, 'etiquetas': args.etiquetas, 'stock': args.unidades,
        'descripcion': DESC.get(linea, DESC_GENERICA) + (f' Esfera {traducir(esfera_txt).lower()}, caja de {tam} mm' if esfera_txt else f' Caja de {tam} mm') + (f' y resistencia al agua de {agua} m.' if agua else '.'),
        'outfits': OUTFITS.get(linea, ['casual', 'deportivo']) + (['elegante'] if caja == 'oro' else []),
        'imagen': p['images'][0]['src'] if p.get('images') else '',
        'imagenes': [i['src'] for i in p.get('images', [])[:4]],
        'urlOficial': f"{PERU}/products/{p['handle']}",
        'cristal': s.get('Tipo de Cristal'), 'agua': f'{agua} m' if agua else None,
        'specsExtra': {k: v for k, v in {'Esfera': traducir(esfera_txt), 'Referencia': ref.upper()}.items() if v},
        'visual': {'caja': caja, 'esfera': next((v for k, v in HEX.items() if k in esfera_txt.lower()), '#111316'),
                   'bisel': {'Pro Diver': 'buceo', 'Bolt': 'cable', 'Speedway': 'taquimetro', 'Racing': 'taquimetro'}.get(linea, 'liso'),
                   'biselColor': '#0b0b0d', 'indices': 'oro' if caja == 'oro' else 'acero', 'correa': correa,
                   'correaColor': '#3a2416' if correa == 'cuero' else '#141414', 'crono': crono, 'tam': max(36, min(52, tam))},
    }


# ─────────────── 2-3. foto frontal y recorte ───────────────
def foto_frontal(ref):
    for nombre in ('front_1_l', 'front_l', 'front_2_l'):
        try:
            b = leer_url(f'{GLOBAL}/{ref}/{nombre}.webp', binario=True)
            if len(b) > 2000:
                return Image.open(io.BytesIO(b)), f'invictawatch.com ({nombre})'
        except Exception:
            pass
    return None, None


def quitar_fondo(im):
    """Quita el fondo blanco conservando partes blancas o claras del reloj (correas, biseles)."""
    rgb = np.asarray(im.convert('RGB')).astype(int); h, w, _ = rgb.shape
    mx, mn = rgb.max(2), rgb.min(2)
    blanco = (mn > 238) & ((mx - mn) < 14)
    lab, _ = ndimage.label(blanco)
    bordes = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    obj = ndimage.binary_fill_holes(~np.isin(lab, list(bordes)))
    lab2, n = ndimage.label(obj)
    if n > 1:
        obj = lab2 == (np.argmax(ndimage.sum(obj, lab2, range(1, n + 1))) + 1)
    d = ndimage.distance_transform_edt(obj); cy, cx = np.unravel_index(np.argmax(d), d.shape); r = d[cy, cx]
    full = obj.copy()
    x0 = max(0, int(cx - r * 1.2))
    for y in range(h):  # la correa es una banda continua arriba y abajo de la caja
        if abs(y - cy) < r * .85:
            continue
        xs = np.where(obj[y, x0:int(cx + r * 1.2)])[0]
        if len(xs) >= 2:
            full[y, x0 + xs[0]:x0 + xs[-1] + 1] = True
    full = ndimage.binary_fill_holes(ndimage.binary_closing(np.pad(full, 10, mode='edge'), iterations=2)[10:-10, 10:-10])
    return borde_suave(np.asarray(im.convert('RGB')).astype(float), full)


def borde_suave(rgb, mascara, banda=3):
    """Borde limpio sobre fondo blanco: alfa suave según la distancia al blanco solo en una franja fina del contorno
    y color 'des-blanqueado' (sin halo blanco ni dientes). El interior queda 100 % opaco."""
    nucleo = ndimage.binary_erosion(mascara, iterations=banda)
    zona = ndimage.binary_dilation(mascara, iterations=1) & ~nucleo
    d = (255 - rgb.min(2)) / 255.0
    a_suave = np.clip(d / 0.22, 0, 1)
    a = np.where(nucleo, 1.0, np.where(zona, a_suave, 0.0))
    a = np.where(nucleo, 1.0, ndimage.gaussian_filter(a, 0.6) * (zona | nucleo))
    ae = np.clip(a, 1e-3, 1)[..., None]
    color = np.clip((rgb - (1 - ae) * 255) / ae, 0, 255)
    _, (iy, ix) = ndimage.distance_transform_edt(~nucleo, return_indices=True)
    color = np.where((a < .35)[..., None], rgb[iy, ix], color)  # bordes muy tenues: color del interior
    out = np.dstack([color, a * 255]).astype('uint8')
    return Image.fromarray(out, 'RGBA')


def suavizar_alfa(im, sigma=3.0, escala=4):
    """Algunas fotos oficiales (PNG/WebP con transparencia) traen el contorno en escalones (máscara de baja resolución).
    Rehace el contorno liso y antialias, y rellena el borde con el color del interior (sin halos oscuros)."""
    im = im.convert('RGBA'); a = np.asarray(im).astype(float)
    w, h = im.size
    alfa = Image.fromarray(a[..., 3].astype('uint8')).resize((w * escala, h * escala), Image.BICUBIC)
    alfa = ndimage.gaussian_filter(np.asarray(alfa).astype(float) / 255, sigma * escala)
    alfa = Image.fromarray(((alfa > .5) * 255).astype('uint8')).resize((w, h), Image.LANCZOS)
    solido = a[..., 3] >= 250
    _, (iy, ix) = ndimage.distance_transform_edt(~solido, return_indices=True)
    rgb = np.where(solido[..., None], a[..., :3], a[iy, ix, :3]).astype('uint8')
    out = Image.fromarray(rgb, 'RGB').convert('RGBA'); out.putalpha(alfa)
    return out


def tiene_alfa(im):
    return im.mode in ('RGBA', 'LA') and np.asarray(im.convert('RGBA'))[..., 3].min() < 128


def sobre_blanco(im):
    """Compone una foto con transparencia sobre blanco puro."""
    fondo = Image.new('RGBA', im.size, (255, 255, 255, 255)); fondo.alpha_composite(im.convert('RGBA'))
    return fondo.convert('RGB')


def solo_frente(im):
    """Para fotos en ángulo: conserva la caja y la franja de correa frontal (sin brazalete trasero)."""
    a = np.array(im)
    m = ndimage.binary_fill_holes(a[..., 3] > 128)
    d = ndimage.distance_transform_edt(m)
    cy, cx = np.unravel_index(np.argmax(d), d.shape); r = d[cy, cx]
    yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    keep = (((yy - cy) ** 2 + (xx - cx) ** 2 <= (r * 1.24) ** 2) | (np.abs(xx - cx) <= r * 0.8)) & (a[..., 3] > 0)
    lab, _ = ndimage.label(keep)
    keep = lab == lab[cy, cx]
    alfa = Image.fromarray((keep * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    a[..., 3] = np.minimum(a[..., 3], np.array(alfa))
    return Image.fromarray(a)


def opaco(im):
    """Sin transparencias dentro del reloj: la piel nunca debe verse a través de la caja o el bisel."""
    a = np.array(im)
    m = a[..., 3] > 60
    interior = ndimage.binary_erosion(ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=2)), iterations=2)
    _, (iy, ix) = ndimage.distance_transform_edt(~(a[..., 3] > 200), return_indices=True)
    a[..., :3] = np.where((interior & (a[..., 3] < 120))[..., None], a[iy, ix, :3], a[..., :3])
    a[..., 3] = np.where(interior, 255, a[..., 3])
    return Image.fromarray(a)


def datos_caja(im):
    bb = im.split()[3].point(lambda v: 255 if v > 40 else 0).getbbox()
    im = im.crop(bb)
    m = ndimage.binary_fill_holes(np.array(im)[..., 3] > 128)
    d = ndimage.distance_transform_edt(m)
    cy, cx = np.unravel_index(np.argmax(d), d.shape); r = d[cy, cx]
    h, w = m.shape
    return im, {'cx': round(float(cx / w), 3), 'cy': round(float(cy / h), 3), 'ajuste': round(float(w / (2 * r)), 3)}


# ─────────────── 4. guardar ───────────────
def quitar(ref):
    ref = ref.upper()
    rp = RAIZ / 'js' / 'productos.js'
    s, i, j, prods = leer_js(rp, 'export const PRODUCTOS_OFICIALES = ')
    fuera = [p for p in prods if p['ref'].upper() == ref]
    if not fuera:
        sys.exit(f'No hay ningún modelo con referencia {ref} en el catálogo.')
    escribir_js(rp, s, i, j, [p for p in prods if p['ref'].upper() != ref])
    rd = RAIZ / 'js' / 'probador-datos.js'
    s, i, j, rel = leer_js(rd, 'export const RELOJES_PROBADOR = ')
    escribir_js(rd, s, i, j, [r for r in rel if r['id'] != fuera[0]['id']])
    foto = RAIZ / 'img' / 'probador' / f"{fuera[0]['id']}.webp"
    if foto.exists():
        foto.unlink()
    subprocess.run(['node', str(RAIZ / 'herramientas' / 'generar-semilla.mjs')], check=False)
    print(f"✓ {fuera[0]['nombre']} retirado del catálogo y del probador.")


def main():
    ap = argparse.ArgumentParser(description='Agrega un modelo Invicta al catálogo y al probador.')
    ap.add_argument('ref', nargs='?', help='Referencia del reloj, por ejemplo 47182')
    ap.add_argument('--precio', type=float, help='Precio regular en soles (por defecto, el de invicta.com.pe)')
    ap.add_argument('--bf', type=int, default=0, help='%% de descuento de Black Friday (por defecto 0)')
    ap.add_argument('--etiquetas', nargs='*', default=[], help='mas-vendido, ultimas')
    ap.add_argument('--categoria', choices=['deportivo', 'formal'])
    ap.add_argument('--unidades', type=int, default=1, help='Unidades compradas (no se muestran: la web dice "Unidad única" o "Pocas unidades")')
    ap.add_argument('--simular', action='store_true', help='Muestra el resultado sin guardar nada')
    ap.add_argument('--quitar', metavar='REF', help='Retira un modelo del catálogo')
    args = ap.parse_args()
    if args.quitar:
        return quitar(args.quitar)
    if not args.ref:
        ap.error('indica la referencia del reloj')
    ref = args.ref.strip().upper()

    print(f'1/4 Buscando {ref} en invicta.com.pe…')
    p = buscar_en_peru(ref)
    if not p:
        sys.exit(f'No encontré la referencia {ref} en invicta.com.pe.')
    prod = armar_producto(p, ref, args)
    print(f"    {prod['nombre']} · {prod['visual']['tam']} mm · {prod['movimiento']} · S/ {prod['precio']}")

    print('2/4 Buscando foto frontal en invictawatch.com…')
    im, origen = foto_frontal(ref)
    en_probador = im is not None
    if en_probador:
        recorte = suavizar_alfa(im) if tiene_alfa(im) else quitar_fondo(im)
        print(f'    Foto: {origen}')
    else:
        # Regla: sin foto frontal oficial el reloj no luce en la muñeca → solo catálogo, no probador
        print('    Sin foto frontal oficial: se agrega al catálogo pero NO al probador.')

    print('3/4 Recortando y midiendo la caja…')
    if en_probador:
        recorte, caja = datos_caja(opaco(recorte))
        print(f"    Centro de la caja: ({caja['cx']}, {caja['cy']}) · ajuste {caja['ajuste']}")

    if args.simular:
        print(json.dumps(prod, ensure_ascii=False, indent=1))
        if en_probador:
            destino = Path('/tmp') / f"simulacion-{prod['id']}.webp"
            recorte.save(destino, 'WEBP', quality=88)
            print(f'(simulación) Recorte guardado en {destino}.')
        print('(simulación) No se modificó el catálogo.')
        return

    print('4/4 Actualizando catálogo, probador y semilla de Supabase…')
    if en_probador:
        recorte.save(RAIZ / 'img' / 'probador' / f"{prod['id']}.webp", 'WEBP', quality=88)
    rp = RAIZ / 'js' / 'productos.js'
    s, i, j, prods = leer_js(rp, 'export const PRODUCTOS_OFICIALES = ')
    prods = [x for x in prods if x['ref'].upper() != ref] + [prod]
    escribir_js(rp, s, i, j, prods)
    rd = RAIZ / 'js' / 'probador-datos.js'
    s, i, j, rel = leer_js(rd, 'export const RELOJES_PROBADOR = ')
    rel = [r for r in rel if r['id'] != prod['id']] + ([{'id': prod['id'], 'foto': f"img/probador/{prod['id']}.webp", **caja}] if en_probador else [])
    escribir_js(rd, s, i, j, rel)
    subprocess.run(['node', str(RAIZ / 'herramientas' / 'generar-semilla.mjs')], check=False)
    print(f"✓ {prod['nombre']} agregado al catálogo y al buscador" + (" y al probador." if en_probador else " (sin probador: no tiene foto frontal oficial)."))
    print('  Recuerda guardar los cambios: git add -A && git commit -m "Nuevo modelo" && git push')


if __name__ == '__main__':
    main()
