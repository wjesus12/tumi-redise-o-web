/*
 * Configuración de la web pública de H2A. Edita solo este archivo para conectarla.
 *
 * API_URL     → URL /exec del Apps Script del Centro de control. Las solicitudes de reunión y
 *               cotización llegan como Leads (origen "Página web") con una alarma de seguimiento.
 * WHATSAPP    → número con código de país, sin + ni espacios (ej. 51987654321). Si no hay
 *               API_URL, los formularios abren WhatsApp con el mensaje armado.
 * PORTAL_URL  → dirección del Centro de control (portal de clientes).
 */
window.H2A_CONFIG = {
  API_URL: '',
  WHATSAPP: '',
  CORREO: '',
  PORTAL_URL: '',
  HORARIO: '',

  /* Proyectos del portafolio. La foto se busca en assets/img/proyectos/<foto>.
     Mientras no exista, se muestra un plano dibujado como marcador. */
  PROYECTOS: [
    { titulo: 'Piscina y torres de habitaciones', lugar: 'Club campestre · Lima', anio: '2025', tipo: 'Construcción', alcance: 'Piscina, dos torres de habitaciones con baños, barandas de acero inoxidable.', foto: 'piscina-torres.jpg' },
    { titulo: 'Barra y área social', lugar: 'Club campestre · Lima', anio: '2025', tipo: 'Construcción', alcance: 'Barra de concreto con acabado en enchape, instalaciones y mobiliario.', foto: 'barra.jpg' },
    { titulo: 'Baños y duchas de piscina', lugar: 'Club campestre · Lima', anio: '2025', tipo: 'Remodelación', alcance: 'Baños, duchas y vestidores con impermeabilización y cuarzo.', foto: 'banos.jpg' },
    { titulo: 'Pérgolas y terraza', lugar: 'Club campestre · Lima', anio: '2025', tipo: 'Construcción', alcance: 'Estructura metálica de pérgolas e iluminación del toldo.', foto: 'pergolas.jpg' },
    { titulo: 'Drywall, pintura y carpintería', lugar: 'Club campestre · Lima', anio: '2025', tipo: 'Acabados', alcance: 'Cielos y muros en drywall, pintura de torres, roperos en melamina.', foto: 'acabados.jpg' },
    { titulo: 'Ventanas y mamparas', lugar: 'Club campestre · Lima', anio: '2025', tipo: 'Acabados', alcance: 'Vidriería de torres: ventanas y mamparas a medida.', foto: 'vidrieria.jpg' }
  ]
};
