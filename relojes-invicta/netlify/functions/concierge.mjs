// Concierge IA en Netlify (respaldo). La lógica está en servidor/concierge.mjs.
import { responderConcierge } from '../../servidor/concierge.mjs';

export default async (req, context) => responderConcierge(req, {
  apiKey: process.env.ANTHROPIC_API_KEY,
  modelo: process.env.CONCIERGE_MODEL,
  ip: context?.ip || req.headers.get('x-nf-client-connection-ip'),
});

export const config = { path: '/api/concierge' };
