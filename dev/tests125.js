// REGISTER REVIEW OF THE THAI WORD BANK (v784). The owner asked for the writer prompt to ask for a FORMAL setting for ด้านใน ("more formal than ข้างใน")
// and ทราบ ("know (formal / polite)") "and check all similar words". v783 found formal words by searching each bank gloss / note for the word "formal"
// (40 words, three of them wrong, about sixty missed). v784 uses a table written from a review of every non-duplicate bank entry:
//   THAI_REGISTER_TABLE     {id: 'formal' | 'respectful'}   formal = written / official wording, respectful = speaking to or about someone you respect
//   THAI_REGISTER_EVERYDAY  {id: everyday word}             only for exact pairs whose everyday word is itself a bank word
// A formal word's prompt sense gets "REGISTER: formal ...", a respectful word's gets "REGISTER: respectful ..."; one switch (thaiFormalRegisterSetEnabled),
// off = the v782 prompts. tests124.js is the v783 suite and stays as it was.
//   A  THE TABLE     every id is a real bank entry; the words the review took out (and the seven v783 left out) are not in it
//   B  THE LINES     formal and respectful words carry their own line, the two lines differ, the word's own note stays first
//   C  LEFT OUT      every bank word that is not in the table has no register line at all
//   D  SWITCH OFF    all 3304 prompt senses are byte-for-byte the v782 text (fixtures/thai-register-v782-reference.json)
//   E  COUNTERPART   the "everyday word" sentence appears only for the exact pairs
//   F  THE CODE      the keyword rule is gone, the table block has no hard-coded calendar date
//   node tests125.js
'use strict'
const fs = require('fs'), crypto = require('crypto')
const { load } = require('./harness')
const React = require('react')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : '')) }
const c = load(FILE, { React }); c.console.info = c.console.warn = c.console.error = () => {}
const RAW = c.ev('RAW_VOCAB'), live = RAW.filter(x => !x.dup), byId = id => live.find(x => x.id === id)
const info = (id, saved) => { const d = byId(id); return c.ev('thaiTargetSenseInfo')({ thai: d.t, wordId: id, english: d.e }, [Object.assign({ id, thai: d.t, english: d.e, note: d.note }, saved || {})]) }
const REF = JSON.parse(fs.readFileSync('fixtures/thai-register-v782-reference.json', 'utf8'))
const LINE_F = /REGISTER: formal — /, LINE_R = /REGISTER: respectful — /, ANY = /REGISTER:/
const RESPECTFUL_LINE = 'REGISTER: respectful — use it when speaking to or about someone you respect (an elder, a guest, a monk, an official), not to a friend or a child.'
const EVERYDAY = /The everyday word for this is (\S+) \(/
const ev = e => { try { return c.ev(e) } catch (x) { return undefined } }   // a name the build does not have yet reads as undefined, so every check reports
const table = ev('THAI_REGISTER_TABLE') || null
const everyday = ev('THAI_REGISTER_EVERYDAY') || null
const regOf = ev('thaiRegisterOf') || (() => 'no thaiRegisterOf')
const tIds = table ? Object.keys(table).map(Number) : []
const cls = id => table && table[id]
const formalIds = tIds.filter(i => cls(i) === 'formal'), respIds = tIds.filter(i => cls(i) === 'respectful')

// ═ A ═
T('A1', 'THAI_REGISTER_TABLE exists, every value is "formal" or "respectful", at least 100 formal and 10 respectful words', !!table && tIds.every(i => cls(i) === 'formal' || cls(i) === 'respectful') && formalIds.length >= 100 && respIds.length >= 10, table ? { formal: formalIds.length, respectful: respIds.length } : 'no table')
T('A2', 'every table id is a real (not duplicate) bank entry, not retired, with its Thai text appearing once among the live entries', tIds.length > 0 && tIds.every(i => { const d = byId(i); return d && d.lexiconDisposition !== 'RETIRED' && live.filter(x => x.t === d.t).length === 1 }), tIds.filter(i => { const d = byId(i); return !(d && d.lexiconDisposition !== 'RETIRED' && live.filter(x => x.t === d.t).length === 1) }))
T('A3', 'the two words the owner named: ทราบ (743) and ด้านใน (1134) are formal; ทาน (835) and ท่าน (364) are respectful', cls(743) === 'formal' && cls(1134) === 'formal' && cls(835) === 'respectful' && cls(364) === 'respectful')
const oldLeft = [870, 909, 1091, 6431, 6656, 6969, 1260]
T('A4', 'the 7 words v783 left out (อาทิตย์, ขอบใจ, ลา, "formal / official", "non-formal education", "written composition", แก) are not in the table', table && oldLeft.every(i => cls(i) === undefined), oldLeft.filter(i => cls(i)))
// โปรด (1162) was left out by the review (taught as "favourite") and added at the owner's yes (tests128 pins it); the other two stay out
T('A5', 'the words the keyword rule marked wrongly are not in the table: ประเทศไทย (714, standard name), รับประกัน (1136, "formally" describes the guarantee); โปรด (1162) was added later by the owner and is in', table && [714, 1136].every(i => cls(i) === undefined) && cls(1162) === 'formal', [714, 1136, 1162].map(i => [i, cls(i)]))
T('A6', 'every word the v783 keyword rule marked, apart from those 3, is still in the table (nothing the bank flags was dropped)', table && REF.oldKeywordIds.filter(i => ![714, 1136, 1162].includes(i)).every(i => cls(i)), REF.oldKeywordIds.filter(i => ![714, 1136, 1162].includes(i) && !cls(i)))
T('A7', 'the review found more words than the keyword rule (at least 100 table words that the old rule did not mark)', table && tIds.filter(i => !REF.oldKeywordIds.includes(i)).length >= 100, table && tIds.filter(i => !REF.oldKeywordIds.includes(i)).length)

// ═ B ═
T('B1', 'every formal word\'s prompt sense carries "REGISTER: formal" and not the respectful line', formalIds.length > 0 && formalIds.every(i => LINE_F.test(info(i).targetUsageNote) && !LINE_R.test(info(i).targetUsageNote)), formalIds.filter(i => !LINE_F.test(info(i).targetUsageNote) || LINE_R.test(info(i).targetUsageNote)))
T('B2', 'every respectful word\'s prompt sense carries the respectful line and not the formal line', respIds.length > 0 && respIds.every(i => info(i).targetUsageNote.includes(RESPECTFUL_LINE) && !LINE_F.test(info(i).targetUsageNote)), respIds.filter(i => !info(i).targetUsageNote.includes(RESPECTFUL_LINE)))
T('B3', 'the respectful line differs from the formal line (and names an elder, a guest, a monk, an official)', ev('THAI_RESPECTFUL_REGISTER_LINE') === RESPECTFUL_LINE && ev('THAI_RESPECTFUL_REGISTER_LINE') !== ev('THAI_FORMAL_REGISTER_LINE') && /elder.*guest.*monk.*official/.test(RESPECTFUL_LINE), ev('THAI_RESPECTFUL_REGISTER_LINE'))
T('B4', 'the word\'s own note stays in front of the line: ทราบ "knowing, formally REGISTER: formal"', /^knowing, formally REGISTER: formal — /.test(info(743).targetUsageNote), info(743).targetUsageNote)
T('B5', 'ด้านใน gets the line even when the learner\'s saved copy has an old note', LINE_F.test(info(1134, { note: 'the inner side', english: 'inside, interior' }).targetUsageNote))
T('B6', 'the full sense text the naturalness judge reads (thaiTargetSense) carries the line, for a formal and a respectful word', LINE_F.test(c.ev('thaiTargetSense')({ thai: 'ทราบ', wordId: 743, english: 'know (formal / polite)' }, [{ id: 743, thai: 'ทราบ', english: 'know (formal / polite)', note: 'knowing, formally' }])) && LINE_R.test(c.ev('thaiTargetSense')({ thai: 'ทาน', wordId: 835, english: byId(835).e }, [{ id: 835, thai: 'ทาน', english: byId(835).e, note: byId(835).note }])))
T('B7', 'thaiIsFormalRegister is true for a formal word, false for a respectful one; thaiRegisterOf gives "formal", "respectful" or null', c.ev('thaiIsFormalRegister')(743) === true && c.ev('thaiIsFormalRegister')(835) === false && regOf(835) === 'respectful' && regOf(743) === 'formal' && regOf(44) === null && regOf(null) === null)

// ═ C ═
T('C1', 'the 7 words v783 left out and the 2 removed words (714, 1136) get no register line', [...oldLeft, 714, 1136].every(i => !ANY.test(info(i).targetUsageNote)), [...oldLeft, 714, 1136].filter(i => ANY.test(info(i).targetUsageNote)))
const everyday20 = ['ไป', 'ข้างใน', 'กิน', 'รู้', 'ข้างนอก', 'อาทิตย์', 'ขอบคุณ', 'สวัสดี', 'แม่', 'พ่อ', 'ข้าวเที่ยง', 'ทีวี', 'จ่าย', 'ถาม', 'เพราะ', 'ช่วย', 'ตอนนี้', 'ยังไง', 'ที่', 'ใส่']
T('C2', 'a sample of everyday words (ไป, ข้างใน, กิน, รู้, ข้างนอก, ขอบคุณ, แม่, พ่อ ...) gets no register line', everyday20.every(t => { const w = live.find(x => x.t === t); return w && !ANY.test(info(w.id).targetUsageNote) }), everyday20.filter(t => { const w = live.find(x => x.t === t); return !w || ANY.test(info(w.id).targetUsageNote) }))
const strays = live.filter(d => !cls(d.id) && ANY.test(info(d.id).targetUsageNote)).map(d => d.id)
T('C3', 'every one of the ' + live.length + ' live bank words that is NOT in the table has no register line (nothing is marked by a keyword any more)', live.length === 3304 && table && strays.length === 0, strays.slice(0, 20))
T('C4', 'a word that only MENTIONS "formal" in its note but is not formal gets none (อาทิตย์ 870, whose note says "Formal is สัปดาห์")', !ANY.test(info(870).targetUsageNote) && /formal/i.test(byId(870).note + ' ' + byId(870).e), byId(870))

// ═ D ═
c.thaiFormalRegisterSetEnabled(false)
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10)
const bad = []
// later owner change — แน่นท้อง (265) and its neighbour แน่น (1185) were reworded by the owner ("bloated, stuffed", not "full") AFTER this reference was recorded: their prompt text is the new one on purpose (tests126 pins it)
const OWNER_8DEC_IDS = new Set([265, 1185, 6012, 734])   // 6012 สิ่ง and 734 ของ: the owner's later change (abstract thing vs physical thing; tests129)
live.forEach(d => { if (OWNER_8DEC_IDS.has(d.id)) return; const i = info(d.id); if (hash(JSON.stringify([i.targetGloss, i.targetSense, i.targetUsageNote, i.targetNotSense])) !== REF.hashes[d.id]) bad.push(d.id) })
T('D1', 'switch off: the prompt sense (gloss, sense, usage note, not-sense) of all ' + live.length + ' bank words is byte-for-byte the v782 text', live.length === REF.count && bad.length === 0, bad.slice(0, 20))
const badFull = Object.keys(REF.full).filter(id => JSON.stringify(REF.full[id]) !== JSON.stringify((i => [i.targetGloss, i.targetSense, i.targetUsageNote, i.targetNotSense])(info(+id))))
T('D2', 'switch off: the ' + Object.keys(REF.full).length + ' sampled words match the recorded v782 strings exactly (ทราบ "knowing, formally", ด้านใน, ทาน ...)', badFull.length === 0 && info(743).targetUsageNote === 'knowing, formally', badFull.slice(0, 10))
T('D3', 'switch off: neither line and no counterpart sentence anywhere', live.every(d => !ANY.test(info(d.id).targetUsageNote) && !EVERYDAY.test(info(d.id).targetUsageNote)))
c.thaiFormalRegisterSetEnabled(true)
T('D4', 'switch on again: the lines are back and thaiFormalRegisterOn() is true', LINE_F.test(info(743).targetUsageNote) && LINE_R.test(info(835).targetUsageNote) && c.thaiFormalRegisterOn() === true)

// ═ E ═
const withCp = tIds.filter(i => EVERYDAY.test(info(i).targetUsageNote))
const mapIds = everyday ? Object.keys(everyday).map(Number) : []
T('E1', 'the "everyday word" sentence appears for exactly the ids in THAI_REGISTER_EVERYDAY, and only on table words', !!everyday && mapIds.length >= 30 && mapIds.every(i => cls(i)) && withCp.length === mapIds.length && withCp.every(i => everyday[i]), { map: mapIds.length, shown: withCp.length })
T('E2', 'the word named is the one in the map, and it follows the register line', mapIds.length > 0 && mapIds.every(i => { const m = EVERYDAY.exec(info(i).targetUsageNote); return m && m[1] === everyday[i] && info(i).targetUsageNote.indexOf('REGISTER:') < info(i).targetUsageNote.indexOf('The everyday word') }))
const named = id => { const m = EVERYDAY.exec(info(id).targetUsageNote); return m ? m[1] : null }
T('E3', 'the owner\'s pair: ด้านใน says the everyday word is ข้างใน; ทราบ names รู้; ทาน names กิน; สัปดาห์ names อาทิตย์', named(1134) === 'ข้างใน' && named(743) === 'รู้' && named(835) === 'กิน' && named(1602) === 'อาทิตย์', [1134, 743, 835, 1602].map(named))
const noPair = [364, 516, 181, 6144, 1641, 1642, 6282, 7454]
T('E4', 'words with no exact everyday pair name none: ท่าน, เชิญ, ถวาย, คุณตา, สัปดาห์หน้า, สัปดาห์ที่แล้ว, กราบ, หลวงพ่อ', !!table && noPair.every(i => cls(i) && !EVERYDAY.test(info(i).targetUsageNote)), noPair.filter(i => !cls(i) || EVERYDAY.test(info(i).targetUsageNote)))
const surf = new Set(live.map(d => d.t)), tSurf = new Set(tIds.map(i => byId(i) && byId(i).t))
T('E5', 'every named everyday word is itself a live bank word, is not a table word, and is not the target itself', mapIds.length > 0 && mapIds.every(i => surf.has(everyday[i]) && !tSurf.has(everyday[i]) && everyday[i] !== byId(i).t), mapIds.filter(i => !surf.has(everyday[i]) || tSurf.has(everyday[i]) || everyday[i] === byId(i).t))
T('E6', 'the sentence says which word is the target and tells the writer not to swap the everyday word in', /\(the target is the formal one; do not swap \S+ in\)/.test(info(1134).targetUsageNote) && /\(the target is the respectful one; do not swap \S+ in\)/.test(info(835).targetUsageNote), [info(1134).targetUsageNote, info(835).targetUsageNote])

// ═ F ═
T('F1', 'the keyword rule is gone: no THAI_FORMAL_REGISTER_NOT set and no regex over the gloss / note for the word "formal"', !/THAI_FORMAL_REGISTER_NOT/.test(SRC) && !/\(\^\|\[\^a-z-\]\)formal\(ly\)\?/.test(SRC))
T('F2', 'thaiFormalRegisterIds (kept for tests124) is exactly the formal-class ids of the table', !!table && (() => { const s = c.ev('thaiFormalRegisterIds')(); return s.size === formalIds.length && formalIds.every(i => s.has(i)) })(), table ? [...c.ev('thaiFormalRegisterIds')()].length : 'no table')
const m0 = SRC.indexOf('// ── THAI REGISTER TABLE (begin)'), m1 = SRC.indexOf('// ── THAI REGISTER TABLE (end)')
const block = m0 >= 0 && m1 > m0 ? SRC.slice(m0, m1) : ''
const DATE = /\b(19|20)\d\d[-\/.]\d{1,2}[-\/.]\d{1,2}\b|\b\d{1,2}(st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}\b|new Date\(|Date\.now\(/
T('F3', 'the register table block exists in tt.jsx and has no hard-coded calendar date (and no clock call)', block.length > 2000 && !DATE.test(block), DATE.exec(block))
T('F4', 'this suite has no hard-coded calendar date either', !DATE.test(fs.readFileSync(__filename, 'utf8').replace(/const DATE = .*\n/, '')))
T('F5', 'the table block touches no word list code: no mention of thaiDeterministicWords, _GLOSS_LOOKUP, enrichWordsWithCompounds', block.length > 0 && !/thaiDeterministicWords|_GLOSS_LOOKUP|enrichWordsWithCompounds/.test(block))
T('F6', 'the glosses are not changed, so THAI_GLOSS_CORRECTIONS still has exactly its v781 / v782 entries (852, 1090, 1134, and 265 and 6012 added by the owner later: แน่นท้อง bloated, สิ่ง abstract)', JSON.stringify(Object.keys(c.ev('THAI_GLOSS_CORRECTIONS')).map(Number).sort((a, b) => a - b)) === '[265,852,1090,1134,6012]')
console.log(fails ? '\n' + fails + ' of ' + n + ' FAILED' : 'all passed (' + n + ' checks)')
process.exit(fails ? 1 : 0)
