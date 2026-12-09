// 8 Dec — THE WORD TILE SHOWS BOTH MEANINGS (v782). The owner, from a screenshot of the Thai player (ผมกลัวจะลงไม่ถูกสถานีครับ, "I'm afraid I'll get off at the wrong station"):
// the little word-by-word tiles under the romanisation read  phǒm=I  glua=afraid  jà=will  long=down  mâi=no  thùuk=CHEAP  sà-thǎa-nii=station  khráp=polite particle.
// "in these situations can you put thuuk cheap/correct? can you check all vocab for these instances and correct them too."
// Cause (read in the source): a tile is made from the word's vocabulary gloss by keeping only its FIRST part (cut at ; or / in the Thai writer, at , or / in the gloss lookup), and a cut inside a bracket
// leaves half a bracket ("to be (identity"). A reviewed table (THAI_TILE_GLOSS, id -> short tile text, both meanings) now overrides the first-part rule; one function (thaiTileGloss) is the only place a
// vocabulary gloss becomes a tile gloss. Behind one switch (thaiTileGlossSetEnabled, on): off = the v781 tiles exactly.
//   A  THE REQUEST   the owner's sentence: thùuk reads "cheap / correct"; every other tile is what v781 showed
//   B  BRACKETS      a gloss is never cut inside a bracket (no tile has half a bracket); the v781 tiles that had half a bracket are the only non-table tiles that change
//   C  THE TABLE     every id exists and is one word (not a duplicate row, not listed twice), tile short, at most two meanings, brackets balanced, the taught meaning first, and different from the v781 tile
//   D  EVERY PATH    the Thai writer (thaiDeterministicWords), the gloss lookup (enrichGloss / enrichWordsWithCompounds), the final stage of every generated track (finaliseThaiTrackPhonetics)
//   E  NON-TABLE     every word that is not in the table has exactly the v781 tile (the vocabulary itself is untouched: RAW_VOCAB hashes equal v781)
//   F  SAVED TRACKS  a saved tile that is exactly what the old rule made for a word that can be identified for certain is shown with the table text; any other text, and any word that cannot be
//                    identified for certain, is left alone; nothing stored is changed; the Player shows it
//   G  SWITCH OFF    thaiTileGlossSetEnabled(false) is exactly the v781 build (fixtures/tile-gloss-v781-reference.json, recorded from the unchanged v781 build)
// Real application code; no model, no network, no date.
//   node tests121.js            TT_PROBE=1 prints the v781 reference (run it on the unchanged v781 build)
'use strict'
const fs = require('fs'), crypto = require('crypto')
const { load } = require('./harness')
const React = require('react'), TR = require('react-test-renderer')
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16)
// 8 Dec — two owner changes made AFTER this suite's v781 reference was recorded: แน่นท้อง (265) is glossed "bloated, stuffed" (was "full (after eating)", which is อิ่ม), and ด้านใน (1134) reads "inside, interior (formal)" (the
// tile is the same: the bracket is dropped). Wherever this suite compares the bank with the v781 reference it puts the v781 text of these two back first, like tests61 does for the other owner glosses.
const OWNER_8DEC = { 265: 'full (after eating)', 1134: 'inside, interior', 6012: 'thing' }   // 6012: the owner's 9 Dec change (สิ่ง is the abstract thing; tests129)
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : '')) }
const flush = async (k = 40) => { for (let i = 0; i < k; i++) await new Promise(r => setImmediate(r)) }
const textOfInst = x => typeof x === 'string' ? x : (x && x.children ? x.children.map(textOfInst).join('') : '')
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
async function guard(id, fn) { try { await fn() } catch (e) { T(id + '!', 'block ' + id + ' threw: ' + String(e && e.message).slice(0, 160), false, e && e.stack) } }
const quiet = c => { c.console.info = () => {}; c.console.warn = () => {}; c.console.error = () => {}; return c }
const balanced = s => (String(s).match(/\(/g) || []).length === (String(s).match(/\)/g) || []).length
const FIXTURE = __dirname + '/fixtures/tile-gloss-v781-reference.json'

// the sentences the references are taken from: the owner's, a second sense of the same word, words that are in the table and words that are not
const SENTENCES = ['ผมกลัวจะลงไม่ถูกสถานีครับ', 'ราคาถูกมากครับ', 'คุณตอบถูกแล้วครับ', 'ผมมีบัตรสมาชิกครับ', 'เย็นๆสักแก้วไหมคะ', 'ผมหิวข้าวครับ', 'ฉันอยากไปตลาดค่ะ', 'วันนี้ผมไม่ว่างครับ',
  'เขาดูหนังที่บ้านครับ', 'ขอบคุณมากครับ', 'สวัสดีครับ', 'ผมชอบกินส้มตำครับ', 'พรุ่งนี้เราจะไปเที่ยวทะเลครับ', 'ผมเป็นครูครับ', 'ผมพูดภาษาไทยเป็นครับ', 'ผมต้องการน้ำครับ', 'ร้านนี้ปิดแล้วครับ',
  'ขอเปิดไฟหน่อยได้ไหมคะ', 'เธอยังไม่มาเลยค่ะ', 'ฉันเรียนหนังสือที่โรงเรียนค่ะ']
// romanised token lists with no gloss (what the greeting and conversation builders pass to the gloss lookup)
const TOKEN_LISTS = [['thùuk'], ['phǒm', 'glua', 'jà', 'long', 'mâi', 'thùuk', 'sà-thǎa-nii', 'khráp'], ['dûai'], ['mài'], ['yang'], ['sà-thǎa-nii'], ['bprà-maan'], ['jàak', 'sǐa'], ['hâawng-náam'], ['bpìt', 'fai']]

async function ctxOf() { const c = quiet(load(FILE, { React, realBelt: true })); c.__vocab = c.initVocab(); c.__lex = c.buildThaiPhoneticLexicon(c.__vocab); return c }
const det = (c, s) => c.thaiDeterministicWords(s, c.__vocab, c.__lex, []).words
const tiles = ws => ws.map(w => ({ p: w.p, e: w.e, ph: w.ph }))

;(async () => {
  const c = await ctxOf()
  const RAW = c.ev('RAW_VOCAB'), ACTIVE = RAW.filter(v => !v.dup)
  const firstByThai = new Map(); ACTIVE.forEach(v => { if (!firstByThai.has(v.t)) firstByThai.set(v.t, v) })
  const np = c.ev('_GLOSS_LOOKUP').np

  // ── the v781 reference: recorded from the unchanged build with TT_PROBE=1 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (process.env.TT_PROBE) {
    const out = { about: 'Word-tile reference from the unchanged v781 build (no table, no switch). detTile: thaiDeterministicWords(word).words[0].e for every vocabulary word that segments to itself; sentences: the same function on the test sentences; ' +
      'lookupHash: sha of the gloss lookup (_GLOSS_LOOKUP.lookup); enrich: enrichWordsWithCompounds on gloss-less romanised tokens; enrichGlossHash: sha of enrichGloss(phonetic) for every word; rawHash: sha of [id, thai, english] of every RAW_VOCAB row.', build: 'v781' }
    out.sentences = {}; SENTENCES.forEach(s => { out.sentences[s] = tiles(det(c, s)) })
    out.detTile = {}; out.detMissing = []
    ACTIVE.forEach(v => { const ws = det(c, v.t); if (ws.length === 1 && ws[0].p === v.t) out.detTile[v.id] = ws[0].e; else out.detMissing.push(v.id) })
    out.lookupHash = sha(JSON.stringify(c.ev('_GLOSS_LOOKUP').lookup)); out.lookupKeys = Object.keys(c.ev('_GLOSS_LOOKUP').lookup).length
    out.enrich = TOKEN_LISTS.map(l => ({ in: l, out: c.enrichWordsWithCompounds(l.map(p => ({ p, e: '' }))).map(w => w.e) }))
    out.enrichGlossHash = sha(JSON.stringify(ACTIVE.map(v => v.ph ? c.enrichGloss(v.ph) : null)))
    out.rawHash = sha(JSON.stringify(RAW.map(v => [v.id, v.t, v.e])))
    out.unbalanced = Object.keys(out.detTile).filter(id => !balanced(out.detTile[id])).map(Number)
    console.log(JSON.stringify(out)); return
  }
  const REF = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'))
  const has = f => typeof c[f] === 'function'
  const TABLE = has('thaiTileGloss') ? c.ev('THAI_TILE_GLOSS') : {}
  const tableIds = Object.keys(TABLE).map(Number)
  const setOn = on => { if (has('thaiTileGlossSetEnabled')) c.thaiTileGlossSetEnabled(on) }
  setOn(true)

  // ═ A — THE REQUEST ═
  await guard('A', async () => {
    T('A0', 'the switch and the one function exist; the switch is on by default', has('thaiTileGlossSetEnabled') && has('thaiTileGlossOn') && has('thaiTileGloss') && has('thaiTileUpgradeWords') && c.thaiTileGlossOn() === true)
    const s = SENTENCES[0], now = tiles(det(c, s)), was = REF.sentences[s]
    T('A1', 'the owner\'s sentence ผมกลัวจะลงไม่ถูกสถานีครับ: thùuk reads "cheap / correct"', now.find(w => w.p === 'ถูก') && now.find(w => w.p === 'ถูก').e === 'cheap / correct', now)
    const diff = now.map((w, i) => (w.p === was[i].p && w.e === was[i].e && w.ph === was[i].ph) ? null : w.p).filter(Boolean)
    T('A2', 'in that sentence the only tiles that change from v781 are ถูก and ลง (the same sentence: "down" now also says "get off") — and v781 had "cheap" there', same(diff.sort(), ['ลง', 'ถูก'].sort()) && was.find(w => w.p === 'ถูก').e === 'cheap', { diff, was })
    const two = tiles(det(c, SENTENCES[1])).find(w => w.p === 'ถูก'), three = tiles(det(c, SENTENCES[2])).find(w => w.p === 'ถูก')
    T('A3', 'the same word reads "cheap / correct" whichever sense the sentence uses (ราคาถูก, ตอบถูก)', two && three && two.e === 'cheap / correct' && three.e === 'cheap / correct', { two, three })
    T('A4', 'the vocabulary entry itself is untouched: id 67 still reads "cheap; correct, right" (the word list and the learner list)', RAW.find(v => v.id === 67).e === 'cheap; correct, right' && sha(JSON.stringify(RAW.map(v => [v.id, v.t, OWNER_8DEC[v.id] !== undefined ? OWNER_8DEC[v.id] : v.e]))) === REF.rawHash)
  })

  // ═ B — BRACKETS ═
  await guard('B', async () => {
    const g = (x, id, how) => c.thaiTileGloss(x, id, how)
    T('B1', 'a gloss is never cut inside a bracket: "to be (identity / role)" has no half bracket in the writer\'s rule or in the lookup\'s rule', balanced(g('to be (identity / role)', null, 'det')) && balanced(g('to be (identity / role)', null, 'lookup')) &&
      g('to be (identity / role)', null, 'det') === 'to be' && g('to be (identity / role)', null, 'lookup') === 'to be (identity / role)', [g('to be (identity / role)', null, 'det'), g('to be (identity / role)', null, 'lookup')])
    T('B2', 'the other half-bracket glosses: please (invitation: come in / go ahead) → "please"; can (I/you)? → "can?"; open (mouth / hands) wide → "open wide"; regardless of, no matter (what / who) → "regardless of, no matter"',
      g('please (invitation: come in / go ahead)', null, 'det') === 'please' && g('can (I/you)?', null, 'det') === 'can?' && g('open (mouth / hands) wide', null, 'det') === 'open wide' && g('regardless of, no matter (what / who)', null, 'det') === 'regardless of, no matter',
      ['please (invitation: come in / go ahead)', 'can (I/you)?', 'open (mouth / hands) wide', 'regardless of, no matter (what / who)'].map(x => g(x, null, 'det')))
    T('B3', 'v781 did show half a bracket on some tiles (the reference lists them); no tile of the new build does, in either rule, for any word of the vocabulary',
      REF.unbalanced.length >= 8 && ACTIVE.every(v => balanced(g(v.e, v.id, 'det')) && balanced(g(v.e, v.id, 'lookup'))), { v781: REF.unbalanced.length, now: ACTIVE.filter(v => !balanced(g(v.e, v.id, 'det')) || !balanced(g(v.e, v.id, 'lookup'))).map(v => v.id) })
    T('B4', 'plain glosses are cut exactly as before: the writer at ; and /, the lookup at , and / (and brackets are taken out by the writer only, as before)',
      g('cheap; correct, right', null, 'det') === 'cheap' && g('cheap; correct, right', null, 'lookup') === 'cheap; correct' && g('I (male)', null, 'det') === 'I' && g('I (male)', null, 'lookup') === 'I (male)' && g('hold, carry', null, 'det') === 'hold, carry' && g('hold, carry', null, 'lookup') === 'hold' &&
      g('he / she / they', null, 'det') === 'he' && g('', null, 'det') === '' && g(null, null, 'lookup') === '')
  })

  // ═ C — THE TABLE ═
  await guard('C', async () => {
    const block = (SRC.match(/const THAI_TILE_GLOSS = Object\.freeze\(\{([\s\S]*?)\n\}\)/) || [])[1] || ''
    const keys = [...block.matchAll(/^\s*(\d+):\s*'/gm)].map(m => +m[1])
    const dupKeys = keys.filter((k, i) => keys.indexOf(k) !== i)
    T('C1', 'the table is written in the source with every id once (a repeated id would silently win) and the object has exactly those ids', keys.length > 100 && dupKeys.length === 0 && same(keys.slice().sort((a, b) => a - b), tableIds.slice().sort((a, b) => a - b)), { listed: keys.length, dup: dupKeys, object: tableIds.length })
    const byId = new Map(ACTIVE.map(v => [v.id, v]))
    T('C2', 'every id is one real word of the vocabulary (not a missing id and not one of the suppressed duplicate rows)', tableIds.length > 100 && tableIds.every(id => byId.has(id)), tableIds.filter(id => !byId.has(id)))
    const CAP = 24
    T('C3', 'every tile is short enough for the tile row (white-space: nowrap in a 380px row): at most ' + CAP + ' characters (the target is 22; ' + tableIds.filter(id => TABLE[id].length > 22).length + ' tile(s) need more to keep both words whole)', tableIds.length > 100 && tableIds.every(id => TABLE[id].length <= CAP && TABLE[id].length >= 2), tableIds.filter(id => TABLE[id].length > CAP).map(id => id + ':' + TABLE[id]))
    // a tile with two meanings joins them with " / "; the few tiles that are one phrase (a rewording of a gloss the v781 rule cut in the wrong place) are listed here and must be exactly these
    // 464 animal/item classifier · 964 yes/no question · 1088 and 1149 (a stray comma at the end of the gloss) · 1486 / 1487 mum's / dad's younger sibling · 6220 refund money · 6271 public hospital · 6340 condo juristic office ·
    // 6341 common-area fee · 7071 read one's fortune · 7173 chronic condition · 7230 T-junction · 7439 save face · 7509 post a status
    const ONE_PHRASE = [1088, 1149, 1486, 1487, 6220, 6271, 6340, 6341, 7173, 7230, 7439, 7509, 7071, 964, 464].sort((a, b) => a - b)
    const noSlash = tableIds.filter(id => !/ \/ /.test(TABLE[id])).sort((a, b) => a - b)
    T('C4', 'every tile shows at most two meanings, joined with " / " (the only tiles without it are the fifteen rewordings of a gloss that v781 cut in the wrong place)', tableIds.length > 100 && tableIds.every(id => TABLE[id].split(' / ').length <= 2) && same(noSlash, ONE_PHRASE), { noSlash, expected: ONE_PHRASE })
    T('C5', 'brackets balanced, no leading / trailing space, no double space, no ; and no stray comma at the end', tableIds.length > 100 && tableIds.every(id => balanced(TABLE[id]) && TABLE[id] === TABLE[id].trim() && !/  /.test(TABLE[id]) && !/;/.test(TABLE[id]) && !/[,;/]$/.test(TABLE[id])), tableIds.filter(id => !balanced(TABLE[id]) || TABLE[id] !== TABLE[id].trim() || /  |;|[,;/]$/.test(TABLE[id])))
    // the taught meaning comes first: the first meaning of the tile is made of words of the entry's own first meaning (the tile text may drop brackets and "to"); the rewordings are exempt
    const words = s => String(s).toLowerCase().replace(/\bto\b/g, ' ').replace(/1st/g, 'first').split(/[^a-z']+/).filter(Boolean)
    const firstOk = id => { const first = words(TABLE[id].split(' / ')[0]), gloss = new Set(words(byId.get(id).e)); return first.every(w => gloss.has(w)) }
    // two tiles shorten the verb forms of their gloss (1493 contradicting/assuring -> contradict / reassure, 6831 move into / bless a new home -> move in / bless home): listed, and they must really be the exceptions
    const REWORDED = [1493, 6831]
    const bad = tableIds.filter(id => !ONE_PHRASE.includes(id) && !REWORDED.includes(id) && !firstOk(id))
    T('C6', 'the first meaning on the tile is made of words of the entry\'s own first meaning (so the taught meaning is first); the added meanings come second (32 at, 58 give, 520 wear, 848 down, 1434 keep, 1570 stomach, 6075 return, 471 close), and only two shortened wordings are exempt',
      tableIds.length > 100 && bad.length === 0 && REWORDED.every(id => !firstOk(id)) && [32, 58, 520, 848, 1434, 1570, 6075, 471].every(id => TABLE[id] !== undefined && firstOk(id)), bad.map(id => id + ':' + TABLE[id] + ' <- ' + byId.get(id).e))
    T('C7', 'every table tile is different from the v781 tile (an entry that changes nothing does not belong in the table)', tableIds.length > 100 && tableIds.every(id => REF.detTile[id] === undefined || REF.detTile[id] !== TABLE[id]), tableIds.filter(id => REF.detTile[id] === TABLE[id]))
    T('C8', 'the owner\'s word is in the table with both meanings: id 67 ถูก = "cheap / correct"', TABLE[67] === 'cheap / correct' && byId.get(67).t === 'ถูก')
  })

  // ═ D — EVERY PATH ═
  await guard('D', async () => {
    // D1: the Thai writer
    const bad = [], notSingle = []
    const rawById = new Map(RAW.map(v => [v.id, v]))
    tableIds.forEach(id => { const th = rawById.get(id).t
      const ws = det(c, th); if (ws.length !== 1 || ws[0].p !== th) { notSingle.push(id); return }
      if (ws[0].e !== TABLE[id]) bad.push(id + ':' + ws[0].e + ' != ' + TABLE[id]) })
    T('D1', 'thaiDeterministicWords gives every table word its table tile (a word the segmenter splits is counted: at most 5%)', tableIds.length > 100 && bad.length === 0 && notSingle.length <= tableIds.length * 0.05, { bad, notSingle })
    // D2: two rows with the same Thai: the writer uses the first row, so only the first row\'s table text can ever show
    const twice = ACTIVE.filter(v => firstByThai.get(v.t) !== v && TABLE[v.id] !== undefined)
    T('D2', 'no table entry sits on the second row of a Thai word the vocabulary writes twice (the writer would never reach it)', tableIds.length > 100 && twice.length === 0, twice.map(v => v.id))
    // D3: the gloss lookup (what fills tiles that have no gloss): a table word's phonetic gives its table tile; any other is unchanged
    const L = c.ev('_GLOSS_LOOKUP')
    const badL = []
    ACTIVE.forEach(v => { if (!v.ph) return; const k = np(v.ph); if (c.ev('_GLOSS_LOOKUP').lookup[k] === undefined) return
      const got = c.enrichGloss(v.ph), winner = L.ids ? L.ids[k] : undefined
      const want = winner !== undefined && TABLE[winner] !== undefined ? TABLE[winner] : null
      if (want !== null ? got !== want : (balanced(L.lookup[k]) ? got !== L.lookup[k] : !balanced(got) || !L.lookup[k].startsWith(got.split('(')[0].trim().slice(0, 3)))) badL.push(v.id + ':' + got) })
    T('D3', 'enrichGloss (the gloss lookup): the word the lookup picks for a phonetic gives its table tile when it has one, otherwise exactly the v781 text (or the v781 text without the half bracket)', badL.length === 0 && L.ids && L.raw, badL.slice(0, 15))
    // D4: tokens with no gloss (greetings, conversation lines) get the table tile through the compound/lookup pass
    const en = enrichmentOf(c, ['thùuk'])
    T('D4', 'enrichWordsWithCompounds on a gloss-less thùuk gives "cheap / correct" (v781: "cheap; correct")', en[0] === 'cheap / correct' && REF.enrich[0].out[0] === 'cheap; correct', { now: en, v781: REF.enrich[0].out })
    // D4b: a tile written from a romanised token with a gloss of its own (the short "common word" table in the lookup pass): the table word is recognised by its phonetic and upgraded, a word that shares its phonetic is not
    const en2 = c.thaiTileUpgradeWords(c.enrichWordsWithCompounds([{ p: 'dâi', e: '' }, { p: 'yang', e: '' }, { p: 'thîi', e: '' }, { p: 'mâi', e: '' }, { p: 'jà', e: '' }]))
    T('D4b', 'tokens whose tile comes from the common-word list: dâi can → "can / get", yang still → "still / yet", thîi at → "at / that"; mâi (shared phonetic) and jà are untouched', en2.map(w => w.e).join('|') === 'can / get|still / yet|at / that|not|will', en2.map(w => w.e))
    // D4c: the local pre-fill of tiles in fillMissingGlossesForTrack (a short table of its own, "ที่" = "that/at"): a table word shows the table text, any other the pre-fill text as before
    const pre = await c.fillMissingGlossesForTrack([{ thai: 'ที่', phonetic: 'thîi', english: 'x', words: [{ p: 'ที่', e: '', ph: 'thîi' }, { p: 'ได้', e: '', ph: 'dâi' }, { p: 'ไป', e: '', ph: 'bpai' }, { p: 'แล้ว', e: '', ph: 'láaeo' }] }], 'k', 'm')
    T('D4c', 'the local pre-fill gives a table word its table text (ที่ → "at / that", ได้ → "can / get", แล้ว → "already / and then") and the others what it always gave (ไป → "go")', pre[0].words.map(w => w.e).join('|') === 'at / that|can / get|go|already / and then', pre[0].words.map(w => w.e))
    // D4d: the Thai Daily writer's segmentation step (thaiFinaliseWords): a line that has no usable words gets them from the vocabulary, with the table text
    const fw = await c.thaiFinaliseWords([{ thai: 'ผมกลัวจะลงไม่ถูกสถานีครับ', words: [] }], { vocab: c.__vocab })
    T('D4d', 'thaiFinaliseWords (the Daily writer\'s word step): ถูก reads "cheap / correct" in the finished line', fw.pairs[0].words.find(w => w.p === 'ถูก').e === 'cheap / correct', fw.pairs[0].words.map(w => w.p + '=' + w.e))
    // D5: the final stage of every generated track
    const ws = tiles(det(c, 'ผมกลัวจะลงไม่ถูกสถานีครับ')).map(w => w.p === 'ถูก' ? { ...w, e: 'cheap' } : w.p === 'ลง' ? { ...w, e: 'down' } : w)
    const fin = c.finaliseThaiTrackPhonetics([{ thai: 'ผมกลัวจะลงไม่ถูกสถานีครับ', phonetic: '', words: ws }], c.__lex)[0].words
    T('D5', 'finaliseThaiTrackPhonetics (the one place every generated Thai track passes at the end): a model-written tile that is exactly the old rule\'s text ("cheap") becomes the table tile; other tiles are left as they are',
      fin.find(w => w.p === 'ถูก').e === 'cheap / correct' && fin.find(w => w.p === 'ลง').e === TABLE[848] && fin.find(w => w.p === 'กลัว').e === 'afraid' && fin.find(w => w.p === 'สถานี').e === 'station', fin.map(w => w.p + '=' + w.e))
    const ws2 = ws.map(w => w.p === 'ถูก' ? { ...w, e: 'wrong (the model chose this sense)' } : w)
    const fin2 = c.finaliseThaiTrackPhonetics([{ thai: 'ผมกลัวจะลงไม่ถูกสถานีครับ', phonetic: '', words: ws2 }], c.__lex)[0].words
    T('D6', 'a tile the model chose on purpose for the sentence is never hidden by the table', fin2.find(w => w.p === 'ถูก').e === 'wrong (the model chose this sense)', fin2.map(w => w.p + '=' + w.e))
  })

  // ═ E — NON-TABLE WORDS ═
  await guard('E', async () => {
    const changed = [], missing = []
    ACTIVE.forEach(v => {
      if (REF.detTile[v.id] === undefined) { missing.push(v.id); return }
      if (TABLE[v.id] !== undefined) return
      const ws = det(c, v.t); const now = ws.length === 1 && ws[0].p === v.t ? ws[0].e : null
      const was = REF.detTile[v.id]
      if (now === was) return
      // the only allowed change: v781 showed half a bracket and the new tile is the text before it
      if (!balanced(was) && now !== null && balanced(now) && now === was.split('(')[0].trim().replace(/\s+/g, ' ')) return
      if (!balanced(was) && now !== null && balanced(now) && was.split('(')[0].trim().length && now.startsWith(was.split('(')[0].trim())) return
      if (OWNER_8DEC[v.id] !== undefined) return   // the owner's 8 Dec gloss change (see OWNER_8DEC)
      changed.push(v.id + ': v781 «' + was + '» now «' + now + '»')
    })
    T('E1', 'every vocabulary word that is not in the table has exactly the v781 tile in the writer (the only exceptions are the tiles v781 left with half a bracket)', has('thaiTileGloss') && Object.keys(REF.detTile).length > 3000 && changed.length === 0, changed.slice(0, 12))
    const fixedUnbalanced = REF.unbalanced.filter(id => TABLE[id] === undefined)
    T('E2', 'the v781 half-bracket tiles that are not in the table are all repaired (' + fixedUnbalanced.length + ' words)', fixedUnbalanced.length >= 5 && fixedUnbalanced.every(id => { const th = RAW.find(x => x.id === id).t, ws = det(c, th); return ws.length === 1 && balanced(ws[0].e) && ws[0].e.length > 0 }), fixedUnbalanced)
    const nonTableSentenceDiff = []
    SENTENCES.forEach(s => { const now = tiles(det(c, s)), was = REF.sentences[s]
      now.forEach((w, i) => { const id = (firstByThai.get(w.p) || {}).id; if (id !== undefined && TABLE[id] !== undefined) return; if (!was[i] || w.p !== was[i].p || w.ph !== was[i].ph || (w.e !== was[i].e && balanced(was[i].e))) nonTableSentenceDiff.push(s + ' :: ' + w.p + ' ' + w.e + ' vs ' + (was[i] && was[i].e)) }) })
    T('E3', 'in the twenty test sentences every word that is not in the table has the v781 tile, the same segmentation and the same romanisation', nonTableSentenceDiff.length === 0, nonTableSentenceDiff)
    const tableInSentences = []
    SENTENCES.forEach(s => tiles(det(c, s)).forEach(w => { const id = (firstByThai.get(w.p) || {}).id; if (id !== undefined && TABLE[id] !== undefined && w.e !== TABLE[id]) tableInSentences.push(s + ' :: ' + w.p + ' ' + w.e) }))
    T('E4', 'in the twenty test sentences every table word has its table tile', tableInSentences.length === 0 && SENTENCES.some(s => tiles(det(c, s)).some(w => TABLE[(firstByThai.get(w.p) || {}).id] !== undefined)), tableInSentences)
    T('E5', 'the gloss lookup is the v781 lookup (same entries, same text), kept for the off switch', sha(JSON.stringify(Object.assign({}, c.ev('_GLOSS_LOOKUP').lookup, { [c.ev('_GLOSS_LOOKUP').np('nâaen-tháawng')]: 'full (after eating)', [c.ev('_GLOSS_LOOKUP').np('sìng')]: 'thing' }))) === REF.lookupHash && Object.keys(c.ev('_GLOSS_LOOKUP').lookup).length === REF.lookupKeys)
    const enBad = []
    TOKEN_LISTS.forEach((l, i) => { const out = enrichmentOf(c, l); out.forEach((e, k) => { const was = REF.enrich[i].out[k]; if (e === was) return
      // a changed tile must be a table word's (the lookup picks the word by its phonetic) or a half bracket repaired
      const key = np(l[k]); const L = c.ev('_GLOSS_LOOKUP'); const id = L.ids && (L.ids[key] !== undefined ? L.ids[key] : null)
      if (id !== null && TABLE[id] === e) return
      if (!balanced(was) && balanced(e)) return
      enBad.push(l[k] + ': ' + was + ' -> ' + e) }) })
    T('E6', 'tokens with no gloss: every token that is not a table word is filled exactly as v781 fills it', enBad.length === 0, enBad)
  })

  // ═ F — SAVED TRACKS ═
  await guard('F', async () => {
    const up = ws => c.thaiTileUpgradeWords(ws)
    const W = (p, e, ph) => ({ p, e, ph })
    const a = up([W('ถูก', 'cheap', 'thùuk')])[0]
    T('F1', 'a saved tile that is exactly what the old rule made ("cheap" for ถูก, Thai script) is shown as "cheap / correct"', a.e === 'cheap / correct' && a.p === 'ถูก' && a.ph === 'thùuk', a)
    const b = up([W('ถูก', 'correct', 'thùuk'), W('ถูก', 'cheap (price)', 'thùuk'), W('ถูก', 'cheap!', 'thùuk'), W('ถูก', 'Cheap', 'thùuk'), W('ถูก', '', 'thùuk')])
    T('F2', 'any other text is left alone: "correct", "cheap (price)", "cheap!", "Cheap", and an empty tile', b.map(w => w.e).join('|') === 'correct|cheap (price)|cheap!|Cheap|', b.map(w => w.e))
    const r1 = up([W('thùuk', 'cheap', 'thùuk')])[0], r2 = up([W('thùuk', 'cheap; correct', '')])[0], r3 = up([W('mài', 'new', 'mài')])[0], r4 = up([W('mâi', 'not', 'mâi')])[0]
    const keyOwners = ACTIVE.filter(v => v.ph && np(v.ph) === np('thùuk')).map(v => v.id), keyMai = ACTIVE.filter(v => v.ph && np(v.ph) === 'mai').map(v => v.id)
    T('F3', 'romanised only: thùuk (one word has that phonetic key) with the old text is upgraded, with its v781 lookup text too; mài (the key "mai" belongs to several words) is NOT touched, nor is mâi',
      keyOwners.length === 1 && r1.e === 'cheap / correct' && r2.e === 'cheap / correct' && keyMai.length > 1 && r3.e === 'new' && r4.e === 'not', { keyOwners, keyMai, r1, r2, r3, r4 })
    const c1 = up([W('ผม', 'I', 'phǒm'), W('กลัว', 'afraid', 'glua'), W('xyz', 'cheap', ''), W('', 'cheap', 'thùuk'), W('ลง', 'down', 'long')])
    T('F4', 'other words are untouched (ผม, กลัว), so is an unknown word and a tile with no word; ลง with its old text gets the table text', c1[0].e === 'I' && c1[1].e === 'afraid' && c1[2].e === 'cheap' && c1[3].e === 'cheap' && c1[4].e === TABLE[848], c1.map(w => w.e))
    const frozen = Object.freeze([Object.freeze(W('ถูก', 'cheap', 'thùuk'))]), same1 = up(frozen)
    T('F5', 'nothing stored is changed: the words go in frozen, a new word list comes out, and a list with nothing to change comes back as it is', frozen[0].e === 'cheap' && same1[0].e === 'cheap / correct' && same1 !== frozen && up([]).length === 0 && up(null) === null && up(undefined) === undefined)
    const nothing = [W('ผม', 'I', 'phǒm')]
    T('F6', 'a list with nothing to upgrade is returned as the same list', up(nothing) === nothing)
    // the Player
    const playerTiles = async (words, o) => {
      const cc = quiet(load(FILE, { React, realBelt: true })); cc.window.scrollTo = () => {}
      if (o && o.off) cc.thaiTileGlossSetEnabled(false)
      cc.setTimeout = (f, ms) => { if (ms === 2500) return 0; Promise.resolve().then(f); return 0 }   // hold the "next sentence" timer so the player stays on the "Repeat aloud" screen
      cc.setInterval = f => { let k = 0; const run = () => { f(); if (++k < 3) Promise.resolve().then(run) }; Promise.resolve().then(run); return 1 }
      cc.requestAnimationFrame = () => 0; cc.cancelAnimationFrame = () => {}
      const track = { id: 't1', title: 'x', pairs: [{ prompt: 'Say it', thai: 'ผมถูกถูกสถานี', phonetic: 'phǒm thùuk thùuk sà-thǎa-nii', english: 'x', words }] }
      let r; await TR.act(async () => { r = TR.create(React.createElement(cc.Player, { track, onComplete() {}, onBack() {}, onBookmark() {} })); await flush() })
      const shown = JSON.stringify(r.toJSON()).includes('Repeat aloud')
      return { shown, tiles: r.root.findAll(x => typeof x.type === 'string' && x.type === 'span' && x.props.style && x.props.style.fontSize === 13 && x.props.style.whiteSpace === 'nowrap').map(textOfInst), words }
    }
    const saved = [W('ผม', 'I', 'phǒm'), W('ถูก', 'cheap', 'thùuk'), W('ถูก', 'correct', 'thùuk'), W('สถานี', 'station', 'sà-thǎa-nii')]
    const before = JSON.stringify(saved)
    const pOn = await playerTiles(saved), pOff = await playerTiles(saved, { off: true })
    T('F7', 'the Player (Thai, "Repeat aloud") shows the saved "cheap" as "cheap / correct", leaves "correct" and the other tiles as saved, and the saved words are not changed', pOn.shown && same(pOn.tiles, ['I', 'cheap / correct', 'correct', 'station']) && JSON.stringify(saved) === before, pOn)
    T('F8', 'with the switch off the Player shows what was saved ("cheap")', pOff.shown && same(pOff.tiles, ['I', 'cheap', 'correct', 'station']), pOff)
  })

  // ═ G — SWITCH OFF ═
  await guard('G', async () => {
    setOn(false)
    T('G0', 'the switch reads off', has('thaiTileGlossOn') && c.thaiTileGlossOn() === false)
    const sentBad = SENTENCES.filter(s => !same(tiles(det(c, s)), REF.sentences[s]))
    T('G1', 'off: the test sentences give exactly the v781 words (tile, segmentation, romanisation), the owner\'s sentence included ("cheap")', sentBad.length === 0 && tiles(det(c, SENTENCES[0])).find(w => w.p === 'ถูก').e === 'cheap', sentBad)
    const detBad = []
    ACTIVE.forEach(v => { if (REF.detTile[v.id] === undefined || OWNER_8DEC[v.id] !== undefined) return; const ws = det(c, v.t); if (ws.length !== 1 || ws[0].e !== REF.detTile[v.id]) detBad.push(v.id) })
    T('G2', 'off: every vocabulary word has exactly the v781 tile (' + Object.keys(REF.detTile).length + ' words, the half-bracket ones included)', detBad.length === 0, detBad.slice(0, 20))
    const enBad = []; TOKEN_LISTS.forEach((l, i) => { const out = enrichmentOf(c, l); if (!same(out, REF.enrich[i].out)) enBad.push(l.join(' ') + ': ' + out.join('|') + ' vs ' + REF.enrich[i].out.join('|')) })
    const egOk = sha(JSON.stringify(ACTIVE.map(v => v.ph ? (OWNER_8DEC[v.id] !== undefined ? OWNER_8DEC[v.id].split(/[,/]/)[0].trim() : c.enrichGloss(v.ph)) : null))) === REF.enrichGlossHash
    T('G3', 'off: the gloss lookup and the gloss-less tokens are exactly the v781 ones', enBad.length === 0 && egOk, { enBad, egOk })
    const ws = [{ p: 'ถูก', e: 'cheap', ph: 'thùuk' }], upOff = c.thaiTileUpgradeWords(ws)
    const fin = c.finaliseThaiTrackPhonetics([{ thai: 'ราคาถูกครับ', phonetic: '', words: tiles(det(c, 'ราคาถูกครับ')) }], c.__lex)[0].words
    T('G4', 'off: saved tiles are returned as they are, and the final stage of a track leaves "cheap" as it is', upOff === ws && upOff[0].e === 'cheap' && fin.find(w => w.p === 'ถูก').e === 'cheap', fin.map(w => w.e))
    const pOffTable = c.thaiTileGloss('cheap; correct, right', 67, 'det'), pOffLookup = c.thaiTileGloss('cheap; correct, right', 67, 'lookup')
    T('G5', 'off: the one function is the v781 rule (a table id changes nothing; a half-bracket gloss is cut as v781 cut it)', pOffTable === 'cheap' && pOffLookup === 'cheap; correct' && c.thaiTileGloss('to be (identity / role)', 38, 'det') === 'to be (identity' && c.thaiTileGloss('to be (identity / role)', 38, 'lookup') === 'to be (identity')
    setOn(true)
    T('G6', 'on again: the table text is back', c.thaiTileGlossOn() === true && c.thaiTileGloss('cheap; correct, right', 67, 'det') === 'cheap / correct')
  })

  console.log('\n' + (fails ? n - fails + '/' + n + ' passed · ' + fails + ' FAILED' : n + '/' + n + ' passed'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('CRASH', e); process.exit(2) })

// enrichWordsWithCompounds on gloss-less romanised tokens -> the tiles it fills in
function enrichmentOf(c, toks) { return c.enrichWordsWithCompounds(toks.map(p => ({ p, e: '' }))).map(w => w.e) }
