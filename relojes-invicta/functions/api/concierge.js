// Concierge IA en Cloudflare Pages: responde en /api/concierge.
// Configura ANTHROPIC_API_KEY (como secreto) en Cloudflare → Workers y Pages → tu proyecto → Configuración → Variables.
import { responderConcierge } from '../../servidor/concierge.mjs';

export const onRequest = ({ request, env }) => responderConcierge(request, {
  apiKey: env.ANTHROPIC_API_KEY,
  modelo: env.CONCIERGE_MODEL,
  ip: request.headers.get('CF-Connecting-IP'),
});
