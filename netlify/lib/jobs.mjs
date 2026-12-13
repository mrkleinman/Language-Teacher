// server jobs (a track written on the server): records in the "lt-jobs" store, the learner data in "lt-data" (the same store /api/sync uses)
import { getStore } from "@netlify/blobs";

export const LANG_KEYS = {
  th: { vocab: "tt-vocab", tracks: "tt-tracks" },
  ja: { vocab: "tt-ja-vocab", tracks: "tt-ja-tracks" },
  zh: { vocab: "tt-zh-vocab", tracks: "tt-zh-tracks" },
};
export const jobsStore = () => getStore({ name: "lt-jobs", consistency: "strong" });
export const dataStore = () => getStore({ name: "lt-data", consistency: "strong" });

export async function readJob(id) { return (await jobsStore().get("job-" + id, { type: "json" })) || null; }
// a stop the learner asked for: its own record ("cancel-<id>"), so the running job's own writes can never overwrite it
export async function cancelRequested(id) { return !!(await jobsStore().get("cancel-" + id, { type: "json" }).catch(() => null)); }
export async function writeJob(job) { job.updatedAt = new Date().toISOString(); await jobsStore().setJSON("job-" + job.id, job); return job; }

const trackId = (t) => (t && (t.id != null ? t.id : t.createdAt));
// add a finished track to the learner's stored list (newest 20 kept, as the app does), never overwriting another device's write
export async function addTrack(lang, track) {
  const store = dataStore(), key = LANG_KEYS[lang].tracks;
  for (let attempt = 0; attempt < 6; attempt++) {
    const cur = await store.getWithMetadata(key, { type: "json" });
    const list = cur && Array.isArray(cur.data) ? cur.data.slice() : [];
    if (!list.some((t) => String(trackId(t)) === String(trackId(track)))) list.push(track);
    list.sort((a, b) => String(a.createdAt || a.date || "").localeCompare(String(b.createdAt || b.date || "")));
    const next = list.length > 20 ? list.slice(list.length - 20) : list;
    const res = await store.setJSON(key, next, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (res.modified) return true;
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 700));
  }
  throw new Error("could not save the track: the track list kept changing");
}
