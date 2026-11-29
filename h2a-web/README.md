# H2A Arquitectos — Web pública (plantilla)

Sitio público de H2A Arquitectos S.A.C. Es independiente del **Centro de control** (`../h2a-portal/`), pero usa la misma marca: petróleo `#25444A`, aqua `#C2F4F4` y negro; títulos en Michroma, textos en Inter y geometría recta.

```
h2a-web/
├── index.html          ← todas las secciones
├── css/tokens.css      ← colores, tipografía y espacios (cambia la marca aquí)
├── css/site.css        ← estilos
├── js/config.js        ← WhatsApp, correo, conexión al Centro de control y lista de proyectos
├── js/site.js          ← menú, filtros, formularios y fotos
└── assets/             ← logos y fotos (ver assets/img/LEEME.md)
```

## Secciones

1. **Portada:** título, servicios principales y dos acciones (cotizar y agendar). A la derecha, una lámina de elevación dibujada con los volúmenes del isotipo.
2. **Estudio:** quiénes son, con datos reales (desde 2021, Lima y provincias, factura electrónica).
3. **Qué hacemos:** construcción, remodelación, acabados, diseño y planos 3D, supervisión.
4. **Proyectos:** fichas filtrables por tipo. Las 6 iniciales describen partidas reales de la obra del club, sin nombrarlo hasta tener permiso.
5. **Cómo trabajamos:** los 5 pasos, desde la visita técnica hasta la garantía.
6. **Agenda una reunión:** con el gerente o el jefe de obra, presencial, en obra o por videollamada.
7. **Pide tu cotización:** formulario de 3 pasos.
8. **Preguntas frecuentes**, **portal de clientes**, **pie** y **botón flotante de WhatsApp**.

## Fotos

Las imágenes de esta versión son **dibujos provisionales**: la lámina de la portada y planos generados. Para poner fotos reales o hechas con IA, copia los archivos en `assets/img/` con los nombres de `assets/img/LEEME.md`. La web los muestra automáticamente.

## Conectar (en `js/config.js`)

- `WHATSAPP`: número con código de país, sin `+` (ej. `51987654321`). Activa el botón flotante y, si aún no hay `API_URL`, los formularios abren WhatsApp con el mensaje armado.
- `API_URL`: la misma URL `/exec` del Apps Script del Centro de control. Cada solicitud llega como **lead** (origen "Página web") con una **alarma de seguimiento**. El endpoint público `leadPublico` solo puede crear leads: no lee ni devuelve datos internos, tiene un campo trampa contra bots y permite como máximo 3 envíos por teléfono cada 6 horas.
- `PORTAL_URL`: dirección del Centro de control, para el botón "Ingresar al portal".
- `CORREO` y `HORARIO`: se muestran en contacto.

## Probarlo

```bash
cd h2a-web
python3 -m http.server 8766
```

Abre `http://localhost:8766`. Para publicar: Netlify con *Base directory* = `h2a-web`, o un repositorio propio.

## Pendiente para la versión final

- Fotos reales de obra y del equipo.
- Número de WhatsApp, correo y horario.
- Permiso del Club El Tumi para nombrarlo y mostrar sus fotos.
- Testimonios reales, con nombre y cargo. No se inventaron.
- Cifras reales (obras entregadas, m² construidos). No se inventaron.
