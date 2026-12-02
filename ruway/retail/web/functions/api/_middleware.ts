/** Cabeceras de seguridad y métodos permitidos para toda la API. */
export const onRequest: PagesFunction = async ({ request, next }) => {
  if (!["GET", "POST", "HEAD"].includes(request.method)) return new Response(null, { status: 405, headers: { allow: "GET, POST" } });
  const res = await next();
  const h = new Headers(res.headers);
  h.set("x-content-type-options", "nosniff");
  h.set("referrer-policy", "no-referrer");
  h.set("x-frame-options", "DENY");
  if (!h.has("cache-control")) h.set("cache-control", "no-store");
  return new Response(res.body, { status: res.status, headers: h });
};
