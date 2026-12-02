# RUWAY Retail · Centro de control para retail

Primer producto de la familia RUWAY (Retail, Wholesale, Logistics, Medic, Legal, Construction, Academic). Convierte una hoja de Google Sheets en un centro de control con BI, detección automática de problemas, pronóstico, simulador, copiloto y alertas por Telegram, a costo S/ 0.

> Empresa de demostración: **RUWAY Store – Technology Demo** (20 productos tecnológicos, 8 tiendas + centro online, 5 canales). Todos los datos son ficticios.

## Estructura

| Carpeta | Contenido |
|---|---|
| `engine/` | Motor de datos determinístico compartido por Node y Apps Script (genera 24 meses de operación) |
| `sheets/` | Constructor de la hoja maestra `.xlsx` con pestañas codificadas y diccionario |
| `apps-script/` | Puente Google Sheets ↔ web: instalador, ETL, API firmada, carga validada, alertas de Telegram. `npm`-free: `node build.js` genera `dist/Codigo.gs` |
| `web/` | Centro de control (Next.js 15 estático, React 19, ECharts, GSAP) y funciones de Cloudflare Pages (`web/functions`) |
| `docs/` | Guías paso a paso, revisión de seguridad y mapeo de mejoras |

## Guías

1. [Hoja maestra y Apps Script](docs/GUIA-1-HOJA-MAESTRA-Y-APPS-SCRIPT.md)
2. [Publicar en Cloudflare y activar el área privada](docs/GUIA-2-CLOUDFLARE.md)
3. [Bot de Telegram](docs/GUIA-3-TELEGRAM.md)

Además: [Seguridad](docs/SEGURIDAD.md) · [Mapeo de mejoras](docs/MAPEO-DE-MEJORAS.md)

## Desarrollo

```bash
cd web
npm install
npm run data        # regenera los datos de demostración desde el motor
npm run dev         # http://localhost:3000
npm test            # pruebas de Access (JWT) y del puente firmado
npm run build       # sitio estático en out/
```

## Arquitectura

```
Navegador ──► Cloudflare Pages (sitio estático + CSP)
                 │
                 ├─ /api/retail/data      ─┐  Cloudflare Access (JWT verificado)
                 ├─ /api/retail/upload     │  + mismo origen
                 ├─ /api/retail/ai  (opc.) ┘
                 └─ /api/retail/telegram  ◄── Telegram (secret_token)
                          │ HMAC-SHA256 + fecha + nonce
                          ▼
                 Apps Script (/exec) ──► Hoja maestra de Google Sheets
```
