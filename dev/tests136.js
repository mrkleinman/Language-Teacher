// v799 — cheaper Thai server tracks and the topic on every server save (owner, 13 Dec: "a Thai Daily at 40+ cents is not cheap", "the Muay Thai track
// doesn't show as Muay Thai", "under 10 cents with the same results")
//  A  the server relay (netlify/edge-functions/anthropic.js) passes thinking "disabled" on; it used to force adaptive thinking on every request
//  B  a Thai server run on Claude: the checking steps ask for thinking OFF, the writing steps keep it; "Cheaper writing (test)" turns it off for writing too
//  C  the server log ends with the run's cost by step
//  D  every server save carries the topic (the normal save and the 13.5 minute last-resort save)
'use strict'
const fs = require('fs'), path = require('path'), os = require('os')
const { load } = require('./harness')
const R = require('./benchmark/run')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 600) : '')) }
const JUDGES = /^(C_group_eval|E_cue_check|F_naturalness_final|L_final_cue_audit|F_scene_critic|F_main_coherence)$/
const WRITERS = /^(A_generation|B_generation_retry)$/
async function run(opts) {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const fx = R.loadFixture('th-daily-2026-10-08'), V = c.ttBenchApplyFixture(c.initVocab(), fx)
  const sim = R.simProvider(c, 'th', V, fx.targets.map(t => t.id), null, true)
  c.setTimeout = (f, ms, ...x) => { if (ms >= 5000) { const t = setTimeout(f, ms, ...x); if (t.unref) t.unref(); return t } Promise.resolve().then(() => f(...x)); return 0 }
  c.clearTimeout = t => { if (t) clearTimeout(t) }
  c.appSleep = ms => new Promise(r => setTimeout(r, 2))
  const bodies = []
  const origReq = c.anthropicRequest, origBody = c.anthropicRequestBody; let cur = null
  c.anthropicRequest = a => { cur = a.stage || c.aiStageOf(a._promptText, a._chain); return origReq(a) }
  c.anthropicRequestBody = a => { const r = origBody(a); bodies.push({ stage: cur, thinking: r.body.thinking && r.body.thinking.type }); return r }
  c.fetch = async (u, o) => {
    if (!/anthropic/.test(String(u))) return sim(u, o)
    const b = JSON.parse(o.body)
    const all = [].concat(b.system || []).concat(...(b.messages || []).map(m => m.content)).map(x => typeof x === 'string' ? x : x.text || '').join('')
    const res = await sim('https://generativelanguage.googleapis.com/v1beta/models/x:generateContent', { method: 'POST', body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: all }] }] }) })
    let text = (await res.json()).candidates[0].content.parts[0].text
    const fmt = b.output_config && b.output_config.format
    if (fmt && fmt.schema && fmt.schema.required && fmt.schema.required[0] === 'items' && Object.keys(fmt.schema.properties).length === 1) { let v = null; try { v = JSON.parse(text) } catch (e) {} ; text = JSON.stringify({ items: v }) }
    return { ok: true, status: 200, json: async () => ({ model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text }],
      usage: { input_tokens: 1000, cache_read_input_tokens: 500, cache_creation_input_tokens: 0, output_tokens: 300, output_tokens_details: { thinking_tokens: b.thinking.type === 'adaptive' ? 200 : 0 } } }) }
  }
  c.aiSetGenerationPreference({ model: 'claude-haiku-5-5', serverUrl: 'https://sim.invalid/api/anthropic', limitUsd: 5, limitRequests: 2000 }); c.aiSetAnthropicAccess('x')
  const orig = c.thaiDailyFromTargets; let payload = null
  c.thaiDailyFromTargets = async o => { payload = o; return { track: null } }
  await c.ttBenchThaiDaily(fx, V, R.SIM_KEY, 'claude-haiku-5-5', () => {}, c.aiBeginRun('daily-track'))
  c.thaiDailyFromTargets = orig
  c.aiBeginRun('daily-track')
  const logs = []
  const res = await c.thaiServerTrack({ ...payload, model: 'claude-haiku-5-5', cheapWriter: !!opts.cheap, topic: { id: 'muay-thai', title: 'Muay Thai', selectedNewTargetIds: [], topicSkipped: [] },
    L: m => logs.push(String(m)) })
  return { c, bodies, logs, res }
}
;(async () => {
  // A — the relay
  try {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-proxy136-')), modFile = path.join(tmp, 'anthropic.mjs')
    fs.writeFileSync(modFile, fs.readFileSync(path.join(__dirname, '..', 'netlify', 'edge-functions', 'anthropic.js'), 'utf8').replace(/^import Anthropic from "(?:npm:)?@anthropic-ai\/sdk(?:@[\d.]+)?";.*$/m, 'const Anthropic = null; const Netlify = null;'))
    const mod = await import('file://' + modFile)
    const P = b => mod.buildParams({ model: 'claude-haiku-5-5', max_tokens: 500, messages: [{ role: 'user', content: 'hi' }], ...b }).params
    T('A1', 'relay: thinking {type:"disabled"} is passed on (effort stays low–high)', P({ thinking: { type: 'disabled' }, output_config: { effort: 'medium' } }).thinking.type === 'disabled' && P({ thinking: { type: 'disabled' } }).output_config.effort === 'low')
    T('A2', 'relay: adaptive, budget_tokens or no thinking field all become adaptive', P({ thinking: { type: 'adaptive' } }).thinking.type === 'adaptive' && P({ thinking: { type: 'enabled', budget_tokens: 5000 } }).thinking.type === 'adaptive' && P({}).thinking.type === 'adaptive' && !('budget_tokens' in P({ thinking: { type: 'enabled', budget_tokens: 5000 } }).thinking))
  } catch (e) { T('A!', 'relay section crashed: ' + String(e && e.stack).slice(0, 400), false) }
  // B, C, D — a whole Thai server run on Claude (simulated answers)
  try {
    const a = await run({})
    const j = a.bodies.filter(b => JUDGES.test(b.stage)), w = a.bodies.filter(b => WRITERS.test(b.stage))
    T('B1', 'the checking steps (group, naturalness, cue checks, final audits) ask for thinking OFF', j.length >= 20 && j.every(b => b.thinking === 'disabled'), { n: j.length, on: j.filter(b => b.thinking !== 'disabled').map(b => b.stage).slice(0, 5) })
    T('B2', 'the writing steps keep thinking (adaptive) without the test switch', w.length >= 10 && w.every(b => b.thinking === 'adaptive'), { n: w.length })
    const tr = a.res && a.res.track
    T('D1', 'normal save: the topic is on the track (Muay Thai label) and the mode is stamped', !!tr && tr.selectionMode === 'topic' && tr.topicId === 'muay-thai' && tr.topicTitle === 'Muay Thai' && a.c.trackTopicLabel(tr) && tr.trackType === 'daily' && !tr.writerThinking,
      tr && { sel: tr.selectionMode, id: tr.topicId, t: tr.topicTitle })
    const cost = a.logs.filter(l => /^💰/.test(l))
    T('C1', 'the log ends with the cost: a total line (requests, input with cached, output with thinking, US$ and S$) and lines per step', cost.length >= 4 && /💰 COST total: \d+ req · in \S+ \(cached \S+\) · out \S+ \(thinking \S+\) · US\$\d\.\d{4} \(S\$\d\.\d{3}\)/.test(cost[0]) &&
      cost.slice(1).every(l => /req · in .* · US\$.* · \d+%$/.test(l)) && cost.some(l => /A_generation/.test(l)), cost.slice(0, 3))
    const qa = a.c.thServerQualityTally(); ['[7:26] 🧪 EARLY_SEMANTIC_GATE batch 3: 24 line(s) judged · 2 rejected', '[6:16] ✅ recall 1 at its 1st check, recall 2 at its 2nd check passed: แตกต่าง',
      '  🧾 FINAL_TRACK_AUDIT (generation): accepted 109/114 · content 89 · bridge 16 · framing 4 · rejected 5 · coverage 30/30 · invariants OK', '  [Say hi to her.] score 3/5', '  [Say hi back.] score 4/5'].forEach(l => qa.add(l))
    const ql = []; qa.log(m => ql.push(m))
    T('C2', 'the quality summary line: meaning-check rejections, checks per recall, final audit and coverage, prompt-check score',
      ql.length === 1 && /meaning check rejected 2\/24 lines \(8%\) · recalls passed after 1\.50 checks on average \(2 recalls\) · final audit accepted 109\/114, rejected 5, coverage 30\/30 · prompt check 3\.50\/5 over 2 prompts/.test(ql[0]), ql)
    T('C3', 'a whole run logs the quality line next to the cost', a.logs.some(l => /^📊 QUALITY /.test(l)), a.logs.slice(-3))
    const b = await run({ cheap: true })
    const w2 = b.bodies.filter(x => WRITERS.test(x.stage))
    T('B3', '"Cheaper writing (test)": the writing steps answer without thinking too, the log says so, the track records it', w2.length >= 10 && w2.every(x => x.thinking === 'disabled') && b.logs.some(l => /Cheaper writing:/.test(l)) && b.res.track.writerThinking === 'off', { n: w2.length })
  } catch (e) { T('B!', 'run section crashed: ' + String(e && e.stack).slice(0, 600), false) }
  // D2 — the last-resort save goes through the same stamp
  {
    const s = SRC.slice(SRC.indexOf('async function thaiServerTrack('), SRC.indexOf('async function thaiServerTrackRun('))
    const r = SRC.slice(SRC.indexOf('async function thaiServerTrackRun('), SRC.indexOf('function thServerStamp('))
    T('D2', 'the 13.5 minute last-resort save and the normal save both use thServerStamp (topic + mode + target plan) and log the cost', /track = thServerStamp\(track, o\)\s+track = thServerSaveTidy\(track, o, L\)\s+thServerCostLog\(L\); Q\.log\(L\)\s+return \{ track \}/.test(s) && /track = thServerStamp\(track, o\)/.test(r) && /if \(!run\.late\) \{ thServerCostLog\(L\); if \(Q\) Q\.log\(L\) \}/.test(r))
    const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
    const t = c.thServerStamp({ pairs: [], selectedTargetIds: [1, 2, 3], selectedNewTargetIds: [1] }, { mode: 'daily', topic: { id: 'muay-thai', title: 'Muay Thai', topicSkipped: [9] }, targetPlan: { x: 1 } })
    T('D3', 'thServerStamp: topic id / title / selection mode, revision ids, skipped words, target plan', t.selectionMode === 'topic' && t.topicTitle === 'Muay Thai' && t.trackContext.topicId === 'muay-thai' &&
      JSON.stringify(t.selectedRevisionTargetIds) === '[2,3]' && JSON.stringify(t.topicSkipped) === '[9]' && t.targetPlan.x === 1, t)
    T('D4', 'the screen sends the switch with the server job (ON unless unticked); it shows only when Claude is the model', /cheapWriter: \(await stGet\(TH_CHEAP_WRITER_KEY\)\.catch\(\(\) => null\)\) !== false/.test(SRC) && /AI_GEN_PREF\.model !== GEMINI_DEFAULT_MODEL && <Gen2Switch settingKey=\{TH_CHEAP_WRITER_KEY\} defaultOn/.test(SRC))
  }
  out.forEach(l => console.log(l))
  console.log('\nv799 cheaper Thai server tracks + topic on every save: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
