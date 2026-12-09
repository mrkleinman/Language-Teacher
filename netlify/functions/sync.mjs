// Language Teacher — the online copy of the learner's data (Netlify Blobs), so nothing lives only on one device.
//
// The browser authenticates with the same site access code as /api/anthropic (Netlify environment variable LT_ACCESS_CODE),
// sent in the x-lt-access header. Without that variable the function refuses every request (never an open store).
//
//   GET  /api/sync                 → { items: [{ key, etag }] }           every stored key with its version
//   GET  /api/sync?key=K           → the stored JSON (ETag header), 404 when there is none
//   PUT  /api/sync?key=K           body = the JSON value
//        If-Match: <etag>          only if the stored copy is still that version (another device has not written since)
//        If-None-Match: *          only if nothing is stored yet
//                                  → { etag } or 412 { error: "conflict" } (the app then reads, merges and tries again)
//
// Every write also keeps a dated copy (backup/<YYYY-MM-DD>/<key>, the first write of each day), so a bad save can be undone
// from the Netlify Blobs browser for any recent day.
import { getStore } from "@netlify/blobs";

const STORE = "lt-data";
const KEY_RE = /^tt-[a-z0-9-]{1,80}$/;
const MAX_BYTES = 5.5 * 1024 * 1024;   // a synchronous function's request body limit is 6 MB

// The app may be served from another address (GitHub Pages) and call this site: those origins are allowed (LT_ALLOWED_ORIGINS, comma-separated).
function corsFor(req) {
  const allowed = String(process.env.LT_ALLOWED_ORIGINS || "https://mrkleinman.github.io").split(",").map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get("origin");
  return origin && allowed.includes(origin)
    ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, x-lt-access, If-Match, If-None-Match", "Access-Control-Expose-Headers": "ETag", "Access-Control-Max-Age": "86400" }
    : {};
}
function json(status, obj, extra) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...(extra || {}) } });
}
function sameSecret(a, b) {
  const x = new TextEncoder().encode(String(a || "")), y = new TextEncoder().encode(String(b || ""));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0 && x.length > 0;
}

export default async (req) => {
  const cors = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const res = await handle(req);
  Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v));
  return res;
};

async function handle(req) {
  const access = process.env.LT_ACCESS_CODE || (typeof Netlify !== "undefined" && Netlify.env.get("LT_ACCESS_CODE"));
  if (!access) return json(503, { error: "not_configured", message: "set LT_ACCESS_CODE in the Netlify site's environment variables" });
  if (!sameSecret(req.headers.get("x-lt-access"), access)) return json(401, { error: "access_denied", message: "wrong or missing site access code" });

  const store = getStore({ name: STORE, consistency: "strong" });
  const url = new URL(req.url);
  const key = url.searchParams.get("key");

  if (req.method === "GET" && !key) {
    const { blobs } = await store.list();
    return json(200, { items: blobs.filter((b) => KEY_RE.test(b.key)).map((b) => ({ key: b.key, etag: b.etag })) });
  }
  if (!key || !KEY_RE.test(key)) return json(400, { error: "bad_key" });

  if (req.method === "GET") {
    const r = await store.getWithMetadata(key, { type: "text" });
    if (!r) return json(404, { error: "not_found" });
    return new Response(r.data, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ETag: r.etag || "" } });
  }

  if (req.method === "PUT") {
    const body = await req.text();
    if (body.length > MAX_BYTES) return json(413, { error: "too_large" });
    try { JSON.parse(body); } catch (e) { return json(400, { error: "not_json" }); }
    const ifMatch = req.headers.get("if-match"), ifNone = req.headers.get("if-none-match");
    const opts = ifMatch ? { onlyIfMatch: ifMatch } : ifNone === "*" ? { onlyIfNew: true } : {};
    const res = await store.set(key, body, opts);
    if (!res.modified) return json(412, { error: "conflict" });
    try { await store.set("backup/" + new Date().toISOString().slice(0, 10) + "/" + key, body, { onlyIfNew: true }); } catch (e) {}
    return json(200, { etag: res.etag });
  }

  return json(405, { error: "method_not_allowed" });
}

export const config = { path: "/api/sync" };
