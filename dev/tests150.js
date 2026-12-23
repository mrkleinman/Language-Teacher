// v825 — talk practice in Japanese: the shared engine with the Japanese pack (word check, said-word matching, の？, romaji, commands), and Thai left as it was
'use strict'
const path = require('path'), vm = require('vm'), { load } = require('./harness')
const c = load(path.join(__dirname, 'tt.compiled.js'), { noQuestion: true })
const ev = s => vm.runInContext(s, c)
let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id.padEnd(4) + name + (!pass && d !== undefined ? '\n     ' + JSON.stringify(d).slice(0, 500) : '')) }
const RAW = ev('RAW_JAPANESE_VOCAB'), pick = js => js.map(j => { const w = RAW.find(x => x.japanese === j); if (!w) throw new Error('not in bank: ' + j); return { ...w, status: 'learning' } })
T('A0', 'Thai is the default pack', ev('TALK_L.id') === 'th' && c.talkSaid('วันนี้ซ้อมครับ', 'ซ้อม'))
const known = ['食べる', '行く', '昨日', '今日', '忙しい', '好き', '水', '橋', '上', '分かる', '忘れる', '勉強', '猫', '次', '飲む', '何', '一緒', '仕事', '大変', '言う', '見る', '帰る', '来る', '楽しい', '友達']
const vocab = pick(known).concat([{ ...RAW.find(x => x.japanese === '走る'), status: 'new' }])
const track = { createdAt: 't', speechStyle: 'natural', keywords: ['食べる', '忙しい', '走る'].map(j => ({ japanese: j, thai: j, english: 'e' })), pairs: [{ japanese: '昨日、何食べたの？' }, { japanese: '今日は忙しい。' }] }
ev("TALK_L = TALK_PACKS.ja")
const src = c.TALK_X = ev('TALK_L').adapt(track, vocab), words = c.talkLessonWords(src.track, src.vocab)
T('A1', 'lesson words come from the Japanese track; a word still new is held back', words.focus.map(f => f.thai).join() === '食べる,忙しい' && words.held.join() === '走る', words)
const reg = c.talkRegister(src.track); T('A2', 'a natural track is casual; a polite track is polite', !reg.polite && (() => { const p = c.talkRegister({ speechStyle: 'polite', pairs: [] }).polite; c.talkRegister(src.track); return p })())
const lex = c.talkLexicon(words.approved.concat([{ thai: 'ケン' }])), chk = t => c.talkCheckFree({ thai: t }, lex)
// B · the partner only uses learnt words
;['昨日、何食べたの？', '今日は忙しくなかったよ。', 'じゃあ、一緒に行こうよ！', 'うん、もう食べちゃった。', 'へえ、いいね！', 'まじで？すごいね。', '仕事、大変だったの？', '友達と水飲んでるよ。', 'ケンだよ。', '3時に帰ったの？', '今日は行きたくないな。'].forEach((t, i) => T('B' + i, 'allowed: ' + t, chk(t).ok, chk(t).problems))
;[['昨日、走ったの？', '走る'], ['猫飼ってるの？', '飼'], ['病院に行ったの？', '病院'], ['coffee飲む？', 'Latin'], ['今日は忙しいです。', 'casual']].forEach(([t, w], i) => T('C' + i, 'refused (' + w + '): ' + t, !chk(t).ok && chk(t).problems.join().includes(w), chk(t).problems))
T('C9', 'set phrases with ます stay fine between friends', chk('水、お願いします！').problems.every(p => !/casual/.test(p)))
// D · the learner said it: any inflection, kanji or kana
;[['昨日ラーメン食べた', '食べる'], ['たべてないよ', '食べる'], ['もう食べちゃった', '食べる'], ['いそがしかった', '忙しい'], ['忙しくない', '忙しい'], ['すきだよ', '好き'], ['お水ください', '水'], ['昨日勉強した', '勉強'], ['わすれちゃった', '忘れる'], ['行ってきた', '行く'], ['猫飼ってるの', '猫'], ['わかった', '分かる'], ['一緒に行こう', '一緒'], ['行きたくない', '行く']].forEach(([t, w], i) => T('D' + i, w + ' in ' + t, c.talkSaid(t, w)))
;[['日本語上手だね', '上'], ['あした行くよ', 'する'], ['うん、そうだよ', '食べる'], ['聞いた', '来る'], ['飲んだ', '食べる'], ['見えた', '見る']].forEach(([t, w], i) => T('E' + i, 'no false credit: ' + w + ' in ' + t, !c.talkSaid(t, w)))
T('F1', 'the recogniser\'s own kanji counts for the asked word only (箸 for 橋)', c.talkSaidLoose('箸だよ', '橋') && !c.talkSaid('箸だよ', '橋'))
T('F2', 'one kana off counts for a long asked word, not for a short or different one', c.talkSaidSound('わすれら', '忘れる') && !c.talkSaidSound('飲んだ', '食べる') && !c.talkSaidSound('買った', '分かる'))
{ const st = { progress: { '食べる': { tries: 0 }, '忙しい': { tries: 0 } }, mistakes: [] }, turn = { mode: 'speak', words: ['食べる'], line: '昨日、何したの？' }
  c.talkApplyVerdict(st, turn, { understood: true, acceptable: true, used_correctly: [] }, 'ラーメン食べたよ')
  T('F3', 'the engine credits an inflected answer', st.progress['食べる'].spoken === true && !st.progress['忙しい'].spoken) }
// G · の？, romaji, fallbacks
const out = c.talkTurnOut({ line: '昨日、食べた？', english: 'q', corrected_line: '', more: [{ line: '何食べた？' }, { line: '一緒に行こう？' }, { line: '忙しい？' }] })
T('G1', 'a yes/no question gets の？; a question word or an invitation does not', out.thai === '昨日、食べたの？' && out.more[0].thai === '何食べた？' && out.more[1].thai === '一緒に行こう？' && out.more[2].thai === '忙しいの？', out)
T('G2', 'romaji comes from the reading, は as wa', c.talkTurnOut({ line: '今日は忙しいの？' }).romanization === 'kyou wa isogashii no?', c.talkTurnOut({ line: '今日は忙しいの？' }).romanization)
T('G2b', 'たくない reads takunai', /^kyou wa ikitaku nai na\.$/.test(ev("talkJaRoman('今日は行きたくないな。')")), ev("talkJaRoman('今日は行きたくないな。')"))
T('G3', 'foreign kana: ティ fo', ev("talkJaKana('パーティー')") === 'paatii' && ev("talkJaKana('フォーク')") === 'fooku' && ev("talkJaKana('どっち')") === 'docchi' && ev("talkJaKana('はは')") === 'haha')
T('G4', 'every ready-made reaction passes the word check, casual and polite', ev('TALK_L').fallbacks().every(f => chk(f[0]).ok) && (() => { ev('TALK_JA.polite = true'); const r = ev('TALK_L').fallbacks().every(f => chk(f[0]).ok); ev('TALK_JA.polite = false'); return r })(), ev('TALK_L').fallbacks().map(f => chk(f[0]).problems))
T('G5', 'ready-made lines have romaji', !!c.talkAgainLine(true).romanization && !!c.talkGoodbye(true).romanization && !!c.talkFallbackLine({}, lex, [], true).romanization, [c.talkAgainLine(true), c.talkGoodbye(true)])
T('G6', 'a second opener in a row is dropped', c.talkTrimFiller('へえ、いいね', [{ who: 'app', text: 'わあ、すごい' }]) === 'いいね' && c.talkTrimFiller('へえ、いいね', []) === 'へえ、いいね')
{ const p = c.talkPickCandidate(out, lex, ['忙しい'], [], []); T('G7', 'the candidate with the lesson word is preferred, romaji included', p.line && p.line.thai === '忙しいの？' && /isogashii/.test(p.line.romanization), p) }
// H · spoken requests
const cmd = t => c.talkHandsFreeCommand(t)
T('H1', 'next / stop / again / help in Japanese, in English, and in English heard as katakana', cmd('次') === 'next' && cmd('ネクスト') === 'next' && cmd('next') === 'next' && cmd('ストップ') === 'stop' && cmd('終わり') === 'stop' && cmd('もう一回') === 'repeat' && cmd('ゆっくりお願い') === 'repeat' && cmd('わからない') === 'help' && cmd('どういう意味？') === 'help')
T('H2', 'ordinary answers are not commands', ['次は行くよ', '昨日食べた', '仕事が終わった', 'もう一回食べたい', '明日はわからないけど行く'].every(t => cmd(t) === null), ['次は行くよ', '昨日食べた', '仕事が終わった', 'もう一回食べたい', '明日はわからないけど行く'].map(cmd))
T('H3', 'English is English, Japanese is not', c.talkIsEnglish('what does that mean') && !c.talkIsEnglish('昨日食べた') && !c.talkIsEnglish('Tシャツ'))
T('H4', 'the pause is shorter after a finished sentence', c.talkPauseMs('昨日食べたよ') < c.talkPauseMs('昨日は'))
{ const p = c.talkSplitScripts('It means eat: 食べる [taberu], as in 昨日食べた (kinou tabeta). OK?'); T('H5', 'mixed help is split by script; romaji is never read aloud', p.map(x => x.th ? 'J' : 'E').join('') === 'EJEJE' && !/taberu|tabeta/.test(p.map(x => x.text).join()), p) }
// I · never the Thai-only desktop listener; own saved chats
c.localStorage.setItem('tt-talk-listener', 'desk')
T('I1', 'the desktop listener is never used for Japanese', ev('TALK_L.desk') === false && c.talkDeskReady() === false && c.talkDeskUsable() === false)
T('I2', 'saved chats are kept apart from Thai ones', c.talkTrackKey({ createdAt: 'x' }) === 'ja:x')
{ const ctx = { male: true, reg, focus: words.focus, approvedText: '食べる', approvedWords: ['食べる'], persona: c.talkPickPersona(true, 1) }
  const st = { scenes: [{ intro: 'i' }], log: [], facts: [] }, p = c.talkTurnPrompt(ctx, st, { scene: 0, words: ['食べる'], mode: 'listen' }, null, '')
  T('I3', 'the turn request is Japanese, casual, with the の？ rule and no Thai', /spoken Japanese/.test(p) && /ALWAYS ends in の/.test(p) && !/Thai|[฀-๿]/.test(p), p.slice(0, 300))
  T('I4', 'the help and problem requests name Japanese', !/Thai|[฀-๿]/.test(c.talkHelpPrompt('食べたの？', 'q', 'why', '', ctx.persona) + c.talkIssuesPrompt([]))) }
ev('TALK_L = TALK_PACKS.th')
T('J1', 'back to Thai: Thai check, key and personas', c.talkTrackKey({ createdAt: 'x' }) === 'x' && c.talkSaid('ซ้อมครับ', 'ซ้อม') && /[฀-๿]/.test(c.talkPickPersona(true, 1).name) && /spoken Thai/.test(c.talkHelpPrompt('ก', '', '', '', null)))
console.log('\nv825 Japanese talk practice: ' + (n - fails) + '/' + n + (fails ? ' — ' + fails + ' FAILED' : ' — ALL PASS')); process.exit(fails ? 1 : 0)
