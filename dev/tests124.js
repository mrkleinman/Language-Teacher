// 8 Dec — FORMAL WORDS ARE WRITTEN IN A FORMAL SETTING (v783). The owner, for ด้านใน ("more formal than ข้างใน") and ทราบ ("know (formal / polite)"): "when creating the prompt, ask / say formally ... check all similar words".
// The writer prompt printed only the word's gloss and a 120-character note ("INTENDED SENSE of ทราบ: know (formal / polite) — knowing, formally"); the model still wrote it into casual lines. Now a word the word bank itself marks formal
// carries one more sentence in that prompt line (and in the naturalness judge's sense line): "REGISTER: formal — write the line in a formal or polite setting ...". One switch (thaiFormalRegisterSetEnabled, on); off = the v782 prompt.
//   A  THE WORDS     ด้านใน now says it is more formal than ข้างใน (bank note, gloss, and the saved list's copy while it still has the old text); ทราบ unchanged
//   B  THE LINE      a formal word's prompt sense carries the register line, whatever note the learner's saved copy has; a casual word's does not
//   C  LEFT OUT      the words that only mention "formal" (casual or different things) get no line
//   D  SWITCH OFF    the usage note is exactly the v782 text
//   E  WIRING        the line reaches the writer prompt and the judge through targetUsageNote
//   node tests124.js
'use strict'
const fs = require('fs')
const { load } = require('./harness')
const React = require('react')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')) }
const c = load(FILE, { React }); c.console.info = c.console.warn = c.console.error = () => {}
const RAW = c.ev('RAW_VOCAB'), byId = id => RAW.find(x => x.id === id)
const info = (id, saved) => { const d = byId(id); return c.ev('thaiTargetSenseInfo')({ thai: d.t, wordId: id, english: d.e }, [Object.assign({ id, thai: d.t, english: d.e, note: d.note }, saved || {})]) }
const LINE = /REGISTER: formal/
// ═ A ═
const d = byId(1134)
T('A1', 'ด้านใน: gloss says (formal) and the note says it is more formal than ข้างใน', /inside, interior \(formal\)/.test(d.e) && /more formal than ข้างใน/.test(d.note), d)
const gc = c.ev('thaiGlossCorrected')
T('A2', 'a saved list that still has the old ด้านใน gloss is corrected on load; a new or own wording is not touched', gc({ id: 1134, thai: 'ด้านใน', english: 'inside, interior' }) === 'inside, interior (formal)' && gc({ id: 1134, thai: 'ด้านใน', english: 'inside, interior (formal)' }) === null && gc({ id: 1134, thai: 'ด้านใน', english: 'the inside' }) === null)
T('A3', 'the two ทั้งหมด corrections of v781 still work', gc({ id: 852, thai: 'ทั้งหมด', english: 'all' }) === 'altogether, all' && gc({ id: 1090, thai: 'ทั้งหมด', english: 'all, in total' }) === 'altogether, in total')
T('A4', 'ทราบ keeps "know (formal / polite)"', byId(743).e === 'know (formal / polite)')
// ═ B ═
T('B1', 'ทราบ: the prompt sense carries the register line', LINE.test(info(743).targetUsageNote), info(743))
T('B2', 'ด้านใน: the prompt sense carries the register line even when the learner\'s saved copy has the old note ("the inner side")', LINE.test(info(1134, { note: 'the inner side', english: 'inside, interior' }).targetUsageNote))
T('B3', 'the word\'s own note is kept in front of the line', /^knowing, formally REGISTER: formal/.test(info(743).targetUsageNote), info(743).targetUsageNote)
const ids = [...c.ev('thaiFormalRegisterIds')()]
T('B4', 'the formal words are found from the bank (at least 40), every id is a real, active bank entry', ids.length >= 40 && ids.every(i => byId(i) && !byId(i).dup), ids.length)
T('B5', 'an everyday word has no register line (ไป, ข้างใน, กิน)', ['ไป', 'ข้างใน', 'กิน'].every(t => { const w = RAW.find(x => x.t === t && !x.dup); return w && !LINE.test(info(w.id).targetUsageNote) }))
// ═ C ═
const left = [870, 909, 1091, 6431, 6656, 6969, 1260]
T('C1', 'อาทิตย์ ("Formal is สัปดาห์"), ขอบใจ ("Polite is ขอบคุณ"), ลา, "formal / official", "non-formal education", "written composition" and แก (informal): no line', left.every(i => !LINE.test(info(i).targetUsageNote)), left.filter(i => LINE.test(info(i).targetUsageNote)))
T('C2', 'สัปดาห์ (the formal word for week) gets the line', LINE.test(info(1602).targetUsageNote))
// ═ D ═
c.thaiFormalRegisterSetEnabled(false)
T('D1', 'switch off: the usage note is the bank note cut at 120 characters, as in v782', info(743).targetUsageNote === 'knowing, formally' && !LINE.test(info(1134).targetUsageNote))
c.thaiFormalRegisterSetEnabled(true)
T('D2', 'switch on again: the line is back', LINE.test(info(743).targetUsageNote) && c.thaiFormalRegisterOn() === true)
// ═ E ═
T('E1', 'the writer prompt\'s INTENDED SENSE line prints targetUsageNote (so the register line reaches it)', /'INTENDED SENSE of "' \+ target\.thai \+ '": ' \+ s0\.targetSense \+ \(s0\.targetUsageNote \? ' — ' \+ s0\.targetUsageNote : ''\)/.test(SRC))
T('E2', 'the sense line used by the naturalness judge also comes from targetUsageNote', /return i\.targetSense \+ \(i\.targetUsageNote \? ' — ' \+ i\.targetUsageNote : ''\)/.test(SRC))
console.log(fails ? '\n' + fails + ' of ' + n + ' FAILED' : 'all passed (' + n + ' checks)')
process.exit(fails ? 1 : 0)
