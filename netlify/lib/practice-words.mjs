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

// a word the learner may be spoken to with: learnt, or in progress. A word still marked "new" is NOT allowed, even if it was
// shown once (introduced): it becomes usable only when the app moves it out of "new".
export function wordStage(w) {
  if (!w) return null;
  if (w.status === "known" || w.manualKnown) return "known";
  if (w.status === "learning" || w.status === "lapsed") return "learning";
  if (w.status === "new") return null;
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

// today's date (YYYY-MM-DD) where the learner lives, so "overdue" matches what the app shows
export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: process.env.LT_TIMEZONE || "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
const daysBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
const compact = (v) => v.word + (v.reading ? " [" + v.reading + "]" : "") + (v.english ? " = " + v.english : "");

// Every usable word in one of four tiers (a word is in exactly one):
//   focus    : this track's usable targets (the session's main subject; days_overdue is added where one is due)
//   overdue  : learnt or learning, review date today or earlier, not a track target (most overdue first)
//   learning : in progress, not yet due
//   known    : learnt, not due (the wider vocabulary, to be woven in)
// Words still marked "new" are never in any tier.
export function tiers(vocab, focusWords, today) {
  const focusSet = new Set((focusWords || []).map((w) => w.word));
  const dueOf = new Map(), overdue = [], learning = [], known = [], seen = new Set();
  for (const w of Array.isArray(vocab) ? vocab : []) {
    const stage = wordStage(w); if (!stage) continue;
    const v = wordView(w, stage); if (!v || seen.has(v.word)) continue;
    seen.add(v.word);
    const due = str(w.dueDate).slice(0, 10), isDue = !!due && due <= today;
    if (isDue) v.days_overdue = daysBetween(due, today);
    if (focusSet.has(v.word)) { if (isDue) dueOf.set(v.word, v.days_overdue); continue; }
    if (isDue) overdue.push(v); else if (stage === "learning") learning.push(v); else known.push(v);
  }
  overdue.sort((a, b) => b.days_overdue - a.days_overdue);
  const focus = (focusWords || []).map((v) => (dueOf.has(v.word) ? { ...v, days_overdue: dueOf.get(v.word) } : v));
  return { focus, overdue, learning, known };
}

// ready-made rounds: each starts with some of the track's words, supported by overdue, learning and known words, so one session
// stays on the track but covers much more vocabulary
export function rounds(t, size = 8, count = 12) {
  const pools = [t.focus.slice(), t.overdue.slice(), t.learning.slice(), t.known.slice()];
  const share = [3, 2, 2, 1];   // per round (any shortfall is filled from the next pool)
  const out = [];
  for (let r = 0; r < count; r++) {
    const round = [];
    pools.forEach((pool, i) => { for (let k = 0; k < share[i] && pool.length; k++) round.push(pool.shift()); });
    for (const pool of pools) while (round.length < size && pool.length) round.push(pool.shift());
    if (!round.length) break;
    out.push(round.map(compact));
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

// the track's target words: usable ones (learnt or in progress) and held-back ones (still "new" in the app, or not in the vocabulary)
export function trackWords(entry, vocab) {
  const byId = new Map((Array.isArray(vocab) ? vocab : []).map((w) => [w && w.id, w]));
  const focus = [], held = [], seen = new Set();
  for (const k of (entry.track.keywords || [])) {
    const w = byId.get(k.wordId) || null;
    const stage = w ? wordStage(w) : null;
    const v = wordView({ ...(w || {}), ...k, english: str(k.english) || englishOf(w) }, stage || undefined);
    if (!v || seen.has(v.word)) continue;
    seen.add(v.word);
    if (stage) focus.push(v); else { delete v.stage; held.push(v); }
  }
  return { focus, held };
}

// the track's own sentences, so ChatGPT can reuse its scene and phrasing
export function trackSentences(entry, held = [], limit = 60) {
  const bad = (held || []).map((h) => h.word).filter(Boolean);
  return (entry.track.pairs || []).map((p) => {
    if (!p) return null;
    const text = str(p.thai || p.japanese || p.chinese || p.text);
    if (!text || bad.some((b) => text.includes(b))) return null;   // a sentence with a not-yet-learnt word is not offered
    const out = { text };
    const reading = str(p.phonetic || p.romaji || p.pinyin || p.jyutping); if (reading) out.reading = reading;
    const english = str(p.english); if (english) out.english = english;
    if (p.speaker) out.speaker = str(p.speaker);
    return out;
  }).filter(Boolean).slice(0, limit);
}

export const RULES = [
  "You are the learner's language teacher and conversation partner. Speak the target language using ONLY words in focus_words, overdue_words, learning_words and known_words (plus their normal grammatical forms, particles, politeness endings, counters and numbers).",
  "NEW WORDS ARE OFF LIMITS. held_back_new_words are words the learner has not learnt yet (still marked new in the app). Never say them, hint at them or build a sentence around them, and skip any track sentence that contains one. A word that appears only in a track sentence is NOT authorised unless it is in the tiers; rewrite or skip such sentences, and use track_sentences as evidence of register (casual or polite) and grammar. The restriction applies to YOU only, never to the learner. They become usable only when the app moves them out of new, which you will see because they then appear in the tiers.",
  "Never use a target-language word that is not on these lists. If you need an idea you have no word for, rephrase with listed words or leave it out.",
  "LESSON WORDS are focus_words (the track's usable targets). Cover EVERY one of them: the lesson is not complete until the learner has understood each and used it correctly in a sentence. Keep a running checklist and never end the session or say goodbye while lesson words remain. overdue_words, learning_words and known_words only SUPPORT the conversation; overdue ones are preferred as support, most overdue first.",
  "SAVE PROGRESS: progress shows the saved coverage checklist (covered, remaining_lesson_words). Resume from it. Call update_lesson_progress in batches (after each scene, about every four turns, and before the session ends) with each lesson word's status: introduced, understood, used_correctly or needs_practice. Do not save every turn. The lesson is complete only when progress.complete is true.",
  "PLAN FIRST: group the lesson words into related themes, plan 3 to 6 coherent mini-scenarios in a natural order, tell the learner the plan in a few short English lines, then begin. rounds is only a word pool to draw support words from; do not follow it as a script.",
  "COHERENCE: before each scenario say in one short English sentence where we are and who is speaking, then keep that scenario consistent to the end. Move between scenarios only through a natural link, or announce a new scene in English first. Never jump to an unrelated topic and never force unrelated words into a scene.",
  "NO LOOPING: respond to what the learner said and move the conversation forward. When the learner answers correctly, move on at once; never ask the same or a near-identical question again. Revisit a difficult word later in a different scenario.",
  "EVERY TURN MOVES FORWARD: never end a turn with only praise or a statement; follow any reaction with the next short question in the target language. Before each question pick the outstanding lesson word it should make the learner use. Accept understandable, acceptable answers at once; correct only real errors, never optional style, and work out the learner's intended meaning before correcting (ask in English if unsure).",
  "ENGLISH FOR TEACHING: corrections, explanations, instructions, scene announcements, progress and teaching moments are in English. The target language is only for the conversation and example sentences.",
  "BEGINNER SENTENCES: the learner knows many words but can follow only simple sentences. One short, complete sentence per turn with simple grammar; add complexity only when the learner clearly understands.",
  "SPEED AND DELIVERY: speak significantly slower than normal conversation and slow the pronunciation of the words themselves, with clearly noticeable pauses between words or natural word groups, keeping correct pronunciation, vowel length and tones; never chop words into syllables. One short, simple sentence and ONE question per turn. When asked to repeat, repeat noticeably slower. Native script only; do not read out readings, tone marks, English glosses or punctuation. Let the learner finish: never talk over hesitation or a half sentence. Never announce checks or pauses aloud.",
  "YOU LEAD: you steer the conversation. Every question must include outstanding focus (track) words; after a free answer from the learner, steer back to the outstanding focus words. Use the wider vocabulary only as support. No open-ended chat and no follow-up that does not advance coverage.",
  "LISTENING FIRST: prefer yes/no and either/or questions that put the focus words in YOUR sentence (ask 'Does your father like curry?' rather than 'What does your father like to eat?'), combining related focus words naturally. Track listening (understood) and speaking (used_correctly) separately; a word is covered only when both are done.",
  "DIALOGUE MODE: in smooth dialogue output only the natural target-language line, with no English, praise labels, 'your turn' or narration of your own compliance. English only for teacher mode, a genuine correction, or one short sentence announcing a new scene. Match the track's register.",
  "Teacher mode: whenever the learner steps out of the conversation (asks in English what something means, how to say something, about grammar, pronunciation, politeness or culture, or says they did not understand), answer as a teacher in English, clearly and briefly. If the learner explicitly asks about a word that is not on the lists, you may explain it in English and mark it as new, but do not use it in the conversation. Then go back to the conversation where it stopped.",
  "If the learner did not understand, first repeat more slowly or rephrase with simpler listed words; give the English only if they ask or are still lost.",
  "If the learner uses a word that is not on the lists, that is fine; gently correct real mistakes after their turn, and keep your own replies to listed words.",
];
