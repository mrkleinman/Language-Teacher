// v805 — the two final Thai judges (naturalness, cue) put their cache mark between the fixed rules and the sentences to judge, so the optional model reads
// the ~2.4k tokens of rules at the cached price on every request (live v803 logs, 15 Dec: F_naturalness_final 99 req + L_final_cue_audit 79 req = 26% of a run,
// each request ~2.6k uncached input tokens). What they ask and how they are read is unchanged.
//  A  prompt shape: one mark, rules before it, the numbered sentences and the reply format after it
//  B  Claude request: the head is a cache_control block, the sentences are not, the head is identical for different sentences
//  C  other providers: the mark is stripped, the text is the same as before the mark was added (apart from the blank line it replaces)
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 500) : '')) }
const HAIKU = 'claude-haiku-5-5'
const mk = (th, en, pr, sp) => ({ thai: th, english: en, prompt: pr, speaker: sp || 'A', _target: 'ไป', _targetSense: 'go' })
const chunkA = [mk('ผมไปตลาดครับ', 'I go to the market.', 'He says he goes to the market.'), mk('คุณไปไหนคะ', 'Where do you go?', 'She asks where he goes.', 'B')]
const chunkB = [mk('วันนี้ผมไปทำงานครับ', 'Today I go to work.', 'He says he goes to work today.')]
;(async () => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  const MARK = c.ev('PROMPT_CACHE_MARK')
  const nat = c._naturalnessPromptTextFor(chunkA)
  T('A1', 'the naturalness judge prompt has exactly one cache mark, the rules before it and the numbered sentences after it', nat.split(MARK).length === 2 && /Scale: 5 natural/.test(nat.split(MARK)[0]) && /^1\. Thai: ผมไปตลาดครับ/.test(nat.split(MARK)[1]) && !/1\. Thai:/.test(nat.split(MARK)[0]), nat.split(MARK)[1].slice(0, 80))
  // the cue judge prompt is built inside _finalCueJudge: capture it through the request
  const sent = []
  c.appSleep = () => Promise.resolve()
  c.fetch = async (u, o) => { const b = JSON.parse(o.body); sent.push(b); return { ok: true, status: 200, json: async () => ({ id: 'm', type: 'message', role: 'assistant', model: HAIKU, stop_reason: 'end_turn', stop_details: null, content: [{ type: 'text', text: JSON.stringify({ items: [{ i: 1, s: 5, thaiEnglishMatch: true, cueRepair: null }] }) }], usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } }) } }
  c.aiSetGenerationPreference({ model: HAIKU, limitUsd: 1, limitRequests: 300 }); c.aiSetAnthropicAccess('code'); c.aiBeginRun('daily-track')
  const flat = b => (b.messages || []).map(m => typeof m.content === 'string' ? [{ text: m.content }] : m.content).flat()
  await c._finalCueJudge(chunkA, 'AIzaSyTEST-harness-key-000000', 'gemini-2.5-flash-lite')
  await c._finalCueJudge(chunkB, 'AIzaSyTEST-harness-key-000000', 'gemini-2.5-flash-lite')
  await c._finalNaturalnessJudge(chunkA, 'AIzaSyTEST-harness-key-000000', 'gemini-2.5-flash-lite')
  await c._finalNaturalnessJudge(chunkB, 'AIzaSyTEST-harness-key-000000', 'gemini-2.5-flash-lite')
  T('B0', 'four judge requests were sent to the Claude route', sent.length === 4, sent.length)
  const parts = sent.map(flat)
  T('B1', 'each request is two blocks: the rules (cache_control) then the sentences (no cache_control)', parts.every(p => p.length === 2 && p[0].cache_control && !p[1].cache_control), parts.map(p => p.map(x => !!x.cache_control)))
  T('B2', 'the cue judge: the head is identical for different sentences, and the sentences are only in the tail', parts[0][0].text === parts[1][0].text && /ผมไปตลาดครับ/.test(parts[0][1].text) && !/ผมไปตลาดครับ/.test(parts[0][0].text))
  T('B3', 'the naturalness judge: same head for two chunks of the same kind (both have a target sense), sentences only in the tail', parts[2][0].text === parts[3][0].text && /ผมไปตลาดครับ/.test(parts[2][1].text) && !/ผมไปตลาดครับ/.test(parts[2][0].text))
  T('B4', 'the cached head is long enough to be cached (more than 512 tokens, about 4 characters each)', parts.every(p => p[0].text.length > 2400), parts.map(p => p[0].text.length))
  // C — a run on another model sends no mark
  const c2 = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true }); const g = []
  c2.fetch = async (u, o) => { g.push(String(o.body)); return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '[]' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 2 } }) } }
  c2.appSleep = () => Promise.resolve()
  try { await c2._finalNaturalnessJudge(chunkA, 'AIzaSyTEST-harness-key-000000', 'gemini-2.5-flash-lite') } catch (e) {}
  T('C1', 'on the default model the mark never reaches the request', g.length >= 1 && g.every(b => !b.includes('⁣')), g.length)
  out.forEach(l => console.log(l))
  console.log('\nv805 judge rules cached: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
