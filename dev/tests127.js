// THE JAPANESE WORD TILE SHOWS BOTH MEANINGS (owner's request, after v783: the Thai tile of ถูก reads "cheap / correct"; the owner then asked for the same in Japanese).
// Cause (read in the source): a Japanese tile (the small English text under the romaji on the "Repeat aloud" screen, pair.segments[].english) is made from the dictionary gloss by keeping only its FIRST
// part: the Japanese test generator's word cutter (gen2JaSegments) cuts at / ; ,  and the gap-fill module path (jaModuleExchange, through the gloss map in moduleExchange) cuts at ; , / (  — so 高い "expensive / high"
// shows "expensive", まだ "still / not yet" shows "still", and 熱い "hot (object/food)" shows "hot (object" (half a bracket) in the first of the two. A reviewed table (JA_TILE_GLOSS, bank id -> short tile text, both
// meanings) now overrides the first-part rule; one function (jaTileGloss) is the only place a dictionary gloss becomes a cut tile. Behind one switch (jaTileGlossSetEnabled, on): off = the v783 tiles exactly.
//   A  THE REQUEST   高い reads "expensive / high", まだ "still / not yet"; every word of the table shows its table text through the real writer; every other tile of those sentences is what v783 showed
//   B  BRACKETS      no tile is cut inside a bracket (the v783 reference lists the ones that were: 熱い "hot (object" ...); plain glosses are cut exactly as before
//   C  THE TABLE     every id is one real word, once; tile at most 24 characters, at most two meanings joined with " / ", brackets balanced, the taught meaning first; every entry changes the v783 tile
//   D  EVERY PATH    the test generator's cutter and the module path's gloss map use the one function; the paths that copy a whole gloss (repair, QC, fallback, module slot) are untouched
//   E  NON-TABLE     every word that is not in the table has exactly the v783 tile (both rules), except the bracket-cut ones; the bank itself is untouched (its hash equals v783)
//   F  SAVED TRACKS  a saved tile that is exactly what the old rule made for a word identified for certain is shown with the new text; any other text is left alone; nothing stored is changed; the Player shows it
//   G  SWITCH OFF    jaTileGlossSetEnabled(false) is exactly the v783 build (fixtures/ja-tile-gloss-v783-reference.json, recorded from the unchanged v783 build)
// Real application code; no model, no network, no clock.
//   node tests127.js            TT_PROBE=1 prints the v783 reference (run it on the unchanged v783 build)
'use strict'
const fs = require('fs'), crypto = require('crypto'), zlib = require('zlib')
const { load } = require('./harness')
const React = require('react'), TR = require('react-test-renderer')
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync(process.env.TT_SRC || 'tt.jsx', 'utf8')
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16)
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : '')) }
const flush = async (k = 40) => { for (let i = 0; i < k; i++) await new Promise(r => setImmediate(r)) }
const textOfInst = x => typeof x === 'string' ? x : (x && x.children ? x.children.map(textOfInst).join('') : '')
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
async function guard(id, fn) { try { await fn() } catch (e) { T(id + '!', 'block ' + id + ' threw: ' + String(e && e.message).slice(0, 160), false, e && e.stack) } }
const quiet = c => { c.console.info = () => {}; c.console.warn = () => {}; c.console.error = () => {}; return c }
const balanced = s => (String(s).match(/\(/g) || []).length === (String(s).match(/\)/g) || []).length
const FIXTURE = __dirname + '/fixtures/ja-tile-gloss-v783-reference.json'

// the v783 rules, written out (the reference proves they are what the real v783 code does): the test generator's cutter and the module path's gloss map
const RULE_WRITER = g => String(g || '').split(/[\/;,]/)[0].trim()
const RULE_MODULE = g => String(g || '').split(/[;,\/(]/)[0].trim()
// sentences with their readings: the owner's words (高い, まだ), a bracket word (熱い), forms of a word (高くない), and words that are not in the table
const SENTENCES = [['この本は高いですね。', 'このほんはたかいですね。'], ['まだ食べていません。', 'まだたべていません。'], ['熱いお茶を飲む。', 'あついおちゃをのむ。'], ['冷たい水を飲む。', 'つめたいみずをのむ。'],
  ['高くないよ。', 'たかくないよ。'], ['もう帰ります。', 'もうかえります。'], ['早く行こう。', 'はやくいこう。'], ['彼女は来ない。', 'かのじょはこない。'], ['すみません、まだですか。', 'すみません、まだですか。'],
  ['ご飯を食べる。', 'ごはんをたべる。'], ['今日は大丈夫です。', 'きょうはだいじょうぶです。'], ['この店は安いですか。', 'このみせはやすいですか。']]
const learnedOf = V => V.map(w => ({ ...w, status: 'learning', lastSeen: 'x', introducedAt: 'x', repCount: 3, okStreak: 1, dueDate: 'x' }))
const firstReading = w => String(w.reading).split(/\s*[\/／|]\s*/)[0]

async function ctxOf() {
  const c = quiet(load(FILE, { React, realBelt: true }))
  c.__V = c.initJapaneseVocab().filter(w => !w.topicOnly); c.__L = learnedOf(c.__V)      // v818: the Karate / Dojo Kun topic-only words are new and outside the v783 reference
  c.__ctx = c.gen2Context({ lang: 'ja', vocab: c.__L, apiKey: 'x' })
  c.__inv = c.gen2Inventory(c.__ctx, [c.__L[0]])
  return c
}
// the real writer on one word: the tile it makes for that word alone (null when the word cannot be cut as one piece)
const writerTile = (c, w) => { let sg = null; try { sg = c.gen2JaSegments(w.japanese, firstReading(w), c.__inv) } catch (e) { sg = null } return sg && sg.segments.length === 1 && sg.segments[0].surface === w.japanese && (!sg.segments[0].lemma || sg.segments[0].lemma === w.japanese) ? sg.segments[0].english : null }
const writerSeg = (c, s) => { const sg = c.gen2JaSegments(s[0], s[1], c.__inv); return sg ? sg.segments.map(x => [x.surface, x.english, x.lemma || '']) : null }
// the real gap-fill module path for a fixed set of targets (seeded): the English of every word-by-word piece that is not the target itself (the target keeps its whole gloss)
async function modulePath(c, o) {
  const data = JSON.parse(zlib.gunzipSync(Buffer.from(c.ev('JA_MODULES_GZ'), 'base64')).toString('utf8'))
  c.ev('jaModulesUseData')(data)
  const grammar = {}; c.ev('JA_BUILDING_BLOCKS').forEach(b => c.ev('jaGrammarIntroduce')(grammar, 'buildingBlock', b.id, 'x'))
  c.jaGrammarLoad = async () => grammar; c.jaGrammarSave = async () => {}
  const seeded = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } })()
  const JM = c.ev('JA_MODULES'); JM.rand = seeded
  c.ev('jaModulesBeginRun')(c.__L, 'casual', null)
  const tagOf = c.ev('jaModuleTagOf')
  const tiles = {}, targets = []
  for (const w of c.__L.filter(w => w.entryType !== 'phrase' && tagOf(w)).sort((a, b) => a.unlockOrder - b.unlockOrder)) {
    if (w.unlockOrder < 150) continue
    if (targets.length >= 60) break
    const t = { ...w, selectionRole: 'review' }
    targets.push(w.id)
    const inv = c.japaneseLearnerInventory(c.__L, [t]), rules = c.scarcityRules(inv)
    const ad = c.japaneseTargetGroupAdapter({ vocab: c.__L, registerId: 'casual', inv, rules, seenMap: new Map(), trackUsed: [], apiKey: 'x', model: 'm', onLog: null, opts: {} })
    const ex = ad.moduleExchange({ target: t })
    if (!ex) continue
    ex.lines.forEach(l => l.segments.forEach(s => { if (s.type === 'content' && s.lemma !== w.japanese && tiles[s.lemma] === undefined) tiles[s.lemma] = s.english }))
  }
  return { tiles, targets }
}

;(async () => {
  const c = await ctxOf()
  const RAW = c.ev('RAW_JAPANESE_VOCAB').filter(w => !w.topicOnly)      // v818: the topic-only words added for Karate / Dojo Kun are not in the v783 reference

  // ── the v783 reference: recorded from the unchanged build with TT_PROBE=1 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  if (process.env.TT_PROBE) {
    const out = { about: 'Word-tile reference from the unchanged v783 build (no table, no switch). rule[id] = [the test generator cutter\'s text, the module path gloss map\'s text] by the two v783 expressions, for every bank word; writer = ids of the words the REAL gen2JaSegments cuts ' +
      'as one piece (writerDiff = those whose real tile differs from the writer rule: none); sentences = the real writer on the test sentences [surface, english, lemma]; moduleTiles = the English of the pieces of the real module path (seeded, 60 targets) that are not the target; ' +
      'repair / canon = the paths that copy a whole gloss (jaRepairPairStructure, jaCanonicalGloss), which must not change; rawHash = sha of [id, japanese, english] of every bank row.', build: 'v783' }
    out.rule = {}; RAW.forEach(w => { out.rule[w.id] = [RULE_WRITER(w.english), RULE_MODULE(w.english)] })
    out.writer = []; out.writerMissing = []; out.writerDiff = []
    c.__L.forEach(w => { const t = writerTile(c, w); if (t === null) out.writerMissing.push(w.id); else { out.writer.push(w.id); if (t !== out.rule[w.id][0]) out.writerDiff.push(w.id) } })
    out.sentences = {}; SENTENCES.forEach(s => { out.sentences[s[0]] = writerSeg(c, s) })
    out.unbalanced = RAW.filter(w => !balanced(RULE_WRITER(w.english))).map(w => w.id)
    { const mp = await modulePath(c); out.moduleTiles = mp.tiles; out.moduleTargets = mp.targets }
    out.moduleEmpty = Object.keys(out.moduleTiles).filter(k => out.moduleTiles[k] === '')
    const jinv = c.japaneseLearnerInventory(c.__L, [c.__L[0]])
    out.repair = ['この本は高いですね。', '熱いお茶を飲む。'].map((t, i) => c.jaRepairPairStructure({ japanese: t, reading: SENTENCES[i === 0 ? 0 : 2][1], english: 'x', prompt: 'y' }, jinv).segments.map(s => [s.surface, s.english]))
    out.canonHash = sha(JSON.stringify(RAW.map(w => { const g = c.jaCanonicalGloss(w.japanese, jinv); return g ? [w.id, g.english] : [w.id, null] })))
    out.rawHash = sha(JSON.stringify(RAW.map(w => [w.id, w.japanese, w.english])))
    console.log(JSON.stringify(out)); return
  }
  const REF = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'))
  const has = f => typeof c[f] === 'function'
  const TABLE = has('jaTileGloss') ? c.ev('JA_TILE_GLOSS') : {}
  const tableIds = Object.keys(TABLE).map(Number)
  const inTable = id => TABLE[id] !== undefined
  const setOn = on => { if (has('jaTileGlossSetEnabled')) c.jaTileGlossSetEnabled(on) }
  setOn(true)
  const byId = new Map(RAW.map(w => [w.id, w])), bySurface = new Map(RAW.map(w => [w.japanese, w]))
  const g = (x, id, how) => c.jaTileGloss(x, id, how)
  // v783: the words whose writer tile had half a bracket, and what the new rule makes of them (the gloss up to its first separator outside every bracket, with the bracketed words taken out)
  const BRACKET_FIX = { 159: 'hot', 160: 'cold', 615: 'doctor', 889: 'catch', 972: 'open', 1329: 'center', 1890: 'miss', 1928: 'center', 2004: 'member', 2097: 'good', 2619: 'market', 2756: 'date', 2811: 'appearance', 2890: 'last year', 2928: 'construction' }

  // ═ A — THE REQUEST ═
  await guard('A', async () => {
    T('A0', 'the switch and the one function exist; the switch is on by default', has('jaTileGlossSetEnabled') && has('jaTileGlossOn') && has('jaTileGloss') && has('jaTileDisplay') && c.jaTileGlossOn() === true)
    const sent = Object.fromEntries(SENTENCES.map(s => [s[0], writerSeg(c, s)]))
    const tileOf = (s, surf) => (sent[s].find(x => x[0] === surf) || [])[1]
    T('A1', '高い reads "expensive / high" in a real sentence (v783 read "expensive")', tileOf('この本は高いですね。', '高い') === 'expensive / high' && REF.sentences['この本は高いですね。'].find(x => x[0] === '高い')[1] === 'expensive', sent['この本は高いですね。'])
    T('A2', 'まだ reads "still / not yet" (v783 read "still"), in both sentences that have it', tileOf('まだ食べていません。', 'まだ') === 'still / not yet' && tileOf('すみません、まだですか。', 'まだ') === 'still / not yet' && REF.sentences['まだ食べていません。'].find(x => x[0] === 'まだ')[1] === 'still', sent['まだ食べていません。'])
    T('A3', 'a form of the word carries it too: 高くない (the word 高い) reads "expensive / high"', tileOf('高くないよ。', '高くない') === 'expensive / high' && sent['高くないよ。'].find(x => x[0] === '高くない')[2] === '高い' && REF.sentences['高くないよ。'].find(x => x[0] === '高くない')[1] === 'expensive', sent['高くないよ。'])
    // every tile of those sentences that differs from v783 is the tile of a table word (and then it is the table text); every other tile is what v783 showed
    let badDiff = [], changed = 0
    SENTENCES.forEach(s => { const now = sent[s[0]], was = REF.sentences[s[0]]
      if (!now || !was || now.length !== was.length) { badDiff.push([s[0], 'shape']); return }
      now.forEach((x, i) => { const lemma = x[2] || x[0], w = bySurface.get(lemma), changedHere = x[1] !== was[i][1]
        if (changedHere) { changed++; if (!(w && ((inTable(w.id) && x[1] === TABLE[w.id]) || (!inTable(w.id) && BRACKET_FIX[w.id] !== undefined && x[1] === BRACKET_FIX[w.id])))) badDiff.push([s[0], x, was[i]]) }
        else if (w && inTable(w.id) && was[i][1] === RULE_WRITER(w.english) && x[1] !== TABLE[w.id]) badDiff.push([s[0], x, 'table word not changed']) }) })
    T('A4', 'in all ' + SENTENCES.length + ' sentences the only tiles that change from v783 are the tiles of table words (they read the table text) and of the bracket-cut words 熱い, 冷たい (they read their fixed text)', badDiff.length === 0 && changed >= 8, { changed, badDiff: badDiff.slice(0, 4) })
    // every table word, one by one, through the real writer
    const wrong = []; let seen = 0
    tableIds.forEach(id => { const w = byId.get(id), l = c.__L.find(x => x.id === id), t = writerTile(c, l); if (t === null) return; seen++; if (t !== TABLE[id]) wrong.push([id, w.japanese, t, TABLE[id]]) })
    T('A5', 'EVERY word of the table, cut by the real writer (the word on its own), shows its table text (the words the writer cannot cut as one piece are listed in the reference)', tableIds.length > 100 && seen >= tableIds.length - 6 && wrong.length === 0, { seen, of: tableIds.length, wrong: wrong.slice(0, 5) })
    T('A6', 'the vocabulary itself is untouched (the bank, the word list, the learner list): the hash of every [id, Japanese, English] equals v783', sha(JSON.stringify(RAW.map(w => [w.id, w.japanese, w.english]))) === REF.rawHash && byId.get(64).english === 'expensive / high' && byId.get(32).english === 'still / not yet')
  })

  // ═ B — BRACKETS ═
  await guard('B', async () => {
    T('B1', 'v783 did show half a bracket on some tiles (the reference lists them: 熱い "hot (object", 冷たい, 医者 …); the list is exactly the fifteen words below', same(REF.unbalanced.slice().sort((a, b) => a - b), Object.keys(BRACKET_FIX).map(Number).sort((a, b) => a - b)), REF.unbalanced)
    const badWriter = RAW.filter(w => !balanced(g(w.english, w.id, 'first'))).map(w => w.id), badModule = RAW.filter(w => !balanced(g(w.english, w.id, 'module'))).map(w => w.id)
    T('B2', 'no tile of the new build is cut inside a bracket, for ANY of the ' + RAW.length + ' words, in either rule (the writer\'s and the module path\'s)', RAW.length > 3000 && badWriter.length === 0 && badModule.length === 0, { badWriter: badWriter.slice(0, 5), badModule: badModule.slice(0, 5) })
    const realBad = []; let real = 0
    c.__L.forEach(w => { const t = writerTile(c, w); if (t === null) return; real++; if (!balanced(t)) realBad.push([w.id, w.japanese, t]) })
    T('B3', 'the same through the real writer: none of the ' + real + ' words it cuts as one piece has half a bracket', real > 2900 && realBad.length === 0, realBad.slice(0, 5))
    const sent = Object.fromEntries(SENTENCES.map(s => [s[0], writerSeg(c, s)]))
    T('B4', '熱い (hot (object/food)) reads "hot" and 冷たい "cold" in a real sentence; v783 read "hot (object"', (sent['熱いお茶を飲む。'].find(x => x[0] === '熱い') || [])[1] === 'hot' && (sent['冷たい水を飲む。'].find(x => x[0] === '冷たい') || [])[1] === 'cold' &&
      REF.sentences['熱いお茶を飲む。'].find(x => x[0] === '熱い')[1] === 'hot (object', sent['熱いお茶を飲む。'])
    T('B5', 'the fifteen words whose v783 writer tile had half a bracket read exactly the text listed here (the gloss up to its first separator outside every bracket, bracketed words taken out)', Object.keys(BRACKET_FIX).every(id => g(byId.get(+id).english, +id, 'first') === BRACKET_FIX[id]),
      Object.keys(BRACKET_FIX).map(id => [id, g(byId.get(+id).english, +id, 'first'), BRACKET_FIX[id]]).filter(x => x[1] !== x[2]))
    T('B6', 'plain glosses are cut exactly as before: the writer at / ; and , — the module path also at (', g('okay / all right', null, 'first') === 'okay' && g('hold, carry', null, 'first') === 'hold' && g('a; b', null, 'first') === 'a' && g('put on (shoes), wear (pants, skirt)', null, 'first') === 'put on (shoes)' &&
      g('put on (shoes), wear (pants, skirt)', null, 'module') === 'put on' && g('hot (object/food)', null, 'module') === 'hot' && g('(individual) character, letter', null, 'first') === '(individual) character' && g('(individual) character, letter', null, 'module') === '' && g('', null, 'first') === '' && g(null, null, 'module') === '')
  })

  // ═ C — THE TABLE ═
  await guard('C', async () => {
    const block = (SRC.match(/const JA_TILE_GLOSS = Object\.freeze\(\{([\s\S]*?)\n\}\)/) || [])[1] || ''
    const keys = [...block.matchAll(/^\s*(\d+):\s*'/gm)].map(m => +m[1])
    const dupKeys = keys.filter((k, i) => keys.indexOf(k) !== i)
    T('C1', 'the table is written in the source with every id once (a repeated id would silently win) and the object has exactly those ids; it is frozen', keys.length > 100 && dupKeys.length === 0 && same(keys.slice().sort((a, b) => a - b), tableIds.slice().sort((a, b) => a - b)) && Object.isFrozen(TABLE), { listed: keys.length, dup: dupKeys, object: tableIds.length })
    T('C2', 'every id is one real word of the Japanese bank', tableIds.length > 100 && tableIds.every(id => byId.has(id)), tableIds.filter(id => !byId.has(id)))
    const CAP = 24
    T('C3', 'every tile is short enough for the tile row: at most ' + CAP + ' characters', tableIds.length > 100 && tableIds.every(id => TABLE[id].length <= CAP && TABLE[id].length >= 2), tableIds.filter(id => TABLE[id].length > CAP).map(id => id + ':' + TABLE[id]))
    T('C4', 'every tile shows two meanings joined with " / " (never three)', tableIds.length > 100 && tableIds.every(id => TABLE[id].split(' / ').length === 2 && TABLE[id].split(' / ').every(p => p.length > 0)), tableIds.filter(id => TABLE[id].split(' / ').length !== 2))
    T('C5', 'brackets balanced, no leading / trailing space, no double space, no ; and no stray comma, slash or bracket at the end', tableIds.length > 100 && tableIds.every(id => balanced(TABLE[id]) && TABLE[id] === TABLE[id].trim() && !/  /.test(TABLE[id]) && !/;/.test(TABLE[id]) && !/[,;/]$/.test(TABLE[id])), tableIds.filter(id => !balanced(TABLE[id]) || TABLE[id] !== TABLE[id].trim() || /  |;|[,;/]$/.test(TABLE[id])))
    // the taught meaning comes first: the first meaning of the tile is made of words of the entry's own first meaning (the tile text may drop brackets and "to"); two tiles reword it (listed)
    const words = s => String(s).toLowerCase().replace(/\bto\b/g, ' ').split(/[^a-z']+/).filter(Boolean)
    const firstOk = id => { const first = words(TABLE[id].split(' / ')[0]), gloss = new Set(words(byId.get(id).english)); return first.every(w => gloss.has(w)) }
    const REWORDED_FIRST = [782, 1040]   // 無理 "unreasonable, impossible" -> "too much / impossible" (the tile has no room for the 25-character pair); 消える "be extinguished, disappear" -> "go out / disappear"
    const bad = tableIds.filter(id => !REWORDED_FIRST.includes(id) && !firstOk(id))
    T('C6', 'the first meaning on the tile is made of words of the entry\'s own first meaning (so the taught meaning is first); only two shortened wordings are exempt (782, 1040)', tableIds.length > 100 && bad.length === 0 && REWORDED_FIRST.every(id => TABLE[id] !== undefined && !firstOk(id)), bad.map(id => id + ':' + TABLE[id] + ' <- ' + byId.get(id).english))
    // the second meaning: from the entry's own gloss, except the ones listed (a shortened or reworded second part, and the five ordinary dictionary senses the owner is asked to confirm)
    const BEYOND = [245, 794, 834, 2057, 2903]
    const SECOND_OFF = [25, 241, 245, 692, 696, 794, 834, 873, 977, 983, 984, 987, 989, 990, 1026, 1140, 2057, 2072, 2075, 2903]
    const secondOff = tableIds.filter(id => { const second = words(TABLE[id].split(' / ')[1]), gloss = new Set(words(byId.get(id).english)); return !second.every(w => gloss.has(w)) }).sort((a, b) => a - b)
    T('C7', 'the second meaning is made of words of the entry\'s own gloss, except the 5 ordinary senses added beyond it (245 消す erase, 794 なかなか not easily, 834 適当 careless, 2057 背 back, 2903 課 lesson) and 15 shortened or reworded second parts (the day counters 六日 … read "the 6th") — no other entry adds a word',
      same(secondOff, SECOND_OFF) && BEYOND.every(id => SECOND_OFF.includes(id)), { secondOff })
    T('C8', 'every table tile is different from the v783 tile of its word (an entry that changes nothing does not belong in the table)', tableIds.length > 100 && tableIds.every(id => REF.rule[id] !== undefined && REF.rule[id][0] !== TABLE[id] && REF.rule[id][1] !== TABLE[id]), tableIds.filter(id => REF.rule[id] && (REF.rule[id][0] === TABLE[id] || REF.rule[id][1] === TABLE[id])))
    T('C9', 'the owner\'s words are in the table with both meanings: 64 高い "expensive / high", 32 まだ "still / not yet" (and 17 すみません, 70 早い, 31 もう)', TABLE[64] === 'expensive / high' && TABLE[32] === 'still / not yet' && TABLE[17] === 'excuse me / sorry' && TABLE[70] === 'early / fast' && TABLE[31] === 'already / anymore' && byId.get(64).japanese === '高い' && byId.get(32).japanese === 'まだ')
    // the table is only used for the exact gloss it was reviewed against
    T('C10', 'the table text is used only when the word\'s gloss is the bank\'s own gloss: the same id with another gloss keeps the old rule (a word edited by hand never gets a table text meant for another meaning)', g('expensive / high', 64, 'first') === 'expensive / high' && g('pricey, steep', 64, 'first') === 'pricey' && g('pricey, steep', 64, 'module') === 'pricey' && g('expensive / high', null, 'first') === 'expensive' && g('expensive / high', 999999, 'first') === 'expensive')
    T('C11', 'the table block has no hard-coded calendar date', block.length > 2000 && !/\b(19|20)\d\d[-\/.]\d{1,2}[-\/.]\d{1,2}\b|\b\d{1,2}(st|nd|rd|th)? (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(block) && !/Date\.now|new Date/.test(block))
  })

  // ═ D — EVERY PATH ═
  await guard('D', async () => {
    const wBody = (() => { const i = SRC.indexOf('function gen2JaSegments('); return SRC.slice(i, SRC.indexOf('\nasync function gen2JaPronounce', i)) })()
    const mBody = (() => { const i = SRC.indexOf('moduleExchange({ target }) {'); return SRC.slice(i, i + 900) })()
    T('D1', 'the test generator\'s cutter (gen2JaSegments) makes the tile through jaTileGloss and has no cut of its own left', /jaTileGloss\(/.test(wBody) && !/split\(\/\[\\\/;,\]\/\)/.test(wBody), wBody.slice(wBody.indexOf('english:'), wBody.indexOf('english:') + 200))
    T('D2', 'the module path\'s gloss map (moduleExchange) makes the tile through jaTileGloss and has no cut of its own left', /jaTileGloss\(/.test(mBody) && !/split\(\/\[;,\\\/\(\]\/\)/.test(mBody), mBody.slice(0, 300))
    const now = await modulePath(c)
    const tileIds = Object.keys(now.tiles), wrong = []
    tileIds.forEach(l => { const w = bySurface.get(l); if (!w) { wrong.push([l, 'not a bank word']); return }
      const want = inTable(w.id) ? TABLE[w.id] : (REF.moduleTiles[l] !== undefined ? REF.moduleTiles[l] : null)
      if (now.tiles[l] !== want) wrong.push([l, now.tiles[l], want]) })
    T('D3', 'the real module path (60 seeded targets, ' + tileIds.length + ' distinct words on the lines): a table word shows its table text, every other word the v783 text, the same words are on the lines as in v783', tileIds.length > 100 && wrong.length === 0 && same(Object.keys(now.tiles).sort(), Object.keys(REF.moduleTiles).sort()) && same(now.targets, REF.moduleTargets), { n: tileIds.length, wrong: wrong.slice(0, 5) })
    T('D4', 'at least ten distinct table words appear on those module lines (so D3 really tests the table)', tileIds.filter(l => bySurface.get(l) && inTable(bySurface.get(l).id)).length >= 10, tileIds.filter(l => bySurface.get(l) && inTable(bySurface.get(l).id)).length)
    const jinv = c.japaneseLearnerInventory(c.__L, [c.__L[0]])
    const rep = ['この本は高いですね。', '熱いお茶を飲む。'].map((t, i) => c.jaRepairPairStructure({ japanese: t, reading: SENTENCES[i === 0 ? 0 : 2][1], english: 'x', prompt: 'y' }, jinv).segments.map(s => [s.surface, s.english]))
    T('D5', 'the paths that copy the WHOLE gloss are untouched: the structural repair (jaRepairPairStructure) still gives 高い "expensive / high" and 熱い "hot (object/food)"; the canonical gloss of every bank word (jaCanonicalGloss, used by the QC) equals v783', same(rep, REF.repair) &&
      sha(JSON.stringify(RAW.map(w => { const gl = c.jaCanonicalGloss(w.japanese, jinv); return gl ? [w.id, gl.english] : [w.id, null] }))) === REF.canonHash, rep)
    T('D6', 'the model prompts keep their own short gloss lists (not tiles): the three "gloss = w => … split" helpers for prompts are still in the source', (SRC.match(/const gloss = w => String\(w\.english \|\| ''\)\.split\(\/\[;,\/\(\]\/\)\[0\]\.trim\(\)/g) || []).length >= 3)
  })

  // ═ E — EVERY WORD THAT IS NOT IN THE TABLE ═
  await guard('E', async () => {
    const non = RAW.filter(w => !inTable(w.id))
    const badW = non.filter(w => { const want = BRACKET_FIX[w.id] !== undefined ? BRACKET_FIX[w.id] : REF.rule[w.id][0]; return g(w.english, w.id, 'first') !== want }).map(w => w.id)
    const badM = non.filter(w => g(w.english, w.id, 'module') !== REF.rule[w.id][1]).map(w => w.id)
    T('E1', 'all ' + non.length + ' words that are not in the table: the writer\'s tile is the v783 tile (except the fifteen bracket-cut ones, which read their fixed text), the module path\'s tile is the v783 tile', non.length > 2900 && badW.length === 0 && badM.length === 0, { badW: badW.slice(0, 5), badM: badM.slice(0, 5) })
    const badReal = []; let real = 0
    c.__L.forEach(w => { if (inTable(w.id)) return; const t = writerTile(c, w); if (t === null) return; real++; const want = BRACKET_FIX[w.id] !== undefined ? BRACKET_FIX[w.id] : REF.rule[w.id][0]; if (t !== want) badReal.push([w.id, w.japanese, t, want]) })
    T('E2', 'the same through the real writer: the ' + real + ' non-table words it cuts as one piece show the v783 tile, except the bracket-cut ones (the real v783 writer and the writer rule agreed on all of them)', real > 2800 && badReal.length === 0 && REF.writerDiff.length === 0 && REF.writer.length >= 2900, { badReal: badReal.slice(0, 5), writerDiff: REF.writerDiff })
    T('E3', 'a word that was empty in the module path in v783 (its gloss starts with a bracket: 字, 奥さん, 当たる, 匂い) is still empty there — not changed by this work', REF.moduleEmpty !== undefined && non.filter(w => RULE_MODULE(w.english) === '').every(w => g(w.english, w.id, 'module') === '') && non.filter(w => RULE_MODULE(w.english) === '').length >= 3, non.filter(w => RULE_MODULE(w.english) === '').map(w => w.japanese))
    T('E4', 'the one-part glosses (no separator) are the gloss itself, in both rules, for every word', RAW.filter(w => !/[\/;,]/.test(w.english) && !/\(/.test(w.english)).every(w => g(w.english, w.id, 'first') === w.english.trim() && g(w.english, w.id, 'module') === w.english.trim()))
  })

  // ═ F — SAVED TRACKS ═
  await guard('F', async () => {
    const show = seg => c.jaTileDisplay(seg)
    const S = (surface, english, extra) => ({ surface, reading: '', romaji: surface, english, type: 'content', ...(extra || {}) })
    const frozen = [S('高い', 'expensive'), S('高くない', 'expensive', { lemma: '高い' }), S('高い', 'costly'), S('高い', 'Expensive'), S('高い', 'high'), S('高い', ''), S('まだ', 'still'), S('熱い', 'hot (object'), S('熱い', 'hot'), S('猫', 'cat'), S('知らない言葉', 'expensive'), S('を', ''), S('高い', 'expensive / high')].map(x => Object.freeze(x))
    const before = JSON.stringify(frozen)
    const out = frozen.map(show)
    T('F1', 'a saved tile that is exactly what the old rule made ("expensive" for 高い, "still" for まだ, "hot (object" for 熱い) is shown with the new text', out[0] === 'expensive / high' && out[6] === 'still / not yet' && out[7] === 'hot', out)
    T('F2', 'a form of the word (surface 高くない, lemma 高い) with the old text is shown with the new text too', out[1] === 'expensive / high', out[1])
    T('F3', 'any other text is left alone: "costly", "Expensive", "high", an empty tile, "hot" (already right), a word with no tile, an unknown word, and a tile that is already "expensive / high"', out[2] === 'costly' && out[3] === 'Expensive' && out[4] === 'high' && out[5] === '' && out[8] === 'hot' && out[9] === 'cat' && out[10] === 'expensive' && out[11] === '' && out[12] === 'expensive / high', out)
    T('F4', 'nothing stored is changed: frozen segments go in, their JSON is the same after, and a segment with nothing to change gives back its own text', JSON.stringify(frozen) === before && show(frozen[9]) === 'cat')
    T('F5', 'a word that cannot be identified for certain is never touched: no surface and no lemma, a lemma that is not a bank word, a segment with no text field at all', show({ english: 'expensive' }) === 'expensive' && show({ surface: '高い', lemma: '無い無い', english: 'expensive', type: 'content' }) === 'expensive / high' && show({ surface: '無い無い', lemma: '無い無い', english: 'expensive' }) === 'expensive' && show({ surface: '高い' }) === '' && show(null) === '' && show(undefined) === '')
    // every table word, with the text the old writer made for it, comes out as the table text; with the text the old module path made, too
    const wrong = []
    tableIds.forEach(id => { const w = byId.get(id); const a = RULE_WRITER(w.english), b = RULE_MODULE(w.english)
      if (show(S(w.japanese, a)) !== TABLE[id] || (b && show(S(w.japanese, b)) !== TABLE[id])) wrong.push([id, w.japanese, a, b, show(S(w.japanese, a)), show(S(w.japanese, b))]) })
    T('F6', 'every word of the table: the text the v783 writer made AND the text the v783 module path made are shown with the table text', tableIds.length > 100 && wrong.length === 0, wrong.slice(0, 4))
    const others = RAW.filter(w => !inTable(w.id) && BRACKET_FIX[w.id] === undefined && !(w.reading && 0))
    const touched = others.filter(w => { const a = RULE_WRITER(w.english), b = RULE_MODULE(w.english); return (a && show(S(w.japanese, a)) !== a) || (b && show(S(w.japanese, b)) !== b) })
    T('F7', 'every other word (not in the table, not bracket-cut): the old text is shown as it is — nothing else moves', others.length > 2900 && touched.length === 0, touched.slice(0, 5).map(w => w.id))
    // the Player
    const playerTiles = async (segments, o) => {
      const cc = quiet(load(FILE, { React, realBelt: true })); cc.window.scrollTo = () => {}
      if (o && o.off) cc.jaTileGlossSetEnabled(false)
      cc.setTimeout = (f, ms) => { if (ms === 2500) return 0; Promise.resolve().then(f); return 0 }
      cc.setInterval = f => { let k = 0; const run = () => { f(); if (++k < 3) Promise.resolve().then(run) }; Promise.resolve().then(run); return 1 }
      cc.requestAnimationFrame = () => 0; cc.cancelAnimationFrame = () => {}
      const track = { id: 't1', title: 'x', pairs: [{ prompt: 'Say it', thai: 'この本は高いですね。', japanese: 'この本は高いですね。', reading: 'このほんはたかいですね。', romaji: 'kono hon wa takai desu ne.', phonetic: 'kono hon wa takai desu ne.', english: 'This book is expensive.', segments }] }
      let r; await TR.act(async () => { r = TR.create(React.createElement(cc.Player, { track, targetLang: 'ja', onComplete() {}, onBack() {}, onBookmark() {} })); await flush() })
      const shown = JSON.stringify(r.toJSON()).includes('Repeat aloud')
      return { shown, tiles: r.root.findAll(x => typeof x.type === 'string' && x.type === 'span' && x.props.style && x.props.style.fontSize === 13 && x.props.style.whiteSpace === 'nowrap').map(textOfInst) }
    }
    const savedSegs = REF.sentences['この本は高いですね。'].map(x => S(x[0], x[1], x[2] ? { lemma: x[2] } : {}))
    const savedJson = JSON.stringify(savedSegs)
    const pOn = await playerTiles(savedSegs), pOff = await playerTiles(savedSegs, { off: true })
    const wantOn = REF.sentences['この本は高いですね。'].map(x => { const w = bySurface.get(x[2] || x[0]); return w && inTable(w.id) && x[1] === RULE_WRITER(w.english) ? TABLE[w.id] : x[1] })
    T('F8', 'the Player (Japanese, "Repeat aloud") shows the saved "expensive" as "expensive / high" and the other tiles as saved; the saved segments are not changed', pOn.shown && same(pOn.tiles, wantOn) && wantOn.includes('expensive / high') && JSON.stringify(savedSegs) === savedJson, { pOn, wantOn })
    T('F9', 'with the switch off the Player shows what was saved (v783)', pOff.shown && same(pOff.tiles, REF.sentences['この本は高いですね。'].map(x => x[1])), pOff)
    const pHot = await playerTiles([S('熱い', 'hot (object'), S('お茶', 'tea', { lemma: 'お茶' })])
    T('F10', 'a saved 熱い with "hot (object" shows "hot" in the Player', pHot.shown && same(pHot.tiles, ['hot', 'tea']), pHot)
  })

  // ═ G — SWITCH OFF ═
  await guard('G', async () => {
    setOn(false)
    T('G0', 'the switch reads off', has('jaTileGlossOn') && c.jaTileGlossOn() === false)
    const badW = RAW.filter(w => g(w.english, w.id, 'first') !== REF.rule[w.id][0]).map(w => w.id), badM = RAW.filter(w => g(w.english, w.id, 'module') !== REF.rule[w.id][1]).map(w => w.id)
    T('G1', 'off: the one function is the v783 rule for ALL ' + RAW.length + ' words in both rules (a table id changes nothing; 熱い is cut at the bracket as v783 cut it)', badW.length === 0 && badM.length === 0 && g('hot (object/food)', 159, 'first') === 'hot (object', { badW: badW.slice(0, 5), badM: badM.slice(0, 5) })
    const now = SENTENCES.map(s => writerSeg(c, s)), wasS = SENTENCES.map(s => REF.sentences[s[0]])
    T('G2', 'off: the real writer gives exactly the v783 tiles in all ' + SENTENCES.length + ' sentences (高い "expensive", まだ "still", 熱い "hot (object")', same(now, wasS), now.map((x, i) => same(x, wasS[i]) ? null : x).filter(Boolean).slice(0, 2))
    const badReal = []; let real = 0
    c.__L.forEach(w => { const t = writerTile(c, w); if (t === null) return; real++; if (t !== REF.rule[w.id][0]) badReal.push([w.id, t, REF.rule[w.id][0]]) })
    T('G3', 'off: every one of the ' + real + ' words the real writer cuts as one piece shows its v783 tile', real > 2900 && badReal.length === 0, badReal.slice(0, 5))
    const mod = await modulePath(c)
    T('G4', 'off: the real module path gives exactly the v783 tiles', same(mod.tiles, REF.moduleTiles), Object.keys(mod.tiles).filter(k => mod.tiles[k] !== REF.moduleTiles[k]).slice(0, 5))
    T('G5', 'off: a saved tile is returned as it is', c.jaTileDisplay({ surface: '高い', english: 'expensive' }) === 'expensive' && c.jaTileDisplay({ surface: '熱い', english: 'hot (object' }) === 'hot (object')
    setOn(true)
    T('G6', 'on again: the table text is back', c.jaTileGlossOn() === true && g('expensive / high', 64, 'first') === 'expensive / high' && c.jaTileDisplay({ surface: '高い', english: 'expensive' }) === 'expensive / high')
  })

  console.log('\n' + (fails ? n - fails + '/' + n + ' passed · ' + fails + ' FAILED' : n + '/' + n + ' passed'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('CRASH', e); process.exit(2) })
