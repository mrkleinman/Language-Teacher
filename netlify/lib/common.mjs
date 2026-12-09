// shared by the server functions: the site access code and the origins the app may be served from
export function sameSecret(a, b) {
  const x = new TextEncoder().encode(String(a || "")), y = new TextEncoder().encode(String(b || ""));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0 && x.length > 0;
}
export function accessCode() { return process.env.LT_ACCESS_CODE || ""; }
export function corsFor(req) {
  const allowed = String(process.env.LT_ALLOWED_ORIGINS || "https://mrkleinman.github.io").split(",").map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get("origin");
  return origin && allowed.includes(origin)
    ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, x-lt-access, If-Match, If-None-Match", "Access-Control-Expose-Headers": "ETag", "Access-Control-Max-Age": "86400" }
    : {};
}
export function json(status, obj, extra) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...(extra || {}) } });
}
export function denied(req) {
  const code = accessCode();
  if (!code) return json(503, { error: "not_configured", message: "set LT_ACCESS_CODE in the Netlify site's environment variables" });
  if (!sameSecret(req.headers.get("x-lt-access"), code)) return json(401, { error: "access_denied", message: "wrong or missing site access code" });
  return null;
}
