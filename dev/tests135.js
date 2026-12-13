// v798 — every running server track (Thai, Japanese, Mandarin, topic) has a "⏹ Stop" button in the ☁️ panel: two taps, then the app asks the
// server (/api/jobs, action "cancel") to stop the run. The row reads "stopping…" until the server answers; a stopped job is shown as "stopped", never "failed".
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 400) : '')) }
;(async () => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { cloud: true })
  const calls = []
  c.__answer = { ok: true, status: 200, body: { status: 'stopping' } }
  c.fetch = async (u, o) => { calls.push({ u, o }); const a = c.__answer; return { ok: a.ok, status: a.status, json: async () => a.body } }
  c.ev("cloudServerUrl = () => 'https://site.example/api/sync'; cloudAccessCode = async () => 'code123'; sjobsPollSoon = () => {}")
  c.ev("SJOBS.list = [{ id: 'j1', lang: 'ja', mode: 'daily', status: 'running', createdAt: '2026-12-13T10:00:00Z' }, { id: 'j2', lang: 'th', mode: 'daily', status: 'running', createdAt: '2026-12-13T10:00:00Z' }]")
  await c.ev("serverJobCancel('j1')")
  const jc = calls.filter(x => /api\/jobs/.test(x.u)); calls.length = 0; jc.forEach(x => calls.push(x))
  const body = calls[0] && JSON.parse(calls[0].o.body)
  T('A1', 'Stop posts { action: "cancel", id } to /api/jobs with the site access code', calls.length === 1 && calls[0].u === 'https://site.example/api/jobs' && calls[0].o.method === 'POST' && calls[0].o.headers['x-lt-access'] === 'code123' && body.action === 'cancel' && body.id === 'j1', calls)
  T('A2', 'the row is marked stopping (still running until the server says stopped); the other job is untouched', c.ev("SJOBS.list[0].stopping === true && SJOBS.list[0].status === 'running' && !SJOBS.list[1].stopping"))
  c.__answer = { ok: true, status: 200, body: { status: 'cancelled' } }
  await c.ev("serverJobCancel('j2')")
  T('A3', 'a job the server stopped at once (still queued) shows as cancelled', c.ev("SJOBS.list[1].status === 'cancelled'"))
  c.ev("SJOBS.list.push({ id: 'j3', lang: 'zh', mode: 'daily', status: 'running', createdAt: '2026-12-13T10:00:00Z' })")
  c.__answer = { ok: false, status: 500, body: { error: 'boom' } }
  await c.ev("serverJobCancel('j3')")
  T('A4', 'when the server refuses, the row is not left "stopping" and the panel shows why', c.ev("SJOBS.list[2].stopping === false && /Could not stop/.test(SJOBS.error) && /boom/.test(SJOBS.error)"))
  T('A5', 'cancelled counts as ended (finished notices), queued/running do not', c.ev("sjobEnded({ status: 'cancelled' }) && sjobEnded({ status: 'done' }) && sjobEnded({ status: 'failed' }) && !sjobEnded({ status: 'running' }) && !sjobEnded({ status: 'queued' })"))
  const panel = SRC.slice(SRC.indexOf('function ServerJobsButton()'), SRC.indexOf('// the button on the scene preview'))
  T('B1', 'running rows have a ⏹ Stop button that asks first, then calls serverJobCancel', /⏹ Stop/.test(panel) && /setAskStop\(x\.id\)/.test(panel) && /serverJobCancel\(x\.id\)/.test(panel) && /Keep going/.test(panel))
  T('B2', 'a stopping row says "stopping…" and hides the Stop button', /x\.stopping \? 'stopping…'/.test(panel) && /!x\.stopping && askStop !== x\.id/.test(panel))
  T('B3', 'stopped jobs read "stopped", not "failed", in fresh and recent rows', /' stopped — no track was made from it\.'/.test(panel) && /x\.status === 'cancelled' \? 'stopped'/.test(panel))
  T('B4', 'the Stop button is not tied to one language (no lang check around it)', !/lang === '(th|ja|zh)'[^\n]*⏹ Stop/.test(panel))
  console.log(out.join('\n') + '\n\nv798 stop a server track: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.log('CRASH', e && e.stack || e); process.exit(1) })
