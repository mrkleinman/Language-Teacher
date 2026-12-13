// v796 — the Thai server run (15 minute limit) does not wait for the early semantic gate (it judges a batch while the next wave is written), rewrites the
// rejected targets of a batch at once, and skips the optional later steps once its time budget (deadline) is spent, so the track is always saved.
// The phone path (no options) is unchanged: the gate is awaited, rejected targets are rewritten one by one, nothing is skipped.
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const R = require('./benchmark/run')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 400) : '')) }
async function run(opts) {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const fx = R.loadFixture('th-daily-2026-10-08'), V = c.ttBenchApplyFixture(c.initVocab(), fx)
  const sim = R.simProvider(c, 'th', V, fx.targets.map(t => t.id), null, true)
  let writerIn = 0, writerStarts = 0; const kinds = {}
  c.fetch = async (u, o) => {
    let q = ''; try { q = JSON.parse(o.body).contents.map(x => x.parts.map(p => p.text).join('')).join('\n') } catch (e) {}
    const w = /How spoken Thai works/.test(q)
    const kind = /A Thai lesson track: a man/.test(q) ? 'cue' : /Evaluate this Thai language learning group/.test(q) ? 'group' : /Rate how well each Thai sentence matches its prompt/.test(q) && /Batch|1\. Prompt:/.test(q) ? 'pm' : 'other'
    kinds[kind] = (kinds[kind] || 0) + 1
    if (w) { writerIn++; writerStarts++ }
    await new Promise(r => setTimeout(r, 30))
    try { return await sim(u, o) } finally { if (w) writerIn-- }
  }
  c.appSleep = ms => new Promise(r => setTimeout(r, ms > 1000 ? 2 : ms))
  // the early gate rejects the first line of three targets in its FIRST batch, so their slots are rewritten
  const fpsa = c.finalPairSemanticAudit; let earlyCalls = 0, earlyOverlap = 0, rejected = 0
  c.finalPairSemanticAudit = async (pairs, k, m, lg, o) => {
    const early = o && o.label === 'early-generation'
    const ws0 = writerStarts
    if (early) earlyCalls++
    const r = await fpsa(pairs, k, m, lg, o)
    if (early && writerStarts > ws0) earlyOverlap++      // a writer request started while this batch was being judged
    if (early && opts.reject && !rejected) {
      const seen = new Set()
      r.pairs = r.pairs.map(p => { if (!p || seen.size >= 3 || seen.has(p.targetId) || c.thaiIsBankLine(p)) return p; seen.add(p.targetId); rejected++
        r.stats.failures.push({ thai: p.thai, code: 'UNNATURAL', reason: 'test rejection' }); return null })
    }
    return r
  }
  const gwl = c.generateWordLines; let regenIn = 0, regenMax = 0, regens = 0
  c.generateWordLines = async (tg, ...rest) => {
    const re = tg && tg._stage === 'early-regeneration'
    if (re) { regens++; regenIn++; regenMax = Math.max(regenMax, regenIn) }
    try { return await gwl(tg, ...rest) } finally { if (re) regenIn-- }
  }
  // the clock jumps past the budget after the 3rd group verdict (inside the app only): the groups still queued must be released, not waited for
  let groupCalls = 0
  if (opts.jumpAfterGroups) {
    c.ev('(function () { var r = Date.now; globalThis.__ttJump = 0; Date.now = function () { return r() + globalThis.__ttJump } })()')
    const qe = c._qrEvaluateGroup
    c._qrEvaluateGroup = async (...x) => { const v = await qe(...x); if (++groupCalls === opts.jumpAfterGroups) c.ev('globalThis.__ttJump = 3600000'); return v }
  }
  const orig = c.thaiDailyFromTargets
  c.thaiDailyFromTargets = o => orig(opts.conc ? { ...o, concurrency: opts.conc, throttleMs: 0, deadline: opts.deadline || undefined } : o)
  const logs = []
  const runId = c.aiBeginRun('daily-track')
  const res = await c.ttBenchThaiDaily(fx, V, R.SIM_KEY, c.ev('GEMINI_DEFAULT_MODEL'), m => logs.push(String(m)), runId)
  const t = res && res.track
  return { ok: !!t, targets: t ? [...new Set(t.pairs.map(p => p.targetId).filter(x => x != null))].length : 0, earlyCalls, earlyOverlap, rejected, regens, regenMax, kinds,
    budget: logs.filter(l => /TIME_BUDGET/.test(l)), logs, groupCalls }
}
;(async () => {
  const a = await run({ reject: true }), b = await run({ conc: 5, reject: true })
  T('A1', 'both modes produce a track that covers every target', a.ok && b.ok && a.targets === b.targets && a.targets >= 25, { a: a.targets, b: b.targets })
  T('A2', 'the test rejection reached the gate in both modes (3 lines → 3 targets rewritten)', a.rejected === 3 && b.rejected === 3 && a.regens >= 3 && b.regens >= 3, { a: [a.rejected, a.regens], b: [b.rejected, b.regens] })
  T('A3', 'phone: the gate is awaited (never judged while a writer request is out) and the rejected targets are rewritten one by one', a.earlyCalls > 0 && a.earlyOverlap === 0 && a.regenMax === 1, { calls: a.earlyCalls, overlap: a.earlyOverlap, max: a.regenMax })
  T('A4', 'server: the gate judges a batch while the next wave is written, and rewrites the rejected targets at once', b.earlyCalls > 0 && b.earlyOverlap > 0 && b.regenMax >= 2, { calls: b.earlyCalls, overlap: b.earlyOverlap, max: b.regenMax })
  T('A5', 'no time budget, no skipped step (phone and server)', !a.budget.length && !b.budget.length, { a: a.budget, b: b.budget })
  const d = await run({ conc: 5, deadline: Date.now() - 1 })
  T('B1', 'budget already spent: the track is still made and covers every target', d.ok && d.targets === a.targets, { ok: d.ok, t: d.targets })
  T('B2', 'budget spent: the bridges, the cue pass, the prompt check and the group judging are skipped, each with a ⏱ TIME_BUDGET line',
    ['yes-and bridges', 'cue / English accuracy pass', 'prompt alignment check', 'groups not judged again'].every(k => d.budget.some(l => l.includes(k))) && !(d.kinds.group || 0) && !(d.kinds.cue || 0) && (d.kinds.pm || 0) < (b.kinds.pm || 0),
    { budget: d.budget, kinds: d.kinds, serverKinds: b.kinds })
  const j = await run({ conc: 5, deadline: Date.now() + 10 * 60 * 1000, jumpAfterGroups: 3 })
  const jl = j.budget.find(l => /groups not judged again/.test(l)) || ''
  T('B3', 'budget spent DURING the group judging: the judging stops there (no wait on the queued groups) and the track is still made', j.ok && j.targets === a.targets && /TIME_BUDGET: \d+ of \d+ groups not judged again/.test(jl) && j.groupCalls < 28 && !j.budget.some(l => /yes-and|cue \//.test(l)),
    { ok: j.ok, t: j.targets, groupCalls: j.groupCalls, budget: j.budget })
  const srv = SRC.slice(SRC.indexOf('async function thaiServerTrack('), SRC.indexOf('async function jazhServerFinish('))
  T('C1', 'thaiServerTrack gives the first stages a time budget (v797: 11 minutes, see tests134 for the final stage)', /deadline: run\.qcAt/.test(srv) && /qcMin: 11, finalMin: 12, hardMin: 13\.5/.test(SRC))
  console.log(out.join('\n') + '\n\nv796 Thai server time budget + background gate: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1) })
