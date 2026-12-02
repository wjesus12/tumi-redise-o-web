# Reglas de negocio de NOCTIS (antes Aurum Tempo) (memoria del proyecto)

Respeta siempre estas reglas al modificar la tienda (`relojes-invicta/`):

## Disponibilidad / stock
- **Nunca** mostrar la cantidad de unidades (ni "1 unidad" ni "2 unidades") en la web ni en el asistente.
- Precio **menor a S/ 300** → "**Pocas unidades**"; precio **mayor a S/ 320** → "**Oportunidad única**"; entre S/ 300 y S/ 320 → sin etiqueta.
- La etiqueta va solo en **~60 %** de los relojes, elegidos de forma fija por su referencia (más probable en los económicos). Implementado en `etiquetaStock()` (`js/tienda.js`).

## Etiquetas y precio en tarjetas y ficha
- Tarjeta del catálogo: sobre la foto solo el **% de ahorro** y, si corresponde, la disponibilidad. Nada de "Más vendido" ni "Formal".
- Ficha del reloj: sin etiquetas negras (ni %, ni "Más vendido"); solo la disponibilidad si corresponde. Sin lista de ✔, sin opiniones y sin nota del precio de lista.
- Precio de lista tachado: más grande, en gris, con **raya diagonal roja**. Debajo, el ahorro **en soles** ("Ahorras S/ X") en negrita y **azul noche** (no en porcentaje).
- Envío en la ficha: "Sepáralo con S/ 20 en Lima Metropolitana o S/ 25 en provincia (S/ 40 o S/ 50 desde 2 relojes). Enviamos todos los días a tu agencia Shalom más cercana. Pagas el saldo al recoger."
- Resistencia al agua en la ficha: íconos con trazo más grueso y textos en negrita.
- Catálogo paginado: **20 relojes por página**, controles debajo de la grilla.

## Ventas y envíos
- WhatsApp 51942356571. Mensaje de consulta: "Hola tío Noctis, estoy interesado en adquirir el Invicta [MODELO]".
- Adelanto para separar (Yape, depósito o transferencia): **Lima Metropolitana S/ 20** (1 reloj) / **S/ 40** (2 o más); **provincia S/ 25** / **S/ 50** (2 o más). En el formulario el cliente elige dónde recoge (`CONFIG.adelantos`). Entrega solo por agencia Shalom; envíos diarios a las 7:00 p. m.; se comparte el tracking.
- Precio: alineado a la competencia directa **orix.pe** (catálogo en orix.pe/products.json). Mismo modelo = mismo precio; si no lo tienen, el precio de su modelo más parecido (misma línea, tamaño y tipo de movimiento). Hoy sus Invicta van de S/ 159 a S/ 459 (mediana S/ 319). `precioFuente` guarda la referencia usada.

## Separación con comprobante (Supabase)
- Supabase: proyecto **noctis-tienda** (São Paulo), `https://ahtjfzvjydyglmqumxzn.supabase.co`, clave pública en `js/config.js`. Instalador: `supabase/instalar-todo.sql` (`npm run sql`).
- Pago del adelanto (se muestra en el formulario, `CONFIG.pago`): **Yape 942356571**; **BCP cuenta en soles 19139976864068**; **CCI 00219113997686406857**.
- El cliente llena sus datos, paga y **sube su comprobante (JPG/PNG/PDF, máx. 5 MB)** a la carpeta privada `comprobantes/<código>/`. Mensaje final: "Revisaremos tu pago y nos comunicaremos contigo para confirmar tu pedido en el transcurso de 1 hora".
- Aviso automático al dueño (`functions/api/aviso.js`), una sola vez por pedido: por **Telegram** (secretos `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID` en Cloudflare) y, cuando CallMeBot tenga cupo, también por WhatsApp (`CALLMEBOT_APIKEY`, `CALLMEBOT_PHONE`). CallMeBot estaba lleno al configurarlo (dic. 2026).
- **Confirmación al cliente**: botón "✅ Confirmar por WhatsApp" en el aviso de Telegram y en el panel admin. Abre WhatsApp (wa.me, gratis e ilimitado) en el chat del cliente con la plantilla del dueño ya escrita (`js/mensajes.js`, **no cambiar el texto sin su aprobación**); el dueño solo toca "Enviar". En el panel, al tocarlo el pedido pasa a "Separado".
- Códigos de pedido `NX-####`. El panel admin muestra "🧾 Ver comprobante" (enlace temporal de 5 min).

## Precio de lista y reseñas
- `precioLista` = **50 %** del precio sugerido oficial de Invicta (invictawatch.com, USD × 3.75 × 0.5), decisión del dueño para una referencia realista en Perú; se muestra tachado con el % de ahorro y la ficha explica cómo se calcula. Nunca inventar un "antes".
- Reseñas solo reales, en la **sección "Reseñas"** al final de la página (enlace en el menú). Se envían como pendientes y se publican al aprobarlas en el panel admin (pestaña Reseñas). Nunca crear reseñas ficticias.

## Marca NOCTIS (insumo en `marca/`)
- Nombre: **NOCTIS** · lema **BEYOND LIMITS**. Antes se llamaba Aurum Tempo.
- Logo oficial y variantes del dueño en `marca/`: `noctis-logo-principal-fondo-blanco.webp` (N metálica con destello azul), `noctis-variantes-1.webp` y `noctis-variantes-2.webp` (versiones en plata, azul, contorno, horizontales e íconos cuadrados/circulares).
- En la web se usa la versión **plana sin destellos**: monograma N vectorial (`marca/noctis-monograma-n.svg`, también en línea en `index.html`/`admin.html` con degradado plateado) + "NOCTIS" en tipografía Michroma + "BEYOND LIMITS". Favicon: N plateada sobre negro (`img/favicon.svg`).
- Las versiones con destello azul quedan para redes sociales, empaques o campañas, no para la web.
- Paleta por prioridad: **1) negro + plateado**, 2) blanco, 3) azul con protagonismo (subtítulos, ahorro, % de descuento, paginación, íconos de agua, foco). El rojo solo para Black Friday. Ya no se usa dorado.

## Diseño
- En celular las etiquetas no van sobre la foto del reloj (se muestran en una línea bajo el nombre).
- Las fichas se cierran con la X (siempre visible), con Escape o tocando fuera del recuadro.
- **Lupa** en la foto de la ficha (`js/lupa.js`, aumento 1,8×): en computadora al pasar el cursor; en celular manteniendo presionado. Con la lupa, la foto de la ficha no se inclina en 3D.
- **Agregar al carrito**: en computadora se abre el carrito lateral; en celular (< 768 px) NO se abre: aviso tocable "· Ver carrito ›" y salto del botón flotante con el contador.
- Blanco minimalista con modo oscuro en **marino grisáceo** (fondo `#101A2E`, secciones `#16223A`, bordes `#29364F`); halo de la portada plateado en modo oscuro y azul en modo claro; esquinas de 2px; Bebas Neue + Manrope (acentos Cormorant).
- Negro + plateado (variable CSS `--oro` = plateado por compatibilidad), blanco y acento azul `--azul`; el rojo solo para Black Friday. Sin brillos ni humo sobre los relojes.

## Probador
- Solo relojes con foto frontal oficial, centrados, completos, sin transparencias y nunca tapados por la manga.
- Cambiar de look no cambia el reloj. Los consejos no mencionan medidas.

## Pendientes (recordar al usuario)
- **Miniproyecto asistente**: el asistente funciona hoy solo con preguntas frecuentes (sin clave de Anthropic, decisión del usuario). Pendiente: llenarlo de preguntas y respuestas clave para que quede bien informado y, si el usuario quiere, activar la IA más adelante (secreto `ANTHROPIC_API_KEY` en Cloudflare Pages).
- Enlaces reales de Instagram y TikTok.
- Dominio propio en Cloudflare (hoy: noctisperu.pages.dev).
