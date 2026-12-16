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

// v809: a real conversation (the reply reacts first; a lesson word may wait one turn) and English for the teacher
T('D1', 'English is recognised (and Thai with a stray Latin letter is not)', c.talkIsEnglish('say that again please') && c.talkIsEnglish('what does ซ้อม mean') && !c.talkIsEnglish('ผมชอบ gym ครับ ผมซ้อมทุกวัน') && !c.talkIsEnglish('ผมซ้อมทุกวันครับ'))
T('D2', 'English commands: say that again / slower → repeat; stop → stop; a question → teacher', cmd('Say that again') === 'repeat' && cmd('one more time please') === 'repeat' && cmd('slower') === 'repeat' && cmd('can you say it more slowly') === 'repeat' && cmd('stop') === 'stop' && cmd('what does that mean') === null)
const lex = c.talkLexicon([{ thai: 'คุณ' }, { thai: 'ชอบ' }, { thai: 'ข้าว' }, { thai: 'กิน' }, { thai: 'ผม' }, { thai: 'ด้วย' }])
const turn = { mode: 'listen', words: ['ข้าว'] }
T('D3', 'a reaction turn may leave the lesson word for later only when allowed (never twice in a row)',
  c.talkCheckLine({ thai: 'ผมชอบด้วย คุณกินไหมครับ?', free: true }, lex, Object.assign({ freeOk: true }, turn)).ok &&
  !c.talkCheckLine({ thai: 'ผมชอบด้วย คุณกินไหมครับ?', free: true }, lex, Object.assign({ freeOk: false }, turn)).ok &&
  !c.talkCheckLine({ thai: 'ผมชอบด้วย คุณกินไหมครับ?' }, lex, Object.assign({ freeOk: true }, turn)).ok)
T('D4', 'the turn prompt makes the reply react to what the learner said (answer a question, respond to news) before one question',
  /REACT to what the learner said/.test(src) && /if they asked you something, ANSWER it/.test(src) && /NOT an interviewer/.test(src) && /set "free": true/.test(src))
T('D5', 'English typed or spoken goes to the teacher, is answered aloud in English, and is never judged as a Thai answer',
  /if \(talkIsEnglish\(a\)\) \{/.test(src) && /return askHelp\(true, a\)/.test(src) && /s\.log\.push\(\{ who: 'teacher', text: h \}\)/.test(src))
T('D6', 'a reaction turn does not use up the word\'s tries', /if \(turn && !turn\.free\) turn\.words\.forEach/.test(src))
console.log('\n' + (fail ? fail + ' FAILED' : 'all passed') + ' (' + (pass + fail) + ' checks)')
process.exit(fail ? 1 : 0)
