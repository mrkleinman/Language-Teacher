// v793 — the Thai server track does not sleep 5 s between targets (29 targets = 2.4 minutes of a 15 minute limit); the phone keeps its pause.
'use strict'
const fs = require('fs'), path = require('path')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name) }
const gen = SRC.slice(SRC.indexOf('async function generateConversationTrack('), SRC.indexOf('async function generateTrack('))
T('A1', 'the pause between targets is 5000 ms unless the caller passes throttleMs', /genOpts && genOpts\.throttleMs != null \? Math\.max\(0, Number\(genOpts\.throttleMs\) \|\| 0\) : 5000/.test(gen) && /if \(_thr && i < targets\.length - 1\) await appSleep\(_thr\)/.test(gen))
T('A2', 'no other fixed 5000 ms sleep is left in the Thai target loop', (gen.match(/appSleep\(5000\)/g) || []).length === 0)
const srv = SRC.slice(SRC.indexOf('async function thaiServerTrack('), SRC.indexOf('async function jazhServerFinish('))
T('B1', 'thaiServerTrack asks for throttleMs: 0', /throttleMs: 0/.test(srv))
const daily = SRC.slice(SRC.indexOf('async function thaiDailyFromTargets('), SRC.indexOf('function ttBenchJazhTargets('))
T('B2', 'thaiDailyFromTargets hands throttleMs to the generator only when given (phone and benchmark keep 5 s)', /\(o\.throttleMs != null \|\| o\.concurrency != null \|\| o\.deadline\) \? \{ throttleMs: o\.throttleMs, concurrency: o\.concurrency, deadline: o\.deadline \|\| null \} : undefined/.test(daily))
T('B3', 'the phone Thai screen never passes throttleMs', !/throttleMs/.test(SRC.slice(SRC.indexOf('useConvoTrack ? (t,a,k,...r)') - 200, SRC.indexOf('useConvoTrack ? (t,a,k,...r)') + 400)))
console.log(out.join('\n') + '\n\nv793 Thai server throttle: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
process.exit(fails ? 1 : 0)
