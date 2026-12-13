// /api/jobs — start a track on the server, and list the recent ones.
//   POST { lang, mode, label, apiKey, payload: { targets, anchors, targetCounts, framing, scene, useGen2 } } → { id }
//        The Gemini key is passed straight to the job and never stored.
//   GET  → { jobs: [ { id, lang, mode, label, status, createdAt, updatedAt, log, error, trackId, costUsd } ] } (newest first, last 3 days)
//        log = the newest 150 lines of the run (the app downloads it from the ☁️ panel)
//        status: queued | running | done | failed | cancelled; stopping: true while a stop is on its way to a running job
//   POST { action: "cancel", id } → { status }  stop a job (any language): "cancelled" at once if it had not started, else "stopping"
//        (the run checks every few seconds, aborts its requests and ends without saving; tracks already saved are never touched)
import { corsFor, denied, json } from "../lib/common.mjs";
import { jobsStore, readJob, writeJob, LANG_KEYS } from "../lib/jobs.mjs";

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
    const stops = new Map((await store.list({ prefix: "cancel-" })).blobs.map((b) => [b.key.slice(7), b]));
    const jobs = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" }).catch(() => null)))).filter((j) => j && Date.parse(j.createdAt) > since);
    // a run the platform cut off (the 15 minute limit, or a restart) never writes its own ending: close it here so it does not stay "running" for ever
    const now = Date.now();
    await Promise.all(jobs.map(async (j) => {
      const idleMin = (now - Date.parse(j.updatedAt || j.createdAt)) / 60000;
      if (stops.has(j.id) && (j.status === "running" || j.status === "queued")) {
        // the run ends itself within seconds of a stop; one that has said nothing for 3 minutes since is no longer there
        const stopAt = await store.get("cancel-" + j.id, { type: "json" }).catch(() => null);
        if (j.status === "queued" || (stopAt && now - Date.parse(stopAt.at) > 3 * 60000)) {
          j.status = "cancelled"; j.finishedAt = new Date().toISOString(); j.error = "";
          try { await writeJob(j); } catch (e) {}
        } else j.stopping = true;
        return;
      }
      if ((j.status === "running" && idleMin > 20) || (j.status === "queued" && idleMin > 5)) {
        j.status = "failed"; j.finishedAt = new Date().toISOString();
        j.error = "The server stopped before this track was finished (a run is limited to 15 minutes). Please start it again.";
        try { await writeJob(j); } catch (e) {}
      }
    }));
    // a stop that is done with (the job has ended, or is older than the 3 days listed) is removed
    const live = new Map(jobs.map((j) => [j.id, j.status]));
    await Promise.all([...stops.keys()].filter((id) => !["running", "queued"].includes(live.get(id))).map((id) => store.delete("cancel-" + id).catch(() => {})));
    jobs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return json(200, { jobs: jobs.slice(0, 30) });
  }
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  const text = await req.text();
  if (text.length > 4 * 1024 * 1024) return json(413, { error: "too_large" });
  let b; try { b = JSON.parse(text); } catch (e) { return json(400, { error: "not_json" }); }
  if (b && b.action === "cancel") return cancel(store, String(b.id || ""));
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

async function cancel(store, id) {
  if (!/^[a-z0-9]{4,24}$/.test(id)) return json(400, { error: "bad_id" });
  const job = await readJob(id);
  if (!job) return json(404, { error: "no_such_job" });
  if (job.status === "done" || job.status === "failed" || job.status === "cancelled") return json(200, { status: job.status });
  await store.setJSON("cancel-" + id, { at: new Date().toISOString() });
  if (job.status === "queued") {
    job.status = "cancelled"; job.finishedAt = new Date().toISOString(); job.log = (job.log || []).concat(["⏹ Stopped before it started"]);
    await writeJob(job);
    return json(200, { status: "cancelled" });
  }
  return json(200, { status: "stopping" });
}

// the model the learner picked in Settings (a preference, never a credential): Gemini unless Claude Haiku is chosen
function cleanGenPref(g) {
  if (!g || g.model !== "claude-haiku-5-5") return null;
  const usd = Number(g.limitUsd), req = Math.floor(Number(g.limitRequests));
  return { model: "claude-haiku-5-5", limitUsd: Number.isFinite(usd) && usd > 0 && usd <= 5 ? usd : 0.4, limitRequests: Number.isFinite(req) && req >= 10 && req <= 2000 ? req : 400 };
}

export const config = { path: "/api/jobs" };
