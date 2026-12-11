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
  let writerIn = 0, writerMax = 0, writers = 0, sleeps5000 = 0
  c.fetch = async (u, o) => {
    let q = ''; try { q = JSON.parse(o.body).contents.map(x => x.parts.map(p => p.text).join('')).join('\n') } catch (e) {}
    const w = /How spoken Thai works/.test(q)
    if (w) { writers++; writerIn++; writerMax = Math.max(writerMax, writerIn) }
    await new Promise(r => setTimeout(r, 30))
    try { return await sim(u, o) } finally { if (w) writerIn-- }
  }
  c.appSleep = ms => { if (ms === 5000) sleeps5000++; return new Promise(r => setTimeout(r, ms > 1000 ? 2 : ms)) }
  const orig = c.thaiDailyFromTargets
  c.thaiDailyFromTargets = o => orig(conc ? { ...o, concurrency: conc, throttleMs: 0 } : o)
  const runId = c.aiBeginRun('daily-track')
  const res = await c.ttBenchThaiDaily(fx, V, R.SIM_KEY, c.ev('GEMINI_DEFAULT_MODEL'), () => {}, runId)
  const t = res && res.track
  return { ok: !!t, ids: t ? t.pairs.map(p => p.targetId) : [], n: t ? t.pairs.length : 0, writerMax, writers, sleeps5000 }
}
;(async () => {
  const a = await run(0), b = await run(3)
  T('A1', 'both modes produce a track', a.ok && b.ok, { a: a.ok, b: b.ok })
  T('A2', 'the phone path (no option) writes one target at a time and keeps its 5 s pauses', a.writerMax === 1 && a.sleeps5000 >= 25, { max: a.writerMax, sleeps: a.sleeps5000 })
  T('B1', 'the server path writes 3 targets at once (3 writer requests in flight) and has no 5 s pause', b.writerMax === 3 && b.sleeps5000 === 0, { max: b.writerMax, sleeps: b.sleeps5000 })
  T('B2', 'the server track has the same number of pairs and the same target order as the sequential one', b.n === a.n && JSON.stringify(b.ids) === JSON.stringify(a.ids), { an: a.n, bn: b.n })
  const loop = SRC.slice(SRC.indexOf('const _waveN = '), SRC.indexOf("end of this wave's targets"))
  T('C1', 'waves start at multiples of the wave size, which never exceeds 4', /_w0 \+= _waveN/.test(loop) && /Math\.min\(4,/.test(loop))
  T('C2', 'wave results are taken in target order (one for-loop over the wave, with the unchanged per-target steps)', /for \(let _k = 0; _k < _waveIdx\.length; _k\+\+\)/.test(loop) && /let lines = _waveLines\[_k\]/.test(loop))
  const srv = SRC.slice(SRC.indexOf('async function thaiServerTrack('), SRC.indexOf('async function jazhServerFinish('))
  T('D1', 'thaiServerTrack asks for 4 at once and no pause', /throttleMs: 0, concurrency: 4/.test(srv))
  console.log(out.join('\n') + '\n\nv794 Thai waves: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1) })
