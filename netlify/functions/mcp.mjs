// /api/mcp/<code> — a ChatGPT connector (an MCP server, streamable HTTP, stateless JSON replies).
//
// ChatGPT reads the learner's tracks and the words they have learnt or are learning, so it can hold a conversation that uses
// only those words (listening practice with ChatGPT Voice). The learner's app data is only read. The only thing written is the lesson coverage checklist (update_lesson_progress), in its own store "lt-practice".
//
// Access: the code is part of the address, because a ChatGPT custom connector has only "OAuth" or "No authentication".
// It is the Netlify environment variable LT_CHATGPT_KEY when that is set (recommended: a code used only here, so it can be
// changed without touching the app), otherwise the site access code LT_ACCESS_CODE. A wrong code gets 404, as if nothing were here.
import { getStore } from "@netlify/blobs";
import { sameSecret } from "../lib/common.mjs";
import { LANGS, RULES, allowedWords, trackList, findTrack, trackWords, trackSentences, tiers, rounds, todayIso } from "../lib/practice-words.mjs";

const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "language-teacher", title: "Language Teacher", version: "1.0.0" };
const INSTRUCTIONS = "Language Teacher holds the learner's own lesson tracks (Thai, Japanese, Mandarin, Cantonese) and the words they know or are learning. "
  + "For conversation or listening practice, call get_conversation_words with the language and track the learner names (\"latest\" if they name none), "
  + "then talk using ONLY the words it returns (never held_back_new_words), working through overdue words first and varying the scenario, following its rules exactly. Use list_tracks when the learner asks which tracks there are.";

const LANG_PROP = { type: "string", enum: Object.keys(LANGS), description: "th = Thai, ja = Japanese, zh = Mandarin, yue = Cantonese" };
const TRACK_PROP = { type: "string", description: "Which track: \"latest\" (default), its number from list_tracks (1 = newest), its date, or words from its title" };
const STATUSES = ["introduced", "understood", "used_correctly", "needs_practice"];
const RO = { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true };
const TOOLS = [
  { name: "list_tracks", title: "List lesson tracks",
    description: "Use this when the learner asks which tracks they have, or to find a track. Lists the lesson tracks for one language, newest first, with each track's number, date, title and target words.",
    inputSchema: { type: "object", properties: { language: LANG_PROP }, required: ["language"], additionalProperties: false }, annotations: RO },
  { name: "get_conversation_words", title: "Words for a practice conversation",
    description: "Use this before any conversation or listening practice. Returns the learner's usable words in priority tiers (overdue, learning, this track's focus words, known) plus ready-made rounds, the track's sentences, held-back new words (never to be used) and the rules. Only the listed words may be used.",
    inputSchema: { type: "object", properties: { language: LANG_PROP, track: TRACK_PROP }, required: ["language"], additionalProperties: false }, annotations: RO },
  { name: "get_known_words", title: "All learnt and learning words",
    description: "Use this for a free conversation not tied to one track. Returns every word the learner has learnt or is learning in one language.",
    inputSchema: { type: "object", properties: { language: LANG_PROP }, required: ["language"], additionalProperties: false }, annotations: RO },
  { name: "get_lesson_progress", title: "Lesson coverage so far",
    description: "Use this to see which words of a track's lesson the learner has already covered (understood and used correctly) and which remain. Also returned by get_conversation_words.",
    inputSchema: { type: "object", properties: { language: LANG_PROP, track: TRACK_PROP }, required: ["language"], additionalProperties: false }, annotations: RO },
  { name: "update_lesson_progress", title: "Save lesson coverage",
    description: "Use this to save the coverage checklist for a track's lesson, in batches: after a scene ends, about every four turns, and before the session ends. It stores only this checklist (never the learner's app data). Words must be lesson focus words. Statuses: introduced, understood, used_correctly (the learner said it correctly in a sentence; this marks the word covered), needs_practice. Pass reset=true to start the lesson's checklist again.",
    inputSchema: { type: "object", properties: { language: LANG_PROP, track: TRACK_PROP, updates: { type: "array", items: { type: "object", properties: { word: { type: "string" }, status: { type: "string", enum: STATUSES } }, required: ["word", "status"], additionalProperties: false } }, reset: { type: "boolean", description: "Clear this lesson's checklist first" } }, required: ["language"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false, idempotentHint: true } },
];

const str1 = (v) => (v == null ? "" : String(v).trim());
const reply = (status, obj) => new Response(obj === null ? null : JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const rpcResult = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id: id === undefined ? null : id, error: { code, message } });

export function keyFromPath(pathname) { return decodeURIComponent(String(pathname || "").replace(/^\/api\/mcp\/?/, "").split("/")[0] || ""); }
function expectedKey() { return process.env.LT_CHATGPT_KEY || process.env.LT_ACCESS_CODE || ""; }

async function readJSON(store, key) { try { return await store.get(key, { type: "json" }); } catch (e) { return null; } }

const progKey = (lang, entry) => "progress-" + lang + "-" + String(entry.id).replace(/[^A-Za-z0-9_.:-]/g, "_").slice(0, 80);
function summarise(rec, focus) {
  const w = (rec && rec.words) || {};
  const rows = focus.map((f) => ({ word: f.word, english: f.english, status: (w[f.word] && w[f.word].status) || "not_introduced", covered: !!(w[f.word] && w[f.word].covered) }));
  const covered = rows.filter((r) => r.covered);
  return { covered: covered.length, total: rows.length, percent: rows.length ? Math.round((100 * covered.length) / rows.length) : 0,
    remaining_lesson_words: rows.filter((r) => !r.covered), needs_practice: rows.filter((r) => r.status === "needs_practice").map((r) => r.word),
    complete: rows.length > 0 && covered.length === rows.length, updated: (rec && rec.updated) || null };
}

export async function callTool(name, args, read, io = {}) {
  const lang = args && args.language;
  if (!LANGS[lang]) return { error: "language must be one of: " + Object.keys(LANGS).join(", ") };
  const L = LANGS[lang];
  if (name === "list_tracks") {
    const list = trackList(await read(L.tracks));
    if (!list.length) return { language: L.name, tracks: [], note: "No " + L.name + " tracks are in the online copy yet." };
    return { language: L.name, tracks: list.map(({ track, ...t }) => t) };
  }
  const pack = (vocab, focus) => {
    const tr = tiers(vocab, focus, todayIso());
    return { as_of: todayIso(), overdue_words: tr.overdue, learning_words: tr.learning, focus_words: tr.focus, known_words: tr.known.map((v) => v.word + (v.reading ? " [" + v.reading + "]" : "") + (v.english ? " = " + v.english : "")),
      counts: { overdue: tr.overdue.length, learning: tr.learning.length, focus: tr.focus.length, known: tr.known.length }, rounds: rounds(tr) };
  };
  if (name === "get_known_words") {
    return { language: L.name, ...pack(await read(L.vocab), []), rules: RULES };
  }
  if (name === "get_conversation_words" || name === "get_lesson_progress" || name === "update_lesson_progress") {
    const [tracks, vocab] = await Promise.all([read(L.tracks), read(L.vocab)]);
    const entry = findTrack(tracks, args.track);
    if (!entry) {
      const list = trackList(tracks);
      return { error: list.length ? "No track matches \"" + args.track + "\". Tracks: " + list.map((t) => t.number + " (" + t.date + (t.title ? ", " + t.title : "") + ")").join("; ") : "No " + L.name + " tracks are in the online copy yet." };
    }
    const { focus, held } = trackWords(entry, vocab);
    const key = progKey(lang, entry);
    let rec = io.getProgress ? await io.getProgress(key) : null;
    const trackInfo = { number: entry.number, date: entry.date, kind: entry.kind, title: entry.title };
    if (name === "update_lesson_progress") {
      if (!io.setProgress) return { error: "progress cannot be saved on this server" };
      if (args.reset) rec = null;
      const words = { ...((rec && rec.words) || {}) }, valid = new Set(focus.map((f) => f.word)), ignored = [];
      for (const u of Array.isArray(args.updates) ? args.updates : []) {
        const w = str1(u && u.word);
        if (!valid.has(w)) { ignored.push(w); continue; }
        if (!STATUSES.includes(u.status)) { ignored.push(w); continue; }
        const cur = words[w] || {};
        words[w] = { status: u.status, covered: !!cur.covered || u.status === "used_correctly" };
      }
      rec = { updated: new Date().toISOString(), words };
      await io.setProgress(key, rec);
      return { language: L.name, track: trackInfo, saved: true, ...(ignored.length ? { ignored_not_lesson_words: ignored } : {}), progress: summarise(rec, focus) };
    }
    if (name === "get_lesson_progress") return { language: L.name, track: trackInfo, progress: summarise(rec, focus) };
    return { language: L.name, track: trackInfo, progress: summarise(rec, focus),
      ...pack(vocab, focus), held_back_new_words: held, track_sentences: trackSentences(entry, held), rules: RULES };
  }
  return { error: "unknown tool: " + name };
}

export async function handleRpc(msg, read, io = {}) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return rpcError(msg && msg.id, -32600, "invalid request");
  const isNote = msg.id === undefined || msg.id === null;
  const p = msg.params || {};
  switch (msg.method) {
    case "initialize": {
      const v = PROTOCOLS.includes(p.protocolVersion) ? p.protocolVersion : PROTOCOLS[0];
      return rpcResult(msg.id, { protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS });
    }
    case "ping": return rpcResult(msg.id, {});
    case "tools/list": return rpcResult(msg.id, { tools: TOOLS });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === p.name);
      if (!tool) return rpcError(msg.id, -32602, "unknown tool: " + p.name);
      let out;
      try { out = await callTool(p.name, p.arguments || {}, read, io); } catch (e) { out = { error: "could not read the online copy: " + (e && e.message || e) }; }
      return rpcResult(msg.id, { content: [{ type: "text", text: JSON.stringify(out) }], structuredContent: out, isError: !!out.error });
    }
    default:
      if (isNote || msg.method.startsWith("notifications/")) return null;
      return rpcError(msg.id, -32601, "method not found: " + msg.method);
  }
}

export default async (req) => {
  const key = expectedKey();
  if (!key) return reply(503, { error: "not_configured" });
  if (!sameSecret(keyFromPath(new URL(req.url).pathname), key)) return reply(404, { error: "not_found" });
  if (req.method === "GET" || req.method === "DELETE") return new Response(null, { status: 405, headers: { Allow: "POST" } });   // no server-sent stream, no sessions
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });
  const text = await req.text();
  if (text.length > 256 * 1024) return reply(413, rpcError(null, -32600, "too large"));
  let body; try { body = JSON.parse(text); } catch (e) { return reply(400, rpcError(null, -32700, "parse error")); }
  let store = null;   // opened on the first tool call that needs data
  const read = (k) => readJSON(store || (store = getStore({ name: "lt-data", consistency: "strong" })), k);
  let pstore = null;   // the coverage checklists live in their own store; the learner's app data is never written
  const ps = () => pstore || (pstore = getStore({ name: "lt-practice", consistency: "strong" }));
  const io = { getProgress: (k) => readJSON(ps(), k), setProgress: (k, v) => ps().setJSON(k, v) };
  if (Array.isArray(body)) {
    const outs = (await Promise.all(body.map((m) => handleRpc(m, read, io)))).filter(Boolean);
    return outs.length ? reply(200, outs) : new Response(null, { status: 202 });
  }
  const out = await handleRpc(body, read, io);
  return out ? reply(200, out) : new Response(null, { status: 202 });
};

export const config = { path: ["/api/mcp", "/api/mcp/*"] };
