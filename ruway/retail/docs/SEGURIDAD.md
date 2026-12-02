# RUWAY Retail · Revisión de seguridad

Revisión hecha con el enfoque "sharp edges" (valores por defecto seguros, fallar cerrado, configuraciones peligrosas), auditoría de dependencias y pruebas automatizadas (`npm test` en `web/`).

## Modelo de amenazas

| Activo | Amenaza | Control |
|---|---|---|
| Hoja maestra del cliente | Lectura o escritura por terceros | Puente Apps Script solo acepta peticiones firmadas HMAC-SHA256 (clave de 64 hex), con fecha ±5 min y nonce de un solo uso |
| CLAVE API | Filtración | Solo en Propiedades del script y en secretos de Cloudflare; nunca en el navegador ni en el repositorio |
| Área privada (carga, datos en vivo, IA) | Acceso no autorizado | Cloudflare Access + verificación del JWT en el servidor (RS256, `aud`, `iss`, `exp`, `nbf`, `kid`); sin Access configurado responde 401 |
| Formulario de carga | Inyección de fórmulas en Sheets, datos basura | Listas blancas (canal, ubicación, SKU, medio de pago, departamento, tipo de entrega), rangos numéricos, neutralización de `= + - @` en todo texto guardado |
| Escritura desde otro sitio (CSRF) | Petición forjada con la sesión del usuario | Se exige cabecera `Origin` igual al sitio y `content-type: application/json` |
| Tablero | XSS con nombres maliciosos en la hoja | React escapa todo; los tooltips HTML de ECharts escapan cada valor (`escHtml`) y validan colores |
| Bot de Telegram | Webhook falso, chats ajenos | `secret_token` (mín. 24 caracteres) comparado en tiempo constante; lista de chats autorizados; respuestas HTML escapadas |
| Costos de IA | Abuso de la clave | `/api/retail/ai` exige Access; sin `ANTHROPIC_API_KEY` responde 501; se envía solo un resumen agregado |

## Hallazgos corregidos en esta revisión

| # | Severidad | Hallazgo | Corrección | Prueba |
|---|---|---|---|---|
| 1 | Alta | El campo `departamento` (y `vendedor_id`, `entrega`) se guardaba tal cual: `=IMPORTXML(...)` se convertía en fórmula en la hoja del cliente | Listas blancas + `celda_()` que antepone `'` a textos que empiezan con `= + - @` (también en bitácora y `05_CARGAS`) | `test-mock.js`: fila con `=IMPORTXML` → "departamento inválido" |
| 2 | Media | Una clave HMAC corta (p. ej. "123") era aceptada en Cloudflare y Apps Script | Mínimo 32 caracteres en ambos lados (`weak_key` / `not_installed`) | "clave débil rechazada: weak_key" |
| 3 | Media | Tooltips de ECharts armaban HTML con nombres sin escapar | `escHtml` en `rows()` y validación de colores | Revisión visual + tipado |
| 4 | Media | Un `TELEGRAM_SECRET` débil o vacío habilitaba el webhook | Regex `^[A-Za-z0-9_-]{24,256}$`; si no cumple, la ruta no existe (404) | — |
| 5 | Baja | CSP permitía `*.workers.dev` y un dominio sin uso | `connect-src 'self'` | — |

## Pruebas automatizadas (todas pasan)

- **JWT de Access (10 casos):** válido; sin token; audiencia distinta; emisor distinto; vencido; `alg: none`; `kid` desconocido; firma alterada; contenido alterado; Access sin configurar.
- **Puente firmado:** GET y POST reales de `functions/_lib/gas.ts` contra el Apps Script simulado; clave incorrecta → `bad_signature`; clave débil → `weak_key`; URL ajena a `script.google.com` → bloqueada; repetición del mismo nonce → `replay`; cuerpo alterado → `bad_signature`; fecha vencida → `expired`.

## Dependencias (npm audit, 2-dic-2026)

| Paquete | Severidad | ¿Llega a producción? | Decisión |
|---|---|---|---|
| `echarts` 5.6 (XSS) | Moderada | Sí | Mitigado: ningún HTML de tooltip usa texto sin escapar. Migrar a ECharts 6 en el siguiente ciclo (cambio mayor). |
| `next` → `postcss` | Alta/Moderada | No (solo durante la compilación con CSS propio) | Aceptado; actualizar a Next 16 cuando sea estable para export estático. |
| `wrangler` → `miniflare` → `ws` | Alta | No (herramienta local de desarrollo) | Aceptado. |
| `@anthropic-ai/sdk` → `standardwebhooks` → `@stablelib/ed25519` | Moderada | No se usa la verificación de webhooks | Aceptado. |

## Riesgos aceptados y siguientes pasos

- `script-src 'unsafe-inline'`: lo requiere el export estático de Next.js (scripts de hidratación). Siguiente paso: hashes CSP generados en la compilación.
- El puente Apps Script es "Cualquier usuario" por diseño: la autenticación es la firma. `?action=ping` solo revela nombre y versión.
- `rotarClave` muestra la nueva clave en el registro de ejecución (solo visible para editores del script). Tras rotarla, actualizar el secreto en Cloudflare.
- Datos reales de clientes: una hoja maestra, un Apps Script y un proyecto de Cloudflare por cliente (aislamiento total, Ley N.º 29733). Nunca mezclar clientes en una hoja.
