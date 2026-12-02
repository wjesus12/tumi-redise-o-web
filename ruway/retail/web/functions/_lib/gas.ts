/**
 * Cliente firmado del puente Apps Script. Firma = HMAC_SHA256(clave, ts\nnonce\nMETODO\nsha256(cuerpo)).
 * Apps Script rechaza firmas inválidas, fechas fuera de ±5 min y nonces repetidos.
 */
import type { Env } from "./env";
import { hmacHex, sha256Hex } from "./http";

async function signedUrl(env: Env, method: "GET" | "POST", body: string) {
  if (!env.APPS_SCRIPT_URL || !env.RUWAY_API_KEY) throw new Error("not_configured");
  // Una clave corta haría la firma adivinable: se exige la de 64 caracteres que genera el instalador.
  if (env.RUWAY_API_KEY.trim().length < 32) throw new Error("weak_key");
  const u = new URL(env.APPS_SCRIPT_URL);
  if (u.protocol !== "https:" || u.hostname !== "script.google.com") throw new Error("bad_apps_script_url");
  const ts = Math.floor(Date.now() / 1000);
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const sig = await hmacHex(env.RUWAY_API_KEY.trim(), `${ts}\n${nonce}\n${method}\n${await sha256Hex(body)}`);
  u.search = new URLSearchParams({ ts: String(ts), nonce, sig }).toString();
  return u.toString();
}

async function readJson(r: Response) {
  const t = await r.text();
  try { return JSON.parse(t); } catch { throw new Error(`gas_bad_response_${r.status}`); }
}

export async function gasGet(env: Env) {
  const r = await fetch(await signedUrl(env, "GET", ""), { redirect: "follow", signal: AbortSignal.timeout(25000) });
  return readJson(r);
}

export async function gasPost(env: Env, payload: unknown) {
  const body = JSON.stringify(payload);
  // Apps Script responde 302 a una URL de un solo uso con el resultado: se sigue con GET.
  const r = await fetch(await signedUrl(env, "POST", body), { method: "POST", body, headers: { "content-type": "application/json" }, redirect: "manual", signal: AbortSignal.timeout(25000) });
  if (r.status >= 300 && r.status < 400) {
    const loc = r.headers.get("location");
    if (!loc || !/^https:\/\/script\.googleusercontent\.com\//.test(loc)) throw new Error("gas_bad_redirect");
    return readJson(await fetch(loc, { signal: AbortSignal.timeout(25000) }));
  }
  return readJson(r);
}
