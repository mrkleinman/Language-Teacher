// /api/jobs — start a track on the server, and list the recent ones.
//   POST { lang, mode, label, apiKey, payload: { targets, anchors, targetCounts, framing, scene, useGen2 } } → { id }
//        The Gemini key is passed straight to the job and never stored.
//   GET  → { jobs: [ { id, lang, mode, label, status, createdAt, updatedAt, log, error, trackId, costUsd } ] } (newest first, last 3 days)
//        log = the newest 150 lines of the run (the app downloads it from the ☁️ panel)
import { corsFor, denied, json } from "../lib/common.mjs";
import { jobsStore, writeJob, LANG_KEYS } from "../lib/jobs.mjs";

export default async (req) => {
  const cors = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const res = await handle(req);
  Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v));
  return res;
};

async function handle(req) {
  const no = denied(req); if (no) return no;
  const store = jobsStore();
  if (req.method === "GET") {
    const { blobs } = await store.list({ prefix: "job-" });
    const since = Date.now() - 3 * 24 * 3600 * 1000;
    const jobs = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" }).catch(() => null)))).filter((j) => j && Date.parse(j.createdAt) > since);
    // a run the platform cut off (the 15 minute limit, or a restart) never writes its own ending: close it here so it does not stay "running" for ever
    const now = Date.now();
    await Promise.all(jobs.map(async (j) => {
      const idleMin = (now - Date.parse(j.updatedAt || j.createdAt)) / 60000;
      if ((j.status === "running" && idleMin > 20) || (j.status === "queued" && idleMin > 5)) {
        j.status = "failed"; j.finishedAt = new Date().toISOString();
        j.error = "The server stopped before this track was finished (a run is limited to 15 minutes). Please start it again.";
        try { await writeJob(j); } catch (e) {}
      }
    }));
    jobs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return json(200, { jobs: jobs.slice(0, 30) });
  }
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  const text = await req.text();
  if (text.length > 4 * 1024 * 1024) return json(413, { error: "too_large" });
  let b; try { b = JSON.parse(text); } catch (e) { return json(400, { error: "not_json" }); }
  if (!b || !LANG_KEYS[b.lang]) return json(400, { error: "bad_lang" });
  if (!b.apiKey || !b.payload || !Array.isArray(b.payload.targets) || !b.payload.targets.length) return json(400, { error: "bad_job" });
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  await store.setJSON("payload-" + id, b.payload);
  const job = await writeJob({ id, lang: b.lang, mode: b.mode || "daily", label: String(b.label || "").slice(0, 80), status: "queued", createdAt: new Date().toISOString(), log: [], genPref: cleanGenPref(b.genPref) });
  // the background function answers 202 at once and keeps running (up to 15 minutes)
  const base = process.env.URL || new URL(req.url).origin;
  const r = await fetch(base + "/.netlify/functions/generate-background", { method: "POST", headers: { "Content-Type": "application/json", "x-lt-access": req.headers.get("x-lt-access") },
    body: JSON.stringify({ id, apiKey: b.apiKey }) }).catch((e) => ({ ok: false, status: 0, e }));
  if (!r.ok && r.status !== 202) { job.status = "failed"; job.error = "the server could not start the job (" + r.status + ")"; await writeJob(job); return json(502, { error: "start_failed", id }); }
  return json(200, { id });
}

// the model the learner picked in Settings (a preference, never a credential): Gemini unless Claude Haiku is chosen
function cleanGenPref(g) {
  if (!g || g.model !== "claude-haiku-5-5") return null;
  const usd = Number(g.limitUsd), req = Math.floor(Number(g.limitRequests));
  return { model: "claude-haiku-5-5", limitUsd: Number.isFinite(usd) && usd > 0 && usd <= 5 ? usd : 0.4, limitRequests: Number.isFinite(req) && req >= 10 && req <= 2000 ? req : 400 };
}

export const config = { path: "/api/jobs" };
