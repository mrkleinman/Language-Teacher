// v800 — a 403 with NO body is temporary (live v799 log, 14 Dec 9:33 AM: 28 of 30 targets written in 2.5 minutes, then one "403 status code (no body)" from the
// Anthropic API ended the whole run as "the key may not use this model"). A real permission error has a JSON body and stays fatal.
//  A  classification: bodyless 403 → retried, not fatal; permission_error → fatal as before; other 403 shapes unchanged
//  B  transport: one bodyless 403 then an answer = two requests and success, with the longer wait; three in a row = a plain failed request, not a stopped run
//  C  a run that fails still logs its cost and quality lines
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 500) : '')) }
const HAIKU = 'claude-haiku-5-5'
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => JSON.parse(JSON.stringify(body)) })
const okMsg = text => resp(200, { id: 'm', type: 'message', role: 'assistant', model: HAIKU, stop_reason: 'end_turn', stop_details: null, content: [{ type: 'text', text }], usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } })
const noBody403 = () => resp(200, { type: 'error', status: 403, error: { type: 'api_error', message: '403 status code (no body)' } })
;(async () => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const e1 = c.anthropicError(403, 'api_error', '403 status code (no body)'), e2 = c.anthropicError(403, 'permission_error', 'Your API key does not have permission to use the specified resource.')
  const e3 = c.anthropicError(403, 'api_error', 'Request not allowed'), e4 = c.anthropicError(401, 'authentication_error', 'invalid x-api-key')
  T('A1', 'a 403 with no body is not fatal (the run is not stopped, the key is not blamed)', !e1.fatalProvider && /REFUSED ONE REQUEST/.test(e1.message) && !/may not use this model/.test(e1.message), e1.message)
  T('A2', 'a real permission_error, any other 403 with a message, and an authentication error stay fatal', !!e2.fatalProvider && e2.fatalProvider.reason === 'PERMISSION' && !!e3.fatalProvider && !!e4.fatalProvider && e4.fatalProvider.reason === 'AUTH')
  T('A3', 'it is retried like a rate limit, with a longer wait than a 429 (10 s, then 25 s)', c.anthropicRetryable(403, 'api_error') === true && /ANTHROPIC_FORBIDDEN_BACKOFF_MS = \[10000, 25000\]/.test(SRC) && /status === 403 \? ANTHROPIC_FORBIDDEN_BACKOFF_MS\[attempt - 1\]/.test(SRC))
  // B — through the real transport
  const run = async queue => {
    const c2 = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true }); const sleeps = []; let calls = 0
    c2.appSleep = ms => { if (ms !== 90000) sleeps.push(ms); return Promise.resolve() }   // 90000 is the request timeout timer, not a wait between tries
    c2.fetch = async () => { calls++; return queue.length ? queue.shift() : okMsg('[]') }
    c2.aiSetGenerationPreference({ model: HAIKU, limitUsd: 1, limitRequests: 300 }); c2.aiSetAnthropicAccess('code')
    const runId = c2.aiBeginRun('daily-track'); let res = null, err = null
    try { res = await c2.geminiRequest({ apiKey: 'AIzaSyTEST-harness-key-000000', model: 'gemini-2.5-flash-lite', messages: [{ role: 'user', content: 'You write Pimsleur-style Thai lessons. Write one exchange.' }], maxTokens: 1200, stage: 'A_generation' }) } catch (e) { err = e }
    return { res, err, calls, sleeps, latched: c2.ev('AI_ANTHROPIC_LATCH.size') }
  }
  const b1 = await run([noBody403()])
  T('B1', 'one bodyless 403 then an answer: two requests, one 10 s wait, a result, nothing latched', b1.calls === 2 && !b1.err && b1.res != null && b1.sleeps[0] === 10000 && !b1.sleeps.includes(25000) && b1.latched === 0, { calls: b1.calls, sleeps: b1.sleeps, err: b1.err && b1.err.message })
  const b2 = await run([noBody403(), noBody403(), noBody403()])
  T('B2', 'three in a row: three requests (10 s, 25 s), then a failed request that does NOT stop the run (nothing latched, no fatalProvider)', b2.calls === 3 && b2.err && !b2.err.fatalProvider && b2.sleeps[0] === 10000 && b2.sleeps[1] === 25000 && b2.latched === 0, { calls: b2.calls, sleeps: b2.sleeps, err: b2.err && b2.err.message })
  const b3 = await run([resp(200, { type: 'error', status: 403, error: { type: 'permission_error', message: 'no access' } })])
  T('B3', 'a real permission error: one request, run stopped (latched) as before', b3.calls === 1 && b3.err && !!b3.err.fatalProvider && b3.latched === 1, { calls: b3.calls })
  // C
  T('C1', 'a failing Thai server run still logs 💰 COST and 📊 QUALITY before the error goes up', /catch \(e\) \{\s+thServerCostLog\(L\); Q\.log\(L\)[^\n]*\n\s+throw e\s+\} finally \{/.test(SRC))
  out.forEach(l => console.log(l))
  console.log('\nv800 bodyless 403 is temporary: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
