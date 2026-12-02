/**
 * POST /api/retail/telegram · webhook del bot. Telegram envía el secreto en
 * X-Telegram-Bot-Api-Secret-Token; solo responden los chats autorizados.
 */
import type { Env } from "../../_lib/env";
import { json, safeEqual } from "../../_lib/http";
import { loadPayload } from "../../_lib/payload";
import { summarize, telegramText } from "../../_lib/summary";
import { askClaude } from "../../_lib/ai";

type Update = { message?: { chat?: { id?: number }; text?: string } };

async function send(env: Env, chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10000),
  });
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  // Falla cerrado: sin token o con un secreto débil (menos de 24 caracteres) el webhook no existe.
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_SECRET || !/^[A-Za-z0-9_-]{24,256}$/.test(env.TELEGRAM_SECRET)) return json({ ok: false }, 404);
  if (!safeEqual(request.headers.get("x-telegram-bot-api-secret-token") || "", env.TELEGRAM_SECRET)) return json({ ok: false }, 401);
  let upd: Update;
  try { upd = await request.json(); } catch { return json({ ok: true }); }
  const chatId = upd.message?.chat?.id;
  const text = (upd.message?.text || "").trim().slice(0, 500);
  if (!chatId || !text) return json({ ok: true });
  const allowed = (env.TELEGRAM_CHAT_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(String(chatId))) {
    // Un chat no autorizado solo recibe su número, para que el administrador pueda agregarlo.
    if (text.startsWith("/start")) waitUntil(send(env, chatId, `Este chat no está autorizado. Comparte este número con tu administrador: <code>${chatId}</code>`));
    return json({ ok: true });
  }
  const work = (async () => {
    try {
      const { data } = await loadPayload(env, request, { waitUntil });
      const S = summarize(data);
      const cmd = text.split(/[\s@]/)[0].toLowerCase();
      const out = cmd === "/resumen" ? telegramText.resumen(S) : cmd === "/alertas" ? telegramText.alertas(S) : cmd === "/canales" ? telegramText.canales(S)
        : cmd === "/top" ? telegramText.top(S) : cmd.startsWith("/") ? telegramText.ayuda()
        : env.ANTHROPIC_API_KEY ? await askClaude(env.ANTHROPIC_API_KEY, text, S).then((r) => (r.ok ? r.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : "No pude responder esa pregunta.")).catch(() => "El copiloto no está disponible ahora.")
        : telegramText.ayuda();
      await send(env, chatId, out);
    } catch {
      await send(env, chatId, "No pude leer la hoja maestra en este momento. Intenta en unos minutos.");
    }
  })();
  waitUntil(work);
  return json({ ok: true });
};
