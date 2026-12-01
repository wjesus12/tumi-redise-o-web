# Reglas de negocio de AURUM TEMPO (memoria del proyecto)

Respeta siempre estas reglas al modificar la tienda (`relojes-invicta/`):

## Disponibilidad / stock
- **Nunca** mostrar la cantidad de unidades (ni "1 unidad" ni "2 unidades") en la web ni en el asistente.
- "**Unidad única**": solo si hay exactamente 1 unidad **y** el precio regular supera S/ 500.
- "**Pocas unidades**": en todos los demás casos (más de 1 unidad, o precio de S/ 500 o menos).
- Implementado en `etiquetaStock()` (`js/tienda.js`); las unidades se guardan en el campo interno `stock` de `js/productos.js`.

## Ventas y envíos
- WhatsApp 51942356571. Mensaje de consulta: "Hola tio Aurum, estoy interesado en adquirir el Invicta [MODELO]".
- Separar con S/ 20 (1 reloj) o S/ 40 (2 o más). Entrega solo por agencia Shalom; envíos diarios a las 7:00 p. m.; se comparte el tracking.
- Precio: alineado a la competencia directa **orix.pe** (catálogo en orix.pe/products.json). Mismo modelo = mismo precio; si no lo tienen, el precio de su modelo más parecido (misma línea, tamaño y tipo de movimiento). Hoy sus Invicta van de S/ 159 a S/ 459 (mediana S/ 319). `precioFuente` guarda la referencia usada.

## Diseño
- Blanco minimalista con modo oscuro; esquinas de 2px; Bebas Neue + Manrope (acentos Cormorant).
- Negro + oro champagne; el rojo solo para Black Friday. Sin brillo/humo dorado sobre los relojes.

## Probador
- Solo relojes con foto frontal oficial, centrados, completos, sin transparencias y nunca tapados por la manga.
- Cambiar de look no cambia el reloj. Los consejos no mencionan medidas.
