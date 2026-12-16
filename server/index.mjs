// Language Teacher server for an ordinary computer: the same code as the Netlify functions, behind plain HTTP.
//   node --import ./server/register.mjs server/index.mjs
// Settings come from environment variables or a server/.env file (never committed): see server/README.md.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
try {   // server/.env: KEY=value lines
  for (const line of fs.readFileSync(path.join(here, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch (e) {}
const PORT = Number(process.env.PORT || 8787);
process.env.URL = process.env.URL || "http://127.0.0.1:" + PORT;     // the jobs call this server itself (background run, Claude proxy)

const [{ default: sync }, { default: jobs }, { default: background }, { default: mcp }, anthropic] = await Promise.all([
  import("../netlify/functions/sync.mjs"), import("../netlify/functions/jobs.mjs"), import("../netlify/functions/generate-background.mjs"),
  import("../netlify/functions/mcp.mjs"), import("../netlify/edge-functions/anthropic.js"),
]);
const { default: tts, pruneTtsCache } = await import("./tts.mjs");
const { default: deepseek } = await import("../netlify/edge-functions/deepseek.js");
const { default: Anthropic } = await import("@anthropic-ai/sdk");
const { getStore } = await import("@netlify/blobs");

const anthropicRoute = (req) => anthropic.handleWithCors(req, { getEnv: (k) => process.env[k], Anthropic });
const routes = [
  ["/api/sync", sync], ["/api/jobs", jobs], ["/api/anthropic", anthropicRoute], ["/api/deepseek", (req) => deepseek(req)],
  ["/api/mcp", mcp], ["/api/tts", tts],
];

async function toRequest(req) {
  const url = "http://" + (req.headers.host || "localhost") + req.url;
  const init = { method: req.method, headers: req.headers };
  if (req.method !== "GET" && req.method !== "HEAD") { const chunks = []; for await (const c of req) chunks.push(c); init.body = Buffer.concat(chunks); }
  return new Request(url, init);
}
async function send(res, response) {
  const headers = {}; response.headers.forEach((v, k) => { headers[k] = v; });
  res.writeHead(response.status, headers);
  if (!response.body) return res.end();
  const reader = response.body.getReader();
  res.on("close", () => reader.cancel().catch(() => {}));
  for (;;) { const { done, value } = await reader.read(); if (done) break; res.write(value); }
  res.end();
}

const server = http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, "http://x").pathname;
    if (p === "/" || p === "/health") { res.writeHead(200, { "Content-Type": "text/plain" }); return res.end("Language Teacher server is running\n"); }
    if (p === "/.netlify/functions/generate-background") {          // the background run: answer at once, keep going (no 15 minute limit here)
      const request = await toRequest(req);
      background(request).catch((e) => console.error("background run:", e));
      res.writeHead(202); return res.end();
    }
    const route = routes.find(([prefix]) => p === prefix || p.startsWith(prefix + "/"));
    if (!route) { res.writeHead(404, { "Content-Type": "application/json" }); return res.end('{"error":"not_found"}'); }
    await send(res, await route[1](await toRequest(req)));
  } catch (e) {
    console.error(req.method, req.url, e);
    if (!res.headersSent) { res.writeHead(500, { "Content-Type": "application/json" }); res.end('{"error":"server_error"}'); } else res.end();
  }
});
server.requestTimeout = 0; server.headersTimeout = 60000; server.timeout = 0; server.keepAliveTimeout = 65000;

// keep the dated safety copies of the learner's data for 14 days
async function pruneBackups() {
  const store = getStore({ name: "lt-data" });
  const cutoff = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  for (const b of (await store.list({ prefix: "backup/" })).blobs) if (b.key.split("/")[1] < cutoff) await store.delete(b.key);
}
pruneBackups().catch(() => {}); setInterval(() => pruneBackups().catch(() => {}), 6 * 3600 * 1000).unref();
try { pruneTtsCache(); } catch (e) {}

server.listen(PORT, () => console.log("Language Teacher server listening on port " + PORT + (process.env.LT_ACCESS_CODE ? "" : " (LT_ACCESS_CODE is not set: every request is refused)")));
