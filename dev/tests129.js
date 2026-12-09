// 9 Dec — สิ่ง IS THE ABSTRACT "THING / WHAT", ของ IS THE PHYSICAL THING (v786). The owner, from two live Thai tracks: ผมคิดว่าสิ่งนี้กินกับข้าวได้ครับ ("I think this thing can be eaten with rice")
// and ผมไม่ชอบสิ่งที่เผ็ดครับ ("I don't like spicy things"): "doesn't สิ่ง mean thing in a conceptual sense and ของ a physical thing?" Yes — a food, a drink, something you buy is ของ (ของเผ็ด, ของกิน, ของนี้ / อันนี้);
// สิ่ง is "what / the thing that / a matter" (สิ่งที่คุณพูด, สิ่งสำคัญ, สิ่งแวดล้อม). The bank said only "thing" for สิ่ง and the writer was never told.
//   A  THE WORDS    สิ่ง reads "thing (abstract)" with a note that sends physical things to ของ; ของ's note says it is the physical one; a saved list with the old "thing" is corrected on load
//   B  THE PROMPT   สิ่ง as a target carries a sense policy (abstract only, never a food / object); the writer, the judge and the polish prompt carry one guide line
//   C  THE CHECK    a line that uses สิ่งนี้ / สิ่งนั้น with a food, price or buying word, or สิ่งที่ + a taste word, is refused as UNNATURAL; the abstract uses are not
//   D  NOTHING OLD  none of the ready-made lines (exchange bank, 3,000+ module lines) is refused by the new check
//   E  SWITCH       thaiSingPhysicalSetEnabled(false) = no refusal and no guide line (the v785 behaviour)
//   node tests129.js
'use strict'
const fs = require('fs'), zlib = require('zlib')
const { load } = require('./harness')
const React = require('react')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : '')) }
const c = load(FILE, { React }); c.console.info = c.console.warn = c.console.error = () => {}
const RAW = c.ev('RAW_VOCAB'), byId = id => RAW.find(x => x.id === id)
const info = id => { const d = byId(id); return c.ev('thaiTargetSenseInfo')({ thai: d.t, wordId: id, english: d.e }, [Object.assign({ id, thai: d.t, english: d.e, note: d.note })]) }
const probs = s => c.ev('thaiLineNaturalnessProblems')({ thai: s, english: '' }, null, null).filter(x => /สิ่ง|ของ/.test(x))
// ═ A ═
const sing = byId(6012), khong = byId(734)
T('A1', 'สิ่ง reads "thing (abstract)"', sing.e === 'thing (abstract)', sing)
T('A2', 'its note says what it is and sends physical things to ของ', /abstract|general/i.test(sing.note) && /ของ/.test(sing.note) && /physical/i.test(sing.note), sing.note)
T('A3', 'its usage note is the same sentence (the prompt prints it)', sing.usageNote === sing.note, sing.usageNote)
T('A4', 'ของ keeps its gloss and its note now says it is the physical thing', khong.e === 'thing(s); of (possession)' && /physical/i.test(khong.note) && /ของฝาก/.test(khong.note), khong)
const gc = c.ev('thaiGlossCorrected')
T('A5', 'a saved list that still has "thing" for สิ่ง is corrected on load; an own wording is not', gc({ id: 6012, thai: 'สิ่ง', english: 'thing' }) === 'thing (abstract)' && gc({ id: 6012, thai: 'สิ่ง', english: 'a thing I wrote' }) === null)
T('A6', 'the earlier corrections still work (ทั้งหมด, แน่นท้อง, ด้านใน)', gc({ id: 852, thai: 'ทั้งหมด', english: 'all' }) === 'altogether, all' && gc({ id: 265, thai: 'แน่นท้อง', english: 'full (after eating)' }) === 'bloated, stuffed' && gc({ id: 1134, thai: 'ด้านใน', english: 'inside, interior' }) === 'inside, interior (formal)')
// ═ B ═
const POL = c.ev('THAI_SENSE_POLICY')['สิ่ง']
T('B1', 'สิ่ง has a sense policy: abstract, never a food or object, ของ named', POL && /abstract/i.test(POL.sense) && /ของ/.test(POL.not) && /food|object|physical/i.test(POL.not), POL)
const i6012 = info(6012)
T('B2', 'the writer prompt line for สิ่ง names the abstract sense and the ของ alternative', /abstract/i.test(i6012.targetSense || '') && /ของ/.test((i6012.targetNotSense || '') + (i6012.targetUsageNote || '')), i6012)
const G = c.ev('thaiSingGuide')()
T('B3', 'one guide line: สิ่ง is abstract, ของ is physical, with the two live mistakes as the examples', /สิ่ง/.test(G) && /ของ/.test(G) && /สิ่งนี้กินกับข้าว/.test(G) && /สิ่งที่เผ็ด/.test(G), G)
const uses = (SRC.match(/thaiSingGuide\(\)/g) || []).length
T('B4', 'the guide reaches the writer, the judge and the polish prompt (3 uses + its definition)', uses >= 4, uses)
// ═ C ═
const bad = ['ผมคิดว่าสิ่งนี้กินกับข้าวได้ครับ', 'ผมไม่ชอบสิ่งที่เผ็ดครับ', 'สิ่งนี้ราคาเท่าไหร่ครับ', 'ผมอยากซื้อสิ่งนั้นครับ', 'สิ่งนี้อร่อยมากค่ะ', 'ฉันไม่กินสิ่งที่หวานค่ะ', 'สิ่งนั้นแพงไปครับ', 'คุณดื่มสิ่งนี้ไหมคะ']
bad.forEach((s, i) => T('C' + (i + 1), 'refused: ' + s, probs(s).length === 1, probs(s)))
const ok = ['สิ่งที่คุณชอบที่สุดคืออะไรครับ', 'ผมไม่ชอบสิ่งที่เขาทำครับ', 'นี่เป็นสิ่งสำคัญครับ', 'สิ่งนี้สำคัญมากค่ะ', 'ผมไม่ชอบของเผ็ดครับ', 'ผมคิดว่าอันนี้กินกับข้าวได้ครับ', 'ฉันชอบสิ่งนี้ค่ะ', 'สิ่งที่ผมอยากกินคืออาหารไทยครับ', 'เขาดูแลสิ่งแวดล้อมค่ะ', 'สิ่งของอยู่ที่นั่นครับ', 'คุณเข้าใจสิ่งที่ผมพูดไหมครับ']
ok.forEach((s, i) => T('C' + (bad.length + i + 1), 'allowed: ' + s, probs(s).length === 0, probs(s)))
// ═ D ═
const ex = c.ev('THAI_EXCHANGE_BANK'); let exLines = 0, exFlag = []
Object.values(ex).forEach(groups => (groups || []).forEach(g => (g || []).forEach(l => { if (l && /สิ่ง/.test(l.thai || '')) { exLines++; if (probs(l.thai).length) exFlag.push(l.thai) } })))
T('D1', 'no exchange-bank line is refused (' + exLines + ' lines use สิ่ง)', exLines >= 3 && exFlag.length === 0, exFlag)
const mods = JSON.parse(zlib.gunzipSync(Buffer.from(SRC.match(/const THAI_MODULES_GZ = "(H4sI[^"]+)"/)[1], 'base64')).toString())
const strs = []; (function walk(x) { if (typeof x === 'string') { if (/สิ่ง/.test(x)) strs.push(x) } else if (x && typeof x === 'object') Object.values(x).forEach(walk) })(mods)
const modFlag = strs.filter(s => probs(s).length)
T('D2', 'no module line is refused (' + strs.length + ' strings use สิ่ง)', strs.length >= 10 && modFlag.length === 0, modFlag.slice(0, 5))
// ═ E ═
c.ev('thaiSingPhysicalSetEnabled')(false)
T('E1', 'switch off: nothing is refused and the guide line is empty', bad.every(s => probs(s).length === 0) && c.ev('thaiSingGuide')() === '')
c.ev('thaiSingPhysicalSetEnabled')(true)
T('E2', 'switch back on: refused again', probs(bad[0]).length === 1)
console.log(fails ? '\n' + fails + ' of ' + n + ' FAILED' : 'all passed (' + n + ' checks)')
process.exit(fails ? 1 : 0)
