# Guía 2 · Publicar en Cloudflare (gratis) y proteger el área privada

RUWAY Retail se publica en **Cloudflare Pages** (plan gratuito): el sitio es estático y las funciones del servidor viven en `web/functions`. Hay dos sitios:

| Sitio | Para quién | Datos | Protección |
|---|---|---|---|
| `ruway-retail.pages.dev` | Público: reclutadores, clientes potenciales | Demo ficticia (archivo estático) | Ninguna necesaria |
| `ruway-retail-app.pages.dev` | Tu empresa o tu cliente | En vivo desde la hoja maestra | Cloudflare Access (código por correo) |

> Haz un paso a la vez. Cuando un paso diga "Claude lo hace", basta con avisarle en el chat.

## Paso 1 · Crear la cuenta (si no la tienes)

1. Entra a dash.cloudflare.com y crea una cuenta con tu correo. Plan **Free**.
2. Verifica tu correo.

✅ Ves el panel de Cloudflare con tu nombre de cuenta arriba a la izquierda.

## Paso 2 · Copiar tu Account ID

1. En el panel, menú **Workers y Pages** (o **Compute → Workers & Pages**).
2. A la derecha verás **Account ID**: cópialo. No es secreto, puedes pegarlo en el chat.

## Paso 3 · Crear un token de API con permisos mínimos

1. Arriba a la derecha: ícono de perfil → **Perfil → Tokens de API → Crear token**.
2. Elige **Crear token personalizado**.
3. Nombre: `RUWAY despliegue`.
4. Permisos (solo estos):
   - **Cuenta → Cloudflare Pages → Editar**
   - **Cuenta → Access: Apps and Policies → Editar** (para que Claude configure el acceso privado; puedes omitirlo y hacerlo tú en el Paso 7)
5. Recursos de cuenta: **Incluir → tu cuenta**.
6. Filtrado de IP y TTL: deja vacío o pon una fecha de vencimiento (recomendado: 30 días).
7. **Continuar → Crear token** y copia el token. Solo se muestra una vez.

## Paso 4 · Entregar el token de forma segura

Claude te mostrará un **formulario seguro** para pegar el token. **Nunca lo pegues en el chat.** El token se guarda cifrado en el entorno de esta sesión y Claude nunca ve su valor.

## Paso 5 · Publicar la demo pública (Claude lo hace)

```bash
npm run build
npx wrangler pages project create ruway-retail --production-branch main
npx wrangler pages deploy out --project-name ruway-retail --branch main
```

✅ Abre `https://ruway-retail.pages.dev`: ves el Resumen con la etiqueta **Datos de demostración**.

## Paso 6 · Publicar la versión privada en vivo (Claude lo hace)

La versión privada se compila con la conexión en vivo activada:

```bash
NEXT_PUBLIC_RUWAY_LIVE=1 npm run build
npx wrangler pages project create ruway-retail-app --production-branch main
npx wrangler pages deploy out --project-name ruway-retail-app --branch main
```

Luego se guardan los secretos (cada uno en un formulario seguro o con `wrangler pages secret put`):

| Nombre | Valor | ¿Secreto? |
|---|---|---|
| `APPS_SCRIPT_URL` | La URL `/exec` de la Guía 1, paso 5 | No |
| `RUWAY_API_KEY` | La CLAVE API de 64 caracteres de la Guía 1, paso 4 | **Sí** |
| `ACCESS_TEAM_DOMAIN` | p. ej. `tuempresa.cloudflareaccess.com` (Paso 7) | No |
| `ACCESS_AUD` | El "Application Audience (AUD) Tag" (Paso 7) | No |

> Sin `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD`, las rutas privadas responden **401**: el sistema falla cerrado, nunca abierto.

## Paso 7 · Activar Cloudflare Access (login sin contraseñas, hasta 50 usuarios gratis)

1. Panel → **Zero Trust**. La primera vez elige un nombre de equipo (p. ej. `tuempresa`) y el plan **Free** (pide una tarjeta solo para verificar; el plan Free cuesta S/ 0).
2. **Access → Aplicaciones → Agregar una aplicación → Autoalojada**.
3. Nombre: `RUWAY Retail App`. Dominios:
   - `ruway-retail-app.pages.dev`
   - `*.ruway-retail-app.pages.dev` (protege también las vistas previas de cada despliegue)
4. Política: **Permitir**, regla **Emails** → escribe los correos autorizados (uno por uno) o **Emails ending in** `@tuempresa.com`.
5. Método de inicio: **One-time PIN** (código al correo).
6. Guarda y copia el **Application Audience (AUD) Tag** (pestaña **Visión general** de la aplicación).

✅ Al abrir `https://ruway-retail-app.pages.dev` aparece la pantalla de Cloudflare pidiendo tu correo; tras escribir el código entras y la etiqueta del menú dice **Conectado a Google Sheets**.

## Paso 8 · Probar de punta a punta

1. En la versión privada, ve a **Cargar datos**, registra un pedido de prueba.
2. Abre la hoja maestra: el pedido aparece en `RET_20_PEDIDOS` y en `05_CARGAS`.
3. Tras la siguiente actualización (máximo 30 min, o ejecuta **recalcularTablero**) el tablero lo incluye.

## Paso 9 (más adelante) · Dominio propio

Cuando compres un dominio (p. ej. `ruway.pe`): Pages → proyecto → **Dominios personalizados → Configurar**. Agrega el mismo dominio en la aplicación de Access.

## Seguridad incluida

- Cabeceras: CSP estricta (`default-src 'self'`), HSTS, `frame-ancestors 'none'`, `nosniff`, `Permissions-Policy`.
- La CLAVE API vive solo en Apps Script (propiedades del script) y en Cloudflare (secreto). Nunca llega al navegador.
- Cada petición a la hoja va firmada (HMAC-SHA256) con fecha y un número de un solo uso.
- El servidor verifica la firma del token de Access (RS256, audiencia, emisor y vencimiento) antes de cargar datos o usar la IA.
