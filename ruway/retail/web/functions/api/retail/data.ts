/** GET /api/retail/data · paquete del tablero desde la hoja maestra (caché 5 min). Privado por defecto. */
import type { Env } from "../../_lib/env";
import { json } from "../../_lib/http";
import { requireAccess } from "../../_lib/access";
import { loadPayload } from "../../_lib/payload";

export const onRequestGet: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  if (!env.APPS_SCRIPT_URL) return json({ ok: false, error: "not_configured" }, 404);
  if (env.PUBLIC_DATA !== "1" && !(await requireAccess(request, env))) return json({ ok: false, error: "unauthorized" }, 401);
  try {
    const r = await loadPayload(env, request, { waitUntil });
    return json({ ok: true, updated: r.updated, data: r.data }, 200, { "cache-control": "private, max-age=60" });
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e).slice(0, 80) }, 502);
  }
};
