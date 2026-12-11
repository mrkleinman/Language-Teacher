// v793 — on the Thai (daily, revision, topic), Japanese and Mandarin scene previews the on-phone "Generate Track from this Scene" button is hidden
// while the server button is showing; the server button reads "Generate Track". With the online copy off (no server button) the phone button stays.
'use strict'
const fs = require('fs'), path = require('path')
const SRC = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 300) : '')) }
const btn = SRC.slice(SRC.indexOf('function ServerGenerateButton('), SRC.indexOf('// ── Vocab Helpers'))
T('A1', "the server button reads 'Generate Track' (and 'Sending…' while it posts)", /\{busy \? 'Sending…' : 'Generate Track'\}/.test(btn) && !/Write it on the server/.test(btn))
T('A2', 'no screen text still points to "Write it on the server"', !/Write it on the server/.test(SRC.replace(/^\s*\/\/.*$/gm, '')))
const th = SRC.slice(SRC.indexOf("if (phase === 'scene_preview') {", SRC.indexOf('const cpLang = topic')), SRC.indexOf('<ServerGenerateButton lang="th"'))
T('B1', 'Thai: the phone button is shown only when the server button is NOT (cloud off, resume draft, custom targets, or another mode)', /\{!\(cloudEnabled\(\) && \(mode === 'daily' \|\| mode === 'revision'\) && !resumeDraft && !\(customTargets && customTargets\.length && mode !== 'revision'\)\) && \(/.test(th) && /Generate Track from this Scene/.test(th))
const srvTh = SRC.slice(SRC.indexOf('<ServerGenerateButton lang="th"') - 200, SRC.indexOf('<ServerGenerateButton lang="th"'))
T('B2', "Thai: the server button's own condition is the same expression", /\(mode === 'daily' \|\| mode === 'revision'\) && !resumeDraft && !\(customTargets && customTargets\.length && mode !== 'revision'\)/.test(srvTh))
const zh = SRC.slice(SRC.indexOf('startGeneration(null)} style'  ) - 400, SRC.indexOf('<ServerGenerateButton lang="zh"'))
T('C1', "Mandarin: hidden only with cloud on and trackMode daily / revision / srs (the server button's own condition)", /\{!\(cloudEnabled\(\) && \(trackMode === 'daily' \|\| trackMode === 'revision' \|\| trackMode === 'srs'\)\) && \(/.test(zh) && /\{\(trackMode === 'daily' \|\| trackMode === 'revision' \|\| trackMode === 'srs'\) && \(/.test(SRC.slice(SRC.indexOf('<ServerGenerateButton lang="zh"') - 200, SRC.indexOf('<ServerGenerateButton lang="zh"'))))
const ja = SRC.slice(SRC.indexOf('<Btn onClick={runGeneration}') - 300, SRC.indexOf('<ServerGenerateButton lang="ja"') + 40)
T('D1', "Japanese: hidden only with cloud on and trackMode daily / revision (the server button's own condition)", /\{!\(cloudEnabled\(\) && \(trackMode === 'daily' \|\| trackMode === 'revision'\)\) && \(/.test(ja) && /\{\(trackMode === 'daily' \|\| trackMode === 'revision'\) && \(\s*<ServerGenerateButton lang="ja"/.test(ja))
T('E1', 'the server button still renders nothing when the online copy is off (so the phone button is the only one)', /if \(!cloudEnabled\(\)\) return null/.test(btn))
console.log(out.join('\n') + '\n\nv793 Generate Track button: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS'))
process.exit(fails ? 1 : 0)
