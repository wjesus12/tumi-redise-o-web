// Aviso automático al dueño cuando un cliente sube su comprobante: por Telegram y/o WhatsApp (CallMeBot).
// Variables en Cloudflare → noctisperu → Settings → Variables and Secrets:
//   Telegram: TELEGRAM_BOT_TOKEN (secreto, lo da @BotFather) · TELEGRAM_CHAT_ID (tu id de chat)
//   WhatsApp (opcional): CALLMEBOT_APIKEY (secreto) · CALLMEBOT_PHONE (ej. 51942356571)
// Supabase entrega los datos del pedido UNA sola vez (datos_aviso), así no se repiten avisos.
import { CONFIG } from '../../js/config.js';

const json = (cuerpo, estado = 200) => new Response(JSON.stringify(cuerpo), {
  status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

export async function onRequestPost({ request, env }) {
  const telegram = env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID;
  const whatsapp = env.CALLMEBOT_APIKEY && env.CALLMEBOT_PHONE;
  if (!telegram && !whatsapp) return json({ ok: false, motivo: 'aviso no configurado' }, 501);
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

  const envios = [];
  if (telegram) envios.push(fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: texto }),
  }).then(x => x.ok).catch(() => false));
  if (whatsapp) envios.push(fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(env.CALLMEBOT_PHONE)}&text=${encodeURIComponent(texto)}&apikey=${encodeURIComponent(env.CALLMEBOT_APIKEY)}`)
    .then(x => x.ok).catch(() => false));
  const resultados = await Promise.all(envios);
  return json({ ok: resultados.some(Boolean) });
}
