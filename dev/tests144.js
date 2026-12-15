// v806 — a line the naturalness judge rejects is first replaced by the judge's OWN correction ("alternative"), checked by the same gates
// (target kept, taught words only, acceptance contract) and the same two judges, fail closed. Only when that fails does the line go on to
// the paid rewrite, as before (owner, 15 Dec: "they must change errors right? make changes efficiently").
//  A  a usable correction keeps the line: replaced, not counted as a failure, one small extra judge round for the correction only
//  B  a correction is NOT used when it has an untaught word, loses the target, has the wrong speaker's particle, or the judges reject it
//  C  without opts.judgeFix, or with the per-device off switch, nothing changes
//  D  the four places that pay for rewrites opt in (early gate, its regeneration, main audit, quota recovery)
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 600) : '')) }
const KEY = 'AIzaSyTEST-harness-key-000000', MODEL = 'gemini-2.5-flash-lite'
const BAD = 'ผมไปที่นี่ครับ'
;(async () => {
  const run = async (alt, opts) => {
    const o = opts || {}
    const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
    c.appSleep = () => Promise.resolve()
    if (o.off) c.localStorage.setItem('tt-th-judgefix', 'off')
    const vocab = c.initVocab(), tg = vocab.find(w => w.thai === 'ไป')
    const asked = { nat: [], cue: [] }
    c.fetch = async (u, req) => {
      const body = JSON.parse(req.body), text = JSON.stringify(body)
      const lines = [...text.matchAll(/(\d+)\. (?:Prompt: [^\n]*?\\n\s*)?Thai: ([^\\]+?)(?:\\n|\s\(|$)/g)].map(m => ({ i: +m[1], th: m[2].trim() }))
      const isNat = /Scale: 5 natural/.test(text)
      ;(isNat ? asked.nat : asked.cue).push(lines.map(l => l.th))
      const arr = lines.map(l => isNat
        ? (l.th === BAD ? { i: l.i, s: 2, note: 'stiff', issue: 'SENTENCE_UNNATURAL', construction: 'ที่นี่', alternative: alt }
          : l.th === (o.rejectAlt || '\u0000') ? { i: l.i, s: 3, note: 'still odd', issue: 'SENTENCE_UNNATURAL', construction: 'อยากไป', alternative: '' }
          : { i: l.i, s: 5, note: '', issue: null, construction: '', alternative: '' })
        : { i: l.i, s: 5, thaiEnglishMatch: true, cueRepair: null })
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(arr) }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }) }
    }
    const pairs = [
      { thai: BAD, english: 'I go here.', prompt: 'Tell her you are going here.', speaker: 'A', speakerGender: 'm', _target: 'ไป', _targetSense: 'go', targetId: tg.id, pairType: 'content', _pairKey: 'k1', language: 'th' },
      { thai: 'คุณไปไหมคะ', english: 'Are you going?', prompt: 'Ask him if he is going.', speaker: 'B', speakerGender: 'f', _target: 'ไป', _targetSense: 'go', targetId: tg.id, pairType: 'content', _pairKey: 'k2', language: 'th' }]
    const logs = []
    const jf = o.noJf ? null : { vocab, cvCtx: c.buildThaiTrackVocabContext(vocab, [tg], []), existing: pairs, targetOf: () => tg, sceneNames: [] }
    const r = await c.finalPairSemanticAudit(pairs, KEY, MODEL, m => logs.push(m), { label: 'test', failClosed: true, judgeFix: jf })
    return { r, logs, asked, c }
  }
  // A
  const ALT = 'ผมอยากไปครับ'
  const a = await run(ALT)
  const k1 = a.r.pairs.find(p => p && p._pairKey === 'k1')
  T('A1', 'the rejected line is kept with the judge\'s correction (same slot, same key, marked _judgeFixed, VERIFIED)', k1 && k1.thai === ALT && k1._judgeFixed && k1._judgeFixed.from === BAD && k1._semanticState === 'VERIFIED' && a.r.pairs[0] === k1, a.r.pairs.map(p => p && p.thai))
  T('A2', 'it no longer counts as a failure: dropped 0, unnatural 0, failures empty, judgeFix fixed 1', a.r.stats.dropped === 0 && a.r.stats.unnatural === 0 && a.r.stats.failures.length === 0 && a.r.stats.judgeFix.fixed === 1, a.r.stats.judgeFix)
  T('A3', 'the correction gets words and a reading from the dictionary (no paid segmentation)', k1 && k1.words.length >= 3 && k1.words.map(w => w.p).join('') === ALT && /phǒm/.test(k1.phonetic), k1 && [k1.words, k1.phonetic])
  T('A4', 'the extra cost is one judge round for the correction only (2 naturalness + 2 cue requests in all)', a.asked.nat.length === 2 && a.asked.cue.length === 2 && a.asked.nat[1].length === 1 && a.asked.nat[1][0] === ALT, a.asked)
  T('A5', 'the log shows the fix', a.logs.some(l => /JUDGE_FIX \[ไป\] ผมไปที่นี่ครับ → ผมอยากไปครับ/.test(l)) && a.logs.some(l => /JUDGE_FIX \(test\): 1\/1/.test(l)), a.logs.filter(l => /JUDGE/.test(l)))
  // B
  const drops = (x, why) => !x.r.pairs.some(p => p && p._pairKey === 'k1') && x.r.stats.dropped === 1 && x.r.stats.judgeFix && x.r.stats.judgeFix.fixed === 0 && Object.keys(x.r.stats.judgeFix.skipped).some(k => why.test(k))
  const b1 = await run('ฉันไปครับ')
  T('B1', 'a correction with an untaught word (ฉัน is still new) is not used: the line goes to the rewrite as before', drops(b1, /CLOSED_VOCAB/), b1.r.stats.judgeFix)
  const b2 = await run('ผมอยากมาครับ')
  T('B2', 'a correction that loses the target (ไป) is not used', drops(b2, /target missing/), b2.r.stats.judgeFix)
  const b3 = await run('ผมอยากไปค่ะ')
  T('B3', 'a correction with the other speaker\'s particle (ค่ะ for a man) is not used', drops(b3, /SPEAKER_REGISTER/), b3.r.stats.judgeFix)
  const b4 = await run(ALT, { rejectAlt: ALT })
  T('B4', 'a correction the judges reject in turn is not used (fail closed)', drops(b4, /judges rejected/) && b4.asked.nat.length === 2, b4.r.stats.judgeFix)
  const b5 = await run('')
  T('B5', 'no correction from the judge: dropped exactly as before, no extra request', !b5.r.pairs.some(p => p && p._pairKey === 'k1') && b5.r.stats.dropped === 1 && !b5.r.stats.judgeFix && b5.asked.nat.length === 1, b5.r.stats.judgeFix)
  // C
  const c1 = await run(ALT, { noJf: true })
  T('C1', 'without opts.judgeFix the audit is unchanged (dropped, one judge round)', !c1.r.pairs.some(p => p && p._pairKey === 'k1') && c1.r.stats.dropped === 1 && !c1.r.stats.judgeFix && c1.asked.nat.length === 1, c1.r.stats)
  const c2 = await run(ALT, { off: true })
  T('C2', 'the per-device switch tt-th-judgefix=off turns it off', !c2.r.pairs.some(p => p && p._pairKey === 'k1') && !c2.r.stats.judgeFix && c2.asked.nat.length === 1, c2.r.stats.judgeFix)
  // D
  const src = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
  const optIn = lbl => new RegExp("label: '" + lbl + "'[^)]*judgeFix:").test(src)
  T('D1', 'early gate, its regeneration, the main audit and quota recovery pass judgeFix', ['early-generation', 'early-regeneration', 'main', 'quota-recovery'].every(optIn), ['early-generation', 'early-regeneration', 'main', 'quota-recovery'].map(l => l + ':' + optIn(l)))
  T('D2', 'the late audits (final snapshot, cue revalidation) do not change text', !optIn('final-snapshot') && !/label: label \|\| 'cue-revalidation'[^)]*judgeFix/.test(src))
  out.forEach(l => console.log(l))
  console.log('\nv806 judge correction first: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
