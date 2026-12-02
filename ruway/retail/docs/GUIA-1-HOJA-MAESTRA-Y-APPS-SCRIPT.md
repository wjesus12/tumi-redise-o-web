# Guía 1 · Hoja maestra y Apps Script (≈15 minutos)

Esta guía deja la hoja maestra de Google Sheets lista y conectada. Haz un paso a la vez; cada paso dice qué deberías ver al terminar.

> Todo es gratuito: usa tu cuenta de Google personal. No se necesita tarjeta.

## Antes de empezar

En tu Google Drive, carpeta **RUWAY**, deben existir estos archivos (los dejó Claude):

| Archivo | Para qué sirve |
|---|---|
| `RUWAY Retail · Hoja maestra (demo)` | La base de datos: pestañas de sistema `00_…06_` y de negocio `RET_…` |
| `tmp · RUWAY Retail pedidos` | Pedidos 2025–2026 (se unen solos a la hoja maestra y luego se borran) |
| `tmp · RUWAY Retail detalle` | Detalle de pedidos (igual que el anterior) |
| `RUWAY Retail · Codigo.gs (copiar en Apps Script)` | El código del puente, para copiar y pegar |

## Paso 1 · Abrir el editor de Apps Script

1. Abre **RUWAY Retail · Hoja maestra (demo)**.
2. Menú **Extensiones → Apps Script**. Se abre una pestaña nueva con un archivo `Código.gs`.

✅ Ves un editor con `function myFunction() {}`.

## Paso 2 · Pegar el código

1. En Drive, abre `RUWAY Retail · Codigo.gs (copiar en Apps Script)`, selecciona todo (Ctrl+A) y copia (Ctrl+C).
2. En el editor, borra el contenido de `Código.gs` y pega (Ctrl+V).
3. Guarda con el ícono de disquete (o Ctrl+S).

✅ El archivo tiene unas 1 080 líneas y empieza con `// RUWAY Retail · Código generado`.

## Paso 3 · Ajustar el manifiesto (zona horaria y permisos)

1. Engranaje **Configuración del proyecto** (barra izquierda) → marca **Mostrar el archivo de manifiesto "appsscript.json" en el editor**.
2. Vuelve al editor (ícono `< >`), abre `appsscript.json` y reemplaza todo por esto:

```json
{
  "timeZone": "America/Lima",
  "runtimeVersion": "V8",
  "exceptionLogging": "STACKDRIVER",
  "oauthScopes": [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/script.scriptapp",
    "https://www.googleapis.com/auth/script.external_request"
  ],
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  }
}
```

3. Guarda.

✅ `appsscript.json` dice `"timeZone": "America/Lima"`.

## Paso 4 · Instalar

1. Arriba, en el selector de funciones, elige **instalarRuway** y pulsa **Ejecutar**.
2. Google pide permisos: **Revisar permisos → tu cuenta → Configuración avanzada → Ir a RUWAY (no seguro) → Permitir**. Es "no seguro" solo porque el script es tuyo y no está publicado en Google.
3. Espera 1–3 minutos.

✅ El registro de ejecución dice **Instalación completa** y muestra una **CLAVE API** de 64 caracteres. La hoja ahora tiene 25 pestañas ordenadas y los archivos `tmp ·` pasaron a la papelera.

> 🔐 La CLAVE API es un secreto: no la pegues en chats ni correos. Solo irá a Cloudflare, en un formulario seguro (Guía 2). Si alguna vez se filtra, ejecuta **rotarClave** y actualízala en Cloudflare.

## Paso 5 · Publicar el puente web

1. Botón azul **Implementar → Nueva implementación**.
2. Tipo: **Aplicación web**.
3. **Ejecutar como:** Yo. **Quién tiene acceso:** Cualquier usuario.
   *Es seguro: el puente rechaza toda petición que no venga firmada con la CLAVE API, con fecha de menos de 5 minutos y sin repetir.*
4. **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).

✅ Si abres la URL agregando `?action=ping` ves `{"ok":true,"producto":"RUWAY Retail",…}`.

## Paso 6 (opcional) · Resumen diario por Telegram

Se configura en la Guía 3, después de crear el bot.

## Qué hace la hoja sola a partir de ahora

- Cada 30 minutos revisa si hubo cambios (cargas desde la web) y recalcula `RET_00_RESUMEN`, `RET_90_CUBO` y el paquete del tablero.
- Toda carga queda en `05_CARGAS` (aceptada o rechazada, con el motivo) y todo proceso en `06_BITACORA`.
- Si editas la hoja a mano, ejecuta **recalcularTablero** para ver el cambio al instante.

## Problemas frecuentes

| Mensaje | Solución |
|---|---|
| `No encuentro la hoja "RUWAY Retail · Hoja maestra (demo)"` | El nombre del archivo cambió. Devuélvele el nombre exacto. |
| `Se superó el tiempo máximo de ejecución` | Vuelve a ejecutar **instalarRuway**: continúa donde quedó. |
| La URL `/exec` pide iniciar sesión | En el paso 5 elegiste otro acceso. Edita la implementación: **Cualquier usuario**. |
