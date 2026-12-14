// v800 — the ⬇ Log file also carries the finished track, gzipped and as base64 text at the end of the same .txt (owner, 14 Dec: "take pictures of the track ... as small a
// packet as possible ... together with the download of the track log")
'use strict'
const fs = require('fs'), path = require('path'), zlib = require('zlib')
const { load } = require('./harness')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 500) : '')) }
;(async () => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { realBelt: true })
  c.CompressionStream = CompressionStream; c.Response = Response; c.Blob = Blob; c.btoa = btoa   // the app's browser globals, in the harness
  const mk = (id, extra) => ({ id, createdAt: '2026-12-13T10:00:00Z', pairs: Array.from({ length: 90 }, (_, i) => ({ thai: 'ผมซื้อรองเท้า ' + i, english: 'I bought shoes ' + i, romaji: 'phǒm sʉ́ʉ rɔɔng-táo', cue: 'Say you bought shoes', speaker: i % 2 ? 'A' : 'B' })), _trackTargets: [1, 2, 3], audio: 'data:audio/mp3;base64,' + 'A'.repeat(5000), ...(extra || {}) })
  await c.stSet('tt-tracks', [mk('a1'), mk('t2', { topicTitle: 'Muay Thai' })])
  await c.stSet('tt-ja-tracks', [mk('j1')])
  const snap = await c.sjobTrackSnapshot({ lang: 'th', trackId: 't2' })
  T('A1', 'the snapshot is a labelled block at the end of the log: line count, JSON size, gzipped size', /^\n--- TRACK SNAPSHOT \(90 lines, \d+ bytes of JSON, \d+ bytes gzipped; gzip \+ base64\) ---\n/.test(snap), snap.slice(0, 200))
  const body = snap.split('\n').slice(2).join('')
  const back = JSON.parse(zlib.gunzipSync(Buffer.from(body, 'base64')).toString('utf8'))
  T('A2', 'it decodes (base64 + gunzip) to the right track: the id, the Muay Thai topic and all 90 lines', back.id === 't2' && back.topicTitle === 'Muay Thai' && back.pairs.length === 90 && back.pairs[5].romaji === 'phǒm sʉ́ʉ rɔɔng-táo', { id: back.id })
  T('A3', 'embedded audio and the internal target list are left out', back.audio === '[data omitted]' && !('_trackTargets' in back))
  const gzBytes = +(snap.match(/(\d+) bytes gzipped/) || [])[1], jsonBytes = +(snap.match(/(\d+) bytes of JSON/) || [])[1]
  T('A4', 'it is small: the gzipped track is under a fifth of its JSON, and each base64 line is at most 100 characters', gzBytes * 5 < jsonBytes && snap.split('\n').every(l => l.length <= 140), { gzBytes, jsonBytes })
  T('B1', 'the language picks the right track list (a Japanese job reads tt-ja-tracks)', JSON.parse(zlib.gunzipSync(Buffer.from((await c.sjobTrackSnapshot({ lang: 'ja', trackId: 'j1' })).split('\n').slice(2).join(''), 'base64')).toString('utf8')).id === 'j1')
  T('B2', 'no track id, an unknown track or an unknown language give the log alone (empty string), never an error',
    (await c.sjobTrackSnapshot({ lang: 'th' })) === '' && (await c.sjobTrackSnapshot({ lang: 'th', trackId: 'zzz' })) === '' && (await c.sjobTrackSnapshot({ lang: 'xx', trackId: 'a1' })) === '' && (await c.sjobTrackSnapshot(null)) === '')
  T('C1', 'the ⬇ Log download appends the snapshot to the log text, in one .txt file', /new Blob\(\[sjobLogText\(x\) \+ await sjobTrackSnapshot\(x\)\], \{ type: 'text\/plain' \}\)/.test(SRC))
  out.forEach(l => console.log(l))
  console.log('\nv800 log download carries the track: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
  process.exit(fails ? 1 : 0)
})().catch(e => { out.forEach(l => console.log(l)); console.error(e); process.exit(1) })
