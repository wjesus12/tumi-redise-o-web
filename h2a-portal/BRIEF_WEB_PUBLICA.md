# Brief — Web pública de H2A Arquitectos (proyecto aparte)

Este documento traspasa a un chat o proyecto nuevo todo lo necesario para crear la **web pública** de H2A, coherente con el **Centro de control** interno (`h2a-portal/`). Contiene marca, contenido y conexiones. **No contiene datos financieros ni de clientes**, y la web pública nunca debe mostrarlos.

## 1. Qué es cada cosa

| | Centro de control (ya existe) | Web pública (nuevo proyecto) |
|---|---|---|
| Para quién | Equipo interno: gerente, secretaria, contador y residentes. Clientes o jefes de obra solo si se les comparte acceso. | Cualquier persona: clientes potenciales, clubes, empresas. |
| Objetivo | Controlar obras, facturación, gastos, planilla, impuestos e IA. | Mostrar quién es H2A, sus trabajos y servicios, y convertir visitas en reuniones y cotizaciones. |
| Estilo | Sobrio, recto, denso en datos. | Más visual e inmersivo: imágenes de fondo, animaciones suaves, mucha fotografía de obra. Misma marca. |
| Datos | Hoja Maestra privada (Google Sheets) + Apps Script. | Contenido propio (proyectos, servicios). Los formularios envían **leads** al Centro de control. |

## 2. Empresa

- **Razón social:** H2A ARQUITECTOS S.A.C. · **Nombre comercial:** H2A Arquitectos · **RUC:** 20607819191 (activo y habido).
- **Actividad:** arquitectura, ingeniería, construcción, remodelación, pintura, diseño y planos 3D, supervisión de obra.
- **Gerente general:** Luis Ángel Ayala.
- **Domicilio fiscal (SUNAT):** Jr. Santa Rosa Mz. J Lt. 02 (2.º piso), Comas, Lima.
- **Aliado:** Club El Tumi. Obra referente: Piscina + Torre 1 y Torre 6. **Pedir autorización al club** antes de publicar su nombre o fotos.
- **Ámbito:** Lima y provincias (por ejemplo, Ica). Clubes campestres, asociaciones privadas, empresas y viviendas.

## 3. Marca (igual que el Centro de control)

| Token | Valor | Uso |
|---|---|---|
| Petróleo | `#25444A` | Color principal, fondos de sección, botones |
| Aqua | `#C2F4F4` | Acentos, textos sobre petróleo, estados activos |
| Negro | `#000000` | Versión monocromática del logo, tipografía de alto contraste |
| Petróleo profundo (derivado) | `#172C30` / `#0F1B1E` | Modo oscuro, pies de página |
| Acento de datos (derivado) | `#0B8AA0` | Enlaces, detalles, indicadores (validado en contraste) |

- **Logo:** archivos en `h2a-portal/web/assets/`. Hay tres variantes de color (`oscuro` #25444A, `claro` #C2F4F4, `blanco`) y cada una en versión horizontal completa (`logo-h2a-*.png`) e isotipo (`iso-h2a-*.png`). El manual original incluye además versiones apilada y sello circular, en el PDF de marca y el ZIP de WhatsApp que compartió Wilmer.
- **Tipografía:** títulos en **Michroma** (Google Fonts), geométrica y ensanchada como el logotipo; textos en **Inter**.
- **Geometría:** recta, inspirada en el isotipo (edificios que forman “H2A”). Radios de 0 a 4 px, líneas finas, retículas, diagonales del techo de la casita del isotipo como recurso gráfico.
- **Tono:** profesional, cercano y concreto. Español del Perú. Frases cortas.

## 4. Mapa del sitio propuesto

1. **Inicio:** héroe a pantalla completa con foto o video de obra y capa petróleo al 60 %; titular + llamados a la acción “Agenda una reunión” y “Pide tu cotización”; cifras (obras, m², años desde 2021).
2. **Nosotros:** historia (constituida en abril de 2021), equipo, valores, alianzas.
3. **Servicios:** construcción, remodelación, pintura, diseño y planos 3D, supervisión. Cada uno con su proceso, entregables y fotos.
4. **Proyectos (portafolio):** galería filtrable por tipo y ubicación; ficha con fotos antes/después, alcance, plazo y testimonio. **Sin montos.**
5. **Cómo trabajamos:** visita técnica → cotización → contrato → ejecución → entrega y garantía.
6. **Agenda de reuniones:** elegir con quién (gerente o jefe de obra), modalidad (presencial, visita a obra, videollamada), fecha y hora. Opciones: agenda de citas de Google Calendar o formulario propio que crea el lead y la alarma en el Centro de control.
7. **Cotización:** formulario por pasos (servicio, ubicación, m² aproximados, plazo, presupuesto estimado, fotos o planos). Se registra como **lead** en el Centro de control.
8. **Contacto:** WhatsApp (botón flotante), correo, mapa y redes.
9. **Portal del cliente (fase 2):** acceso solo para clientes con obra en curso, para ver avance, fotos, documentos y próximas reuniones. Lo sirve el Centro de control con un rol “cliente” de solo lectura y **nunca muestra márgenes ni costos internos**.

## 5. Conexión con el Centro de control

- Los formularios de **cotización** y **agenda** envían los datos a un endpoint público de Apps Script, separado del API interno. Ese endpoint solo puede **crear leads** en la hoja `Leads` (`origen = "Página web"`, `etapa = "Nuevo"`) y una alarma de seguimiento. No lee datos.
- **Anti-spam:** campo trampa (honeypot), límite por IP o correo, validación de teléfono peruano y, opcionalmente, reCAPTCHA o Turnstile.
- Si el visitante lo autoriza, el lead puede notificarse al WhatsApp del gerente cuando se conecte la API.
- **Datos personales:** el formulario debe incluir un aviso de privacidad y consentimiento según la Ley N.° 29733 de Protección de Datos Personales.

## 6. Requisitos técnicos

- Funcionar perfecto en celular, carga rápida (imágenes WebP/AVIF, carga diferida), buen SEO local (“arquitectos en Lima”, “construcción de clubes campestres”) y datos estructurados `LocalBusiness`.
- Accesibilidad AA, modo oscuro opcional y animaciones que respeten “reducir movimiento”.
- Hosting en Netlify, en un repositorio propio (por ejemplo `h2a-web`), separado del Centro de control y de la web del Tumi.

## 7. Prompt para iniciar el chat nuevo

> Vas a crear la web pública de H2A Arquitectos, un proyecto separado del Centro de control interno. Lee el archivo `h2a-portal/BRIEF_WEB_PUBLICA.md` de la rama `claude/youthful-keller-qhdnm1` del repositorio `wjesus12/tumi-redise-o-web`. Respeta la marca (petróleo #25444A, aqua #C2F4F4, negro; Michroma + Inter; geometría recta) y usa los logos de `h2a-portal/web/assets/`. Te compartiré una skill de diseño para la línea creativa. Primero propón la estructura y el diseño visual de la página de inicio, y luego constrúyela completa y adaptada a celular. Los formularios de cotización y agenda deben quedar listos para enviar leads al Centro de control mediante un endpoint público de Apps Script (solo crear leads). No publiques datos financieros ni nombres de clientes sin autorización.
