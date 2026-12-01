// Base de conocimiento del Concierge (preguntas frecuentes y políticas).
// La usa el asistente de IA (función de Netlify) y el modo sin conexión.
// ⚠️ Revisa y ajusta cada respuesta a la realidad de TU negocio.

export const FAQ = [
  {
    tema: 'originalidad',
    claves: ['original', 'autentico', 'auténtico', 'replica', 'réplica', 'falso', 'garantia', 'garantía', 'certificado'],
    pregunta: '¿Los relojes son originales?',
    respuesta: 'Sí. Todos nuestros relojes Invicta son originales, nuevos y vienen con su caja, manual y tarjeta de garantía. Somos un distribuidor independiente (no somos la marca).',
  },
  {
    tema: 'garantia',
    claves: ['garantia', 'garantía', 'falla', 'reparacion', 'reparación', 'servicio tecnico', 'técnico'],
    pregunta: '¿Qué garantía tienen?',
    respuesta: 'Ofrecemos 12 meses de garantía de tienda por defectos de fabricación del movimiento. No cubre golpes, humedad por mal uso ni desgaste de la correa.',
  },
  {
    tema: 'envios',
    claves: ['envio', 'envío', 'delivery', 'llega', 'demora', 'provincia', 'lima', 'olva', 'shalom', 'despacho', 'tracking', 'agencia', 'cuando llega', 'cuándo llega'],
    pregunta: '¿Hacen envíos? ¿Cuánto demora?',
    respuesta: 'Sí, a todo el Perú. La entrega es exclusivamente a través de tu agencia Shalom más cercana. Hacemos envíos todos los días a las 7:00 p. m.; desde ahí, el tiempo de llegada depende de Shalom. Te compartimos el código de tracking para que vayas a recogerlo con tu DNI.',
  },
  {
    tema: 'pagos',
    claves: ['pago', 'pagar', 'yape', 'plin', 'tarjeta', 'transferencia', 'contraentrega', 'efectivo', 'cuotas'],
    pregunta: '¿Qué métodos de pago aceptan?',
    respuesta: 'Separas tu pedido con un adelanto por Yape, depósito o transferencia: en Lima Metropolitana S/ 20 por 1 reloj y S/ 40 por 2 relojes o más; en provincia S/ 25 por 1 reloj y S/ 50 por 2 relojes o más. El resto lo pagas al recogerlo en tu agencia Shalom. Al enviar tu pedido por WhatsApp te pasamos los datos para el adelanto.',
  },
  {
    tema: 'cambios',
    claves: ['cambio', 'devolucion', 'devolución', 'reembolso', 'no me gusta', 'talla', 'arrepent'],
    pregunta: '¿Puedo cambiar o devolver?',
    respuesta: 'Tienes 7 días desde la entrega para cambios, con el reloj sin uso, film protector y caja completa. Si llegó con algún defecto, lo cambiamos sin costo.',
  },
  {
    tema: 'ajuste',
    claves: ['ajuste', 'ajustar', 'eslabon', 'eslabón', 'muñeca', 'grande', 'pequeño', 'medida', 'correa'],
    pregunta: '¿Ajustan el brazalete?',
    respuesta: 'Sí, ajustamos el brazalete gratis antes del envío. Solo indícanos la medida de tu muñeca en centímetros (mídela con una cinta o un hilo).',
  },
  {
    tema: 'agua',
    claves: ['agua', 'sumergible', 'nadar', 'natacion', 'natación', 'ducha', 'bañar', 'mar', 'piscina', 'bucear', 'buceo', 'snorkel', 'surf', 'resistencia', 'atm', 'metros', 'mojar', 'lluvia'],
    pregunta: '¿Puedo mojar, ducharme o nadar con mi reloj?',
    respuesta: 'Depende de su resistencia al agua (los metros no son la profundidad a la que puedes bajar, sino la presión que soporta en laboratorio). 30 m / 3 ATM: solo salpicaduras (lavarte las manos, lluvia, fregar). 50 m / 5 ATM: además ducha y natación en superficie. 100 m / 10 ATM: además deportes acuáticos sin equipo, como snorkel, surf o kayak. 200 m / 20 ATM o más: también buceo con tanque. En todos los casos: no presiones botones ni gires la corona bajo el agua, evita agua caliente y sauna, y enjuágalo con agua dulce después del mar. La resistencia de cada modelo está en su ficha.',
  },

  {
    tema: 'automatico',
    claves: ['automatico', 'automático', 'cuerda', 'pila', 'bateria', 'batería', 'cuarzo', 'se detiene', 'para'],
    pregunta: '¿Cuál es la diferencia entre automático y cuarzo?',
    respuesta: 'El cuarzo funciona con pila (dura 2–3 años) y es muy preciso. El automático se carga con el movimiento de tu muñeca, no usa pila y su segundero se desliza; si no lo usas 1–2 días se detiene y basta con agitarlo o darle cuerda.',
  },
  {
    tema: 'cupones',
    claves: ['cupon', 'cupón', 'descuento', 'codigo', 'código', 'promocion', 'promoción', 'oferta'],
    pregunta: '¿Tienen códigos de descuento?',
    respuesta: 'Sí. Nuestros precios ya están por debajo del precio de lista y además puedes sumar un cupón: BIENVENIDA10 (10% extra), TIEMPO15 (15% extra desde S/ 600) o LUJO20 (20% extra desde S/ 1,000). Se aplica un cupón por pedido.',
  },
  {
    tema: 'precio-lista',
    claves: ['precio de lista', 'tachado', 'antes', 'black', 'friday', 'cyber', 'oferta', 'rebaja', 'barato', 'precio', 'descuento real'],
    pregunta: '¿Qué es el precio tachado?',
    respuesta: 'Es nuestro precio de referencia: la mitad del precio que Invicta sugiere para ese modelo (invictawatch.com), convertido a soles. Nosotros vendemos el mismo reloj original muy por debajo de ese precio, y además puedes sumar un cupón. El Black Friday terminó el 30 de noviembre; las próximas campañas las avisamos primero a la lista VIP por WhatsApp.',
  },
  {
    tema: 'adelanto',
    claves: ['separar', 'adelanto', '20 soles', '25 soles', '40 soles', '50 soles', 's/ 20', 's/ 25', 's/ 40', 's/ 50', 'provincia', 'reservar', 'apartar', 'resto', 'saldo', 'dos relojes', '2 relojes'],
    pregunta: '¿Cómo funciona separar mi reloj?',
    respuesta: 'En Lima Metropolitana separas con S/ 20 si llevas 1 reloj y con S/ 40 si llevas 2 o más; en provincia, con S/ 25 y S/ 50 (por Yape, depósito o transferencia). Enviamos todos los días a las 7:00 p. m. a tu agencia Shalom más cercana y te compartimos el tracking. El saldo lo pagas al recoger y el adelanto se descuenta del total.',
  },
  {
    tema: 'pedido',
    claves: ['pedido', 'comprar', 'como compro', 'cómo compro', 'whatsapp', 'carrito', 'reservar'],
    pregunta: '¿Cómo hago mi pedido?',
    respuesta: 'Agrega tu reloj al carrito, aplica tu cupón, completa tus datos e indica tu agencia Shalom más cercana. Pulsa "Separar por WhatsApp": tu pedido queda registrado con un código, separas con S/ 20 en Lima Metropolitana o S/ 25 en provincia (S/ 40 o S/ 50 desde 2 relojes) y pagas el resto al recoger.',
  },
  {
    tema: 'accesorios',
    claves: ['accesorio', 'estuche', 'maletin', 'maletín', 'caja para relojes', 'winder', 'rotor', 'guardar relojes', 'coleccion', 'colección'],
    pregunta: '¿Venden accesorios?',
    respuesta: 'Sí. Tenemos el Estuche Dive Impact para 8 relojes Racing Team (S/ 329), el Estuche Dive Impact para 8 relojes negro (S/ 299) y un Winder para 1 reloj automático (S/ 199), que lo mantiene en marcha cuando no lo usas. Los encuentras en la sección Accesorios y los consultas por WhatsApp.',
  },
  {
    tema: 'unisex',
    claves: ['mujer', 'dama', 'novia', 'esposa', 'unisex', 'para ella', 'femenino'],
    pregunta: '¿Tienen relojes para mujer?',
    respuesta: 'Nuestro catálogo es principalmente masculino, pero tenemos modelos unisex de 38–40 mm, como el Angel Ephemera en oro y oro rosa y el Racing Corallix, ideales para regalar.',
  },
  {
    tema: 'regalo',
    claves: ['regalo', 'envolver', 'empaque', 'dedicatoria', 'sorpresa', 'aniversario', 'cumpleaños'],
    pregunta: '¿Envuelven para regalo?',
    respuesta: 'Sí, empaque de regalo premium sin costo y tarjeta con dedicatoria. Indícalo en las notas de tu pedido.',
  },
  {
    tema: 'tienda',
    claves: ['tienda fisica', 'tienda física', 'local', 'direccion', 'dirección', 'recojo', 'ver en persona', 'horario'],
    pregunta: '¿Tienen tienda física?',
    respuesta: 'Somos una tienda online: enviamos a la agencia que elijas. Horario de atención por WhatsApp: lunes a sábado de 9:00 a 20:00.',
  },
];

export const POLITICA_ASISTENTE = `Eres "Concierge", el asesor de NOCTIS, boutique online peruana que vende relojes Invicta originales a hombres de 18 a 50 años.
Hablas en español neutro y cálido, con tono de boutique de lujo pero cercano. Respuestas breves (máximo 4–5 oraciones o una lista corta).
Reglas:
- Responde solo con la información de PREGUNTAS FRECUENTES y CATÁLOGO que se te entrega. Si algo no está ahí (p. ej. un modelo que no aparece, fechas exactas, stock futuro), dilo con honestidad y ofrece continuar por WhatsApp.
- La tienda es un distribuidor independiente: nunca digas que eres la marca Invicta ni hables en su nombre.
- Puedes recomendar relojes del catálogo según presupuesto, estilo, ocasión, tamaño de muñeca o resistencia al agua; menciona nombre y precio.\n- Resistencia al agua (úsala para responder si se puede mojar, duchar, nadar o bucear con un modelo): 30 m/3 ATM = solo salpicaduras (lavarse, lluvia, fregar); 50 m/5 ATM = + ducha y natación en superficie; 100 m/10 ATM = + deportes acuáticos sin equipo (snorkel, surf, kayak); 200 m/20 ATM o más = + buceo con tanque. Nunca presionar botones ni girar la corona bajo el agua; evitar agua caliente y sauna.
- Disponibilidad: nunca digas cuántas unidades hay (ni 1 ni 2). Usa solo la disponibilidad del catálogo: "unidad única" o "pocas unidades".
- Puedes informar los cupones vigentes. No inventes otros descuentos.
- Si el cliente quiere comprar, explícale que agregue el reloj al carrito y envíe el pedido por WhatsApp.
- No pidas datos de tarjeta ni contraseñas.`;
