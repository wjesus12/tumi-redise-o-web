/** POST /api/retail/ai · pregunta en lenguaje natural al copiloto con IA. Exige Access; 501 si no hay clave. */
import type { Env } from "../../_lib/env";
import { json, sameOrigin } from "../../_lib/http";
import { requireAccess } from "../../_lib/access";
import { loadPayload } from "../../_lib/payload";
import { summarize } from "../../_lib/summary";
import { aiError, askClaude } from "../../_lib/ai";

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  if (!env.ANTHROPIC_API_KEY) return json({ ok: false, error: "ai_disabled" }, 501);
  if (!(await requireAccess(request, env))) return json({ ok: false, error: "unauthorized" }, 401);
  if (!sameOrigin(request)) return json({ ok: false, error: "bad_origin" }, 403);
  let q = "";
  try { q = String(((await request.json()) as { question?: unknown }).question || ""); } catch { return json({ ok: false, error: "bad_json" }, 400); }
  q = q.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 500);
  if (q.length < 3) return json({ ok: false, error: "empty_question" }, 400);
  try {
    const { data } = await loadPayload(env, request, { waitUntil });
    const r = await askClaude(env.ANTHROPIC_API_KEY, q, summarize(data));
    return json(r, r.ok ? 200 : 422);
  } catch (e) {
    const { status, error } = aiError(e);
    return json({ ok: false, error }, status);
  }
};
