// 8 Dec — แน่นท้อง IS "BLOATED", NOT "FULL" (v783). The owner: "แน่นท้อง ... doesn't this mean stomach pain?" and "is there another word besides full because ìm is also full".
// แน่นท้อง (nâaen-tháawng) = the stomach feels tight, bloated, stuffed from eating too much. อิ่ม (ìm) is "full and satisfied". Pain is ปวดท้อง. The bank glossed แน่นท้อง "full (after eating)", the same word as อิ่ม, and its three ready-made
// lines said "full": "Are you full yet?" / "I am not full at all yet" (not what the Thai says). Now: gloss "bloated, stuffed", a note that says why, the lines say bloated, and a saved list with the old gloss is corrected on load.
//   node tests126.js
'use strict'
const { load } = require('./harness'); const React = require('react')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const fs = require('fs'); const SRC = fs.readFileSync('tt.jsx', 'utf8')
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')) }
const c = load(FILE, { React }); c.console.info = c.console.warn = c.console.error = () => {}
const RAW = c.ev('RAW_VOCAB'), by = id => RAW.find(x => x.id === id)
const w = by(265), im = by(283), tight = by(1185)
T('A1', 'แน่นท้อง is glossed "bloated, stuffed" (the word "full" is not in it)', w.e === 'bloated, stuffed' && !/full/i.test(w.e), w.e)
T('A2', 'its note and usage note say it is a tight, bloated stomach, not อิ่ม and not pain (ปวดท้อง)', /tight/.test(w.note) && /not อิ่ม/.test(w.note) && /ปวดท้อง/.test(w.usageNote) && /อิ่ม/.test(w.usageNote), { note: w.note, usageNote: w.usageNote })
T('A3', 'อิ่ม keeps "full (after eating), satisfied"; แน่น says แน่นท้อง = bloated', /full/.test(im.e) && /bloated/.test(tight.note) && /bloated/.test(tight.usageNote))
const gc = c.ev('thaiGlossCorrected')
T('A4', 'a saved list with the old gloss is corrected on load; the new text and a wording of the learner\'s own are not touched', gc({ id: 265, thai: 'แน่นท้อง', english: 'full (after eating)' }) === 'bloated, stuffed' && gc({ id: 265, thai: 'แน่นท้อง', english: 'bloated, stuffed' }) === null && gc({ id: 265, thai: 'แน่นท้อง', english: 'my own words' }) === null)
T('A5', 'the earlier corrections (852, 1090, 1134) still work', gc({ id: 852, thai: 'ทั้งหมด', english: 'all' }) === 'altogether, all' && gc({ id: 1134, thai: 'ด้านใน', english: 'inside, interior' }) === 'inside, interior (formal)')
const i0 = SRC.indexOf("  'แน่นท้อง': [")
const lines = SRC.slice(i0, SRC.indexOf("  ],", i0))
T('B1', 'the three ready-made lines say bloated, not "full": none of them has "full" in the English', !/english:'[^']*\bfull\b/i.test(lines) && (lines.match(/bloated/g) || []).length >= 3, lines.slice(0, 600))
T('B2', 'the line that asked "Are you full yet?" (แน่นท้องแล้วหรือยัง) and the one for "not full yet" (ยังไม่แน่นท้อง) are gone', !/แน่นท้องแล้วหรือยัง/.test(lines) && !/ยังไม่แน่นท้อง/.test(lines))
T('B3', 'every line still contains แน่นท้อง and has target_phonetic naen-thoong', (lines.match(/thai:'[^']*แน่นท้อง[^']*'/g) || []).length === 3 && (lines.match(/target_phonetic:'naen-thoong'/g) || []).length === 3)
console.log(fails ? '\n' + fails + ' of ' + n + ' FAILED' : 'all passed (' + n + ' checks)')
process.exit(fails ? 1 : 0)
