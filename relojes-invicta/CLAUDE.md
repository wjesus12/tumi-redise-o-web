# Reglas de negocio de NOCTIS (antes Aurum Tempo) (memoria del proyecto)

Respeta siempre estas reglas al modificar la tienda (`relojes-invicta/`):

## Disponibilidad / stock
- **Nunca** mostrar la cantidad de unidades (ni "1 unidad" ni "2 unidades") en la web ni en el asistente.
- "**Unidad única**": solo si hay exactamente 1 unidad **y** el precio regular supera S/ 500.
- "**Pocas unidades**": en todos los demás casos (más de 1 unidad, o precio de S/ 500 o menos).
- Implementado en `etiquetaStock()` (`js/tienda.js`); las unidades se guardan en el campo interno `stock` de `js/productos.js`.

## Ventas y envíos
- WhatsApp 51942356571. Mensaje de consulta: "Hola tío Noctis, estoy interesado en adquirir el Invicta [MODELO]".
- Separar con S/ 20 (1 reloj) o S/ 40 (2 o más). Entrega solo por agencia Shalom; envíos diarios a las 7:00 p. m.; se comparte el tracking.
- Precio: alineado a la competencia directa **orix.pe** (catálogo en orix.pe/products.json). Mismo modelo = mismo precio; si no lo tienen, el precio de su modelo más parecido (misma línea, tamaño y tipo de movimiento). Hoy sus Invicta van de S/ 159 a S/ 459 (mediana S/ 319). `precioFuente` guarda la referencia usada.

## Precio de lista y reseñas
- `precioLista` = **50 %** del precio sugerido oficial de Invicta (invictawatch.com, USD × 3.75 × 0.5), decisión del dueño para una referencia realista en Perú; se muestra tachado con el % de ahorro y la ficha explica cómo se calcula. Nunca inventar un "antes".
- Reseñas solo reales: se envían como pendientes y se publican al aprobarlas en el panel admin (pestaña Reseñas). Nunca crear reseñas ficticias.

## Marca NOCTIS (insumo en `marca/`)
- Nombre: **NOCTIS** · lema **BEYOND LIMITS**. Antes se llamaba Aurum Tempo.
- Logo oficial y variantes del dueño en `marca/`: `noctis-logo-principal-fondo-blanco.webp` (N metálica con destello azul), `noctis-variantes-1.webp` y `noctis-variantes-2.webp` (versiones en plata, azul, contorno, horizontales e íconos cuadrados/circulares).
- En la web se usa la versión **plana sin destellos**: monograma N vectorial (`marca/noctis-monograma-n.svg`, también en línea en `index.html`/`admin.html` con degradado plateado) + "NOCTIS" en tipografía Michroma + "BEYOND LIMITS". Favicon: N plateada sobre negro (`img/favicon.svg`).
- Las versiones con destello azul quedan para redes sociales, empaques o campañas, no para la web.
- Paleta por prioridad: **1) negro + plateado**, 2) blanco, 3) azul como acento (enlaces de ahorro, ✔, foco). El rojo solo para Black Friday. Ya no se usa dorado.

## Diseño
- En celular las etiquetas no van sobre la foto del reloj (se muestran en una línea bajo el nombre).
- Las fichas se cierran con la X (siempre visible), con Escape o tocando fuera del recuadro.
- Blanco minimalista con modo oscuro; esquinas de 2px; Bebas Neue + Manrope (acentos Cormorant).
- Negro + plateado (variable CSS `--oro` = plateado por compatibilidad), blanco y acento azul `--azul`; el rojo solo para Black Friday. Sin brillos ni humo sobre los relojes.

## Probador
- Solo relojes con foto frontal oficial, centrados, completos, sin transparencias y nunca tapados por la manga.
- Cambiar de look no cambia el reloj. Los consejos no mencionan medidas.

## Pendientes (recordar al usuario)
- **Miniproyecto asistente**: el asistente funciona hoy solo con preguntas frecuentes (sin clave de Anthropic, decisión del usuario). Pendiente: llenarlo de preguntas y respuestas clave para que quede bien informado y, si el usuario quiere, activar la IA más adelante (secreto `ANTHROPIC_API_KEY` en Cloudflare Pages).
- Enlaces reales de Instagram y TikTok.
- Dominio propio en Cloudflare (hoy: noctisperu.pages.dev).
