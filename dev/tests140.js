// v802 — a track made by a Thai server run carries its cost (track.aiUsage), so the track's own export prints the AI USAGE section instead of
// "not recorded (track made before v647)" (owner, 14 Dec, on the export of his v801 run, which cost S$0.279).
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 500) : '')) }
const HAIKU = 'claude-haiku-5-5'
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => JSON.parse(JSON.stringify(body)) })
const okMsg = text => resp(200, { id: 'm', type: 'message', role: 'assistant', model: HAIKU, stop_reason: 'end_turn', stop_details: null, content: [{ type: 'text', text }], usage: { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } })
;(async () => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  c.appSleep = () => Promise.resolve(); c.fetch = async () => okMsg('[]')
  c.aiSetGenerationPreference({ model: HAIKU, limitUsd: 1, limitRequests: 300 }); c.aiSetAnthropicAccess('code')
  c.aiBeginRun('daily-track')
  for (let i = 0; i < 4; i++) await c.geminiRequest({ apiKey: 'AIzaSyTEST-harness-key-000000', model: 'gemini-2.5-flash-lite', messages: [{ role: 'user', content: 'You write Pimsleur-style Thai lessons. Write one exchange ' + i }], maxTokens: 1200, stage: 'A_generation' })
  const t = c.thServerStamp({ pairs: [{ thai: 'ผมไปครับ' }] }, {})
  T('A1', 'a server-stamped track carries aiUsage with the run\'s requests and cost', t.aiUsage && t.aiUsage.total === 4 && t.aiUsage.costUsd > 0, t.aiUsage && { total: t.aiUsage.total, cost: t.aiUsage.costUsd })
  const lines = c.aiUsageExportLines(t)
  T('A2', 'the export prints the AI USAGE section with the cost in USD and SGD, not "not recorded"', !lines.some(l => /not recorded/.test(l)) && lines.some(l => /Estimated .*cost.*USD .*SGD/.test(l)), lines.slice(0, 6))
  T('A3', 'the generation model is recorded too', t.generationModel === HAIKU || /claude-haiku/.test(String(t.generationModel)), t.generationModel)
  const t0 = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true }).thServerStamp({ pairs: [] }, {})
  T('A4', 'with no run (nothing sent) the stamp adds no aiUsage and does not fail', !t0.aiUsage)
  out.forEach(l => console.log(l))
  console.log('\nv802 server track carries its cost: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
