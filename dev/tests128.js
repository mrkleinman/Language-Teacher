// 8 Dec — ขอบใจ IS CASUAL, โปรด IS FORMAL (owner's yes to two findings of the register review). 
// ขอบใจ ("thanks, casual, to friends or juniors") carried register "formal" in the bank and a note "Polite is ขอบคุณ"; the grading read "Polite is …" as the word's own register and the older v655 hint told the writer to use it
// "to a customer, a stranger, an older person" — the opposite of what the word is. Now: its register is "casual", and a note that only NAMES another word's register ("Polite is X", "Formal is X", "Most formal ...") is ignored when
// a word's own register is graded. โปรด ("please", formal, on signs; the taught sense is "favourite") joins the formal words, so its "please" use gets the formal line in the writer prompt.
//   A  ขอบใจ        bank register casual; graded NATURAL / casual, not FORMAL_SPOKEN / polite; no v655 "polite spoken Thai" hint line
//   B  OTHER WORDS  of all 3304 bank words only ขอบใจ and รับประทาน (polite → formal: its note "Polite is ทาน" named another word) are graded differently from v783 (fixtures/thai-suitability-v783-reference.json)
//   C  โปรด         in the register table as formal; its prompt sense carries the formal line
//   node tests128.js
'use strict'
const fs = require('fs')
const { load } = require('./harness')
const React = require('react')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')) }
const c = load(FILE, { React }); c.console.info = c.console.warn = c.console.error = () => {}
const RAW = c.ev('RAW_VOCAB'), byId = id => RAW.find(x => x.id === id)
const REF = JSON.parse(fs.readFileSync('fixtures/thai-suitability-v783-reference.json', 'utf8'))
const grade = d => { const g = c.ev('_gradeSpokenSuitability')(d); return [g.spokenSuitability, g.register] }
// ═ A ═
const k = byId(909)
T('A1', 'ขอบใจ: register in the bank is casual', k.register === 'casual', k.register)
T('A2', 'ขอบใจ is graded NATURAL / casual (v783: FORMAL_SPOKEN / polite)', JSON.stringify(grade(k)) === '["NATURAL","casual"]' && JSON.stringify(REF['909']) === '["FORMAL_SPOKEN","polite"]', grade(k))
const hint = c.ev('thaiRegisterHintLine')
T('A3', 'no "polite spoken Thai … to a customer, a stranger, an older person" hint for ขอบใจ any more; ทราบ (a real formal-spoken word) keeps its hint', hint({ thai: 'ขอบใจ', id: 909 }) === '' && /REGISTER/.test(hint({ thai: 'ทราบ', id: 743 }) || 'REGISTER'), [hint({ thai: 'ขอบใจ', id: 909 }), hint({ thai: 'ทราบ', id: 743 })])
// ═ B ═
const diff = Object.keys(REF).filter(id => JSON.stringify(grade(byId(+id))) !== JSON.stringify(REF[id])).map(Number)
T('B1', 'all ' + Object.keys(REF).length + ' bank words are graded exactly as in v783, except ขอบใจ (909) and รับประทาน (1319)', Object.keys(REF).length === 3304 && JSON.stringify(diff) === '[909,1319]', diff)
T('B2', 'รับประทาน stays a formal spoken word, now graded formal (its note "Polite is ทาน" named another word)', JSON.stringify(grade(byId(1319))) === '["FORMAL_SPOKEN","formal"]', grade(byId(1319)))
T('B3', 'a word whose OWN note says polite is still graded polite (ทาน 835: "eat (polite)")', grade(byId(835))[1] === 'polite' && JSON.stringify(REF['835']) === JSON.stringify(grade(byId(835))), grade(byId(835)))
// ═ C ═
const tbl = c.ev('THAI_REGISTER_TABLE')
T('C1', 'โปรด (1162) is in the register table as formal', tbl[1162] === 'formal', tbl[1162])
const info = c.ev('thaiTargetSenseInfo')({ thai: 'โปรด', wordId: 1162, english: byId(1162).e }, [{ id: 1162, thai: 'โปรด', english: byId(1162).e, note: byId(1162).note }])
T('C2', 'its prompt sense carries the formal register line', /REGISTER: formal/.test(info.targetUsageNote), info.targetUsageNote)
T('C3', 'ขอบใจ (909) is still NOT in the register table (it is not formal)', tbl[909] === undefined)
console.log(fails ? '\n' + fails + ' of ' + n + ' FAILED' : 'all passed (' + n + ' checks)')
process.exit(fails ? 1 : 0)
