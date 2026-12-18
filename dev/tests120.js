// 7 Dec — THREE OWNER REQUESTS (v781): the ทั้งหมด gloss, a daily allowance of 5, and the words of a track that has not been reviewed yet.
//   A  GLOSS     ทั้งหมด (tháng-mòt) means "altogether": the word bank, the learner's own saved list, the word list row, the gap-fill slot words, the lesson vocabulary; the duplicate row; nothing of the
//                other three languages changes
//   B  CAP       one source of truth (dailyTrackCap, default 5; dailyTrackCapSet(3) puts v780 back) · the 5th Daily is allowed, the 6th refused with the new message, in all four languages ·
//                each language counts its own list · only Daily tracks count · customTargets (a Revision) bypass as before
//   C  HOLD      the words of an UNREVIEWED track (not rated yet; Daily, Revision or Topic; not Listening; made within UNREVIEWED_HOLD_DAYS) are left out of the next Daily / Revision / Topic track, in
//                Thai, Japanese, Mandarin and Cantonese: two tracks in a row share no word; rating or deleting the first (or the days passing) releases them; Listening neither holds nor is held;
//                a resumed draft and customTargets are not changed; a short pool gives a short track (never padded with held words, no new error); the queue keeps a held word; one log line
//   D  SWITCHES  the hold off + the cap set back to 3 is exactly the v780 build: selections for a fixed learner in all four languages, the gate result, the strings
//                (fixtures/daily-cap-hold-v780-reference.json, recorded from the unchanged v780 build)
// Real application code; the Teacher screens are mounted with the learner saved in storage. No model, no network. No date is fixed: every date is worked out from the run date.
//   node tests120.js            TT_PROBE=1 prints the v780 reference (run it on the unchanged v780 build)
'use strict'
const fs = require('fs'), crypto = require('crypto'), zlib = require('zlib')
const { load } = require('./harness')
const React = require('react'), TR = require('react-test-renderer')
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16)
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : '')) }
const flush = async (k = 80) => { for (let i = 0; i < k; i++) await new Promise(r => setImmediate(r)) }
const textOf = x => x == null ? '' : typeof x === 'string' ? x : Array.isArray(x) ? x.map(textOf).join(' ') : textOf(x.children)
const squash = s => String(s).replace(/\s+/g, ' ')
const LANGS = ['th', 'ja', 'zh', 'yue']
const LEARN = { th: 100, ja: 100, zh: 100, yue: 450 }       // learned words of the fixture learner (Cantonese needs more: only words a module can teach are ever chosen)
const DAY = 86400000
const KEY = 'AIza' + 'SyTEST-harness-key-000000'       // the harness's stand-in (never a real key), built here so no key-shaped text sits in the file
// every date is relative to the run date
const isoDay = off => new Date(Date.now() + off * DAY).toISOString().slice(0, 10)
const isoAt = off => new Date(Date.now() + off * DAY).toISOString()
const enGB = off => new Date(Date.now() + off * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// the Thai plan lists the same words in an order that changes with the day (a tie-break inside the selector), so the v780 comparisons take Thai ids as sets and texts as their sorted words — nothing here may depend on the run date
const srt = a => (a || []).slice().sort((x, y) => x - y)
const sameIds = (lang, a, b) => lang === 'th' ? same(srt(a), srt(b)) : same(a, b)
const tdig = t => sha(String(t).split(' ').sort().join(' '))
const disjoint = (a, b) => { const s = new Set(a); return b.every(x => !s.has(x)) }
const inter = (a, b) => { const s = new Set(a); return b.filter(x => s.has(x)) }

// ── one application context per language (the Cantonese one has its gap-fill modules, as in the app) ─────────────────────────────────────────────
const CTX = {}
const ctxOf = lang => {
  if (CTX[lang]) return CTX[lang]
  const c = load(FILE, { React, realBelt: true }); c.console.info = () => {}; c.console.warn = () => {}; c.console.error = () => {}
  if (lang === 'yue') { const DATA = JSON.parse(zlib.gunzipSync(Buffer.from(c.ev('YUE_MODULES_GZ'), 'base64')).toString('utf8')); c.yueModulesSetEnabled(true); c.ev('yueModulesUseData')(DATA) }
  return (CTX[lang] = c)
}
const TEACH = { th: 'ThaiTeacher', ja: 'JapaneseTeacher', zh: 'MandarinTeacher', yue: 'CantoneseTeacher' }
const INIT = { th: 'initVocab', ja: 'initJapaneseVocab', zh: 'initMandarinVocab', yue: 'initCantoneseVocab' }
const keysOf = (c, lang) => lang === 'th' ? { vocab: 'tt-vocab', tracks: 'tt-tracks', slots: 'tt-daily-new' } : (k => ({ vocab: k.vocab, tracks: k.tracks, slots: k.dailyNew }))(c.ev(lang === 'ja' ? 'JA' : lang === 'zh' ? 'ZH' : 'YUE'))
const has = (c, f) => typeof c[f] === 'function'
// the switches are set explicitly before every use (a context is reused); a build without them (v780) simply has none
const setSwitches = (c, o) => {
  if (has(c, 'unreviewedHoldSetEnabled')) c.unreviewedHoldSetEnabled(o.hold !== false)
  if (has(c, 'dailyTrackCapSet')) c.dailyTrackCapSet(o.cap == null ? 5 : o.cap)
}

// ── the fixture learner: `k` learned words, due on past days (so a Daily has plenty of review words), everything else unseen ───────────────────────
function learnedPool(c, lang, V) {
  const ev = c.ev
  if (lang === 'th') {
    const el = c.thaiEligibleCandidatePool(V.map(w => ({ ...w, status: 'learning' }))).eligibleIds
    return V.filter(w => el.has(w.id) && !ev('isThaiPhraseEntry')(w) && !w.duplicateOf && w.status !== 'locked' && !ev('THAI_FUNCTION_TARGET_GUIDE')[w.thai] && !ev('thaiGreetKindOf')(w.thai))
      .sort((a, b) => (a.curriculumIndex || 1e6) - (b.curriculumIndex || 1e6) || a.id - b.id)
  }
  return ev('jazhWordsOnly')(V).filter(w => !w.duplicateOf && ev('jazhTargetEligible')(w, lang) && !ev('isJazhFunctionWord')(w, lang)).sort((a, b) => (a.unlockOrder || a.id) - (b.unlockOrder || b.id))
}
const FIX = {}
function fixture(lang, k) {
  const key = lang + ':' + k
  if (!FIX[key]) {
    const c = ctxOf(lang)
    let V = c[INIT[lang]]().map(w => ({ ...w }))
    if (lang === 'th') V = V.map(w => w.status === 'locked' ? w : { ...w, status: 'new', lastSeen: null, introducedAt: null, dueDate: null, okStreak: 0, repCount: 0, lapses: 0 })   // the shipped Thai bank carries seeded history
    const ids = learnedPool(c, lang, V).slice(0, k).map(w => w.id), pos = new Map(ids.map((id, i) => [id, i]))
    FIX[key] = { ids, vocab: V.map(w => pos.has(w.id) ? { ...w, status: 'learning', lastSeen: isoDay(-5), introducedAt: isoDay(-30), repCount: 3, okStreak: 1, interval: 3, difficulty: 'medium', dueDate: isoDay(-(1 + pos.get(w.id) % 8)) } : w) }
  }
  return { ids: FIX[key].ids.slice(), vocab: FIX[key].vocab.map(w => ({ ...w })) }
}
// a track the learner has not rated: what the generator saves (keywords with wordId, the same ids as selectedTargetIds, an ISO createdAt, rated false)
function track(lang, ids, o) {
  o = o || {}
  const created = o.ageDays != null ? isoAt(-o.ageDays) : isoAt(0), mode = o.mode || 'daily'
  return { language: lang, createdAt: created, date: lang === 'th' ? enGB(-(o.ageDays || 0)) : created.slice(0, 10), mode, trackMode: mode === 'revision' ? 'revision' : 'daily', ...(o.listening ? { trackType: 'listening' } : {}),
    rated: !!o.rated, bookmark: 0, pairs: [], keywords: ids.map(id => ({ wordId: id, rating: null })), selectedTargetIds: ids.slice(), ...(o.extra || {}) }
}

// ── mount the real Teacher screen on a saved learner, press a button, and read what the generator was handed ───────────────────────────────────────
async function app(lang, o) {
  o = o || {}
  const c = ctxOf(lang), K = keysOf(c, lang), fx = o.fix || fixture(lang, o.learned == null ? LEARN[lang] : o.learned)
  setSwitches(c, o)
  c.localStorage.clear()
  await c.stSet(K.vocab, o.vocab ? o.vocab(fx.vocab) : fx.vocab)
  if (o.tracks) await c.stSet(K.tracks, o.tracks)
  if (o.slots) await c.stSet(K.slots, { date: isoDay(0), wordIds: o.slots })
  if (lang === 'th') await c.stSet('tt-migrations', { [c.ev('THAI_LEXICON_MIGRATION_V1')]: { status: 'done' }, 'thai-lexicon-audit-v645': { status: 'done' } })
  c.localStorage.setItem('tt-gemini-key', JSON.stringify(KEY))
  let r; await TR.act(async () => { r = TR.create(React.createElement(c[TEACH[lang]], { lang, onSetLang() {} })); await flush(100) })
  return { c, r, K, fx }
}
const buttons = r => r.root.findAll(x => x.type === 'button')
const clickText = async (r, rx) => { const b = buttons(r).find(x => rx.test(textOf(x.children))); if (!b) return false; await TR.act(async () => { b.props.onClick(); await flush(100) }); return true }
const genOf = (r, lang) => r.root.findAll(x => typeof x.type === 'function' && (lang === 'th' ? x.type.name === 'Generator' : /Generator$/.test(x.type.name || '')))[0]
const idsOfGen = (r, lang) => {
  if (lang === 'th') { const p = r.root.findAll(x => typeof x.type === 'function' && x.type.name === 'GenTargetPreview')[0]; return p ? (p.props.targets || []).map(w => w.id).concat((p.props.basics || []).map(b => b.id)) : r.root.findAll(x => typeof x.type === 'function' && x.type.name === 'ThaiTargetTile').map(x => x.props.w.id) }   // the Scene Ready screen: the words, then the conversation basics (a custom list has no scene: its tiles)
  const g = genOf(r, lang); return g ? (g.props.targets || []).map(w => w.id) : null
}
const rolesOfGen = (r, lang) => { const g = lang === 'th' ? null : genOf(r, lang); return g ? (g.props.targets || []).map(w => w.selectionRole) : null }
// open the Daily or Revision plan; returns { ids, text, ... } and leaves the screen mounted unless done !== false
async function plan(lang, o) {
  o = o || {}
  const a = await app(lang, o)
  const mode = o.mode || 'daily'
  const clicked = await clickText(a.r, mode === 'revision' ? /Revision Track/ : /Daily Track/)
  const ids = clicked ? idsOfGen(a.r, lang) : null
  const g = clicked ? genOf(a.r, lang) : null
  const out = { ...a, clicked, ids, text: g ? squash(textOf(g.children)) : squash(textOf(a.r.toJSON())).slice(-600), roles: clicked ? rolesOfGen(a.r, lang) : null }
  if (o.keep) return out
  await TR.act(async () => { a.r.unmount() })
  return out
}
// the Thai topic plan: the real Generator, a topic id
const THAI_TOPIC = 'wedding-speech'
async function thaiTopicPlan(o) {
  o = o || {}
  const c = ctxOf('th'), fx = o.fix || fixture('th', o.learned == null ? LEARN.th : o.learned)
  setSwitches(c, o)
  c.localStorage.clear(); c.localStorage.setItem('tt-gemini-key', JSON.stringify(KEY))
  const vocab = o.vocab ? o.vocab(fx.vocab) : fx.vocab
  let r; await TR.act(async () => { r = TR.create(React.createElement(c.Generator, { vocab, mode: 'daily', tracks: o.tracks || [], topicId: THAI_TOPIC, dailyNewWords: null, apiKey: KEY, onGenerated() {}, onAutoSave() {}, onBack() {}, onPhonetics() {}, onTrackCost() {}, onSaveDailyNewWords() {} })); await flush(100) })
  const ids = idsOfGen(r, 'th'), text = squash(textOf(r.toJSON())).slice(-700)
  await TR.act(async () => { r.unmount() })
  return { ids, text, fx, vocab }
}
// the Thai Generator with props of its own (a draft to resume, custom targets, a revision, a cap check)
async function thaiGenerator(o) {
  const c = ctxOf('th'), fx = o.fix || fixture('th', o.learned == null ? LEARN.th : o.learned)
  setSwitches(c, o)
  c.localStorage.clear(); c.localStorage.setItem('tt-gemini-key', JSON.stringify(KEY))
  const saved = []
  let r; await TR.act(async () => { r = TR.create(React.createElement(c.Generator, { vocab: o.vocab ? o.vocab(fx.vocab) : fx.vocab, mode: o.mode || 'daily', tracks: o.tracks || [], dailyNewWords: o.slots ? { date: isoDay(0), wordIds: o.slots } : null, apiKey: KEY,
    customTargets: o.customTargets || undefined, resumeDraft: o.resumeDraft || undefined, onGenerated() {}, onAutoSave() {}, onBack() {}, onPhonetics() {}, onTrackCost() {}, onSaveDailyNewWords: s => saved.push(s) })); await flush(100) })
  const ids = idsOfGen(r, 'th'), text = squash(textOf(r.toJSON())).slice(-700)
  await TR.act(async () => { r.unmount() })
  return { ids, text, saved, fx }
}

;(async () => {
  // ═════ THE v780 REFERENCE (TT_PROBE=1, on the unchanged v780 build) ═════
  if (process.env.TT_PROBE) {
    const out = { about: 'v780 (unchanged build): the ทั้งหมด entries, the other banks, the cap message, the selections of the fixed learner (100 learned words, due on past days) with and without one unrated track' }
    const c0 = ctxOf('th'), RAW = c0.ev('RAW_VOCAB'), d852 = RAW.find(d => d.id === 852), d1090 = RAW.find(d => d.id === 1090)
    const rest = d => { const x = { ...d }; delete x.e; return sha(JSON.stringify(x)) }
    out.gloss = { e852: d852.e, e1090: d1090.e, rest852: rest(d852), rest1090: rest(d1090), keys852: Object.keys(d852), keys1090: Object.keys(d1090) }
    out.banks = {}
    for (const l of ['ja', 'zh', 'yue']) { const V = ctxOf(l)[INIT[l]](); out.banks[l] = { n: V.length, hash: sha(JSON.stringify(V.map(w => [w.id, w.english, w.japanese || w.chinese || '']))), altogether: V.filter(w => /altogether/i.test(w.english || '')).length } }
    out.cap = { number: 3, message: 'You already have 3 tracks for today. Come back tomorrow! \u{1F389}' }
    const gate = c0.ev('jazhStartGate'), J = ctxOf('ja'), fxj = fixture('ja', 100), tj = fxj.vocab.filter(w => fxj.ids.includes(w.id)).slice(0, 30).map(w => ({ ...w, selectionRole: 'review' }))
    const dt = () => track('ja', [1], {}); const g = n => gate({ lang: 'ja', targets: tj, vocab: fxj.vocab, trackMode: 'daily', tracks: Array.from({ length: n }, dt) })
    out.gate = { with3: (g(3) || {}).code || null, with4: (g(4) || {}).code || null, with2: (g(2) || {}).code || null, message: (g(3) || {}).message || null }
    void J
    out.code = {}; for (const f of ['enforceTrackTargetContract', 'freezeThaiTargetSelection', 'enforceThaiClosedVocabulary']) out.code[f] = sha(c0.ev(f).toString())
    out.plans = {}
    for (const lang of LANGS) {
      const P = out.plans[lang] = {}
      for (const mode of ['daily', 'revision']) {
        const a = await plan(lang, { mode, hold: false, cap: 3 })
        const b = await plan(lang, { mode, hold: false, cap: 3, tracks: [track(lang, a.ids, { mode })], slots: mode === 'daily' ? a.ids : null })   // what the app saved when the first track was made: its words as the day's slots
        P[mode] = { none: a.ids, unrated: b.ids, noneRoles: a.roles, unratedRoles: b.roles, noneText: tdig(a.text), unratedText: tdig(b.text) }
      }
    }
    { const a = await thaiTopicPlan({ hold: false, cap: 3 }), b = await thaiTopicPlan({ hold: false, cap: 3, tracks: [track('th', a.ids, {})] }); out.plans.th.topic = { none: a.ids, unrated: b.ids, noneText: tdig(a.text), unratedText: tdig(b.text) } }
    out.learn = LEARN
    console.log(JSON.stringify(out, null, 1)); return
  }
  const REF = JSON.parse(fs.readFileSync(__dirname + '/fixtures/daily-cap-hold-v780-reference.json', 'utf8'))
  const c0 = ctxOf('th')
  const RAW = c0.ev('RAW_VOCAB'), d852 = RAW.find(d => d.id === 852), d1090 = RAW.find(d => d.id === 1090)
  const restHash = d => { const x = { ...d }; delete x.e; return sha(JSON.stringify(x)) }
  const dailies = (lang, k, o) => Array.from({ length: k }, () => track(lang, [], { mode: 'daily', ...(o || {}) }))      // saved Daily tracks of today that hold no word (the allowance only counts them)

  // ═════ A — THE GLOSS ═════
  {
    // the owner's gloss correction (7 Dec): ทั้งหมด (tháng-mòt) means "altogether". The word bank said "all".
    T('A1', 'the word bank: the ACTIVE entry (id 852, curriculum 473) is glossed "altogether, all" (altogether first, "all" kept as the second sense); every other field is exactly as in v780', d852 && d852.e === 'altogether, all' && d852.t === 'ทั้งหมด' && d852.curriculumIndex === 473 && d852.lexiconDisposition === 'ACTIVE' && restHash(d852) === REF.gloss.rest852 && same(Object.keys(d852), REF.gloss.keys852), { e: d852 && d852.e })
    T('A2', 'the non-active duplicate (id 1090, shown as a separate row in the word list) says the same in its own words — "altogether, in total" — and nothing else of it changed (its note, QC flags, disposition, ids)', d1090 && d1090.e === 'altogether, in total' && restHash(d1090) === REF.gloss.rest1090 && same(Object.keys(d1090), REF.gloss.keys1090) && d1090.lexiconDisposition !== 'ACTIVE', { e: d1090 && d1090.e })
    const iv = c0.initVocab(), w852 = iv.find(w => w.id === 852), w1090 = iv.find(w => w.id === 1090)
    T('A3', 'the new learner\'s list (initVocab), the canonical record the writer reads and the gloss words the cue checks use all carry it', w852.english === 'altogether, all' && w1090.english === 'altogether, in total' && c0.ev('thaiCanonicalById')().get(852).e === 'altogether, all' && c0.resolveCanonicalTarget(w852).target.english === 'altogether, all' &&
      /altogether/.test(c0.thaiRawGlossOf('ทั้งหมด', iv)) && c0.ev('thaiGlossWords')('ทั้งหมด', iv).has('altogether'), { w852: w852.english, canon: c0.ev('thaiCanonicalById')().get(852).e })
    // the word list row: the real word list screen, searched for the word
    {
      let r; await TR.act(async () => { r = TR.create(React.createElement(c0.Browser, { vocab: fixture('th', 40).vocab, onBack() {}, initialQuery: 'ทั้งหมด', phonetics: {}, onCustomTrack() {}, apiKey: '', onVocabUpdate() {} })); await flush(30) })
      const t = squash(textOf(r.toJSON()))
      T('A4', 'the word list row for ทั้งหมด reads "altogether, all" (and the duplicate row "altogether, in total"); the old row text "all" alone is gone', /altogether, all/.test(t) && /altogether, in total/.test(t) && !/(^| )all( |$)/.test(t.replace(/altogether, all/g, '').replace(/all, in total/g, '')), t.slice(0, 500))
      await TR.act(async () => { r.unmount() })
    }
    // a learner whose profile was saved before the correction has "all" in their own saved copy: the screen fixes it on load, but only when it is still exactly the old gloss (a wording of their own is never overwritten)
    {
      const old = v => v.map(w => w.id === 852 ? { ...w, english: 'all' } : w.id === 1090 ? { ...w, english: 'all, in total' } : w)
      const a = await app('th', { vocab: old }), b = await app('th', { vocab: v => v.map(w => w.id === 852 ? { ...w, english: 'everything (my own word)' } : w) })
      const vocabOf = x => { const el = x.r.root.findAll(y => y.props && Array.isArray(y.props.vocab) && y.props.vocab.length > 100)[0]; return el ? el.props.vocab : [] }
      const va = vocabOf(a), vb = vocabOf(b)
      T('A5', 'a profile saved with the old gloss shows "altogether, all" (and "altogether, in total") once the app has loaded it; a gloss the learner changed themselves is left alone; the learner\'s other fields are untouched',
        (va.find(w => w.id === 852) || {}).english === 'altogether, all' && (va.find(w => w.id === 1090) || {}).english === 'altogether, in total' && (vb.find(w => w.id === 852) || {}).english === 'everything (my own word)' &&
        same(va.find(w => w.id === 14), fixture('th', LEARN.th).vocab.find(w => w.id === 14)), { a: (va.find(w => w.id === 852) || {}).english, b: (vb.find(w => w.id === 852) || {}).english, n: va.length })
      await TR.act(async () => { a.r.unmount(); b.r.unmount() })
    }
    // the places that pin the gloss next to the bank: the gap-fill slot word, the tag sheet, the lesson vocabulary, the exchange bank
    {
      const zl = require('zlib'), data = JSON.parse(zl.gunzipSync(Buffer.from(c0.ev('THAI_MODULES_GZ'), 'base64')).toString('utf8'))
      T('A6', 'the gap-fill modules\' slot word (what fills {E} for ทั้งหมด) is "altogether" for both rows', data.t['852'][6] === 'altogether' && data.t['1090'][6] === 'altogether' && data.t['852'][0] === 'ทั้งหมด', { t852: data.t['852'], t1090: data.t['1090'] })
      const tags = fs.readFileSync('thai-modules/thai-word-tags.csv', 'utf8').split('\n'), row = id => (tags.find(l => l.startsWith(id + ',')) || '')
      T('A7', 'the tag sheet that builds those modules (thai-word-tags.csv) says the same: english "altogether, all" / slot "altogether" (852) and "altogether, in total" (1090)', /^852,ทั้งหมด,"altogether, all",Blue,T2,X_QUANTITY,-,,-,altogether,/.test(row('852')) && /^1090,ทั้งหมด,"altogether, in total",Beyond curriculum,T5,X_QUANTITY,-,,-,altogether,/.test(row('1090')), { r852: row('852'), r1090: row('1090') })
      const lesson = SRC.match(/"thai": "ทั้งหมด",\n"phonetic": "tháng-mòt",\n"english": "([^"]*)"/)
      T('A8', 'the lesson vocabulary list that shows the word (Be Sure to Count Your Change in Thai!) says "altogether, all" too', !!lesson && lesson[1] === 'altogether, all', lesson && lesson[1])
      const bank = c0.ev('THAI_EXCHANGE_BANK')['ทั้งหมด'], bt = JSON.stringify(bank)
      T('A9', 'the curated exchange for the word already speaks of "altogether" in its English and its cues (and nowhere says the word means just "all"): nothing there needed changing', !!bank && /How much is it altogether\?/.test(bt) && /Ask her how much it is altogether\./.test(bt))
    }
    // this is a Thai word: the other three languages' banks are exactly what v780 had
    const bankNow = {}
    // v818: the Japanese topic-only words (Karate / Dojo Kun, ids 7001+) are left out, and 型 is compared with its v780 gloss (it gained the karate sense "kata"; senseBefore keeps the old one)
    for (const l of ['ja', 'zh', 'yue']) { const RAWJ = l === 'ja' ? ctxOf(l).ev('RAW_JAPANESE_VOCAB') : []; const V = ctxOf(l)[INIT[l]]().filter(w => !w.topicOnly).map(w => { const d = RAWJ.find(x => x.id === w.id && x.senseBefore); return d ? { ...w, ...d.senseBefore } : w }); bankNow[l] = { n: V.length, hash: sha(JSON.stringify(V.map(w => [w.id, w.english, w.japanese || w.chinese || '']))), altogether: V.filter(w => /altogether/i.test(w.english || '')).length } }
    T('A10', 'the Japanese, Mandarin and Cantonese word banks are untouched: the same size, the same ids and glosses (hash), and no new "altogether"', same(bankNow, REF.banks), { bankNow, ref: REF.banks })
  }

  // ═════ B — THE DAILY ALLOWANCE ═════
  {
    const MSG = k => 'You already have ' + k + ' tracks for today. Come back tomorrow! \u{1F389}'
    const ca = c0
    setSwitches(ca, {})
    T('B1', 'one source of truth: dailyTrackCap() is 5 by default; the message is built from it ("You already have 5 tracks for today. Come back tomorrow!"); dailyTrackCapSet changes both', has(ca, 'dailyTrackCap') && ca.dailyTrackCap() === 5 && ca.dailyTrackCapMessage() === MSG(5) &&
      (ca.dailyTrackCapSet(3), ca.dailyTrackCap() === 3 && ca.dailyTrackCapMessage() === REF.cap.message && ca.dailyTrackCapMessage() === MSG(3)), has(ca, 'dailyTrackCap') && ca.dailyTrackCap())
    if (has(ca, 'dailyTrackCapSet')) {
      ca.dailyTrackCapSet('nonsense'); const bad = ca.dailyTrackCap(); ca.dailyTrackCapSet(0); const zero = ca.dailyTrackCap(); ca.dailyTrackCapSet(7.9); const seven = ca.dailyTrackCap(); ca.dailyTrackCapSet(5)
      T('B2', 'a setting that is not a whole number from 1 up falls back to the default 5 (never 0, never NaN); 7.9 is 7', bad === 5 && zero === 5 && seven === 7 && ca.dailyTrackCap() === 5, { bad, zero, seven })
    } else T('B2', 'a setting that is not a whole number from 1 up falls back to the default 5', false, 'no dailyTrackCapSet')
    // the number 3 and its message no longer live anywhere in the source as the allowance
    T('B3', 'the old allowance is gone from the source: no constant of 3, no inline "already have 3 tracks" text, no `todayCount >= 3`; both gates call the one function', !/const DAILY_TRACK_CAP = 3\b/.test(SRC) && !/You already have 3 tracks/.test(SRC) && !/todayCount >= 3\b/.test(SRC) && /todayCount >= dailyTrackCap\(\) && !customTargets/.test(SRC) && /dailyTracksToday\(opts\.tracks, opts\.now\) >= dailyTrackCap\(\)/.test(SRC) && /message: dailyTrackCapMessage\(\)/.test(SRC))
    // the real screens: Thai (its own gate), Japanese, Mandarin, Cantonese (the shared gate). The 5th Daily of the day is allowed, the 6th is refused.
    const shown = txt => txt.includes(MSG(5)) ? 'refused' : 'plan'
    for (const lang of LANGS) {
      const four = await plan(lang, { tracks: dailies(lang, 4) }), five = await plan(lang, { tracks: dailies(lang, 5) })
      T('B4-' + lang, lang + ': with 4 Dailies today the 5th is allowed (the plan opens, no refusal); with 5 the 6th is refused with "' + MSG(5) + '" before anything is paid for', shown(four.text) === 'plan' && !/already have/.test(four.text) && four.ids && four.ids.length > 0 && shown(five.text) === 'refused', { four: four.text.slice(0, 160), five: five.text.slice(0, 200) })
    }
    // each language counts its own track list
    {
      const c = ctxOf('ja'); setSwitches(c, {})
      const fj = fixture('ja', LEARN.ja), fz = fixture('zh', LEARN.zh), openDaily = async l => { let r; await TR.act(async () => { r = TR.create(React.createElement(c[TEACH[l]], { lang: l, onSetLang() {} })); await flush(100) }); await clickText(r, /Daily Track/); const g = genOf(r, l); const t = g ? squash(textOf(g.children)) : ''; await TR.act(async () => { r.unmount() }); return t }
      const setup = async (nJa, nZh) => { c.localStorage.clear(); await c.stSet('tt-ja-vocab', fj.vocab); await c.stSet('tt-zh-vocab', fz.vocab); await c.stSet('tt-ja-tracks', dailies('ja', nJa)); await c.stSet('tt-zh-tracks', dailies('zh', nZh)); c.localStorage.setItem('tt-gemini-key', JSON.stringify(KEY)) }
      await setup(5, 2); const tj = await openDaily('ja'), tz = await openDaily('zh')
      T('B5', 'two languages in one profile: 5 Japanese Dailies refuse the Japanese Daily and leave the Mandarin one (2 of its own today) open', tj.includes(MSG(5)) && !tz.includes('already have'), { ja: tj.slice(0, 120), zh: tz.slice(0, 120) })
      await setup(2, 5); const tj2 = await openDaily('ja'), tz2 = await openDaily('zh')
      T('B6', 'the other way round: 5 Mandarin Dailies refuse Mandarin and leave Japanese (2 of its own) open', tz2.includes(MSG(5)) && !tj2.includes('already have'), { ja: tj2.slice(0, 100), zh: tz2.slice(0, 100) })
    }
    // only Daily tracks count (a Revision, a Listening, a legacy "srs" track never use the allowance); a track of another day does not count
    {
      const mix = lang => [...dailies(lang, 4), track(lang, [], { mode: 'revision' }), track(lang, [], { listening: true }), track(lang, [], { mode: 'revision', extra: { trackMode: 'srs', mode: 'srs' } }), ...dailies(lang, 3, { ageDays: 2 })]
      const outs = {}
      for (const lang of LANGS) { const a = await plan(lang, { tracks: mix(lang) }); outs[lang] = /already have/.test(a.text) ? 'refused' : 'plan' }
      T('B7', 'only Daily tracks of TODAY count: 4 Dailies + a Revision + a Listening + an "srs" + 3 Dailies of two days ago = 4 → the 5th is allowed, in all four languages', LANGS.every(l => outs[l] === 'plan'), outs)
      const f = ca.ev('dailyTracksToday')
      T('B8', 'dailyTracksToday counts per list and by kind (4 today + 3 older + a Revision + a Listening = 4; a list of Revisions only = 0; empty / missing = 0)', f(mix('ja')) === 4 && f([track('ja', [], { mode: 'revision' }), track('ja', [], { listening: true })]) === 0 && f([]) === 0 && f(null) === 0 && f(undefined) === 0)
    }
    // customTargets (a Thai Revision / a custom list) bypass the allowance exactly as before
    {
      const fx = fixture('th', LEARN.th), some = fx.vocab.filter(w => fx.ids.includes(w.id)).slice(0, 8)
      const rev = await thaiGenerator({ mode: 'revision', customTargets: some, tracks: dailies('th', 6) }), cus = await thaiGenerator({ mode: 'custom', customTargets: some, tracks: dailies('th', 6) }), dly = await thaiGenerator({ mode: 'daily', tracks: dailies('th', 6) })
      T('B9', 'customTargets bypass: with 6 Dailies today a Thai Revision and a custom list still open their plan; the Daily is refused', !rev.text.includes('already have') && rev.ids.length > 0 && !cus.text.includes('already have') && cus.ids.length > 0 && dly.text.includes(MSG(5)), { rev: rev.text.slice(0, 120), dly: dly.text.slice(0, 120) })
    }
    // the setter puts v780 back: the 4th Daily is refused with v780's own words, in every language
    {
      const r3 = {}
      for (const lang of LANGS) { const x = await plan(lang, { cap: 3, tracks: dailies(lang, 3) }), y = await plan(lang, { cap: 3, tracks: dailies(lang, 2) }); r3[lang] = [x.text.includes(REF.cap.message), !y.text.includes('already have') && y.ids && y.ids.length > 0] }
      T('B10', 'dailyTrackCapSet(3) = v780: the 4th Daily is refused with "You already have 3 tracks for today. Come back tomorrow! 🎉" and the 3rd is allowed, in all four languages', LANGS.every(l => r3[l][0] && r3[l][1]), r3)
      const gate = ca.ev('jazhStartGate'), fx = fixture('ja', 100), tg = fx.vocab.filter(w => fx.ids.includes(w.id)).slice(0, 30).map(w => ({ ...w, selectionRole: 'review' }))
      const gt = (k, cap) => { if (has(ca, 'dailyTrackCapSet')) ca.dailyTrackCapSet(cap); const g = gate({ lang: 'ja', targets: tg, vocab: fx.vocab, trackMode: 'daily', tracks: dailies('ja', k) }); if (has(ca, 'dailyTrackCapSet')) ca.dailyTrackCapSet(5); return g }
      const g3 = gt(3, 3), g2 = gt(2, 3), h5 = gt(5, 5), h4 = gt(4, 5)
      T('B11', 'the gate result of v780 (code DAILY_CAP, its message) is what the build gives at cap 3; at the default 5 the same gate refuses at 5 and not at 4', REF.gate.with3 === (g3 && g3.code) && REF.gate.message === (g3 && g3.message) && REF.gate.with2 === (g2 && g2.code) && h5 && h5.code === 'DAILY_CAP' && h5.message === MSG(5) && h4 === null, { g3, h5 })
    }
  }

  // ═════ C — THE WORDS OF AN UNREVIEWED TRACK ARE HELD ═════
  const memo = {}
  const cached = async (key, f) => memo[key] || (memo[key] = await f())
  const stat = (fx, id) => (fx.vocab.find(w => w.id === id) || {}).status
  {
    // C1: the function that says which words are held
    const H = (tr, o) => has(c0, 'unreviewedHeldWordIds') ? [...c0.unreviewedHeldWordIds(tr, o)].sort((a, b) => a - b) : null
    T('C1', 'the hold is a named setting: UNREVIEWED_HOLD_DAYS = 7, the switch exists and is ON by default (unreviewedHoldOn / unreviewedHoldSetEnabled)', has(c0, 'unreviewedHoldOn') && has(c0, 'unreviewedHoldSetEnabled') && (setSwitches(c0, {}), c0.unreviewedHoldOn() === true) && c0.ev('UNREVIEWED_HOLD_DAYS') === 7)
    const mk = (ids, o) => track('ja', ids, o)
    T('C2', 'what holds: an unrated Daily, Revision or Topic track made within the window holds the word ids in its keywords; the ids of several tracks are united; each track keeps its own number',
      same(H([mk([5, 6, 7])]), [5, 6, 7]) && same(H([mk([5, 6], { mode: 'revision' }), mk([6, 9], { extra: { topicId: 'wedding-speech', selectionMode: 'topic' } }), mk([11])]), [5, 6, 9, 11]) &&
      (i => i && i.trackCount === 2 && i.tracks.length === 2)(has(c0, 'unreviewedHoldInfo') ? c0.unreviewedHoldInfo([mk([5, 6]), mk([7]), mk([8], { rated: true })]) : null), H([mk([5, 6, 7])]))
    T('C3', 'what does not hold: a rated track, a Listening track (unrated or not), a track older than the window; a track 6 days old still holds and one 8 days old does not (a track exactly at the edge is judged by the clock, not the calendar)',
      same(H([mk([5], { rated: true })]), []) && same(H([mk([5], { listening: true })]), []) && same(H([mk([5], { ageDays: 8 })]), []) && same(H([mk([5], { ageDays: 6 })]), [5]) && same(H([mk([5], { ageDays: 6.9 })]), [5]) && same(H([mk([5], { ageDays: 7.1 })]), []))
    T('C4', 'the window and the clock can be given (days, now); a track with no readable date never holds; a Thai track with only its "7 Dec 2026" date is read from that date',
      same(H([mk([5], { ageDays: 10 })], { days: 14 }), [5]) && same(H([mk([5], { ageDays: 3 })], { days: 2 }), []) && same(H([mk([5])], { now: Date.now() + 30 * DAY }), []) && same(H([{ ...mk([5]), createdAt: undefined, date: undefined }]), []) &&
      same(H([{ ...track('th', [5], {}), createdAt: undefined }]), [5]) && same(H([{ ...track('th', [5], { ageDays: 9 }), createdAt: undefined }]), []))
    T('C5', 'where the words are read from: keywords[].wordId and framingWords[].wordId (the opening / closing words are rated with the track); if the keyword list has no readable id, selectedTargetIds',
      same(H([{ ...mk([5, 6]), framingWords: [{ wordId: 99 }, { wordId: 6 }] }]), [5, 6, 99]) && same(H([{ ...mk([]), keywords: [], selectedTargetIds: [7, 8] }]), [7, 8]) && same(H([{ ...mk([]), keywords: [{ thai: 'x' }, null], selectedTargetIds: [7] }]), [7]) && same(H([{ ...mk([4]), selectedTargetIds: [7, 8] }]), [4]))
    const junk = [null, undefined, 5, 'x', {}, { keywords: 'no', createdAt: isoAt(0) }, { createdAt: isoAt(0), keywords: [null, 3, { wordId: 'x' }, { wordId: NaN }, { wordId: {} }, { wordId: null }, {}], selectedTargetIds: 'oops', framingWords: 9 }, { createdAt: 'not a date', keywords: [{ wordId: 1 }] }]
    let threw = false, got = null; try { got = H(junk) } catch (e) { threw = String(e) }
    T('C6', 'a track with no readable word ids holds nothing and nothing ever throws (garbage in the list, a list that is not a list)', !threw && same(got, []) && (() => { try { return same(H(null), []) && same(H(undefined), []) && same(H({}), []) && same(H('x'), []) } catch (e) { return false } })(), threw)
    T('C7', 'Thai only: an old id and its canonical id are both held (a track made before the alias was folded in: 688 is now 790); in the other languages ids are taken as they are', same(H([track('th', [688], {})], { lang: 'th' }), [688, 790]) && same(H([track('ja', [688], {})], { lang: 'ja' }), [688]))
    // the vocabulary the selectors read: the held words are marked, nothing else changes, and with the switch off or nothing held it is the very same list
    {
      const V = fixture('ja', 100).vocab, held = [V[3].id, V[9].id], trs = [mk(held)]
      const HV = has(c0, 'unreviewedHoldVocab') ? c0.unreviewedHoldVocab(V, trs, 'ja') : null
      const same2 = has(c0, 'unreviewedHoldVocab') ? c0.unreviewedHoldVocab(V, [], 'ja') === V && (c0.unreviewedHoldSetEnabled(false), c0.unreviewedHoldVocab(V, trs, 'ja') === V) : false
      setSwitches(c0, {})
      T('C8', 'unreviewedHoldVocab marks exactly the held words (every other field of every word is as it was), and gives back the same list when nothing is held or the switch is off',
        !!HV && HV.length === V.length && HV.filter(w => w._heldUnreviewed).map(w => w.id).sort((a, b) => a - b).join() === held.slice().sort((a, b) => a - b).join() && HV.every((w, i) => { const x = { ...w }; delete x._heldUnreviewed; return same(x, V[i]) }) && same2)
    }
    // the log line
    {
      const L = has(c0, 'unreviewedHoldLine') ? c0.unreviewedHoldLine : null
      T('C9', 'the log line: "HELD_UNREVIEWED: N words from M unreviewed tracks were left out of this track" when N > 0, nothing when N is 0 (no key, no model name)', !!L && L({ words: 12, tracks: 2 }) === 'HELD_UNREVIEWED: 12 words from 2 unreviewed tracks were left out of this track' && L({ words: 0, tracks: 0 }) === null && L(null) === null)
      T('C9b', 'N and M count the held words that exist in this language\'s list and the tracks that hold them (a track whose words are not in the list is not counted)', (() => { if (!has(c0, 'unreviewedHoldCounts')) return false; const V = fixture('ja', 20).vocab, info = c0.unreviewedHoldInfo([mk([V[0].id, V[1].id]), mk([V[1].id, 987654321]), mk([987654322])]); const k = c0.unreviewedHoldCounts(info, V); return k.words === 2 && k.tracks === 2 })())
    }
  }

  // C10 — two tracks in a row share no word, in all four languages, Daily and Revision (the real screens, a real saved learner)
  const first = {}
  for (const lang of LANGS) for (const mode of ['daily', 'revision']) first[lang + mode] = await cached('first' + lang + mode, () => plan(lang, { mode }))
  for (const lang of LANGS) {
    const fx = fixture(lang, LEARN[lang])
    for (const mode of ['daily', 'revision']) {
      const A = first[lang + mode]
      const long = lang === 'yue' && mode === 'revision' ? A.ids.slice(0, 12) : A.ids          // Cantonese teaches only 23 of the learned words as a Revision: a track of 12 of them is the "first track"
      const T1 = track(lang, long, { mode }), slots = mode === 'daily' ? A.ids : null
      const B = await cached('B' + lang + mode, () => plan(lang, { mode, tracks: [T1], slots }))
      const off = await plan(lang, { mode, hold: false, cap: 3, tracks: [T1], slots })
      const newOf = r => (r.ids || []).filter(id => stat(fx, id) === 'new')
      const wantN = lang === 'yue' ? (mode === 'revision' ? 11 : 15) : 25          // Cantonese teaches only the learned words some lesson can use (23 of the 450), so its second Daily is shorter by nature
      T('C10-' + lang + '-' + mode, lang + ' ' + mode + ': the second track (made before the first is rated) shares no word with the first (' + long.length + ' held); it is still a full track' + (mode === 'daily' ? ', with new words of its own' : ''),
        A.ids.length > 0 && !!B.ids && disjoint(long, B.ids) && B.ids.length >= wantN && (mode === 'revision' || (newOf(B).length >= 1 && disjoint(newOf(A), newOf(B)))), { A: A.ids.length, B: B.ids && B.ids.length, shared: B.ids && inter(long, B.ids).length })
      T('C10off-' + lang + '-' + mode, lang + ' ' + mode + ': (what v780 did, with the hold off) the second track picks the first one\'s words again', !!off.ids && inter(long, off.ids).length >= Math.min(long.length, 2) && (lang === 'th' && mode === 'daily' ? true : inter(long, off.ids).length >= long.length - 6), { shared: off.ids && inter(long, off.ids).length, of: long.length })
    }
  }
  // the Thai Topic track
  {
    const A = await cached('topicA', () => thaiTopicPlan({})), fx = A.fx
    const T1 = track('th', A.ids, { extra: { topicId: THAI_TOPIC, selectionMode: 'topic' } })
    const B = await thaiTopicPlan({ tracks: [T1] }), off = await thaiTopicPlan({ hold: false, cap: 3, tracks: [T1] })
    T('C11', 'Thai Topic: the second topic track made before the first is rated shares no word with it (the topic words AND the review words), and is still a full track', A.ids.length >= 25 && disjoint(A.ids, B.ids) && B.ids.length >= 25, { A: A.ids.length, B: B.ids.length, shared: inter(A.ids, B.ids).length })
    T('C11b', 'Thai Topic with the hold off is v780 (its own pending rule: the topic words are not repeated, the review words could come back only as a last resort)', disjoint(A.ids, off.ids), { shared: inter(A.ids, off.ids).length })
    // the short pool: 40 learned words, the first topic track takes 30 → the second has fewer than 30 left. A Topic track is 30 targets or nothing (its own contract: "no curriculum word is ever added to make up the number"),
    // so with the hold it is stopped by its OWN existing message (TRACK_SELECTION_BLOCKED, the number that is left) and is never padded with the held words — v780 padded it with them as a last resort
    const fs40 = fixture('th', 40), A2 = await thaiTopicPlan({ fix: fs40 }), T2 = track('th', A2.ids, { extra: { topicId: THAI_TOPIC, selectionMode: 'topic' } })
    const B2 = await thaiTopicPlan({ fix: fs40, tracks: [T2] }), off2 = await thaiTopicPlan({ fix: fs40, hold: false, cap: 3, tracks: [T2] })
    T('C11c', 'Thai Topic, short pool (40 learned words): the second topic track is not padded with held words: it is stopped by the topic contract\'s own message ("TRACK_SELECTION_BLOCKED eligible=N required=30") with none of the first track\'s words offered (v780 padded it with 10 of them)',
      A2.ids.length === 30 && B2.ids.length === 0 && /TRACK_SELECTION_BLOCKED eligible=\d+ required=30/.test(B2.text) && inter(A2.ids, off2.ids).length > 0, { A: A2.ids.length, B: B2.ids.length, offShared: inter(A2.ids, off2.ids).length, text: B2.text.slice(0, 200) })
  }
  // C12 — the first track gets rated (the real completion path) → its words are free at once; deleted → free; too old → free; a Listening track never holds
  for (const lang of LANGS) {
    const A = first[lang + 'daily'], mode = 'daily'
    const PAIRS2 = [{ prompt: 'Say hello', thai: 'สวัสดี', phonetic: 'sa-wat-dii', english: 'hello', japanese: 'こんにちは', romaji: 'konnichiwa', chinese: '你好', pinyin: 'nǐ hǎo' }, { prompt: 'Say thanks', thai: 'ขอบคุณ', phonetic: 'khop-khun', english: 'thanks', japanese: 'ありがとう', romaji: 'arigatou', chinese: '谢谢', pinyin: 'xiè xie' }]
    const T1 = { ...track(lang, A.ids, { mode }), pairs: PAIRS2 }, slots = A.ids
    const base = await cached('base' + lang + 'slots', () => plan(lang, { mode, slots }))
    const held = await cached('B' + lang + mode, () => plan(lang, { mode, tracks: [T1], slots }))
    // real completion: open the track from the dashboard, finish the lesson (every word "didn't appear": nothing is re-scheduled, only the track is marked rated), come back, open the Daily
    {
      const a = await app(lang, { tracks: [T1], slots })
      const onOpen = a.r.root.findAll(x => x.props && typeof x.props.onOpenTrack === 'function')[0]
      const t0 = onOpen.props.tracks[0], kws = (t0.keywords || []).map(k => ({ ...k, rating: 'skip' }))
      await TR.act(async () => { onOpen.props.onOpenTrack(t0); await flush(60) })
      const pl = a.r.root.findAll(x => x.type === a.c.Player)[0]
      await TR.act(async () => { pl.props.onComplete(kws); await flush(60) })
      const saved = await a.c.stGet(a.K.tracks)
      await clickText(a.r, /Daily Track/)
      const ids = idsOfGen(a.r, lang)
      T('C12-' + lang, lang + ': finishing and rating the first track (the app\'s own completion) marks it rated and its words are free at once — the next Daily is the one a learner with no unreviewed track gets', Array.isArray(saved) && saved.length === 1 && saved[0].rated === true && !!ids && ids.length === base.ids.length && inter(A.ids, ids).length >= Math.round(A.ids.length * 2 / 3), { rated: saved && saved[0] && saved[0].rated, ids: ids && ids.length, base: base.ids.length, again: ids && inter(A.ids, ids).length })
      await TR.act(async () => { a.r.unmount() })
    }
    // deleting it (the dashboard's own delete)
    {
      const a = await app(lang, { tracks: [T1], slots })
      const del = a.r.root.findAll(x => x.props && typeof x.props.onDeleteTrack === 'function')[0]
      await TR.act(async () => { del.props.onDeleteTrack(0); await flush(60) })
      await clickText(a.r, /Daily Track/)
      T('C13-' + lang, lang + ': deleting the first track frees its words at once', same(idsOfGen(a.r, lang), base.ids), { ids: (idsOfGen(a.r, lang) || []).length })
      await TR.act(async () => { a.r.unmount() })
    }
    const fresh6 = await plan(lang, { mode, tracks: [track(lang, A.ids, { mode, ageDays: 6 })], slots }), old8 = await plan(lang, { mode, tracks: [track(lang, A.ids, { mode, ageDays: 8 })], slots }), lis = await plan(lang, { mode, tracks: [track(lang, A.ids, { listening: true })], slots })
    T('C14-' + lang, lang + ': a track 6 days old still holds its words, one 8 days old (never rated, abandoned) does not; an unrated Listening track holds nothing', disjoint(A.ids, fresh6.ids) && same(old8.ids, base.ids) && same(lis.ids, base.ids), { fresh6: inter(A.ids, fresh6.ids).length, old8same: same(old8.ids, base.ids), lisSame: same(lis.ids, base.ids) })
    void held
  }
  // C15 — Listening is not affected: its button, its 30 words and its selection are what they were; only the Revision card follows the hold (a learner with exactly 30 learned words: the unreviewed Revision holds all of them)
  for (const lang of ['th', 'ja', 'zh']) {
    const f30 = fixture(lang, 30), A30 = await plan(lang, { mode: 'revision', fix: f30 }), T1 = track(lang, A30.ids, { mode: 'revision' })
    const read = async tr => { const a = await app(lang, { tracks: tr, fix: f30 }); const t = k => { const b = buttons(a.r).find(x => k.test(textOf(x.children))); return b ? { text: squash(textOf(b.children)), disabled: !!b.props.disabled } : null }; const o = { rev: t(/Revision Track/), lis: t(/Listening Track/) }; await TR.act(async () => { a.r.unmount() }); return o }
    const none = await read([]), withT1 = await read([T1])
    const f = c0.ev('selectRevisionTargets'), Vh = has(c0, 'unreviewedHoldVocab') ? c0.unreviewedHoldVocab(f30.vocab, [T1], lang) : f30.vocab
    T('C15-' + lang, lang + ': the Listening button is exactly as without the unreviewed Revision (enabled, same text, the same canonical words from the plain list); the Revision card follows the hold (all 30 words are held, nothing is left)', !!none.lis && !!withT1.lis && same(withT1.lis, none.lis) && withT1.lis.disabled === false && same(f(lang, f30.vocab).targetIds, A30.ids) && !!withT1.rev && withT1.rev.disabled === true && none.rev.disabled === false && Vh !== f30.vocab && f(lang, f30.vocab).targetIds.length === 30, { none, withT1 })
  }
  // C16 — a resumed draft and customTargets keep their own selection (Thai: a saved draft with its remaining words, a custom list); the other three languages offer the draft BEFORE any selection is made
  {
    const fx = fixture('th', LEARN.th), A = first['thdaily'], some = fx.vocab.filter(w => fx.ids.includes(w.id)).slice(5, 11)
    const T1 = track('th', some.map(w => w.id), {})
    const draft = { pairs: [{ thai: 'x', english: 'y' }], scene: null, totalTargets: some.length, targetsDoneCount: 0, targetsRemaining: some, anchors: [], mode: 'daily' }
    const rs = await thaiGenerator({ tracks: [T1], resumeDraft: draft }), cu = await thaiGenerator({ mode: 'custom', customTargets: some, tracks: [T1] })
    T('C16', 'Thai: a resumed draft keeps exactly its remaining words and custom targets exactly the learner\'s own list, although the words are held by an unreviewed track', same(rs.ids.slice().sort((a, b) => a - b), some.map(w => w.id).sort((a, b) => a - b)) && same(cu.ids.slice().sort((a, b) => a - b), some.map(w => w.id).sort((a, b) => a - b)), { rs: rs.ids, cu: cu.ids })
    void A
    const gen = SRC.slice(SRC.indexOf('function Generator({ vocab, mode,'), SRC.indexOf('function Generator({ vocab, mode,') + 14000)
    T('C16b', 'in the Thai generator the draft and custom-list branches come BEFORE the held-words code (so a fixed selection can never be touched): resumeDraft → topic → customTargets → the hold', /resumeDraft\.targetsRemaining[\s\S]*?if \(topic\) \{[\s\S]*?if \(customTargets && customTargets\.length\) \{[\s\S]*?unreviewedHeldWordIds/.test(gen))
  }
  // C17 — a short pool: the track holds what is left and is never padded with held words; no new error (the existing short-track behaviour)
  for (const lang of ['th', 'ja', 'zh']) {
    const fx40 = fixture(lang, lang === 'zh' ? 52 : 40), A = await cached('short' + lang, () => plan(lang, { mode: 'revision', fix: fx40 })), T1 = track(lang, A.ids, { mode: 'revision' })
    const B = await plan(lang, { mode: 'revision', fix: fx40, tracks: [T1] }), off = await plan(lang, { mode: 'revision', fix: fx40, hold: false, cap: 3, tracks: [T1] })
    T('C17-' + lang, lang + ': ' + (lang === 'zh' ? '52' : '40') + ' learned words: the Revision takes 30, the next one (first not rated) takes what is left — short (never 30), no held word, no "TRACK_SELECTION_BLOCKED", no data-problem message; v780 gave the same 30 again', A.ids.length === 30 && B.ids.length > 0 && B.ids.length < 30 && (lang === 'zh' || B.ids.length === 10) && disjoint(A.ids, B.ids) && !/TRACK_SELECTION_BLOCKED|vocabulary-data problem|HELD_UNREVIEWED.*error/i.test(B.text) && same(off.ids, A.ids), { A: A.ids.length, B: B.ids.length, text: B.text.slice(0, 200) })
  }
  // the plan screen and the dashboard card agree: the Revision card counts exactly the words the Revision plan will teach
  for (const lang of ['th', 'ja']) {
    const fx40 = fixture(lang, 40), A = await plan(lang, { mode: 'revision', fix: fx40 }), T1 = track(lang, A.ids, { mode: 'revision' })
    const a = await app(lang, { tracks: [T1], fix: fx40 }), card = buttons(a.r).find(x => /Revision Track/.test(textOf(x.children))), cardText = card ? squash(textOf(card.children)) : ''
    await TR.act(async () => { a.r.unmount() })
    const B = await plan(lang, { mode: 'revision', fix: fx40, tracks: [T1] })
    T('C17b-' + lang, lang + ': the Revision card on the dashboard says "' + B.ids.length + ' words" — the same number as the Revision plan it starts (the words of the unreviewed Revision are in neither)', B.ids.length === 10 && cardText.includes(B.ids.length + ' words'), { card: cardText, plan: B.ids.length })
  }
  {
    const f30 = fixture('ja', 30), A = await plan('ja', { mode: 'revision', fix: f30 }), B = await plan('ja', { mode: 'revision', fix: f30, tracks: [track('ja', A.ids, { mode: 'revision' })] })
    T('C18', 'nothing left at all (30 learned words, all held): no track is started, no padding with held words, and no new error text appears (the existing "nothing to practise" path)', A.ids.length === 30 && (!B.ids || B.ids.length === 0) && !/TRACK_SELECTION_BLOCKED|HELD_UNREVIEWED|vocabulary-data/.test(B.text), { A: A.ids.length, B: B.ids && B.ids.length, text: B.text.slice(0, 160) })
  }
  // C19 — "Next in queue": a queued word that is held stays queued, is not chosen while held, and comes first once the hold ends
  for (const lang of LANGS) {
    const fx = fixture(lang, LEARN[lang]), A = first[lang + 'daily'], pickQ = fx.ids.find(id => !A.ids.includes(id) && id !== A.ids[0])
    const queue = v => v.map(w => w.id === pickQ ? { ...w, queuedNext: isoAt(0) } : w)
    const firstN = lang === 'yue' ? 6 : 1          // Cantonese puts its 5 new words first, the queued word right after them
    const Q = await plan(lang, { vocab: queue, hold: true }), T1 = track(lang, A.ids.concat([pickQ]), { mode: 'daily' })
    const Qh = await plan(lang, { vocab: queue, tracks: [T1], slots: A.ids }), Qr = await plan(lang, { vocab: queue, tracks: [{ ...T1, rated: true }], slots: A.ids })
    T('C19-' + lang, lang + ': a word queued with "Next in queue" comes first in the next Daily; while an unreviewed track holds it, it is not in the Daily (it stays queued: it is the first word again as soon as the track is rated)', Q.ids.indexOf(pickQ) >= 0 && Q.ids.indexOf(pickQ) <= firstN && Qh.ids.indexOf(pickQ) < 0 && Qr.ids.indexOf(pickQ) >= 0 && Qr.ids.indexOf(pickQ) <= firstN, { q: Q.ids.indexOf(pickQ), h: Qh.ids.indexOf(pickQ), r: Qr.ids.indexOf(pickQ) })
  }
  // C20 — the slots of New words: a New word that is held keeps its slot (a word rated Hard stays New and must still be offered when its track is rated)
  {
    const K = has(c0, 'unreviewedHoldKeepSlots') ? c0.unreviewedHoldKeepSlots : null
    const V = fixture('ja', 100).vocab.map(w => w.id === 7 ? { ...w, status: 'new' } : w.id === 8 ? { ...w, status: 'new' } : w.id === 20 ? { ...w, status: 'learning' } : w), trs = [track('ja', [7, 20], {})]
    T('C20', 'slot ids kept while the hold is on: the saved New-word slots that are still New and sit in an unreviewed track (7) — not a word that is rated (20 is learning), not one nobody holds (8); nothing when the switch is off',
      !!K && same(K([7, 8, 20], V, trs, 'ja'), [7]) && same(K([], V, trs, 'ja'), []) && same(K(null, V, trs, 'ja'), []) && (c0.unreviewedHoldSetEnabled(false), same(K([7, 8, 20], V, trs, 'ja'), []))) ; setSwitches(c0, {})
    // Thai: the effect that saves the day's slots keeps a held New word's slot too
    const fxT = fixture('th', LEARN.th), A = first['thdaily'], newIds = A.ids.filter(id => stat(fxT, id) === 'new')
    const g = await thaiGenerator({ tracks: [track('th', A.ids, {})], slots: newIds }), last = g.saved[g.saved.length - 1]
    T('C20b', 'Thai: the new second Daily saves its own New words as the day\'s slots AND still keeps the first track\'s New words (they are held, not forgotten: a word rated Hard on the first track must still be offered later)', !!last && newIds.length > 0 && newIds.every(id => last.wordIds.includes(id)) && last.wordIds.some(id => !newIds.includes(id) && stat(fxT, id) === 'new'), { saved: last, newIds })
  }
  // C21 — the log line and the plan: Cantonese end to end (the module writer needs no model), and what each generator is handed in the other languages
  {
    const f50 = fixture('yue', 50), A = await plan('yue', { mode: 'daily', fix: f50 }), T1 = track('yue', A.ids, { mode: 'daily' })        // 50 learned words: a Cantonese Daily that v780 also lets start
    const a = await app('yue', { tracks: [T1], slots: A.ids, fix: f50 })
    await clickText(a.r, /Daily Track/)
    const planIds = idsOfGen(a.r, 'yue'), note = genOf(a.r, 'yue') && genOf(a.r, 'yue').props.holdNote
    await clickText(a.r, /Build the track/)
    const built = /Cantonese track ready/.test(squash(textOf(genOf(a.r, 'yue').children)))
    await clickText(a.r, /Study track/)
    const saved = await a.c.stGet(a.K.tracks), last = Array.isArray(saved) ? saved[saved.length - 1] : null
    T('C21', 'Cantonese, whole flow: the generator is handed the line "HELD_UNREVIEWED: ' + A.ids.length + ' words from 1 unreviewed tracks were left out of this track"; the plan, the built track and the saved track hold the same words, none of the first track\'s',
      note === 'HELD_UNREVIEWED: ' + A.ids.length + ' words from 1 unreviewed tracks were left out of this track' && built && Array.isArray(saved) && saved.length === 2 && !!last && last !== saved[0] && same((last.keywords || []).map(k => k.wordId), planIds) && disjoint(A.ids, planIds) && planIds.length > 0, { note, built, planned: planIds && planIds.length, saved: saved && saved.length })
    await TR.act(async () => { a.r.unmount() })
    const b = await app('yue', { fix: f50 }); await clickText(b.r, /Daily Track/)
    T('C21b', 'with nothing held the generator is handed no line', genOf(b.r, 'yue') && !genOf(b.r, 'yue').props.holdNote); await TR.act(async () => { b.r.unmount() })
    for (const lang of ['ja', 'zh']) {
      const A2 = first[lang + 'daily'], a2 = await plan(lang, { mode: 'daily', tracks: [track(lang, A2.ids, { mode: 'daily' }), track(lang, A2.ids.slice(0, 4), { mode: 'revision' })], slots: A2.ids, keep: true })
      const nh = genOf(a2.r, lang) && genOf(a2.r, lang).props.holdNote
      T('C21-' + lang, lang + ': the generator is handed the line with the number of held words (the 30 of the Daily) and of unreviewed tracks (2)', nh === 'HELD_UNREVIEWED: ' + A2.ids.length + ' words from 2 unreviewed tracks were left out of this track', nh)
      await TR.act(async () => { a2.r.unmount() })
    }
    // the generators write the line once, into the generation log, where the log starts (the Thai one after its first environment line)
    const gj = SRC.slice(SRC.indexOf('function JapaneseGenerator('), SRC.indexOf('function JapaneseGenerator(') + 60000), gz = SRC.slice(SRC.indexOf('function MandarinGenerator('), SRC.indexOf('function MandarinGenerator(') + 30000), gy = SRC.slice(SRC.indexOf('function CantoneseGenerator('), SRC.indexOf('function CantoneseGenerator(') + 6000)
    T('C21c', 'each generator writes the line into its generation log: Japanese (both writers) and Mandarin through push, Cantonese as the first line of its log, Thai through logAll after its environment line', (gj.match(/if \(holdNote\) push\(holdNote\)/g) || []).length === 2 && /if \(holdNote && !resumeCp\) push\(holdNote\)/.test(gz) && /setFullLog\(holdNote \? \[holdNote\] : \[\]\)/.test(gy) && /if \(_holdNote\) logAll\(_holdNote\)/.test(SRC))
  }
  // C22 — the 30 words / 90 target pairs contract and the closed-vocabulary check are the v780 ones; the hold changes only which words are eligible
  {
    const fnHash = name => sha(c0.ev(name).toString())
    T('C22', 'the contract is untouched: 30 targets (TRACK_CONTRACT, THAI_TRACK_TARGET_COUNT), 3 recalls each = 90 pairs; the contract function, the Thai freeze and the closed-vocabulary check have the v780 code', c0.ev('TRACK_CONTRACT').TARGETS === 30 && c0.ev('THAI_TRACK_TARGET_COUNT') === 30 && c0.ev('TRACK_CONTRACT').TARGETS * 3 === 90 &&
      ['enforceTrackTargetContract', 'freezeThaiTargetSelection', 'enforceThaiClosedVocabulary'].every(f => fnHash(f) === REF.code[f]), ['enforceTrackTargetContract', 'freezeThaiTargetSelection', 'enforceThaiClosedVocabulary'].map(f => [f, fnHash(f), REF.code[f]]))
    T('C22b', 'a full learner gets 30 words in a Daily and in a Revision (Thai, Japanese, Mandarin) with the hold on, with or without an unreviewed track', ['th', 'ja', 'zh'].every(l => first[l + 'daily'].ids.length === 30 && first[l + 'revision'].ids.length === 30 && memo['B' + l + 'daily'].ids.length === 30 && memo['B' + l + 'revision'].ids.length === 30), ['th', 'ja', 'zh'].map(l => [first[l + 'daily'].ids.length, memo['B' + l + 'daily'].ids.length, memo['B' + l + 'revision'].ids.length]))
  }
  // C23 — the wiring: one rule in one place (the helper), applied where the saved tracks and the words meet; Listening and the closed-vocabulary check never see it
  {
    const apps = ['function JapaneseTeacher(', 'function MandarinTeacher(', 'function CantoneseTeacher('].map(k => SRC.slice(SRC.indexOf(k), SRC.indexOf(k) + 30000))
    T('C23', 'each of the three Teacher screens builds its Daily and Revision selection from unreviewedHoldVocab(vocab, tracks, …) and keeps listeningSelection on the plain canonical Revision; the Thai screen does the same for its Revision card and its Revision start', apps.every(a => /unreviewedHoldVocab\(vocab, tracks, '(ja|zh|yue)'\)/.test(a)) && apps.slice(0, 2).every(a => /const listeningSelection = revisionCanon\b/.test(a)) && /function Dashboard\([\s\S]{0,900}unreviewedHoldVocab\(vocab, tracks, 'th'\)[\s\S]{0,400}const listeningSelection = revisionCanon\b/.test(SRC) && /v === 'generate-revision'\) \{[\s\S]{0,400}unreviewedHoldVocab\(vocab, tracks, 'th'\)/.test(SRC))
    const lis = SRC.slice(SRC.indexOf('function buildListeningTrack'), SRC.indexOf('function buildListeningTrack') + 4000)
    T('C23b', 'Listening generation does not know the hold (no call of the hold helpers in the Listening builders)', !/unreviewedHold/.test(lis) && !/unreviewedHold[A-Za-z]*\(/.test(SRC.slice(SRC.indexOf('const LISTENING_TRACK_TARGETS = 30'), SRC.indexOf('// ══ v698 TOPICS — selection'))))
  }

  // ═════ D — BOTH SWITCHES OFF = THE v780 BUILD ═════
  {
    const bad = []
    for (const lang of LANGS) for (const mode of ['daily', 'revision']) {
      const R = REF.plans[lang][mode], slots = mode === 'daily' ? R.none : null
      const none = await plan(lang, { mode, hold: false, cap: 3 }), unr = await plan(lang, { mode, hold: false, cap: 3, tracks: [track(lang, R.none, { mode })], slots })
      if (!sameIds(lang, none.ids, R.none)) bad.push(lang + ' ' + mode + ' none')
      if (!sameIds(lang, unr.ids, R.unrated)) bad.push(lang + ' ' + mode + ' unrated')
      if (mode === 'daily' && lang !== 'th' && !same(none.roles, R.noneRoles)) bad.push(lang + ' roles')
    }
    T('D1', 'hold off + cap 3: the Daily and the Revision plans of the fixed learner in Thai, Japanese, Mandarin and Cantonese are exactly the v780 ones — with no track and with one unrated track (the ids and their order, the roles)', bad.length === 0, bad)
    const tn = await thaiTopicPlan({ hold: false, cap: 3 }), tu = await thaiTopicPlan({ hold: false, cap: 3, tracks: [track('th', REF.plans.th.topic.none, {})] })
    T('D2', 'hold off: the Thai Topic plan is the v780 one, with and without an unrated track', sameIds('th', tn.ids, REF.plans.th.topic.none) && sameIds('th', tu.ids, REF.plans.th.topic.unrated), { tn: tn.ids.length, tu: tu.ids.length })
    const bad2 = []
    for (const lang of LANGS) for (const mode of ['daily', 'revision']) { if (!sameIds(lang, first[lang + mode].ids, REF.plans[lang][mode].none)) bad2.push(lang + ' ' + mode) }
    const tn2 = await thaiTopicPlan({})
    if (!sameIds('th', tn2.ids, REF.plans.th.topic.none)) bad2.push('th topic')
    T('D3', 'hold ON with nothing unreviewed: every plan is the v780 plan (the hold changes nothing for a learner who has rated everything)', bad2.length === 0, bad2)
    {
      const bad = []
      for (const lang of LANGS) for (const mode of ['daily', 'revision']) {
        const R = REF.plans[lang][mode], slots = mode === 'daily' ? R.none : null
        // the Cantonese REVISION screen text is a different text on different days in the UNCHANGED v780 build too (8 Dec: re-recording the reference on v780 gave another hash than the 7 Dec one; with the clock moved
        // -3 / -1 / 0 days it differs each time), so its text is not pinned here; its ids and their order are (D1, D3), and its Daily text still is
        const dayDependent = lang === 'yue' && mode === 'revision'
        if (!dayDependent && tdig(first[lang + mode].text) !== R.noneText) bad.push(lang + ' ' + mode + ' (hold on, nothing unreviewed)')
        const unr = await plan(lang, { mode, hold: false, cap: 3, tracks: [track(lang, R.none, { mode })], slots })
        if (!dayDependent && tdig(unr.text) !== R.unratedText) bad.push(lang + ' ' + mode + ' (hold off, one unreviewed track)')
      }
      const tn3 = await thaiTopicPlan({ hold: false, cap: 3, tracks: [track('th', REF.plans.th.topic.none, {})] }), tn4 = await thaiTopicPlan({})
      if (tdig(tn3.text) !== REF.plans.th.topic.unratedText) bad.push('th topic (hold off, one unreviewed track)')
      if (tdig(tn4.text) !== REF.plans.th.topic.noneText) bad.push('th topic (hold on, nothing unreviewed)')
      T('D6', 'what the plan screens SHOW — the Thai, Japanese, Mandarin and Cantonese generator screens for the Daily, the Revision and the Thai Topic — is the text of the unchanged v780 build (hold on and nothing unreviewed; hold off and one unreviewed track)', bad.length === 0, bad)
    }
    T('D4', 'the defaults: the hold is ON, the allowance is 5 (the v780 values are only reachable through the two settings)', has(c0, 'unreviewedHoldOn') && c0.unreviewedHoldOn() === true && has(c0, 'dailyTrackCap') && c0.dailyTrackCap() === 5)
    T('D5', 'the v780 strings: the cap-3 message and the three gate codes are what the reference recorded', REF.cap.message === 'You already have 3 tracks for today. Come back tomorrow! \u{1F389}' && REF.gate.with3 === 'DAILY_CAP' && REF.gate.with2 === null)
  }
  console.log('\n' + (fails ? n - fails + '/' + n + ' passed · ' + fails + ' FAILED' : n + '/' + n + ' passed'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('CRASH', e); process.exit(2) })
