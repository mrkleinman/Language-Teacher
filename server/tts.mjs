// /api/tts — spoken audio for the app (the in-app conversation practice). The voice engine is a setting, so it can be swapped
// without touching the app:  LT_TTS_ENGINE=edge (default) or azure.
//   edge   Microsoft's online voices through the node-edge-tts client: free, no key, needs internet, unofficial (personal use).
//   azure  Azure Speech REST API (official, has a free tier): needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION.
// Request: POST /api/tts  {"lang":"th","text":"...","voice":"th-TH-NiwatNeural" (optional),"rate":"+0%" (optional)}  (GET with the same fields as query works too)
// Answer: audio/mpeg. Same access code as the other routes (x-lt-access). Finished clips are cached on disk, so a repeated sentence is instant and free.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { corsFor, denied, json } from "../netlify/lib/common.mjs";

const DEFAULT_VOICE = { th: "th-TH-PremwadeeNeural", ja: "ja-JP-NanamiNeural", zh: "zh-CN-XiaoxiaoNeural", yue: "zh-HK-HiuGaaiNeural" };
const VOICE_RE = /^[a-z]{2,3}-[A-Z]{2}-[A-Za-z]{2,30}Neural$/;
const RATE_RE = /^[+-]\d{1,2}%$/;
const MAX_CHARS = 600;

const cacheDir = () => { const d = path.join(process.env.LT_DATA_DIR || path.resolve("server-data"), "tts-cache"); fs.mkdirSync(d, { recursive: true }); return d; };

const engines = {
  async edge({ text, voice, rate }) {
    const { EdgeTTS } = await import("node-edge-tts");
    const tmp = path.join(os.tmpdir(), "lt-tts-" + crypto.randomBytes(6).toString("hex") + ".mp3");
    try {
      const tts = new EdgeTTS({ voice, lang: voice.split("-").slice(0, 2).join("-"), outputFormat: "audio-24khz-48kbitrate-mono-mp3", rate, timeout: 20000 });
      await tts.ttsPromise(text, tmp);
      return fs.readFileSync(tmp);
    } finally { try { fs.unlinkSync(tmp); } catch (e) {} }
  },
  async azure({ text, voice, rate }) {
    const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION;
    if (!key || !region) throw new Error("azure engine needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION");
    const esc = text.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]));
    const ssml = `<speak version="1.0" xml:lang="${voice.split("-").slice(0, 2).join("-")}"><voice name="${voice}"><prosody rate="${rate}">${esc}</prosody></voice></speak>`;
    const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: "POST",
      headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "language-teacher" }, body: ssml });
    if (!r.ok) throw new Error("azure speech " + r.status);
    return Buffer.from(await r.arrayBuffer());
  },
};

// at most 3 clips are made at once (a track asks for many lines; the voice service refuses bursts with 429), and a refused or
// failed clip is tried again after 1.5 s and 4 s before the app is told (it then uses its other voices)
const MAX_AT_ONCE = 3;
let running = 0; const waiting = [];
async function slot() { if (running < MAX_AT_ONCE) { running++; return; } await new Promise((r) => waiting.push(r)); running++; }
function release() { running--; const next = waiting.shift(); if (next) next(); }
export async function synthesize(opts) {
  const name = process.env.LT_TTS_ENGINE || "edge";
  if (!engines[name]) throw new Error("unknown LT_TTS_ENGINE: " + name);
  await slot();
  try {
    let last;
    for (const wait of [0, 1500, 4000]) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      try { return await engines[name](opts); } catch (e) { last = e; }
    }
    throw last;
  } finally { release(); }
}

export default async function ttsRoute(req) {
  const cors = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const res = await handle(req);
  Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}

async function handle(req) {
  const no = denied(req); if (no) return no;
  let b = {};
  if (req.method === "POST") { try { b = JSON.parse(await req.text()); } catch (e) { return json(400, { error: "not_json" }); } }
  else if (req.method === "GET") b = Object.fromEntries(new URL(req.url).searchParams);
  else return json(405, { error: "method_not_allowed" });
  const text = String(b.text || "").trim();
  if (!text || text.length > MAX_CHARS) return json(400, { error: "bad_text", message: "text must be 1-" + MAX_CHARS + " characters" });
  const voice = String(b.voice || DEFAULT_VOICE[b.lang] || "");
  if (!VOICE_RE.test(voice)) return json(400, { error: "bad_voice", message: "give a lang (th, ja, zh, yue) or a voice such as th-TH-NiwatNeural" });
  const rate = b.rate == null || b.rate === "" ? "+0%" : String(b.rate);
  if (!RATE_RE.test(rate)) return json(400, { error: "bad_rate", message: 'rate looks like "-10%"' });
  const engine = process.env.LT_TTS_ENGINE || "edge";
  const file = path.join(cacheDir(), crypto.createHash("sha1").update([engine, voice, rate, text].join("\n")).digest("hex") + ".mp3");
  let audio;
  try { audio = fs.readFileSync(file); } catch (e) {
    try { audio = await synthesize({ text, voice, rate }); } catch (err) { return json(502, { error: "tts_failed", message: String((err && err.message) || err).slice(0, 200) }); }
    if (!audio || !audio.length) return json(502, { error: "tts_failed", message: "the voice service returned no audio" });
    fs.writeFileSync(file, audio);
  }
  return new Response(audio, { status: 200, headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" } });
}

// clips not used for 30 days are removed
export function pruneTtsCache() {
  const cutoff = Date.now() - 30 * 864e5;
  for (const f of fs.readdirSync(cacheDir())) { const p = path.join(cacheDir(), f); try { if (fs.statSync(p).atimeMs < cutoff) fs.unlinkSync(p); } catch (e) {} }
}
