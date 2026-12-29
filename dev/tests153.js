// v831 — Thai rules in code from the owner's review of the 18-23 Dec server tracks (no paid call):
//  A  a greeting / goodbye cue refers to the person spoken to ("Tell him it has been a long time" on Somchai's line to Nida → her)
//  B  "Say he thinks …" on the speaker's own first-person line → "Say you think …"
//  C  "they" left where the line speaks to "you" ("…, they know, …") → you
//  D  a speaker who calls the listener by the speaker's OWN name (Thai + English) → the listener's name
//  E  a space inside a numbered thing ("รถเมล์สาย แปด") is closed
//  F  a bridge line that repeats ANY earlier line is removed (not only the line right before it)
//  G  the coherence label says which section failed when the overall score is at the threshold; off switch tt-th-rules831=off
'use strict'
const path = require('path')
const { load } = require('./harness')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 600) : '')) }
;(async () => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  let r
  // B
  r = c.thaiCueSelfFix('Say he thinks they should buy new boxing gloves because repairing is not worth it.', 'A', 'ซื้อนวมใหม่เลยครับ ซ่อมไม่คุ้มครับ', "Let's just buy new gloves, repairing isn't worth it.")
  T('B1', 'Say he thinks → Say you think', r === 'Say you think they should buy new boxing gloves because repairing is not worth it.', r)
  r = c.thaiCueSelfFix('Say he punched really hard.', 'A', 'เขาต่อยแรงมากเลยครับ', 'He punched really hard.')
  T('B2', 'a real third person (เขา / He): unchanged', r === 'Say he punched really hard.', r)
  r = c.thaiCueSelfFix('Say she is tired and needs her bag.', 'B', 'ฉันเหนื่อยค่ะ ต้องเอากระเป๋าค่ะ', "I'm tired, I need my bag.")
  T('B3', 'B: she is … her → you are … your', r === 'Say you are tired and needs your bag.' || r === 'Say you are tired and needs your bag.', r)
  r = c.thaiCueSelfFix('Say he likes it.', 'B', 'ชอบค่ะ', 'I like it.')
  T('B4', 'pronoun of the other gender: unchanged', r === 'Say he likes it.', r)
  // C
  r = c.thaiCueTheyFix("Say you've already had lunch, they know, and you're still not hungry at all.", "I've already had lunch, you know, and I'm still not hungry at all.")
  T('C1', 'they know → you know', r === "Say you've already had lunch, you know, and you're still not hungry at all.", r)
  r = c.thaiCueTheyFix('Say you can see the blood already, they really have to go to the doctor now.', 'I can see the blood already, you really have to go to the doctor now.')
  T('C2', 'they really have to → you', r === 'Say you can see the blood already, you really have to go to the doctor now.', r)
  r = c.thaiCueTheyFix('Say your friends think they should leave.', 'My friends think we should leave, you know.')
  T('C3', 'a group in the cue: unchanged', r === 'Say your friends think they should leave.', r)
  r = c.thaiCueTheyFix('Say they are closed today.', 'They are closed today.')
  T('C4', 'the English has they: unchanged', r === 'Say they are closed today.', r)
  // D
  const ents = [{ surface: 'สมชาย', en: 'Somchai', speaker: 'A' }, { surface: 'นิดา', en: 'Nida', speaker: 'B' }]
  r = c.thaiOwnNameAddressFix({ speaker: 'B', thai: 'นิดาเตรียมอะไรบ้างคะ', english: 'What are you preparing, Nida?' }, ents)
  T('D1', 'Nida asking "Nida" → Somchai', r && r.thai === 'สมชายเตรียมอะไรบ้างคะ' && r.english === 'What are you preparing, Somchai?', r)
  r = c.thaiOwnNameAddressFix({ speaker: 'B', thai: 'นิดาก็อยากออกกำลังกายด้วยค่ะ', english: 'I want to exercise too.' }, ents)
  T('D2', 'own name as "I" (normal Thai): unchanged', r === null, r)
  r = c.thaiOwnNameAddressFix({ speaker: 'A', thai: 'วันนี้ผมจะใส่นวมซ้อมกับนิดาครับ', english: "Today I'm going to spar with Nida." }, ents)
  T('D3', "the listener's name: unchanged", r === null, r)
  // E
  r = c.thaiNumberSpaceFix('ได้ค่ะ รถเมล์สาย แปดไปถึงตลาดเลยค่ะ'); T('E1', 'สาย แปด → สายแปด', r === 'ได้ค่ะ รถเมล์สายแปดไปถึงตลาดเลยค่ะ', r)
  r = c.thaiNumberSpaceFix('ไม่เยอะค่ะ สองคน'); T('E2', 'an ordinary space: unchanged', r === 'ไม่เยอะค่ะ สองคน', r)
  // A, F and the pass
  const tr = { sceneContract: { allowedSceneEntities: ents.map(e => ({ ...e })) }, scene: { characterA: 'Somchai, a Thai man', characterB: 'Nida, a Thai woman' } }
  const ps = [
    { speaker: 'A', thai: 'ไม่ได้เจอกันตั้งนานครับ', english: 'Long time no see.', prompt: 'Tell him it has been a long time.', pairType: 'framing', _semVerdicts: { cue: { ok: true, key: 'x' }, nat: null } },
    { speaker: 'B', thai: 'ไม่ได้เจอกันตั้งนานค่ะ', english: 'Long time no see.', prompt: 'Tell him it has been a long time.', pairType: 'framing' },
    { speaker: 'A', thai: 'งั้นไปท่าเรือกันเลยนะครับ', english: "Then let's go to the pier right away.", prompt: "Suggest going to the pier.", pairType: 'bridge' },
    { speaker: 'B', thai: 'นิดาเตรียมอะไรบ้างคะ', english: 'What are you preparing, Nida?', prompt: 'Ask Somchai what he needs to prepare.', targetId: 1086 },
    { speaker: 'A', thai: 'ผมขึ้นรถเมล์สาย แปดครับ', english: 'I take bus number eight.', prompt: 'Say you take bus number eight.', targetId: 5 },
    { speaker: 'B', thai: 'งั้นไปท่าเรือกันเลยนะคะ', english: "Then let's go to the pier right away.", prompt: 'Agree to go to the pier.', pairType: 'bridge' }]
  const res = c.thaiFinalRules831Pass(ps, tr)
  const P = res.pairs
  T('A1', 'framing cue: him → her on A, him kept on B', P[0].prompt === 'Tell her it has been a long time.' && P[1].prompt === 'Tell him it has been a long time.', P.slice(0, 2).map(x => x.prompt))
  T('A2', 'framing cue: verdict carried with the new key', P[0]._semVerdicts.cue.key === c._semCacheKey('cue', P[0]), P[0]._semVerdicts)
  T('D4', 'pass: own name fixed in Thai and English', P[3].thai === 'สมชายเตรียมอะไรบ้างคะ' && P[3].english === 'What are you preparing, Somchai?', P[3])
  T('E3', 'pass: number space closed', P[4].thai === 'ผมขึ้นรถเมล์สายแปดครับ', P[4].thai)
  T('F1', 'pass: a bridge repeating an earlier (not adjacent) line is removed', P.length === 5 && !P.some((x, i) => i > 2 && /ท่าเรือ/.test(x.thai)), P.map(x => x.thai))
  T('F2', 'pass: counts', res.fixed.framingCue === 1 && res.fixed.ownName === 1 && res.fixed.numSpace === 1 && res.fixed.bridgeRepeat === 1, res.fixed)
  // G
  const lab = c.mainCoherenceLabel({ state: 'VERIFIED', passed: false, overall: 3, threshold: 3, sectionScores: [{ sceneId: 'S1', score: 4 }, { sceneId: 'S8', score: 2 }, { sceneId: 'S9', score: 2 }] })
  T('G1', 'FAIL at the threshold names the failing sections', /^FAIL overall 3\/5 \(threshold 3\) · fails because S8=2 S9=2 scored below 3/.test(lab), lab)
  const lab2 = c.mainCoherenceLabel({ state: 'VERIFIED', passed: false, overall: 1, threshold: 3, sectionScores: [{ sceneId: 'S1', score: 1 }] })
  T('G2', 'FAIL below the threshold: as before', /^FAIL overall 1\/5 \(threshold 3\) · S1=1$/.test(lab2), lab2)
  // off switch + call site
  const src = require('fs').readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
  T('H1', 'finaliser runs the pass behind tt-th-rules831', /thaiRules831On\(\)\) \{ const r8 = thaiFinalRules831Pass\(t\.pairs, t\)/.test(src) && src.indexOf('thaiFinalRules831Pass(t.pairs') < src.indexOf('FINAL_LINE_TEXT frozen'))
  c.localStorage.setItem('tt-th-rules831', 'off'); T('H2', 'off switch', c.thaiRules831On() === false); c.localStorage.removeItem('tt-th-rules831')
  out.forEach(l => console.log(l))
  console.log('v831 Thai rules: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
