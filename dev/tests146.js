// v808: hands-free talk practice (listen after each line, send on a pause, spoken commands, screen kept awake)
const { load } = require('./harness')
const c = load(process.env.TT_FILE || 'tt.compiled.js')
let pass = 0, fail = 0
const T = (id, name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + id + '  ' + name); ok ? pass++ : fail++ }
const src = require('fs').readFileSync(__dirname + '/tt.jsx', 'utf8')
const cmd = t => c.talkHandsFreeCommand(t)
T('A1', 'again / slower → repeat', cmd('อีกที') === 'repeat' && cmd('พูดอีกครั้งครับ') === 'repeat' && cmd('ช้าๆหน่อย') === 'repeat')
T('A2', 'I don\'t understand → help', cmd('ไม่เข้าใจ') === 'help' && cmd('ไม่เข้าใจครับ') === 'help' && cmd('แปลว่าอะไร') === 'help')
T('A3', 'enough → stop', cmd('พอแล้ว') === 'stop' && cmd('พอแล้วครับ') === 'stop')
T('A4', 'a real answer is never a command', cmd('ผมซ้อมมวยทุกวันครับ') === null && cmd('ผมไม่เข้าใจข่าวครับ') === null && cmd('') === null)
T('B1', 'a finished-sounding answer is sent sooner than an open one', c.talkPauseMs('ผมซ้อมทุกวันครับ') < c.talkPauseMs('ผมซ้อม') && c.talkPauseMs('ใช่ค่ะ') === 1300 && c.talkPauseMs('ผมซ้อม') === 2600)
T('C1', 'hands-free listens continuously in Thai, restarts when the phone ends recognition, and repeats slower after silence',
  /r\.continuous = true/.test(src) && /function hfRestart\(/.test(src) && /quietRepeatMs/.test(src) && /hfRepeat\(\)/.test(src))
T('C2', 'the screen is kept awake (wake lock) and released when the lesson ends', /navigator\.wakeLock\.request\('screen'\)/.test(src) && /function finish\(done\) \{\n\s+stopRef\.current = true; hfClear\(\); try \{ recRef\.current && recRef\.current\.abort\(\) \} catch \(e\) \{\}; hfUnlock\(\)/.test(src))
T('C3', 'notes, corrections and help are spoken (English voice; the Thai correction in the Thai voice)', /function talkSayEnglish\(/.test(src) && /u\.lang = 'en-US'/.test(src) && /await talkSpeak\(m\[1\]/.test(src))
T('C4', 'the setting is remembered per device', /const TALK_HF_KEY = 'tt-talk-handsfree'/.test(src))
console.log('\n' + (fail ? fail + ' FAILED' : 'all passed') + ' (' + (pass + fail) + ' checks)')
process.exit(fail ? 1 : 0)
