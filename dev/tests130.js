// 9 Dec — THAI TRACK FIXES FROM EIGHT LIVE DAILY TRACKS (v787). The owner: (1) the Review screen never shows phonetics for the greeting and parting words; (2) clock times come out with no am / pm
// ("Yes, at five", "I'll book for seven", "It opens at nine") although the Thai already says it (ห้าโมงเย็น = 5 pm, หนึ่งทุ่ม = 7 pm, แปดโมง = 8 am); (3) cues that are broken, copy the English or make no sense
// ("Tell him to tell him Somchai don't know how to chant", "Say no, she don't have to…", EN "Tell him you don't know how to chant").
//   A  PHONETICS   the opening / closing words carry the bank's romanisation (the Player fills it in for tracks already saved)
//   B  AM / PM     the Thai clock time decides the period; the English and the cue get it written in; what cannot be repaired is refused
//   C  CUES        the broken shapes seen in the tracks are refused (the English is a copy of the cue, a cue that tells him to tell him, third-person "he don't", "Say you did", "Ask: …")
//   D  PROMPTS     the writer is told all of it in one guide line
//   E  SWITCH      thaiTrackFixesSetEnabled(false) = the v786 behaviour
//   node tests130.js
'use strict'
const fs = require('fs')
const { load } = require('./harness')
const React = require('react')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : '')) }
const c = load(FILE, { React }); c.console.info = c.console.warn = c.console.error = () => {}
const RAW = c.ev('RAW_VOCAB'), byId = id => RAW.find(x => x.id === id)
// ═ A ═
const FW = [1401, 1402, 1403, 1420, 884, 716, 672, 1416, 1417]
const fk = c.ev('thaiFramingKeywords')
const mk = id => ({ thai: byId(id).t, english: byId(id).e, id })
const kws = FW.map(id => fk({ open: mk(id) }, null)[0])
T('A1', 'every greeting / parting word of the pool gets the bank romanisation (' + FW.length + ' words)', kws.every(k => k && k.phonetic && k.phonetic.length >= 3), kws.map(k => k && k.phonetic))
T('A2', 'สวัสดีตอนเย็น reads sà-wàt-dii-dtaawn-yen (the bank\'s own text in the learner convention)', /sà-wàt-dii-dtaawn-yen/.test(kws[2].phonetic), kws[2].phonetic)
T('A3', 'a word record that already has a phonetic keeps it', fk({ open: { thai: 'สวัสดีตอนเย็น', english: 'good evening', id: 1403 } }, w => ({ thai: w.thai, english: w.english, wordId: w.id, rating: null, phonetic: 'my-own' }))[0].phonetic === 'my-own')
T('A4', 'an unknown word id gives an empty phonetic, never a crash', c.ev('thaiFramingPhonetic')({ wordId: 99999999, thai: 'x', phonetic: '' }) === '')
T('A5', 'the Player fills the phonetic of a track that was already saved without one', /thaiFramingPhonetic\(k\)/.test(SRC.split('\n').filter(l => /track\.framingWords \|\| \[\]\)\.map\(k =>/.test(l)).join('\n')))
// ═ B ═
const cl = c.ev('thaiClockTimes')
const L = t => cl(t).map(x => x.label).join('|')
const TABLE = [['ห้าโมงเย็น', '5 p.m.'], ['สามทุ่ม', '9 p.m.'], ['หนึ่งทุ่ม', '7 p.m.'], ['ตีสอง', '2 a.m.'], ['แปดโมง', '8 a.m.'], ['เก้าโมงเช้า', '9 a.m.'], ['หกโมงเย็น', '6 p.m.'],
  ['บ่ายสามโมง', '3 p.m.'], ['ตีห้า', '5 a.m.'], ['ห้าทุ่ม', '11 p.m.'], ['บ่ายโมง', '1 p.m.'], ['เจ็ดโมง', '7 a.m.'], ['หกโมงเช้า', '6 a.m.'], ['สี่โมงเย็น', '4 p.m.'], ['สิบเอ็ดโมง', '11 a.m.']]
TABLE.forEach(([th, lab], i) => T('B' + (i + 1), th + ' → ' + lab, L('ผมไป' + th + 'ครับ') === lab, L('ผมไป' + th + 'ครับ')))
T('B16', 'not a clock time: กี่โมง, ชั่วโมง, เที่ยง, ตอนเย็น, ตีกลอง', ['คุณไปกี่โมงครับ', 'หนึ่งชั่วโมงครับ', 'เที่ยงตรงครับ', 'ตอนเย็นครับ', 'เขาตีกลองครับ'].every(t => cl(t).length === 0))
T('B17', 'ambiguous bare hours (สามโมง, หกโมง) are not guessed, but they are known to be ambiguous', cl('ผมไปสามโมงครับ').length === 0 && cl('ผมไปหกโมงครับ').length === 0 && c.ev('thaiClockAmbiguous')('ผมไปสามโมงครับ') && c.ev('thaiClockAmbiguous')('ผมไปหกโมงครับ') && !c.ev('thaiClockAmbiguous')('ผมไปเก้าโมงครับ') && !c.ev('thaiClockAmbiguous')('ผมไปบ่ายสามโมงครับ'))
const rep = c.ev('thaiTimePeriodRepairText')
const CASES = [
  ['มี ห้าโมงเย็น ใครอยากสวดมนต์ก็มาได้ค่ะ', 'Yes, at five. Anyone who wants to chant is welcome to come.', 'Yes, at 5 p.m. Anyone who wants to chant is welcome to come.'],
  ['ฉันจะทำความสะอาดให้เสร็จก่อนสามทุ่มค่ะ', "I'll clean it before nine o'clock.", "I'll clean it before 9 p.m."],
  ['จองหนึ่งทุ่ม พ่อจะได้มาทันครับ', "I'll book for seven so your dad can make it.", "I'll book for 7 p.m. so your dad can make it."],
  ['ร้านอาหารเปิดแปดโมงไหมครับ', 'Does the restaurant open at eight?', 'Does the restaurant open at 8 a.m.?'],
  ['มา แต่พ่อทำงานถึงหกโมงเย็นค่ะ', 'Yes, but my dad works until six.', 'Yes, but my dad works until 6 p.m.'],
  ['นอนตีสองทุกวัน คงไม่สบายดีครับ', "I go to bed at two every night. I'm probably not well.", "I go to bed at 2 a.m. every night. I'm probably not well."],
  ['ผมโทรไปเก้าโมงครับ', "I'll call at nine.", "I'll call at 9 a.m."],
  ['มาเก้าโมงได้ไหมครับ', 'Can you come at nine?', 'Can you come at 9 a.m.?'],
  ['ตีหนึ่งแล้วเหรอ ยังไปได้ไหม', "It's already past one? Can we still go?", "It's already past 1 a.m.? Can we still go?"]]
CASES.forEach(([th, en, want], i) => T('B' + (18 + i), 'repaired: ' + en.slice(0, 40), rep(th, en) === want, rep(th, en)))
T('B27', 'the cue is repaired the same way', rep('มี ห้าโมงเย็น ใครอยากสวดมนต์ก็มาได้ค่ะ', "Tell him yes, at five, and anyone who wants to chant is welcome to come.") === 'Tell him yes, at 5 p.m., and anyone who wants to chant is welcome to come.')
T('B28', 'already marked English is left alone (a.m., p.m., in the morning, at night)', ['I leave at 5 a.m. during the break.', 'at nine in the morning', 'at eleven at night'].every((e, i) => rep(['ตีห้า', 'เก้าโมงเช้า', 'ห้าทุ่ม'][i], e) === e))
T('B29', 'a number that is not the Thai hour is not touched (สามทุ่ม with "at five")', rep('ผมไปสามทุ่มครับ', 'I go at five.') === 'I go at five.')
T('B30', 'two times in one line, or a half hour, are not guessed', rep('ผมไปห้าโมงเย็น กลับสามทุ่มครับ', 'I go at five and come back at nine.') === 'I go at five and come back at nine.' && rep('ห้าโมงเย็นครึ่ง', 'at five thirty') === 'at five thirty')
const sp = c.ev('sanitizeModelPair')
const sp1 = sp({ thai: 'ร้านอาหารเปิดแปดโมงไหมครับ', english: 'Does the restaurant open at eight?', prompt: 'Ask her if the restaurant opens at eight.' }, 'x')
T('B31', 'the track finaliser repairs english and cue of a Thai pair', /8 a\.m\./.test(c.ev('thaiTimeRepairPair')({ thai: 'ร้านอาหารเปิดแปดโมงไหมครับ', english: 'Does the restaurant open at eight?', prompt: 'Ask her if the restaurant opens at eight.' }).prompt) && /finaliseThaiTrackPhonetics[\s\S]{0,1400}thaiTimeRepairPair/.test(SRC))
T('B32', 'the Player repairs the saved tracks it shows (const pairs = thaiPlayerPairs(track))', /const pairs = thaiPlayerPairs\(track\)/.test(SRC))
const lp = (th, en, pr) => c.ev('thaiLexicalSenseProblems')({ thai: th, english: en, prompt: pr }).map(x => x.id)
T('B33', 'a line whose time cannot be repaired is refused: TIME_NO_PERIOD (two times, or a bare สามโมง)', lp('ผมไปสามโมงครับ', 'I go at three.', 'Say you go at three.').includes('TIME_NO_PERIOD') && !lp('ผมไปสามโมงครับ', 'I go at three in the afternoon.', 'Say you go at three in the afternoon.').includes('TIME_NO_PERIOD') && lp('ผมไปห้าโมงเย็น กลับสามทุ่มครับ', 'I go and come back.', 'Say you go and come back.').includes('TIME_NO_PERIOD'))
T('B34', 'a repairable line is not refused (the finaliser fixes it)', !lp('ผมโทรไปเก้าโมงครับ', "I'll call at nine.", 'Tell her you will call at nine.').includes('TIME_NO_PERIOD'))
T('B35', 'a question about the time is not refused', lp('ร้านเปิดกี่โมงครับ', 'What time does the shop open?', 'Ask what time the shop opens.').length === 0)
T('B36', 'the wrong period is refused: บ่ายสามโมง written as 3 a.m.', lp('ผมไปบ่ายสามโมงครับ', 'I go at 3 a.m.', 'Say you go at 3 p.m.').includes('TIME_PERIOD_WRONG'))
// the hour as the subject of the sentence, and a time with minutes
const rp = (th, en) => c.ev('thaiTimePeriodRepairText')(th, en)
T('B37', 'the hour as the sentence subject is repaired: "It\'s eleven already." (ห้าทุ่ม) → 11 p.m.', rp('ห้าทุ่มแล้ว คุณจะกลับยังไงคะ', "It's eleven already. How are you getting home?") === "It's 11 p.m. already. How are you getting home?", rp('ห้าทุ่มแล้ว คุณจะกลับยังไงคะ', "It's eleven already. How are you getting home?"))
T('B38', '"As early as five?" (ตีห้า) → 5 a.m.; "Four o\'clock." (บ่ายสี่โมง) → 4 p.m.', rp('ตีห้าเลยเหรอครับ', 'As early as five?') === 'As early as 5 a.m.?' && rp('บ่ายสี่โมง ยังทันครับ', "Four o'clock. You're still in time.") === "4 p.m. You're still in time.")
T('B41', 'the hour as a describing word: "the ten o\'clock van" (สิบโมงเช้า) → the 10 a.m. van', rp('ดีค่ะ นั่งรถตู้รอบสิบโมงเช้าได้ไหมคะ', "Good idea. Can we take the ten o'clock van?") === 'Good idea. Can we take the 10 a.m. van?', rp('ดีค่ะ นั่งรถตู้รอบสิบโมงเช้าได้ไหมคะ', "Good idea. Can we take the ten o'clock van?"))
T('B39', 'a time with minutes ("eight fifty") is not refused (out of the rule\'s reach)', !lp('ทันครับ ถึงแปดโมงห้าสิบครับ', 'Yes. I got there at eight fifty.', '').includes('TIME_NO_PERIOD'))
T('B40', 'a number that is not the hour is left alone: "Ten people came." with a Thai เก้าโมง', rp('เก้าโมงมีสิบคนมาครับ', 'Ten people came.') === 'Ten people came.')
// ═ C ═
const bad = [
  ['ฉันสวดมนต์ไม่เป็นค่ะ', 'Tell him you don\'t know how to chant.', 'Tell him to tell him Somchai don\'t know how to chant.', 'CUE_TELL_TELL'],
  ['คุณว่าใครหล่อที่สุดคะ', 'Ask him who he thinks is the most handsome.', 'Ask who he thinks is the most handsome.', 'TRANSLATION_IS_CUE'],
  ['บ้านนี้สวยมากเลยค่ะ', 'Tell him this house is really beautiful.', 'Say this house is really beautiful.', 'TRANSLATION_IS_CUE'],
  ['ไม่ต้องออกเที่ยงตรงก็ได้ครับ', "No, you don't have to leave at exactly noon.", "Say no, she don't have to leave at exactly noon.", 'CUE_THIRD_PERSON_DONT'],
  ['คุณไม่พูดเลย เสียใจอยู่เหรอครับ', "You're not saying anything. Are you sad?", 'He points out that she isn\'t talking at all and ask whether she is sad.', 'CUE_NARRATION'],
  ['บอกแล้ว ตอนนี้ฟังทันแล้วครับ', 'I did. Now I can keep up.', 'Say you did, and you can keep up now.', 'CUE_SAY_YOU_DID'],
  ['อย่าเสียใจเลยครับ คืนนี้ออกไปกินอาหารญี่ปุ่นกันไหม', "Don't be sad. Shall we go out for Japanese food tonight?", "Ask: Don't be sad. Shall we go out for Japanese food tonight?", 'CUE_COLON_QUOTE'],
  ['ขอดูรูปได้ไหมคะ', 'Can I look at the photo?', 'Say can you look at the photo.', 'CUE_SAY_QUESTION'],
  ['ผมไม่ชอบสิ่งที่เผ็ดครับ', 'x', 'Tell her that if you want, at your convenience when you are free, you could possibly help him carry all of the heavy bags into the house today.', 'CUE_TOO_LONG']]
const csp = pr => c.ev('thaiCueShapeProblems')(pr).map(x => x.id)
const crep = (th, en, pr) => c.ev('thaiCueShapeRepairPair')({ thai: th, english: en, prompt: pr, speaker: 'A' })
bad.forEach(([th, en, pr, id], i) => {
  if (id === 'TRANSLATION_IS_CUE') return T('C' + (i + 1), 'refused ' + id + ': ' + pr.slice(0, 44), lp(th, en, pr).includes(id), lp(th, en, pr))
  const r = crep(th, en, pr)
  T('C' + (i + 1), 'flagged ' + id + ' and rebuilt from the English (never refused): ' + pr.slice(0, 40),
    csp(pr).includes(id) && !lp(th, en, pr).includes(id) && (r.prompt === pr || csp(r.prompt).length === 0), { flagged: csp(pr), cue: r.prompt })
})
const ok = [
  ['ผมไม่รู้ว่านี่หมายถึงอะไรครับ', "I don't know what this means.", "Say you don't know what this means."],
  ['บอกผมนะครับ', 'Tell me, okay?', 'Ask her to tell you.'],
  ['ถามเขาได้ไหมครับ', 'Can I ask him?', 'Ask if you can ask him.'],
  ['ได้ครับ ผมจะโทรไปห้าโมงเย็น', "Sure, I'll call at 5 p.m.", 'Say sure, you will call at 5 p.m.'],
  ['ผมคิดว่าคุณควรไปครับ', 'I think you should go.', 'Tell her you think she should go, then ask if she wants to come along.']]
ok.forEach(([th, en, pr], i) => T('C' + (bad.length + i + 1), 'allowed: ' + pr.slice(0, 50), lp(th, en, pr).length === 0 && csp(pr).length === 0 && crep(th, en, pr).prompt === pr, { lp: lp(th, en, pr), csp: csp(pr) }))
// ═ D ═
const G = c.ev('thaiTrackFixesGuide')()
T('D1', 'the guide line names the clock rule with its Thai examples (ห้าโมงเย็น 5 p.m., สามทุ่ม 9 p.m.)', /ห้าโมงเย็น/.test(G) && /สามทุ่ม/.test(G) && /a\.m\./.test(G), G)
T('D2', 'the guide line names the cue rules (one act, stands alone, no "he don\'t", no copy of the English)', /stands? alone/i.test(G) && /copy/i.test(G) && /14 words|fourteen/i.test(G), G)
const uses = (SRC.match(/thaiTrackFixesGuide\(\)/g) || []).length
T('D3', 'the guide reaches the writer, the judge and the polish prompt (3 uses + its definition)', uses >= 4, uses)
// ═ E ═
c.ev('thaiTrackFixesSetEnabled')(false)
T('E1', 'switch off: no repair, no refusal, no guide line, no phonetic fill', rep('ผมโทรไปเก้าโมงครับ', "I'll call at nine.") === "I'll call at nine." && lp('ผมไปห้าโมงเย็น กลับสามทุ่มครับ', 'I go and come back.', 'Tell him to tell him x.').length === 0 && c.ev('thaiTrackFixesGuide')() === '' && fk({ open: mk(1403) }, null)[0].phonetic === undefined)
c.ev('thaiTrackFixesSetEnabled')(true)
T('E2', 'switch back on: repaired again', rep('ผมโทรไปเก้าโมงครับ', "I'll call at nine.") === "I'll call at 9 a.m.")
console.log(fails ? '\n' + fails + ' of ' + n + ' FAILED' : 'all passed (' + n + ' checks)')
process.exit(fails ? 1 : 0)
