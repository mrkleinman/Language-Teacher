// A track written on the server: the app's own generator (the same code the phone runs) on the targets and scene the phone picked.
// Started by /api/jobs; runs up to 15 minutes; the finished track is added to the learner's online track list, and every device picks it up at its next sync.
import { denied } from "../lib/common.mjs";
import { readJob, writeJob, addTrack, dataStore, jobsStore, cancelRequested, LANG_KEYS } from "../lib/jobs.mjs";
import { loadEngine } from "../lib/engine.mjs";

export default async (req) => {
  if (denied(req)) return new Response(null, { status: 401 });
  let b; try { b = await req.json(); } catch (e) { return new Response(null, { status: 400 }); }
  const job = await readJob(b.id);
  if (!job || job.status !== "queued") return new Response(null, { status: 409 });
  // Stop (from the ☁️ panel): checked every 4 seconds; it aborts the engine's requests and the run ends here without saving a track
  const stopCtl = new AbortController();
  let onStop = null;
  const stopped = new Promise((r) => { onStop = r; });
  const stopPoll = setInterval(async () => { if (!stopCtl.signal.aborted && (await cancelRequested(job.id))) { stopCtl.abort(); onStop(); } }, 4000);
  if (await cancelRequested(job.id)) { clearInterval(stopPoll); job.status = "cancelled"; job.finishedAt = new Date().toISOString(); await writeJob(job); try { await jobsStore().delete("cancel-" + job.id); } catch (e) {} return new Response(null, { status: 200 }); }
  const lines = [];
  let lastWrite = 0;
  const flush = async (force) => { if (!force && Date.now() - lastWrite < 8000) return; lastWrite = Date.now(); job.log = lines.slice(-150); try { await writeJob(job); } catch (e) {} };
  const t0 = Date.now();
  let closed = false;                                             // after the run's last write, a stopped engine's stray lines are dropped
  const L = (m) => { if (closed) return; const e = Math.floor((Date.now() - t0) / 1000); lines.push("[" + Math.floor(e / 60) + ":" + String(e % 60).padStart(2, "0") + "] " + String(m).slice(0, 400)); flush(false); };
  job.status = "running"; job.startedAt = new Date().toISOString(); await writeJob(job);
  // the platform ends a background run at 15 minutes without a word: say so ourselves at 14
  const giveUp = setTimeout(async () => {
    if (job.status !== "running" || stopCtl.signal.aborted) return;
    job.status = "failed"; job.finishedAt = new Date().toISOString();
    job.error = "This track took longer than the server's 15 minute limit and was stopped. Please start it again (a smaller track, or Gemini, is faster).";
    lines.push("⏱ " + job.error); job.log = lines.slice(-150);
    try { await writeJob(job); } catch (e) {}
  }, 14 * 60 * 1000);
  let eng = null;
  try {
    const payload = await jobsStore().get("payload-" + job.id, { type: "json" });
    if (!payload) throw new Error("the job's word list is missing");
    const vocab = await dataStore().get(LANG_KEYS[job.lang].vocab, { type: "json" });
    if (!Array.isArray(vocab) || !vocab.length) throw new Error("your word list is not online yet: open the app once with the online copy turned on");
    eng = loadEngine(L, { signal: stopCtl.signal });
    const api = eng.api, model = api.GEMINI_DEFAULT_MODEL;
    // Claude Haiku chosen on the phone: the run writes through this site's own Claude server, with the same site access code
    if (job.genPref && job.genPref.model === "claude-haiku-5-5" && process.env.LT_ACCESS_CODE && process.env.URL) {
      api.aiSetGenerationPreference({ ...job.genPref, serverUrl: process.env.URL.replace(/\/+$/, "") + "/api/anthropic" });
      api.aiSetAnthropicAccess(process.env.LT_ACCESS_CODE);
      L("Model: Claude Haiku 5.5 (writing steps); checks and pronunciation stay on Gemini, as on the phone");
    }
    L("▶ " + (job.label || job.lang + " " + job.mode) + " · engine " + api.APP_VERSION);
    let out;
    const run = (async () => {
    if (job.lang === "th") {
      const runId = api.aiBeginRun("daily-track");
      out = await api.thaiServerTrack({ ...payload, mode: job.mode, vocab, apiKey: b.apiKey, model, L });
      try { const u = api.aiUsageSummary(runId); job.costUsd = u && u.costUsd; job.requests = u && u.total; } catch (e) {}
    } else if (job.lang === "ja" || job.lang === "zh") {
      const tracks = (await dataStore().get(LANG_KEYS[job.lang].tracks, { type: "json" })) || [];
      const fn = job.lang === "ja" ? api.jaServerTrack : api.zhServerTrack;
      out = await fn({ ...payload, trackMode: payload.trackMode || job.mode, vocab, tracks, apiKey: b.apiKey, model, L });
      try { const u = api.aiUsageSummary(out && out.runId); job.costUsd = u && u.costUsd; job.requests = u && u.total; } catch (e) {}
    } else throw new Error("this language cannot be written on the server yet");
    })();
    run.catch(() => {});
    await Promise.race([run, stopped]);
    if (stopCtl.signal.aborted) throw new Error("__stopped__");
    const track = out && out.track;
    if (!track) throw new Error("no track was made" + (out && out.stop ? " (" + out.stop + ")" : ""));
    track.madeOnServer = true;
    await addTrack(job.lang, JSON.parse(JSON.stringify(track, (k, v) => (k === "_trackTargets" ? undefined : v))));
    job.status = "done"; job.trackId = String(track.id != null ? track.id : track.createdAt);
    L("✅ Track saved to your online copy");
  } catch (e) {
    if (stopCtl.signal.aborted) { job.status = "cancelled"; job.error = ""; L("⏹ Stopped by you: nothing from this run was saved"); }
    else { job.status = "failed"; job.error = String((e && e.message) || e).slice(0, 500); L("⛔ " + job.error); }
  } finally {
    clearInterval(stopPoll);
    try { eng && eng.stop(); } catch (e) {}
    clearTimeout(giveUp);
    try { await jobsStore().delete("payload-" + job.id); } catch (e) {}
    if (stopCtl.signal.aborted) try { await jobsStore().delete("cancel-" + job.id); } catch (e) {}
    job.finishedAt = new Date().toISOString();
    await flush(true); closed = true;
  }
  return new Response(null, { status: 200 });
};
