// v793 — every server-job row in the ☁️ panel has a "⬇ Log" button that downloads the job's facts and log lines as a text file.
'use strict'
const fs = require('fs'), path = require('path')
const { load } = require('./harness')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 400) : '')) }
const c = load(path.join(__dirname, 'tt.compiled.js'), { cloud: true })
const job = { id: 'abc12', lang: 'th', mode: 'daily', label: 'Thai Daily', status: 'failed', createdAt: '2026-12-10T14:25:00.000Z', startedAt: '2026-12-10T14:25:05.000Z', finishedAt: '2026-12-10T14:39:05.000Z',
  error: "This track took longer than the server's 15 minute limit and was stopped.", log: ['[0:01] ▶ Thai Daily', '[0:20] ━━ 1/30', '[14:00] ⏱ stopped'], costUsd: 0.12, requests: 90 }
const txt = c.ev('sjobLogText(' + JSON.stringify(job) + ')')
T('A1', 'the text names the track, job id, status, times, error and cost', /Thai Daily/.test(txt) && /Job id: abc12/.test(txt) && /Status: failed/.test(txt) && /Started: 2026-12-10T14:25:05/.test(txt) && /Finished: 2026-12-10T14:39:05/.test(txt) && /Error: This track took longer/.test(txt) && /90 requests/.test(txt), txt)
T('A2', 'every log line follows, in order, with a count', txt.indexOf('[0:01] ▶ Thai Daily') > 0 && txt.indexOf('[0:20] ━━ 1/30') > txt.indexOf('[0:01]') && txt.indexOf('[14:00] ⏱ stopped') > txt.indexOf('[0:20]') && /--- log \(3 lines/.test(txt), txt)
const txt2 = c.ev('sjobLogText({ id: "z", lang: "ja", mode: "revision", status: "running", log: undefined })')
T('A3', 'a job with no log still produces a file ("0 lines")', /0 lines/.test(txt2) && /Japanese Revision/.test(txt2), txt2)
const panel = SRC.slice(SRC.indexOf('function ServerJobsButton()'), SRC.indexOf('// the button on the scene preview'))
T('B1', 'running, fresh and finished rows each carry the ⬇ Log button', (panel.match(/sjobDownloadLog\(x\)/g) || []).length === 3, (panel.match(/sjobDownloadLog\(x\)/g) || []).length)
const dl = SRC.slice(SRC.indexOf('function sjobDownloadLog('), SRC.indexOf('// the header button (after the cost chip)'))
T('B2', 'the download is a .txt Blob named by language, mode and time', /new Blob\(\[sjobLogText\(x\) \+ await sjobTrackSnapshot\(x\)\], \{ type: 'text\/plain' \}\)/.test(dl) && /server-track-log-/.test(dl) && /\.txt'/.test(dl))
console.log(out.join('\n') + '\n\nv793 job log download: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
process.exit(fails ? 1 : 0)
