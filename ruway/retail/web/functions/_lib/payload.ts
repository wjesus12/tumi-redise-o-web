/** Obtiene el paquete de datos (en vivo desde Apps Script, con caché de 5 min; o la demo estática). */
import type { Payload } from "../../src/lib/types";
import type { Env } from "./env";
import { gasGet } from "./gas";

const TTL = 300;
const cacheKey = (origin: string) => new Request(`${origin}/__cache/retail-data-v1`);

export async function loadPayload(env: Env, req: Request, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<{ data: Payload; updated?: string; live: boolean }> {
  const origin = new URL(req.url).origin;
  if (!env.APPS_SCRIPT_URL) {
    const r = await env.ASSETS.fetch(new Request(`${origin}/data/retail-demo.json`));
    const data = (await r.json()) as Payload & { generated?: string };
    return { data, updated: data.generated, live: false };
  }
  const cache = caches.default;
  const hit = await cache.match(cacheKey(origin));
  if (hit) return { ...((await hit.json()) as { data: Payload; updated?: string }), live: true };
  const j = await gasGet(env);
  if (!j || !j.ok || !j.data) throw new Error(j && j.error ? String(j.error) : "gas_error");
  const out = { data: j.data as Payload, updated: j.updated as string | undefined };
  ctx.waitUntil(cache.put(cacheKey(origin), new Response(JSON.stringify(out), { headers: { "content-type": "application/json", "cache-control": `max-age=${TTL}` } })));
  return { ...out, live: true };
}

export async function purgePayload(req: Request) {
  await caches.default.delete(cacheKey(new URL(req.url).origin));
}
