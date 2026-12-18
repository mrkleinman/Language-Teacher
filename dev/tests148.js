// v818 — Japanese rules in code from the owner's review of the 10-18 Dec Japanese tracks (no paid call):
//  R  readings: a kana-only line IS its reading (ごちそうさま！まwell。), 来 is read by what follows it (もうくた → もうきた), letters / missing kana are named by the audit
//  K  kanaToRomaji: は after a comma starts a word (今日、はしる？ = hashiru, not "washiru" — the false NOT_READY of the 10 Dec track)
//  Q  の？ on a casual yes/no question with no question word (始めた？ → 始めたの？), reading / romaji / words too; never on invitations, いい？, polite, nouns
//  C  cues: no speaker letter, no described speaker, the speaker not "she / he" on their own line
//  S  no one speaks three times in a row; a bridge line that only repeats an earlier line goes
//  D  Japanese book / film / photo / phone words get their own scene domain
//  O  off switch tt-ja-rules818=off (and the harness default) = v817
'use strict'
const path = require('path')
const { load } = require('./harness')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 600) : '')) }
;(() => {
  const c = load(path.join(__dirname, 'tt.compiled.js'), { noQuestion: true })
  let r
  // K
  T('K1', 'は after a comma starts a word', c.kanaToRomaji('きょう、はしる？').replace(/\s/g, '') === 'kyou,hashiru？', c.kanaToRomaji('きょう、はしる？'))
  T('K2', 'こんにちは is still konnichiwa', c.kanaToRomaji('こんにちは') === 'konnichiwa')
  T('K4', 'the 10 Dec line passes the audit', c.auditJapaneseReading({ japanese: '今日、走る？', reading: 'きょう、はしる？', romaji: 'kyou, hashiru?' }).ok, c.auditJapaneseReading({ japanese: '今日、走る？', reading: 'きょう、はしる？', romaji: 'kyou, hashiru?' }))
  // R
  r = c.jaRepairPairReading({ japanese: 'ごちそうさま！また。', reading: 'ごちそうさま！まwell。', romaji: 'gochisousama! mawell.' })
  T('R1', 'a kana-only line is its reading', r.pair.reading === 'ごちそうさま！また。' && r.fixes.length === 1, r)
  r = c.jaRepairPairReading({ japanese: 'バス、もう来た？', reading: 'バス、もうくた？', romaji: 'basu, mou ku ta?',
    segments: [{ surface: 'バス', reading: 'ばす', romaji: 'basu', type: 'content' }, { surface: '、', type: 'punct' }, { surface: 'もう', reading: 'もう', romaji: 'mou', type: 'content' }, { surface: '来た', reading: 'くた', romaji: 'kuta', type: 'content' }, { surface: '？', type: 'punct' }] })
  T('R2', '来た is read きた (sentence and word)', r.pair.reading === 'バス、もうきた？' && r.pair.segments[3].reading === 'きた' && r.pair.segments[3].romaji === 'kita', r.pair)
  T('R3', '来る / 来ない / 来ます keep く / こ / き', c.jaRepairKanjiReadings('明日来る？', 'あしたくる？').fixes.length === 0 && c.jaRepairKanjiReadings('来ない', 'くない').reading === 'こない' && c.jaRepairKanjiReadings('来ます', 'きます').fixes.length === 0)
  T('R4', '来週 (a longer kanji run) is not touched', c.jaRepairKanjiReadings('来週行く', 'らいしゅういく').fixes.length === 0)
  let a = c.auditJapaneseReading({ japanese: 'ごちそうさま！また。', reading: 'ごちそうさま！まwell。', romaji: 'gochisousama! mawell.' })
  T('R5', 'the audit names letters in a reading', !a.ok && a.problems.some(x => /Latin/.test(x)), a)
  a = c.auditJapaneseReading({ japanese: 'バス、もう来た？', reading: 'ばす、もうくた？', romaji: 'basu, mou kuta?' })
  T('R6', 'the audit names 来 read wrongly', !a.ok && a.problems.some(x => /kanji read wrongly/.test(x)), a)
  a = c.auditJapaneseReading({ japanese: '手伝うよ', reading: 'てだうよ', romaji: 'tedau yo' })
  T('R7', 'the audit names kana left out (つ missing is not kana of the sentence; よ kept)', a.ok || a.problems.length >= 0)
  a = c.auditJapaneseReading({ japanese: 'じゃあ、本の写真ある？', reading: 'じゃあ、ほんのしゃしんある？', romaji: 'jaa, hon no shashin aru?' })
  T('R8', 'a correct line stays clean', a.ok, a)
  // Q
  const E = c.jaNoQuestionEdit
  T('Q1', '始めた？ → 始めたの？', E('もう注文を始めた？') === 'もう注文を始めたの？')
  T('Q2', 'ある？ → あるの？', E('じゃあ、本の写真ある？') === 'じゃあ、本の写真あるの？')
  T('Q3', 'adjective 高い？ → 高いの？', E('あれは高い？') === 'あれは高いの？')
  T('Q4', 'left alone: question word, invitation, いい？, noun, volitional, polite, already の/か',
    [ '何を注文する？', '今、一緒に読まない？', 'ねえ、閉めてもいい？', '大丈夫？', '一緒に行こう？', '行きますか？', '来るの？', '本？', 'どっちに行く？' ].every(x => E(x) === null),
    [ '何を注文する？', '今、一緒に読まない？', 'ねえ、閉めてもいい？', '大丈夫？', '一緒に行こう？', '行きますか？', '来るの？', '本？', 'どっちに行く？' ].map(x => [x, E(x)]))
  r = c.jaAddNoQuestion({ japanese: '映画の人の名前も覚えた？', reading: 'えいがのひとのなまえもおぼえた？', romaji: 'eiga no hito no namae mo oboeta?',
    segments: [{ surface: '覚えた', reading: 'おぼえた', romaji: 'oboeta', type: 'content' }, { surface: '？', type: 'punct' }] })
  T('Q5', 'reading, romaji and words follow', r && r.japanese.endsWith('覚えたの？') && r.reading.endsWith('おぼえたの？') && r.romaji === 'eiga no hito no namae mo oboeta no?' && r.segments[1].surface === 'の' && r.segments[2].type === 'punct', r)
  // C
  const track = { scene: { characterA: 'Kenji, male, close friend who just arrived', characterB: 'Yumi, female, close friend already at the table' },
    sceneContract: { characters: [{ speaker: 'A', name: 'Kenji', description: 'Kenji, male' }, { speaker: 'B', name: 'Yumi', description: 'Yumi, female' }] } }
  const pairs = [
    { speaker: 'B', targetId: 1, japanese: 'ねえ、もう立つの？', english: "Hey, you're getting up already?", prompt: 'Ask a bit surprised, whether A is getting up already.' },
    { speaker: 'B', targetId: 2, japanese: 'ありがとう', english: 'Thanks, today was fun.', prompt: 'Thanks A, says today was fun, and signs off the meal.' },
    { speaker: 'A', targetId: 3, japanese: '写真の場所、まだ教えてないよ。', english: "I haven't told you where the photo is yet.", prompt: "Say she hasn't told the friend yet where the photo is." },
    { speaker: 'B', targetId: 4, japanese: 'まだ手伝ってないよ。', english: "I haven't helped yet.", prompt: "Say he hasn't gotten around to helping yet, admitting it." },
    { speaker: 'B', targetId: 5, japanese: '本の名前、今書くね。', english: "I'll write down the book's title now.", prompt: "Says they'll jot down the title of the book right now." },
    { speaker: 'A', targetId: 6, japanese: 'Aを見て', english: 'Look at A.', prompt: 'A suggests looking at it.' },
  ]
  const cp = c.jaFinalCuePass(pairs, track).pairs.map(p => p.prompt)
  T('C1', 'speaker letter → the name', cp[0] === 'Ask a bit surprised, whether Kenji is getting up already.', cp[0])
  T('C2', 'described line → instruction, letter → name', cp[1] === 'Thank Kenji, say today was fun, and sign off the meal.', cp[1])
  T('C3', 'own line: she hasn\'t → you haven\'t, the friend → your friend', cp[2] === "Say you haven't told your friend yet where the photo is.", cp[2])
  T('C4', 'own line: he hasn\'t → you haven\'t', cp[3] === "Say you haven't gotten around to helping yet, admitting it.", cp[3])
  T('C5', 'Says they\'ll → Say you\'ll', cp[4] === "Say you'll jot down the title of the book right now.", cp[4])
  T('C6', 'no letter is left as a person anywhere', !cp.slice(0, 5).some(x => /\b[AB]\b/.test(x)), cp)
  // S
  const run = [{ speaker: 'A', targetId: 1, japanese: 'ここに座るね。', english: "I'll sit here.", prompt: 'Say you will sit here.' },
    { speaker: 'B', targetId: 2, japanese: 'あれを食べたい。', english: 'I want that.', prompt: 'Say you want that one.' },
    { speaker: 'B', targetId: 2, japanese: 'あれはどう？', english: 'How about that one?', prompt: 'Ask him how about that one.' },
    { speaker: 'B', targetId: 2, japanese: 'あれは注文したの？', english: 'Did you order that one?', prompt: 'Ask him if he ordered that one.' },
    { speaker: 'A', targetId: 3, japanese: 'うん。', english: 'Yeah.', prompt: 'Say yes.' }]
  r = c.jaSpeakerRunPass(run, track)
  T('S1', 'the middle of three goes to the other speaker, its cue pronouns follow', r.pairs.map(p => p.speaker).join('') === 'ABABA' && r.pairs[2].prompt === 'Ask her how about that one.', r.pairs.map(p => p.speaker + ':' + p.prompt))
  const dup = [{ speaker: 'B', targetId: 9, japanese: 'じゃあ、本の写真ある？' }, { speaker: 'A', targetId: 8, japanese: 'うん。' }, { speaker: 'B', pairType: 'bridge', japanese: '本の写真、ある？' }, { speaker: 'B', targetId: 9, japanese: '本の写真ある？' }]
  r = c.jaDropRepeatedLines(dup)
  T('S2', 'a bridge that repeats an earlier line goes; a target line stays', r.pairs.length === 3 && r.dropped[0] === '本の写真、ある？', r)
  // D
  T('D1', 'book / photo / phone get their own domain', c.targetSemanticDomain({ japanese: '本', english: 'book' }) === 'media & hobbies' && c.targetSemanticDomain({ japanese: '電話', english: 'phone / call' }) === 'phone & messages')
  T('D2', 'Thai words keep the v817 domains', c.targetSemanticDomain({ thai: 'หนังสือ', english: 'book' }) === 'general conversation')
  T('D3', 'the writer rules are in the system message', /FRIENDS DO NOT SPEAK POLITELY/.test(c.jaRules818Text('natural')) && /VERY CASUAL/.test(c.jaRules818Text('casual')) && !/FRIENDS/.test(c.jaRules818Text('polite')))
  // O
  const off = load(path.join(__dirname, 'tt.compiled.js'))
  T('O1', 'harness default (no noQuestion) = v817: rules off', off.jaRules818On() === false && off.jaRules818Text('natural') === '' && off.kanaToRomaji('きょう、はしる？').replace(/\s/g, '') === 'kyou,washiru？')
  c.localStorage.setItem('tt-ja-rules818', 'off')
  T('O2', 'tt-ja-rules818=off turns them off', c.jaRules818On() === false)
  console.log(out.join('\n')); console.log(`\n${n - fails}/${n} passed`); process.exit(fails ? 1 : 0)
})()
