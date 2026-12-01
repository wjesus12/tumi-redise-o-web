// ─────────────────────────────────────────────────────────────
//  CONFIGURACIÓN DE LA TIENDA — edita solo este archivo
// ─────────────────────────────────────────────────────────────
export const CONFIG = {
  tienda: 'NOCTIS',
  eslogan: 'Relojes Invicta para hombres que marcan el ritmo',

  // WhatsApp de ventas: código de país + número, sin "+" ni espacios.
  whatsapp: '51942356571',

  moneda: 'S/',
  locale: 'es-PE',

  // Supabase (Project Settings → API). Vacío = MODO DEMO (pedidos en el navegador)
  // Clave PÚBLICA (publishable): puede ir en la web; la seguridad la dan las reglas RLS de la base.
  supabaseUrl: 'https://ahtjfzvjydyglmqumxzn.supabase.co',
  supabaseAnonKey: 'sb_publishable_WqNNYBrDOAs3-Z-aCwrM3Q_VRU521dh',

  // Asistente IA (función Netlify). Si no responde, el Concierge usa las FAQ locales.
  conciergeEndpoint: '/api/concierge',

  // Modalidad de compra: separas y pagas el resto al recoger en tu agencia Shalom
  // Adelanto para separar (Yape, depósito o transferencia), según dónde recoge el cliente
  adelantos: {
    lima: { uno: 20, varios: 40 },       // Lima Metropolitana: 1 reloj · 2 relojes o más
    provincia: { uno: 25, varios: 50 },  // Provincia: 1 reloj · 2 relojes o más
  },
  adelanto: 20,          // "desde" (Lima, 1 reloj) para textos generales
  adelantoMultiple: 40,  // "desde" (Lima, 2 o más) para textos generales
  // Datos para pagar el adelanto (se muestran en el formulario de separación)
  pago: {
    yape: '942356571',
    titularYape: '',          // ej. 'Wilmer P.' (opcional)
    banco: { nombre: 'BCP', tipo: 'Cuenta en soles', cuenta: '19139976864068', cci: '00219113997686406857', titular: '' },
  },
  avisoEndpoint: '/api/aviso', // aviso automático por WhatsApp al dueño (Cloudflare + CallMeBot)
  agencias: ['Shalom'],  // entrega exclusiva por Shalom
  horaEnvio: '7:00 p. m.',
  plazoEntrega: 'envío diario a las 7:00 p. m. por Shalom',

  // Campaña Black Friday (hora de Lima, UTC-5)
  blackFriday: {
    inicio: '2026-11-26T00:00:00-05:00', // acceso anticipado desde hoy
    dia: '2026-11-27T00:00:00-05:00',
    fin: '2026-11-30T23:59:59-05:00',    // hasta Cyber Monday
  },

  instagram: 'https://instagram.com/',
  tiktok: 'https://tiktok.com/',
};

export const modoDemo = () => !CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey;

export function estadoBlackFriday(ahora = new Date()) {
  const { inicio, dia, fin } = CONFIG.blackFriday;
  const t = ahora.getTime();
  if (t < Date.parse(inicio)) return { activo: false, fase: 'pronto', hasta: Date.parse(inicio) };
  if (t > Date.parse(fin)) return { activo: false, fase: 'terminado', hasta: null };
  return { activo: true, fase: t < Date.parse(dia) ? 'anticipado' : 'black', hasta: Date.parse(fin) };
}

export const soles = (n) =>
  `${CONFIG.moneda}\u00a0${Number(n || 0).toLocaleString(CONFIG.locale, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
