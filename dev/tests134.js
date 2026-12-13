// v797 — the Thai server run's FINAL stage is inside the time budget too (live v796 log, 13 Dec: the line re-check ran 8:45–10:38, then 13 quota refills
// one after another 10:39–13:29, then coherence, and the run was stopped at 15 minutes with nothing saved).
//  A  a slow ending like that log (the final stage starts at 10:39 on the run's clock and every refill takes 40 s): the refills run several at once, stop at
//     the 12 minute mark, the optional coherence check is skipped, pronunciation and the final checks still run, and the track is returned and saved
//  B  last resort: a run still going at its hard stop returns the newest checkpoint of its track (marked not final) instead of nothing
//  C  no time pressure: nothing is skipped; the phone path never sets a budget
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const R = require('./benchmark/run')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 500) : '')) }
async function run(opts) {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const fx = R.loadFixture('th-daily-2026-10-08'), V = c.ttBenchApplyFixture(c.initVocab(), fx)
  const sim = R.simProvider(c, 'th', V, fx.targets.map(t => t.id), null, true)
  c.fetch = async (u, o) => { await new Promise(r => setTimeout(r, 20)); return sim(u, o) }
  c.appSleep = ms => new Promise(r => setTimeout(r, ms > 1000 ? 2 : ms))
  // the server engine has real timers (netlify/lib/engine.mjs); the harness runs every timer at once — a long one (the hard stop) gets a real timer here
  c.setTimeout = (f, ms, ...x) => { if (ms >= 5000) { const t = setTimeout(f, ms, ...x); if (t.unref) t.unref(); return t } Promise.resolve().then(() => f(...x)); return 0 }
  c.clearTimeout = t => { if (t) clearTimeout(t) }
  // the app's clock (inside the app only) can be moved forward
  c.ev('(function () { var r = Date.now; globalThis.__ttJump = 0; Date.now = function () { return r() + globalThis.__ttJump } })()')
  const jump = ms => c.ev('globalThis.__ttJump = ' + ms)
  const jumpBy = ms => c.ev('globalThis.__ttJump += ' + ms)
  // 1. the screen's payload, as the bench builds it
  const orig = c.thaiDailyFromTargets; let payload = null
  c.thaiDailyFromTargets = async o => { payload = o; return { track: null } }
  await c.ttBenchThaiDaily(fx, V, R.SIM_KEY, c.ev('GEMINI_DEFAULT_MODEL'), () => {}, c.aiBeginRun('daily-track'))
  c.thaiDailyFromTargets = orig
  // 2. a short track at the final stage (5 targets lose two of their three lines), refills that each take 40 s of the run's clock
  const eq = c.enforceTrackPairQuota; let cut = false
  c.enforceTrackPairQuota = async (track, adapter, ctx) => {
    if (opts.short && !cut && adapter.lang === 'th') { cut = true
      const lines = new Map()
      track.pairs.forEach(p => { if (p && c.classifyTrackPair(p) === 'TARGET' && p.targetId != null && !c.thaiIsBankLine(p)) lines.set(p.targetId, (lines.get(p.targetId) || []).concat([p])) })
      const drop = new Set([...lines.values()].filter(ls => ls.length >= 3).slice(0, 5).flatMap(ls => ls.slice(1)))
      track = { ...track, pairs: track.pairs.filter(p => !drop.has(p)) }
      if (opts.lateStart) { const qcAt = c.ev('TH_SERVER_RUN.qcAt'); jump(0); const now = c.ev('Date.now()'); jump(qcAt - 11 * 60000 + 10.65 * 60000 - now) }   // the final stage starts at 10:39
    }
    return eq(track, adapter, ctx)
  }
  const A = c.ev('TRACK_ADAPTERS').th, rec = A.recoverTargetPairs; let recIn = 0, recMax = 0, recs = 0
  A.recoverTargetPairs = async (...x) => { recs++; recIn++; recMax = Math.max(recMax, recIn)
    try { await new Promise(r => setTimeout(r, 30)); if (opts.slowRefill) jumpBy(40000); return await rec(...x) } finally { recIn-- } }
  const meta = A.finaliseMetadata; let metaCalls = 0
  A.finaliseMetadata = async (...x) => { metaCalls++; if (opts.hangMetadata) await new Promise(r => setTimeout(r, opts.hangMetadata)); return meta(...x) }
  let coh = 0; const mc = c.mainTrackCoherenceAudit; c.mainTrackCoherenceAudit = async (...x) => { coh++; return mc(...x) }
  const logs = [], t0 = Date.now()
  const runId = c.aiBeginRun('daily-track')
  const res = await c.thaiServerTrack({ ...payload, L: m => logs.push(String(m)), budget: opts.budget })
  const t = res && res.track
  return { ok: !!(t && t.pairs && t.pairs.length), t, ms: Date.now() - t0, recs, recMax, metaCalls, coh, logs, budget: logs.filter(l => /TIME_BUDGET/.test(l)),
    runAfter: c.ev('TH_SERVER_RUN === null') }
}
;(async () => {
  const a = await run({ short: true, lateStart: true, slowRefill: true })
  const has = k => a.budget.some(l => l.includes(k))
  if (process.env.DBG) console.log(a.recs, a.recMax, a.budget, a.logs.filter(l => /QUOTA RECOVERY/.test(l)).slice(0, 12))
  T('A1', 'a slow ending: the track is still returned (to be saved)', a.ok && !a.t.serverTimeSaved, { ok: a.ok, saved: a.t && a.t.serverTimeSaved, budget: a.budget })
  T('A2', 'the refills ran several at once (5 targets short → 5 requests in flight)', a.recMax >= 2, { recMax: a.recMax, recs: a.recs })
  T('A3', 'quota recovery stopped at the 12 minute mark (⏱ TIME_BUDGET) instead of running its later rounds', has('quota recovery stopped') && a.recs <= 10 && !a.logs.some(l => /not asked/.test(l)), { recs: a.recs, budget: a.budget })
  T('A4', 'the optional coherence check was skipped with a ⏱ TIME_BUDGET line (no judge call)', has('scene coherence check') && a.coh === 0, { coh: a.coh, budget: a.budget })
  T('A5', 'pronunciation / segmentation still ran on the final text', a.metaCalls >= 1, { meta: a.metaCalls })
  T('A6', 'the run state is cleared after a normal finish (the phone path sees no budget)', a.runAfter === true)
  const b = await run({ hangMetadata: 20000, budget: { qcMin: 11, finalMin: 12, hardMin: 0.2 } })
  if (process.env.DBG) console.log(b.ms, b.t && b.t.serverTimeSaved, b.budget)
  T('B1', 'last resort: a run still going at its hard stop returns its newest checkpoint, marked not final, well before the hung step ends', b.ok && !!b.t.serverTimeSaved && b.t.finalTrack === false && b.ms < 19000,
    { ok: b.ok, stage: b.t && b.t.serverTimeSaved, ms: b.ms })
  T('B2', 'it says so in the log, naming the stage it saved', b.budget.some(l => /saving the track as it stood after/.test(l)), b.budget)
  T('B3', 'the saved track covers the targets (it has its pairs)', b.ok && b.t.pairs.filter(p => p && p.targetId != null).length >= 60, b.t && b.t.pairs.length)
  const d = await run({})
  T('C1', 'no time pressure: nothing is skipped and the run finishes normally', d.ok && !d.budget.length && !d.t.serverTimeSaved && d.coh >= 1, { budget: d.budget, coh: d.coh })
  const phone = SRC.slice(SRC.indexOf('function thServerLeft'), SRC.indexOf('function thServerLeft') + 200)
  T('C2', 'off the server there is no budget (thServerLeft is Infinity while TH_SERVER_RUN is null)', /return r && r\[key\] \? r\[key\] - Date\.now\(\) : Infinity/.test(phone) && /let TH_SERVER_RUN = null/.test(SRC))
  console.log(out.join('\n') + '\n\nv797 Thai server final-stage budget: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1) })
