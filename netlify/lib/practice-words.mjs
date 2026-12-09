// What ChatGPT may see for conversation practice: the learner's tracks and the words they have learnt or are learning.
// Pure functions over the stored app data (the same JSON /api/sync keeps), so they can be tested without a server.

export const LANGS = {
  th: { name: "Thai", vocab: "tt-vocab", tracks: "tt-tracks" },
  ja: { name: "Japanese", vocab: "tt-ja-vocab", tracks: "tt-ja-tracks" },
  zh: { name: "Mandarin Chinese", vocab: "tt-zh-vocab", tracks: "tt-zh-tracks" },
  yue: { name: "Cantonese", vocab: "tt-yue-vocab", tracks: "tt-yue-tracks" },
};

const str = (v) => (v == null ? "" : String(v).trim());
const surfaceOf = (w) => str(w && (w.thai || w.japanese || w.chinese || w.t || w.word));
const readingOf = (w, surface) => {
  const r = str(w && (w.reading || w.pinyin || w.jyutping || w.phonetic || w.romaji));
  return r && r !== surface ? r : "";
};
const englishOf = (w) => str(w && (w.english || w.e || (w.set && w.set.e)));

// a word the learner has met: in progress or learnt (the app's own "introduced" test, without the never-seen "new" ones)
export function wordStage(w) {
  if (!w) return null;
  if (w.status === "known" || w.manualKnown) return "known";
  if (w.status === "learning" || w.status === "lapsed") return "learning";
  if (w.introducedAt || w.lastSeen || (w.okStreak || 0) > 0 || w.dueDate) return "learning";
  return null;
}

function wordView(w, stage) {
  const surface = surfaceOf(w);
  if (!surface) return null;
  const out = { word: surface };
  const reading = readingOf(w, surface); if (reading) out.reading = reading;
  const english = englishOf(w); if (english) out.english = english;
  if (stage) out.stage = stage;
  return out;
}

// every word the learner has learnt or is learning, in one language
export function allowedWords(vocab) {
  const seen = new Set(), out = [];
  for (const w of Array.isArray(vocab) ? vocab : []) {
    const stage = wordStage(w); if (!stage) continue;
    const v = wordView(w, stage); if (!v || seen.has(v.word)) continue;
    seen.add(v.word); out.push(v);
  }
  return out;
}

const trackKey = (t) => str(t && (t.id != null ? t.id : t.createdAt || ((t.date || "") + ":" + ((t.pairs && t.pairs.length) || 0))));
const sceneTitle = (t) => {
  const s = t && t.scene;
  return str((s && typeof s === "object" ? s.scene || s.title || s.setting : s) || t.title || t.topic || t.topicTitle || "");
};

// newest first, numbered from 1 (the number the learner says: "track 1" is the latest)
export function trackList(tracks) {
  const list = (Array.isArray(tracks) ? tracks : []).filter((t) => t && typeof t === "object");
  list.sort((a, b) => str(b.createdAt || b.date).localeCompare(str(a.createdAt || a.date)));
  return list.map((t, i) => ({
    number: i + 1,
    id: trackKey(t),
    date: str(t.date) || str(t.createdAt).slice(0, 10),
    kind: str(t.mode || t.kind || "daily"),
    title: sceneTitle(t),
    words: (t.keywords || []).map((k) => surfaceOf(k)).filter(Boolean),
    track: t,
  }));
}

export function findTrack(tracks, which) {
  const list = trackList(tracks), q = str(which).toLowerCase();
  if (!list.length) return null;
  if (!q || q === "latest" || q === "newest" || q === "last") return list[0];
  const n = Number(q.replace(/^#|^track\s*/, ""));
  if (Number.isInteger(n) && n >= 1 && n <= list.length && String(n) === q.replace(/^#|^track\s*/, "")) return list[n - 1];
  return list.find((t) => t.id.toLowerCase() === q)
    || list.find((t) => t.date.toLowerCase() === q)
    || list.find((t) => t.title && t.title.toLowerCase().includes(q))
    || list.find((t) => t.date.toLowerCase().includes(q))
    || null;
}

// the track's target words, with their stage taken from the vocabulary when the word is there
export function trackWords(entry, vocab) {
  const byId = new Map((Array.isArray(vocab) ? vocab : []).map((w) => [w && w.id, w]));
  const out = [], seen = new Set();
  for (const k of (entry.track.keywords || [])) {
    const w = byId.get(k.wordId) || null;
    const v = wordView({ ...(w || {}), ...k, english: str(k.english) || englishOf(w) }, wordStage(w) || "this track");
    if (v && !seen.has(v.word)) { seen.add(v.word); out.push(v); }
  }
  return out;
}

// the track's own sentences, so ChatGPT can reuse its scene and phrasing
export function trackSentences(entry, limit = 60) {
  return (entry.track.pairs || []).slice(0, limit).map((p) => {
    if (!p) return null;
    const text = str(p.thai || p.japanese || p.chinese || p.text);
    if (!text) return null;
    const out = { text };
    const reading = str(p.phonetic || p.romaji || p.pinyin || p.jyutping); if (reading) out.reading = reading;
    const english = str(p.english); if (english) out.english = english;
    if (p.speaker) out.speaker = str(p.speaker);
    return out;
  }).filter(Boolean);
}

export const RULES = [
  "You are the learner's language teacher and conversation partner. The conversation itself is in the target language and uses ONLY the words in focus_words and allowed_words (plus their normal grammatical forms, particles, politeness endings and numbers).",
  "Never use a target-language word that is not on these lists. If you need an idea you have no word for, rephrase with listed words or leave it out.",
  "Use the focus_words as often as you naturally can; they are what this session practises. track_sentences show the scene and phrasing the learner already knows.",
  "Keep sentences short. One or two sentences per turn, then let the learner answer.",
  "Teacher mode: whenever the learner steps out of the conversation (asks in English what something means, how to say something, about grammar, pronunciation, politeness or culture, or says they did not understand), answer as a teacher in English, clearly and briefly. In an explanation you may name a word that is not on the lists if the learner asked for it, and say it is new. Then go back to the conversation where it stopped, again using only listed words.",
  "If the learner did not understand, first repeat more slowly or rephrase with simpler listed words; give the English only if they ask or are still lost.",
  "If the learner uses a word that is not on the lists, that is fine; gently correct real mistakes, and keep your own replies to listed words.",
];
