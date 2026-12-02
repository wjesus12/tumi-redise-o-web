/**
 * Variables y secretos del proyecto en Cloudflare Pages (Configuración → Variables y secretos).
 * Ningún secreto vive en el código ni llega al navegador.
 */
export interface Env {
  /** URL /exec de la implementación web de Apps Script. */
  APPS_SCRIPT_URL?: string;
  /** Secreto compartido con Apps Script (propiedad API_KEY) para firmar con HMAC-SHA256. */
  RUWAY_API_KEY?: string;
  /** Dominio del equipo de Cloudflare Zero Trust, p. ej. "miempresa.cloudflareaccess.com". */
  ACCESS_TEAM_DOMAIN?: string;
  /** "Application Audience (AUD) Tag" de la aplicación de Cloudflare Access. */
  ACCESS_AUD?: string;
  /** "1" solo si los datos en vivo pueden ser públicos (por defecto exigen Access). */
  PUBLIC_DATA?: string;
  TELEGRAM_BOT_TOKEN?: string;
  /** Token secreto que Telegram envía en cada webhook (setWebhook secret_token). */
  TELEGRAM_SECRET?: string;
  /** Chats autorizados, separados por comas. */
  TELEGRAM_CHAT_IDS?: string;
  /** Opcional: activa el copiloto con IA real. Sin él, /api/retail/ai responde 501. */
  ANTHROPIC_API_KEY?: string;
  /** Archivos estáticos del sitio (los inyecta Cloudflare Pages). */
  ASSETS: Fetcher;
}
export type Ctx = EventContext<Env, string, Record<string, unknown>>;
