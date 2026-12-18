// v817 — Thai rules in code from the owner's review of the 15-17 Dec tracks (no paid call):
//  A  cues name and refer to the person spoken to (own name after Ask / Tell → the listener; he / she / him / her → the listener's gender)
//  B  นะค่ะ → นะคะ and the end particle rules on every B line, including lines written after the writer
//  (a phrase's phonetics stay one hyphenated piece: the word tiles align one token to one whitespace piece — tests20 N5, tests63 R7)
//  D  a bridge line that only repeats the line before it is removed
//  E  a track holding exactly the number of targets it was planned with is judged against that plan (35, not 34)
//  F  a line with only a missing verdict is judged once before quota removal (UNVERIFIED_REJUDGE); off switch tt-th-rules816=off
'use strict'
const path = require('path'), fs = require('fs')
const { load } = require('./harness')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 600) : '')) }
;(async () => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const names = { A: 'Somchai', B: 'Nida' }
  const fx = (cue, sp, en) => c.thaiCueListenerFix(cue, sp, en, names)
  let r
  r = fx('Ask her which part of her ear hurts.', 'B', 'Which part of your ear hurts?'); T('A1', 'B to A: her → him / his', r === 'Ask him which part of his ear hurts.', r)
  r = fx('Ask Nida whether he was born here as well.', 'B', 'Were you born here too?'); T('A2', 'own name after Ask → the listener', r === 'Ask Somchai whether he was born here as well.', r)
  r = fx('Tell Somchai that her chin is very red now.', 'A', 'Your chin is very red now.'); T('A3', 'A line: own name → Nida, her kept', r === 'Tell Nida that her chin is very red now.', r)
  r = fx('Ask if she just woke up.', 'B', 'Did you just wake up?'); T('A4', 'embedded she → he', r === 'Ask if he just woke up.', r)
  r = fx('Ask him if this method works on the stain inside.', 'A', 'Does this method work on the stain inside?'); T('A5', 'opening object him → her (English has no you)', r === 'Ask her if this method works on the stain inside.', r)
  r = fx('Ask whether she can use the cleaning solution on the inside.', 'A', 'Can you use the cleaning solution on the inside?'); T('A6', 'already right: unchanged', r === 'Ask whether she can use the cleaning solution on the inside.', r)
  r = fx('Ask him whether Malee said she would come.', 'B', 'Did Malee say she would come?'); T('A7', 'a third person: unchanged', r === 'Ask him whether Malee said she would come.', r)
  r = fx('Say that you are tired.', 'B', "I'm tired."); T('A8', 'no pronoun: unchanged', r === 'Say that you are tired.', r)
  { const tr = { scene: { characterA: 'Somchai, a Thai man', characterB: 'Nida, a Thai woman' }, pairs: [] }
    const ps = [{ speaker: 'B', thai: 'ปวดหูตรงไหนคะ', english: 'Which part of your ear hurts?', prompt: 'Ask her which part of her ear hurts.', pairType: 'bridge', _semVerdicts: { cue: { key: 'x' }, nat: null } }]
    const res = c.thaiFinalCueListenerPass(ps, tr)
    T('A9', 'pass: fixed, verdict carried (no re-judge)', res.fixed.length === 1 && res.pairs[0].prompt === 'Ask him which part of his ear hurts.' && res.pairs[0]._semVerdicts.cue.key === c._semCacheKey('cue', res.pairs[0]) && c.thaiStaleCuePairs(res.pairs).length === 0, res) }
  // B
  { const res = c.thaiFinalParticlePass([{ speaker: 'B', thai: 'ลองลงน้ำยาตรงคราบนี้ดูก่อนนะค่ะ', english: 'Try putting the solution on this stain first.', pairType: 'bridge' }])
    T('B1', 'นะค่ะ → นะคะ on a B line', res.pairs[0].thai === 'ลองลงน้ำยาตรงคราบนี้ดูก่อนนะคะ', res.pairs[0].thai)
    const r2 = c.thaiFinalParticlePass([{ speaker: 'B', thai: 'ไปตลาดกันไหมค่ะ', english: 'Shall we go to the market?', pairType: 'bridge' }])
    T('B2', 'question ending ค่ะ → คะ', r2.pairs[0].thai === 'ไปตลาดกันไหมคะ', r2.pairs[0].thai)
    const r3 = c.thaiFinalParticlePass([{ speaker: 'A', thai: 'ไปตลาดครับ', english: 'To the market.', pairType: 'bridge' }])
    T('B3', 'A line unchanged', r3.fixed === 0 && r3.pairs[0].thai === 'ไปตลาดครับ', r3) }
  // D
  { const ps = [{ speaker: 'A', thai: 'นี่ครับ', pairType: 'bridge' }, { speaker: 'A', thai: 'นี่ครับ', pairType: 'bridge' }, { speaker: 'B', thai: 'ขอบคุณค่ะ', pairType: 'bridge' }]
    const res = c.thaiDropRepeatedBridges(ps.map(p => ({ ...p })))
    T('D1', 'a repeated bridge line is removed', res.pairs.length === 2 && res.dropped.length === 1, res) }
  // E
  { const kws = Array.from({ length: 35 }, (_, i) => ({ wordId: 90000 + i }))
    T('E1', 'planned 35, holds 35 → required 35', c.trackTargetsRequired('th', kws, [], c.makeTargetPlan(35, false)) === 35)
    T('E2', 'planned 35, holds 34 → not judged by the plan', c.trackTargetsRequired('th', kws.slice(1), [], c.makeTargetPlan(35, false)) !== 35)
    T('E3', 'plain 30 unchanged', c.trackTargetsRequired('th', kws.slice(0, 30), [], c.makeTargetPlan(30, false)) === 30) }
  // F
  const src = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
  T('F1', 'quota judges UNVERIFIED-only lines before removal, fail closed', /label: 'unverified-rejudge', failClosed: true/.test(src) && /UNVERIFIED_REJUDGE/.test(src))
  { const c2 = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true }); c2.localStorage.setItem('tt-th-rules816', 'off')
    const r0 = c2.thaiFinalParticlePass([{ speaker: 'B', thai: 'ลองดูก่อนนะค่ะ', english: 'Try it first.', pairType: 'bridge' }])
    T('F2', 'off switch: particle spelling left as before', r0.pairs[0].thai === 'ลองดูก่อนนะค่ะ', r0.pairs[0].thai)
  }
  out.forEach(l => console.log(l))
  console.log('\nv817 Thai rules: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
