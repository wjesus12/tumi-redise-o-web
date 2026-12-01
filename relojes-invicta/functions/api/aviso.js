// Aviso automático al dueño por WhatsApp (CallMeBot) cuando un cliente sube su comprobante.
// Variables en Cloudflare → noctisperu → Settings → Variables and Secrets:
//   CALLMEBOT_APIKEY (secreto, la da CallMeBot) · CALLMEBOT_PHONE (ej. 51942356571)
// Supabase entrega los datos del pedido UNA sola vez (datos_aviso), así no se repiten avisos.
import { CONFIG } from '../../js/config.js';

const json = (cuerpo, estado = 200) => new Response(JSON.stringify(cuerpo), {
  status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

export async function onRequestPost({ request, env }) {
  if (!env.CALLMEBOT_APIKEY || !env.CALLMEBOT_PHONE) return json({ ok: false, motivo: 'aviso no configurado' }, 501);
  let codigo;
  try { codigo = String((await request.json()).codigo || '').trim(); } catch { return json({ ok: false }, 400); }
  if (!/^[A-Z]{2}-\d{3,9}$/.test(codigo)) return json({ ok: false }, 400);

  const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/datos_aviso`, {
    method: 'POST',
    headers: { apikey: CONFIG.supabaseAnonKey, Authorization: `Bearer ${CONFIG.supabaseAnonKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_codigo: codigo }),
  });
  const d = r.ok ? await r.json() : null;
  if (!d) return json({ ok: false, motivo: 'sin datos o ya avisado' });

  const relojes = (d.items || []).map(i => `${i.cantidad > 1 ? `${i.cantidad} × ` : ''}${i.nombre}`).join(', ');
  const texto = [
    `🔔 NOCTIS · Nuevo pedido separado ${d.codigo}`,
    `${d.cliente} (${d.telefono}) ha separado: ${relojes}.`,
    `Adelanto: S/ ${Number(d.adelanto)} (${d.zona === 'provincia' ? 'provincia' : 'Lima Metropolitana'}) · Total: S/ ${Number(d.total)}`,
    d.sede ? `Shalom: ${d.sede}` : '',
    'Revisa el comprobante en el panel y confírmale en el transcurso de 1 hora.',
  ].filter(Boolean).join('\n');

  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(env.CALLMEBOT_PHONE)}&text=${encodeURIComponent(texto)}&apikey=${encodeURIComponent(env.CALLMEBOT_APIKEY)}`;
  const enviado = await fetch(url).then(x => x.ok).catch(() => false);
  return json({ ok: enviado });
}
