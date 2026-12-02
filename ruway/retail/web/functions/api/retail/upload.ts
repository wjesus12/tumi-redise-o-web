/** POST /api/retail/upload · registra pedidos en la hoja maestra. Exige Cloudflare Access y mismo origen. */
import type { Env } from "../../_lib/env";
import { json, sameOrigin } from "../../_lib/http";
import { requireAccess } from "../../_lib/access";
import { gasPost } from "../../_lib/gas";
import { purgePayload } from "../../_lib/payload";

const MAX_BYTES = 200_000;
const FIELDS = ["fecha", "hora", "canal_id", "ubicacion_id", "sku", "cantidad", "precio_unit", "descuento_pct", "medio_pago", "departamento", "cliente_id", "vendedor_id"];

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.APPS_SCRIPT_URL) return json({ ok: false, error: "not_configured" }, 404);
  const user = await requireAccess(request, env);
  if (!user) return json({ ok: false, error: "unauthorized" }, 401);
  if (!sameOrigin(request)) return json({ ok: false, error: "bad_origin" }, 403);
  if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ ok: false, error: "bad_content_type" }, 415);
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json({ ok: false, error: "too_large" }, 413);
  let body: { registros?: unknown };
  try { body = JSON.parse(raw); } catch { return json({ ok: false, error: "bad_json" }, 400); }
  if (!Array.isArray(body.registros) || !body.registros.length || body.registros.length > 200) return json({ ok: false, error: "registros_1_200" }, 400);
  // Solo se reenvían campos conocidos con tipos simples; Apps Script vuelve a validar todo.
  const registros = body.registros.map((r) => {
    const o: Record<string, string | number> = {};
    if (r && typeof r === "object") for (const k of FIELDS) { const v = (r as Record<string, unknown>)[k]; if (typeof v === "string") o[k] = v.slice(0, 80); else if (typeof v === "number" && Number.isFinite(v)) o[k] = v; }
    return o;
  });
  try {
    const res = await gasPost(env, { action: "cargar_pedidos", registros, usuario: user.email });
    if (res && res.ok && res.aplicados > 0) await purgePayload(request);
    return json(res, res && res.ok ? 200 : 422);
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e).slice(0, 80) }, 502);
  }
};
