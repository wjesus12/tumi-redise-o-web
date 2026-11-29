# H2A Arquitectos — Centro de control

Portal web para controlar **obras, facturación (detracción y garantía), cobros, gastos, caja chica, planilla, impuestos, clientes, leads y alarmas** de H2A ARQUITECTOS S.A.C. (RUC 20607819191).

- **Frontend:** `web/` — HTML + CSS + JavaScript sin compilación. Se publica en Netlify o en cualquier hosting estático.
- **Base de datos:** una Hoja de cálculo de Google (Hoja Maestra) que **no se comparte con nadie**.
- **Backend:** Google Apps Script vinculado a la Hoja Maestra (`apps-script/`). Verifica la cuenta de Google de cada persona, aplica su rol, guarda la auditoría, sube los comprobantes a Drive y revisa las alarmas cada mañana.

```
h2a-portal/
├── web/                 ← el portal (esto es lo que se publica)
│   ├── index.html
│   ├── schema.json      ← definición de todas las hojas y campos
│   ├── css/app.css      ← identidad visual H2A (#25444A · #C2F4F4 · #000)
│   └── js/              ← app, vistas, formularios, reglas de negocio
├── apps-script/         ← copiar a Extensiones › Apps Script de la Hoja Maestra
│   ├── Code.gs
│   ├── Generado.gs      ← generado por tools/build_gs.py (no editar)
│   └── appsscript.json
├── tools/
│   ├── build_gs.py      ← regenera Generado.gs y web/js/seed.js
│   └── seed.py          ← parámetros legales, listas y pendientes iniciales
└── data-privada/        ← (ignorado por git) datos reales migrados
```

## Probarlo ya (modo local)

Sin configurar nada, el portal funciona en **modo local**: los datos se guardan solo en ese navegador. Sirve para revisarlo y capacitar a la secretaria.

```bash
cd h2a-portal
python3 -m http.server 8765
```

Abre `http://localhost:8765/web/` y entra con cualquiera de los 4 roles de prueba. Si existe `data-privada/migracion.json` (datos reales, nunca se suben a git), el portal arranca con esos datos.

## Puesta en marcha (modo conectado)

1. **Cuenta de la empresa.** Usa la cuenta de Google de H2A. Será la dueña de la Hoja Maestra, del script y de la carpeta de comprobantes.
2. **Hoja Maestra.** Sube `data-privada/H2A_Base_Maestra.xlsx` a Google Drive → ábrelo → *Archivo › Guardar como Hojas de cálculo de Google*. No compartas esta hoja.
3. **Apps Script.** En la hoja: *Extensiones › Apps Script*.
   - Crea los archivos `Code.gs` y `Generado.gs` y pega su contenido.
   - En *Configuración del proyecto* activa “Mostrar el archivo de manifiesto” y reemplaza `appsscript.json`.
   - Ejecuta `configurarBase` (pedirá permisos) y luego `instalarDisparadores`.
   - En la hoja **Usuarios** reemplaza “(correo de Luis Ángel)” por su correo real y agrega a la secretaria, el contador y los residentes.
4. **Inicio de sesión con Google.** En [Google Cloud Console](https://console.cloud.google.com/apis/credentials) crea un *ID de cliente OAuth* de tipo **Aplicación web**. En “Orígenes autorizados de JavaScript” agrega la URL donde se publique el portal. Copia el ID y, en Apps Script, ve a *Configuración del proyecto › Propiedades del script* y agrega `GOOGLE_CLIENT_ID` con ese valor.
5. **Publicar el backend.** *Implementar › Nueva implementación › Aplicación web*: “Ejecutar como: yo” y “Quién tiene acceso: cualquier usuario”. Copia la URL que termina en `/exec`.
6. **Conectar el portal.** En `web/js/config.js` completa `API_URL` (paso 5) y `GOOGLE_CLIENT_ID` (paso 4).
7. **Comprobantes en Drive.** Crea la carpeta “H2A Comprobantes” en el Drive de la empresa. Copia su ID (lo que va después de `/folders/` en la URL) en la hoja **Parametros**, clave `drive_carpeta_id`. Compártela en modo lectura con el equipo para que puedan abrir los enlaces.
8. **Publicar el portal.** En Netlify, crea un sitio con *Base directory* = `h2a-portal/web` (o la carpeta `web/` del repositorio propio de H2A).

> **Seguridad.** El acceso “cualquier usuario” del paso 5 es necesario para que el portal pueda llamar al script, pero el script **rechaza toda petición sin una sesión válida**. Cada sesión nace de un inicio de sesión de Google verificado (firma, `aud` = tu ID de cliente, correo verificado) contra la hoja Usuarios y dura 6 horas. La Hoja Maestra nunca se comparte.

## Reglas de negocio principales

| Concepto | Regla (editable en Parámetros) |
|---|---|
| IGV | 18 %. Los montos de contrato y factura se registran **con IGV** y el portal muestra base + IGV. |
| Detracción (SPOT) | 4 % en contratos de construcción y 12 % en remodelación, pintura y mantenimiento. Solo aplica sobre S/ 700 y se redondea a soles enteros. Va a la cuenta del Banco de la Nación. |
| Garantía | 10 % retenido por el cliente. Por defecto se calcula sobre el total de la factura (**pendiente de confirmar**). |
| Neto | Total − detracción − garantía = lo que debe llegar a la cuenta. |
| Margen de obra | (Contrato + adicionales aprobados) sin IGV − (gastos + planilla + caja chica por rendir). |
| Eliminar | Nunca se borra: se **anula con motivo** y queda en Auditoría. El gerente puede restaurar. |

Las alarmas automáticas avisan de:
- facturas sin cobrar;
- detracciones sin verificar;
- **garantías retenidas en obras entregadas** (con o sin fecha de cobro definida);
- presupuesto superado;
- cajas chicas sin rendir;
- impuestos por vencer;
- leads por contactar;
- trabajadores sin SCTR;
- además de las alarmas creadas a mano, que pueden repetirse cada semana, quincena, mes o año.

El resumen llega por correo cada día a las 7 a. m. **WhatsApp:** la función `enviarWhatsApp_` ya está preparada y se completará al elegir el proveedor de la API.

## Mantenimiento

- Cambiar campos o agregar módulos: edita `web/schema.json`, luego ejecuta `python3 tools/build_gs.py` y vuelve a pegar `Generado.gs`. En la Hoja Maestra, ejecuta `configurarBase` para que agregue las columnas nuevas.
- Cambiar tasas o plazos: edita la hoja **Parametros** desde el portal (Administración › Parámetros).
- La migración del Excel antiguo (con datos reales) vive en `data-privada/migrar_excel.py`, fuera del repositorio.

Los temas abiertos están en [`PENDIENTES.md`](PENDIENTES.md) y dentro del portal, en **Por confirmar**.
