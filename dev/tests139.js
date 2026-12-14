// v801 — a server run is never cut off by the per-track request / cost limit (owner, 14 Dec: "don't cut it cause it overspent, fix it later, let it run first");
// the 13.5 minute emergency save now fills romaji locally and leaves out lines with no English or cue; a wrong-speaker recovery line is fixed locally.
//  A  the limit: on the phone it still stops the run (TRACK_LIMIT, latched); inside a server job (all three languages' entry points) it only notes the first time it was passed
//  B  the log says so: a 💸 COST_LIMIT_PASSED line next to the 💰 COST lines
//  C  the emergency save tidy: romaji from the lexicon, lines without English / cue left out, the logged counts
//  D  quota recovery turns a wrong-speaker candidate into the right speaker's line before the gates
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 500) : '')) }
const HAIKU = 'claude-haiku-5-5'
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => JSON.parse(JSON.stringify(body)) })
const okMsg = text => resp(200, { id: 'm', type: 'message', role: 'assistant', model: HAIKU, stop_reason: 'end_turn', stop_details: null, content: [{ type: 'text', text }], usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } })
;(async () => {
  // A — through the real transport, limit of 3 requests
  const run = async (inServer, calls) => {
    const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true }); let sent = 0
    c.appSleep = () => Promise.resolve()
    c.fetch = async () => { sent++; return okMsg('[]') }
    c.aiSetGenerationPreference({ model: HAIKU, limitUsd: 1, limitRequests: 10 }); c.aiSetAnthropicAccess('code')
    const runId = c.aiBeginRun('daily-track'); const errs = []; const log = []
    const go = async () => {
      for (let i = 0; i < calls; i++) {
        try { await c.geminiRequest({ apiKey: 'AIzaSyTEST-harness-key-000000', model: 'gemini-2.5-flash-lite', messages: [{ role: 'user', content: 'You write Pimsleur-style Thai lessons. Write one exchange ' + i }], maxTokens: 1200, stage: 'A_generation' }) } catch (e) { errs.push(e) }
      }
      c.thServerCostLog(m => log.push(m))
    }
    if (inServer) await c.aiServerJob(go); else await go()
    return { sent, errs, log, latched: c.ev('AI_ANTHROPIC_LATCH.size'), jobs: c.ev('AI_SERVER_JOBS') }
  }
  const a1 = await run(false, 14)
  T('A1', 'on the phone the limit still stops the run: 10 requests sent, then TRACK_LIMIT and nothing more', a1.sent === 10 && a1.errs.length === 4 && a1.errs.every(e => e && e.fatalProvider) && a1.latched === 1, { sent: a1.sent, errs: a1.errs.length })
  const a2 = await run(true, 14)
  T('A2', 'in a server job the same limit does not stop anything: all 14 requests are sent, no error, nothing latched', a2.sent === 14 && a2.errs.length === 0 && a2.latched === 0, { sent: a2.sent, errs: a2.errs.map(e => e && e.message) })
  T('A3', 'the server-job flag is cleared when the job ends', a2.jobs === 0)
  T('A4', 'Thai, Japanese and Mandarin server entry points all run inside aiServerJob', /async function thaiServerTrack\(o\) \{ return aiServerJob\(/.test(SRC) && /async function jaServerTrack\(o\) \{ return aiServerJob\(/.test(SRC) && /async function zhServerTrack\(o\) \{ return aiServerJob\(/.test(SRC))
  // B
  T('B1', 'the log carries one 💸 COST_LIMIT_PASSED line (first passed at request 10) before the 💰 COST lines', a2.log.filter(l => /COST_LIMIT_PASSED/.test(l)).length === 1 && /at 10 requests/.test(a2.log.find(l => /COST_LIMIT_PASSED/.test(l)) || '') && a2.log.findIndex(l => /COST_LIMIT_PASSED/.test(l)) < a2.log.findIndex(l => /💰 COST total/.test(l)), a2.log.slice(0, 3))
  T('B2', 'a run that never passed the limit has no such line', !a1.log.some(l => /COST_LIMIT_PASSED/.test(l)))
  // C
  const c3 = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const vocab = c3.initVocab ? c3.initVocab() : []
  const th = vocab.filter(w => w.thai).slice(0, 4)
  const mkp = (w, extra) => ({ thai: w.thai + 'ครับ', english: 'a line', prompt: 'Say it.', speaker: 'A', ...extra })
  const pairs = [mkp(th[0]), mkp(th[1], { english: '' }), mkp(th[2], { prompt: '   ' }), mkp(th[3], { phonetic: 'x' }), { thai: '', english: '', prompt: '' }]
  const logs = []
  const tr = c3.thServerSaveTidy({ pairs }, { vocab }, m => logs.push(m))
  T('C1', 'a spoken line with no English, and one with no cue, are left out (2 of 5); a non-Thai placeholder row stays', tr.pairs.length === 3 && !tr.pairs.some(p => p.thai === th[1].thai + 'ครับ') && !tr.pairs.some(p => p.thai === th[2].thai + 'ครับ'), tr.pairs.map(p => p.thai))
  T('C2', 'the lines kept have romaji filled in from the lexicon (the one that had its own keeps it)', tr.pairs.filter(p => p.thai).every(p => String(p.phonetic || '').trim()) && tr.pairs.find(p => p.thai === th[3].thai + 'ครับ').phonetic.length > 0, tr.pairs.map(p => p.phonetic))
  T('C3', 'the log says what was left out and what was filled', logs.some(l => /left out 2 line/.test(l)) && logs.some(l => /romaji filled locally/.test(l)), logs)
  T('C4', 'the emergency-save branch calls the tidy before the cost lines', /track = thServerStamp\(track, o\)\n\s+track = thServerSaveTidy\(track, o, L\)\n\s+thServerCostLog\(L\); Q\.log\(L\)/.test(SRC))
  // D
  T('D1', 'quota recovery moves a wrong-speaker candidate to the needed speaker (thaiSwapSpeakerLine) and logs SPEAKER_TURN_LOCAL_FIX, before the gates run', /if \(_needSp && slots\.length === 1\) \{\s+let _swapped = 0\s+cands = cands\.map\(x => \{ if \(x\.speaker === _needSp \|\| !thaiTargetPresent\(x\.thai, kw\.thai, c\.vocab\)\) return x; _swapped\+\+; const y = thaiSwapSpeakerLine\(x, _needSp\)/.test(SRC) && SRC.indexOf('SPEAKER_TURN_LOCAL_FIX') < SRC.indexOf("TRACK_ADAPTERS.th.hardProblems(p, c).forEach"))
  const sw = c3.thaiSwapSpeakerLine({ thai: 'ผมไปตลาดครับ', english: 'I go to the market.', prompt: 'Say it.', speaker: 'A' }, 'B')
  T('D2', 'thaiSwapSpeakerLine gives the woman\'s line: speaker B, ค่ะ, a cleared pronunciation to be rebuilt', sw.speaker === 'B' && /ค่ะ$|คะ$/.test(sw.thai.replace(/\s+/g, '')) && sw.phonetic === '', sw.thai)
  out.forEach(l => console.log(l))
  console.log('\nv801 server runs are not cut off by the limit; emergency save tidy; local speaker fix: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
