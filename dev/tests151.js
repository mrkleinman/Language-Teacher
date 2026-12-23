// v827 — talk practice in Mandarin: whole-word check, credit rules (tones never judged), pinyin, commands; resume keeps the open question; 20 saved chats per language
'use strict'
const path = require('path'), vm = require('vm'), fs = require('fs'), { load } = require('./harness')
const c = load(path.join(__dirname, 'tt.compiled.js')), ev = s => vm.runInContext(s, c)
let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id.padEnd(4) + name + (!pass && d !== undefined ? '\n     ' + JSON.stringify(d).slice(0, 500) : '')) }
const RAW = ev('RAW_MANDARIN_VOCAB'), pick = a => a.map(j => { const w = RAW.find(x => x.chinese === j); if (!w) throw new Error('not in bank: ' + j); return { ...w, status: 'learning' } })
const vocab = pick(['吃', '去', '昨天', '今天', '忙', '累', '喜欢', '水', '医生', '看', '朋友', '工作', '一起', '买', '书', '喝', '家', '想', '打', '时间', '做', '卡拉OK']).concat([{ ...RAW.find(x => x.chinese === '跑'), status: 'new' }])
const track = { createdAt: 't', keywords: ['吃', '忙', '跑'].map(j => ({ chinese: j, thai: j, english: 'e' })), pairs: [{ chinese: '你昨天吃了什么？' }] }
ev('TALK_L = TALK_PACKS.zh')
const src = ev('TALK_L').adapt(track, vocab), words = c.talkLessonWords(src.track, src.vocab)
T('A1', 'lesson words come from the Mandarin track; a new word is held back', words.focus.map(f => f.thai).sort().join() === '吃,忙' && words.held.join() === '跑', words)
const lex = c.talkLexicon(words.approved.concat([{ thai: '大伟' }])), chk = t => c.talkCheckFree({ thai: t }, lex)
;['你昨天吃了什么？', '今天很忙，你呢？', '哇，真的吗？', '我累了。', '我们一起去吧！', '我是大伟。', '你看看这个！', '我想去卡拉OK。', '三个朋友都去了。'].forEach((t, i) => T('B' + i, 'allowed: ' + t, chk(t).ok, chk(t).problems))
;[['这个很好吃！', '好吃'], ['你跑了吗？', '跑'], ['我去医院。', '医院'], ['coffee好吗？', 'Latin']].forEach(([t, w], i) => T('C' + i, 'refused (' + w + '): ' + t, !chk(t).ok && chk(t).problems.join().includes(w), chk(t).problems))
;[['我吃了面', '吃'], ['吃饭了', '吃'], ['我很累了', '累'], ['看看吧', '看'], ['和朋友们去', '朋友'], ['昨天很忙', '忙']].forEach(([t, w], i) => T('D' + i, w + ' in ' + t, c.talkSaid(t, w)))
;[['很好吃', '吃'], ['我打算去', '打'], ['我去医院', '医生'], ['好看', '看'], ['想法很好', '想']].forEach(([t, w], i) => T('E' + i, 'no false credit: ' + w + ' in ' + t, !c.talkSaid(t, w)))
T('F1', 'another character with the same sound and tone counts for the asked word (医生 heard as 一声)', c.talkSaidLoose('一声', '医生') && !c.talkSaid('一声', '医生'))
T('F2', 'one syllable: the same tone counts (输 for 书), another tone does not (卖 for 买)', c.talkSaidLoose('输', '书') && !c.talkSaidLoose('卖', '买'))
T('F3', 'one letter off counts for a longer word (四间 for 时间), never for a short or a different one', c.talkSaidSound('四间', '时间') && !c.talkSaidSound('卖', '买') && !c.talkSaidSound('昨天', '今天'))
{ const st = { progress: { '吃': { tries: 0 }, '忙': { tries: 0 } }, mistakes: [] }
  c.talkApplyVerdict(st, { mode: 'speak', words: ['吃'], line: '你昨天做什么了？' }, { understood: true, acceptable: true, used_correctly: [] }, '我吃了面')
  T('F4', 'the engine credits the answer', st.progress['吃'].spoken === true && !st.progress['忙'].spoken) }
T('G1', 'a correction that only changes characters of the same sound is the microphone, not a mistake', c.talkMicSuspect({}, '我去看一声', '我去看医生', '') && !c.talkMicSuspect({}, '我昨天去', '我今天去', ''))
{ const o = c.talkTurnOut({ line: '你累吗？', corrected_line: '买', reason_en: 'Wrong tone on mai', more: [{ line: '你忙吗？' }] })
  T('G2', 'a remark about tones is dropped; pinyin is added', o.corrected_thai === '' && o.reason_en === '' && o.romanization === 'nǐ lèi ma?' && o.more[0].thai === '你忙吗？', o) }
T('G3', 'ready-made reactions pass the word check; ready-made lines have pinyin', ev('TALK_L').fallbacks().every(f => chk(f[0]).ok) && [c.talkAgainLine(true), c.talkGoodbye(true), c.talkFallbackLine({}, lex, [], true)].every(l => l.romanization), [ev('TALK_L').fallbacks().map(f => chk(f[0]).problems), c.talkAgainLine(true), c.talkGoodbye(true)])
T('G4', 'a second opener in a row is dropped', c.talkTrimFiller('哇，真好', [{ who: 'app', text: '哈哈，好' }]) === '真好' && c.talkTrimFiller('哇，真好', []) === '哇，真好')
const cmd = t => c.talkHandsFreeCommand(t)
T('H1', 'next / stop / again / help', cmd('下一个') === 'next' && cmd('停') === 'stop' && cmd('再说一遍') === 'repeat' && cmd('慢一点') === 'repeat' && cmd('我听不懂') === 'help' && cmd('什么意思？') === 'help' && cmd('next') === 'next')
T('H2', 'ordinary answers are not commands', ['我下一个星期去', '我再去一次', '车停了', '很慢', '我没去'].every(t => cmd(t) === null), ['我下一个星期去', '我再去一次', '车停了', '很慢', '我没去'].map(cmd))
T('H3', 'the pause before sending is longer than in Thai', c.talkPauseMs('我昨天') > ev('TALK.pauseOpenMs') && c.talkPauseMs('去了') > ev('TALK.pauseDoneMs'))
{ const p = c.talkSplitScripts('It means eat: 吃 [chī], as in 我吃了 (wǒ chī le). OK?'); T('H4', 'mixed help is split by script; pinyin is never read aloud', p.map(x => x.th ? 'Z' : 'E').join('') === 'EZEZE' && !/ch|w/.test(p.map(x => x.text).join()), p) }
c.localStorage.setItem('tt-talk-listener', 'desk')
T('I1', 'never the Thai-only desktop listener; own saved chats', c.talkDeskReady() === false && c.talkTrackKey({ createdAt: 'x' }) === 'zh:x')
{ const ctx = { male: true, reg: c.talkRegister(src.track), focus: words.focus, approvedText: '吃', approvedWords: ['吃'], persona: c.talkPickPersona(true, 1) }
  const p = c.talkTurnPrompt(ctx, { scenes: [{ intro: 'i' }], log: [], facts: [] }, { scene: 0, words: ['吃'], mode: 'listen' }, null, '')
  T('I2', 'the turn request is Mandarin, forbids remarks on tones, and holds no Thai or Japanese', /spoken Mandarin/.test(p) && /NEVER comment on the learner's tones/.test(p) && !/Thai|Japanese|[฀-๿぀-ヿ]/.test(p))
  const r = c.talkStuckReply(JSON.stringify({ meaning: 'm', simpler: '你忙吗？', answer: '我很忙', answer_en: 'I am busy' }), '你今天忙不忙？', 'Are you busy today?', lex)
  T('I3', 'the short help works in Mandarin, with pinyin', r.text === 'It means: Are you busy today?\nYou can say: 我很忙 [wǒ hěn máng], I am busy\nSimpler: 你忙吗？ [nǐ máng ma?]', r)
  T('I4', 'help never judges tones', /Never say whether their tones/.test(c.talkHelpPrompt('你忙吗？', '', 'why', '', null))) }
const code = fs.readFileSync(path.join(__dirname, 'tt.jsx'), 'utf8')
T('K1', 'Resume repeats the unanswered question', /Back to where you stopped/.test(code) && /turn: st\.turn \|\| null/.test(code))
;(async () => {
  const st = () => ({ progress: {}, scenes: [], sceneIdx: 0, mistakes: [], log: [] })
  ev('TALK_L = TALK_PACKS.th'); await c.talkSave({ id: 'thai1' }, st())
  ev('TALK_L = TALK_PACKS.zh'); for (let i = 0; i < 25; i++) await c.talkSave({ id: 'z' + i }, st())
  const keys = Object.keys(await c.stGet('tt-talk-progress'))
  T('K2', '20 saved chats per language: 25 Mandarin chats keep 20 and never push out a Thai one', keys.includes('thai1') && keys.filter(k => /^zh:/.test(k)).length === 20, keys)
  console.log('\nv827 Mandarin talk practice: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS')); process.exit(fails ? 1 : 0)
})()
