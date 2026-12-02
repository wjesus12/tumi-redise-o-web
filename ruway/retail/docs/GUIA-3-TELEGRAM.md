# Guía 3 · Bot de Telegram (alertas y consultas)

El bot responde comandos con cifras de la hoja maestra y envía un resumen cada mañana. Solo los chats que tú autorices reciben respuesta.

## Paso 1 · Crear el bot (lo haces tú, 2 minutos)

1. En Telegram busca **@BotFather** (con la insignia azul de verificado).
2. Escribe `/newbot`.
3. Nombre visible: `RUWAY Retail`.
4. Usuario del bot (debe terminar en `bot`), p. ej. `ruway_retail_tuempresa_bot`.
5. BotFather te entrega un **token** del tipo `123456789:AA…`. Es un secreto: no lo pegues en el chat.
6. (Opcional) `/setcommands` → elige tu bot → pega:

```
resumen - Cifras clave del año
alertas - Hallazgos y acciones recomendadas
canales - Venta por canal
top - Productos más vendidos
ayuda - Lista de comandos
```

## Paso 2 · Guardar los secretos en Cloudflare (proyecto `ruway-retail-app`)

| Nombre | Valor |
|---|---|
| `TELEGRAM_BOT_TOKEN` | El token de BotFather (formulario seguro) |
| `TELEGRAM_SECRET` | Una cadena aleatoria de 32+ caracteres (letras, números, `_` o `-`). Claude la genera y la guarda sin mostrarla |
| `TELEGRAM_CHAT_IDS` | Los números de chat autorizados, separados por comas (Paso 4) |

## Paso 3 · Conectar el webhook (Claude lo hace)

Se registra la dirección del bot en Telegram con el secreto:

```
https://api.telegram.org/bot<TOKEN>/setWebhook
  url = https://ruway-retail-app.pages.dev/api/retail/telegram
  secret_token = <TELEGRAM_SECRET>
  allowed_updates = ["message"]
```

> La ruta del webhook queda fuera de Cloudflare Access (Telegram no puede iniciar sesión). En Access → la aplicación → agrega una regla **Bypass** solo para la ruta `/api/retail/telegram`. La protección de esa ruta es el `secret_token`, que se compara en tiempo constante.

## Paso 4 · Autorizar tu chat

1. Abre tu bot y escribe `/start`.
2. El bot responde: *"Este chat no está autorizado. Comparte este número con tu administrador: 123456789"*.
3. Agrega ese número a `TELEGRAM_CHAT_IDS` y vuelve a desplegar (o pídeselo a Claude).
4. Escribe `/resumen`.

✅ Recibes la venta del año, margen, último mes y canal líder.

## Paso 5 · Resumen diario a las 8:00 (desde Apps Script)

1. En Apps Script: **Configuración del proyecto → Propiedades del script → Agregar**:
   - `TELEGRAM_TOKEN` = el token de BotFather
   - `TELEGRAM_CHAT_ID` = tu número de chat
2. Ejecuta **alertaDiariaTelegram** una vez para probar (autoriza el permiso de "conectarse a un servicio externo").
3. Ejecuta **activarAlertaDiaria**.

✅ Cada día a las 8:00 (hora de Lima) llega el resumen; queda registrado en `06_BITACORA`.

## Preguntas libres con IA (opcional)

Si más adelante agregas `ANTHROPIC_API_KEY` en Cloudflare, el bot y el Copiloto responden preguntas abiertas ("¿qué tienda creció más en el T4?") con base en un resumen agregado de la hoja (sin datos personales). Sin esa clave todo funciona igual con el motor local y los comandos.
