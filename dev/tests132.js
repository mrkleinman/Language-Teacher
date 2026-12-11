// v794 — the Thai server track writes a WAVE of targets at once (genOpts.concurrency); the phone (no option) keeps writing them one by one.
// Simulated network (benchmark/run.js simProvider): the same fixture, once per mode.
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const R = require('./benchmark/run')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 400) : '')) }
async function run(conc) {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const fx = R.loadFixture('th-daily-2026-10-08'), V = c.ttBenchApplyFixture(c.initVocab(), fx)
  const sim = R.simProvider(c, 'th', V, fx.targets.map(t => t.id), null, true)
  let writerIn = 0, writerMax = 0, writers = 0, sleeps5000 = 0; const inK = {}, maxK = {}
  c.fetch = async (u, o) => {
    let q = ''; try { q = JSON.parse(o.body).contents.map(x => x.parts.map(p => p.text).join('')).join('\n') } catch (e) {}
    const w = /How spoken Thai works/.test(q)
    if (w) { writers++; writerIn++; writerMax = Math.max(writerMax, writerIn) }
    const kind = /A Thai lesson track: a man/.test(q) ? 'cue' : /Evaluate this Thai language learning group/.test(q) ? 'group' : /Rate how well each Thai sentence matches its prompt/.test(q) && /Batch|1\. Prompt:/.test(q) ? 'pm' : /Y_bridge|GAP 1 /.test(q) ? 'bridge' : 'other'
    inK[kind] = (inK[kind] || 0) + 1; maxK[kind] = Math.max(maxK[kind] || 0, inK[kind])
    await new Promise(r => setTimeout(r, 30))
    try { return await sim(u, o) } finally { if (w) writerIn--; inK[kind]-- }
  }
  c.appSleep = ms => { if (ms === 5000) sleeps5000++; return new Promise(r => setTimeout(r, ms > 1000 ? 2 : ms)) }
  const orig = c.thaiDailyFromTargets
  c.thaiDailyFromTargets = o => orig(conc ? { ...o, concurrency: conc, throttleMs: 0 } : o)
  const runId = c.aiBeginRun('daily-track')
  const res = await c.ttBenchThaiDaily(fx, V, R.SIM_KEY, c.ev('GEMINI_DEFAULT_MODEL'), () => {}, runId)
  const t = res && res.track
  return { maxK, ok: !!t, ids: t ? t.pairs.map(p => p.targetId) : [], n: t ? t.pairs.length : 0, writerMax, writers, sleeps5000 }
}

// E — the yes-and bridges: a server run asks for the gaps in groups of 7, all at once (live 11 Dec: 28 gaps in one Haiku request were cut off)
async function bridgeRun(chunk) {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const V = c.initVocab()
  const pairs = Array.from({ length: 21 }, (_, i) => ({ speaker: 'A', thai: 'ผมไปตลาดครับ' + i, english: 'I go to the market.', prompt: 'Say you go to the market', pairType: 'content', targetId: 100 + i, _pairKey: 'k' + i }))
  const calls = []; let inflight = 0, maxIn = 0
  c.geminiRequest = async (o) => { const q = o.messages[0].content; if (o.stage !== 'Y_bridge') return '{}'; calls.push((q.match(/GAP \d+ /g) || []).length); inflight++; maxIn = Math.max(maxIn, inflight); await new Promise(r => setTimeout(r, 20)); inflight--; return JSON.stringify({ bridges: [] }) }
  await c.thaiYesAndBridges(pairs, V, { apiKey: 'k', model: 'm', targets: [], chunk }, () => {})
  return { first: calls.slice(0, 3), maxIn, n: calls.length }
}
;(async () => {
  const a = await run(0), b = await run(5)
  T('A1', 'both modes produce a track', a.ok && b.ok, { a: a.ok, b: b.ok })
  T('A2', 'the phone path (no option) writes one target at a time and keeps its 5 s pauses', a.writerMax === 1 && a.sleeps5000 >= 25, { max: a.writerMax, sleeps: a.sleeps5000 })
  T('B1', 'the server path writes 5 targets at once (5 writer requests in flight) and has no 5 s pause', b.writerMax === 5 && b.sleeps5000 === 0, { max: b.writerMax, sleeps: b.sleeps5000 })
  T('B2', 'the server track has the same number of pairs and the same target order as the sequential one', b.n === a.n && JSON.stringify(b.ids) === JSON.stringify(a.ids), { an: a.n, bn: b.n })
  T('B3', 'the later checks also run several requests at once on the server (cue-fidelity batches and group judging) and one at a time on the phone', (b.maxK.cue || 0) > 1 && (b.maxK.group || 0) > 1 && (a.maxK.cue || 0) <= 1 && (a.maxK.group || 0) <= 1, { a: a.maxK, b: b.maxK })
  const e0 = await bridgeRun(0), e7 = await bridgeRun(7)
  T('E1', 'phone: all 20 gaps in ONE request; server: groups of at most 7, three at once', e0.first[0] === 20 && e0.maxIn === 1 && e7.first.every(n => n <= 7) && e7.first.length === 3 && e7.maxIn === 3, { e0, e7 })
  const loop = SRC.slice(SRC.indexOf('const _waveN = '), SRC.indexOf("end of this wave's targets"))
  T('C1', 'waves start at multiples of the wave size, which never exceeds 6', /_w0 \+= _waveN/.test(loop) && /Math\.min\(6,/.test(loop))
  T('C2', 'wave results are taken in target order (one for-loop over the wave, with the unchanged per-target steps)', /for \(let _k = 0; _k < _waveIdx\.length; _k\+\+\)/.test(loop) && /let lines = _waveLines\[_k\]/.test(loop))
  const srv = SRC.slice(SRC.indexOf('async function thaiServerTrack('), SRC.indexOf('async function jazhServerFinish('))
  T('D1', 'thaiServerTrack asks for 5 at once and no pause', /throttleMs: 0, concurrency: 5/.test(srv))
  console.log(out.join('\n') + '\n\nv794 Thai waves: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1) })
