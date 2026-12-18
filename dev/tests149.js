// v818 — Japanese topics: Karate (60 words) and Dojo Kun (42 words), the owner's lists from the 18 Dec Japanese thread.
//  B  the bank: reused words keep their record, new words are added once (topicOnly, unranked), 型 gains the kata sense
//  P  the Daily new-word picker never introduces a topic-only word
//  S  selectJapaneseTopicTargets: up to 5 new topic words in order, then revision words, never a curriculum new word
//  T  the track is stamped as a topic track; the scene prompts lean toward the topic
'use strict'
const path = require('path')
const { load } = require('./harness')
const out = []; let n = 0, fails = 0
const T = (id, name, pass, d) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(5) + name + (!pass && d !== undefined ? '\n      ' + JSON.stringify(d).slice(0, 400) : '')) }
;(() => {
  const c = load(process.env.TT_FILE || path.join(__dirname, 'tt.compiled.js'))
  const topics = c.ev('topicsFor')('ja')
  const k = topics.find(t => t.id === 'karate'), d = topics.find(t => t.id === 'dojo-kun')
  T('B1', 'Japanese has Karate and Dojo Kun', topics.map(t => t.id).join() === 'karate,dojo-kun')
  T('B2', 'Karate: 60 words, 40 reused, 20 new', k.vocabIds.length === 60 && k.seed.reused.length === 40 && k.seed.created.length === 20 && new Set(k.vocabIds).size === 60, k.seed.created.map(x => x.japanese))
  T('B3', 'Dojo Kun: 42 words, 7 reused, 35 new', d.vocabIds.length === 42 && d.seed.reused.length === 7 && d.seed.created.length === 35 && new Set(d.vocabIds).size === 42, d.seed.reused.map(x => x.japanese))
  T('B4', 'group sizes add up', k.groupSizes.reduce((a, b) => a + b) === 60 && d.groupSizes.reduce((a, b) => a + b) === 42 && k.groups.length === k.groupSizes.length && d.groups.length === d.groupSizes.length)
  const V = c.ev('initJapaneseVocab')()
  const by = new Map(V.map(w => [w.id, w])), byJ = j => V.find(w => w.japanese === j)
  const dojo = byJ('道場'), karate = byJ('空手'), kata = byJ('型'), osu = byJ('押忍'), kiwameru = byJ('極める')
  T('B5', 'a new word is in the vocabulary: reading, romaji, topic-only, unranked', dojo && dojo.reading === 'どうじょう' && dojo.romaji === 'doujou' && dojo.topicOnly && dojo.curriculumIndex === 0 && dojo.id === 7002 && dojo.topics.join() === 'karate', dojo)
  T('B6', 'a reused word keeps its id and curriculum place and gains both topics', karate && karate.id === 2182 && !karate.topicOnly && karate.curriculumIndex > 0 && karate.topics.join() === 'karate,dojo-kun', karate)
  T('B7', '型 keeps its record and gains the kata sense', kata && kata.id === 2791 && /kata/.test(kata.english) && /type/.test(kata.english))
  T('B8', 'verbs carry their class (極める ichidan, 全うする suru)', kiwameru.conjugationClass === 'ichidan' && byJ('全うする').conjugationClass === 'irregular-suru' && byJ('慎む').conjugationClass === 'godan')
  T('B12', 'the bank romaji fixes: お辞儀 ojigi, 大抵 taitei, カレーライス kareeraisu, 気付く kizuku', V.find(w => w.id === 1419).romaji === 'ojigi' && V.find(w => w.id === 700).romaji === 'taitei' && V.find(w => w.id === 432).romaji === 'kareeraisu' && V.find(w => w.id === 679).romaji === 'kizuku' &&
    V.filter(w => w.entryType !== 'phrase').every(w => !/[A-Zぁ-ゟ]/.test(w.romaji || '')), V.filter(w => /[A-Zぁ-ゟ]/.test(w.romaji || '')).map(w => w.japanese))
  T('B9', 'every topic word has Japanese, a kana reading, romaji and English', k.vocabIds.concat(d.vocabIds).every(id => { const w = by.get(id); return w && w.japanese && /^[ぁ-ゟァ-ヿー]+$/.test(w.reading) && /^[a-z']+$/.test(w.romaji) && w.english }),
    k.vocabIds.concat(d.vocabIds).map(id => by.get(id)).filter(w => !(w && /^[ぁ-ゟァ-ヿー]+$/.test(w.reading) && /^[a-z']+$/.test(w.romaji))).map(w => w && w.japanese))
  const inel = k.vocabIds.concat(d.vocabIds).filter(id => !c.ev('jazhTargetEligible')(by.get(id), 'ja')).map(id => by.get(id).japanese)
  T('B10', 'every topic word can be a target except 我々 (the bank marks it written / literary, so a spoken drill skips it)', inel.join() === '我々', inel)
  const merged = c.ev('mergeJapaneseVocab')(V.filter(w => !w.topicOnly).map(w => { const x = { ...w }; delete x.topics; return w.id === 1 ? { ...x, status: 'learning', lastSeen: '2026-12-01', dueDate: '2026-12-02' } : x }))
  T('B11', 'an older saved list gains the new words and the topic marks, progress kept', merged.some(w => w.id === 7002 && w.topicOnly) && merged.find(w => w.id === 2182).topics.length === 2 && merged.find(w => w.id === 1).status === 'learning')
  // P
  const sel = c.ev('japaneseSelectNewSlots')
  const allButTopic = V.map(w => w.topicOnly ? w : { ...w, status: 'learning', lastSeen: '2026-12-01', introducedAt: '2026-12-01', repCount: 1, dueDate: '2026-12-01' })
  T('P1', 'the Daily picker never offers a topic-only word', sel(V, []).every(w => !w.topicOnly) && sel(allButTopic, []).every(w => !w.topicOnly), sel(allButTopic, []).map(w => w.japanese))
  // S
  const ST = c.ev('selectJapaneseTopicTargets')
  let s = ST(V, 'karate')
  T('S1', 'a new learner: the first 5 karate words, all new', s.targets.map(t => t.japanese).join() === '空手,道場,先生,先輩,仲間' && s.counts.new === 5 && s.targets.every(t => t.selectionRole === 'new' && t.topicId === 'karate'), s.targets.map(t => t.japanese))
  const learned = V.map(w => w.id <= 60 && !w.topicOnly ? { ...w, status: 'learning', lastSeen: '2026-12-01', introducedAt: '2026-12-01', repCount: 2, dueDate: '2026-12-10' } :
    w.id === 2182 || w.id === 396 ? { ...w, status: 'learning', lastSeen: '2026-12-01', introducedAt: '2026-12-01', repCount: 2, dueDate: '2026-12-10' } : w)
  s = ST(learned, 'karate')
  const lb = new Map(learned.map(w => [w.id, w]))
  const newT = s.targets.filter(t => s.selectedNewTargetIds.includes(t.id))
  T('S2', 'with learned words: 5 new topic words (空手 and 先生 already learned are skipped), the rest revision, 30 at most',
    newT.map(t => t.japanese).join() === '道場,先輩,仲間,相手,沖縄' && s.targets.length === 30 && s.targets.filter(t => !s.selectedNewTargetIds.includes(t.id)).every(t => c.ev('hasBeenIntroduced')(lb.get(t.id))), s.targets.map(t => t.japanese + ':' + t.selectionRole))
  T('S3', 'no curriculum new word is added', s.targets.every(t => s.selectedNewTargetIds.includes(t.id) ? k.vocabIds.includes(t.id) : c.ev('hasBeenIntroduced')(lb.get(t.id))))
  s = ST(learned, 'dojo-kun')
  T('S4', 'Dojo Kun starts at line 1 (心身 錬磨 確固不抜 心技 極める; 我々 is not a spoken target)', s.targets.filter(t => s.selectedNewTargetIds.includes(t.id)).map(t => t.japanese).join() === '心身,錬磨,確固不抜,心技,極める', s.targets.slice(0, 6).map(t => t.japanese))
  T('S5', 'an unknown topic is blocked, not thrown', ST(V, 'nope').blocked && ST(V, 'nope').targets.length === 0)
  // T
  const st = c.ev('jaTopicStamp')({ pairs: [], mode: 'daily' }, ST(V, 'karate'))
  T('T1', 'the track is stamped as a Karate topic track', st.selectionMode === 'topic' && st.topicId === 'karate' && st.topicTitle === 'Karate')
  T('T2', 'a Daily track is not stamped', c.ev('jaTopicStamp')({ pairs: [] }, { counts: {} }).selectionMode === undefined)
  const tg = ST(V, 'dojo-kun').targets
  T('T3', 'the scene prompt leans toward the topic', /TOPIC \(preference only\)/.test(c.ev('buildJapaneseConvoPrompt')(tg, V, 'natural').user) && /dojo kun/.test(c.ev('jaTopicHint')(tg)))
  T('T4', 'a Daily scene prompt has no topic line', !/TOPIC \(preference only\)/.test(c.ev('buildJapaneseConvoPrompt')(V.slice(0, 5), V, 'natural').user))
  const tp = c.ev('topicProgress')('ja', 'karate', V)
  T('T5', 'the word list shows Japanese, reading · romaji and groups', tp.total === 60 && tp.words[1].thai === '道場' && tp.words[1].phonetic === 'どうじょう · doujou' && tp.words[0].group === 'Place and people' && tp.remaining === 60)
})()
// U — the screens: Topics lists both, View all words shows the list, Generate opens the generator with the topic's new words
;(async () => {
  const React = require('react'), TR = require('react-test-renderer')
  const textOf0 = x => x == null ? '' : typeof x === 'string' ? x : Array.isArray(x) ? x.map(textOf0).join(' ') : textOf0(x.children)
  const textOf = x => textOf0(x).replace(/\s+/g, ' ')
  const flush = async (k = 40) => { for (let i = 0; i < k; i++) await new Promise(r => setImmediate(r)) }
  const cx = load(process.env.TT_FILE || path.join(__dirname, 'tt.compiled.js'), { React }); cx.console.info = () => {}; cx.console.warn = () => {}
  try { if (cx.document && !cx.document.removeEventListener) cx.document.removeEventListener = () => {}; if (cx.document && !cx.document.addEventListener) cx.document.addEventListener = () => {} } catch (e) {}
  cx.localStorage.setItem('tt-gemini-key', JSON.stringify('AIzaSyTEST-harness-key-000000'))
  let r
  await TR.act(async () => { r = TR.create(React.createElement(cx.JapaneseTeacher, { lang: 'ja', onSetLang: () => {} })); await flush(60) })
  const entry = r.root.findAll(x => x.props && x.props['data-topics-entry'] === 'ja' && x.type === 'button')
  await TR.act(async () => { entry[0].props.onClick(); await flush(20) })
  let v = textOf(r.toJSON())
  T('U1', 'Topics shows Karate and Dojo Kun with View all and Generate buttons', /Karate/.test(v) && /Dojo Kun/.test(v) && /View all 60 words/.test(v) && /View all 42 words/.test(v) && /Generate Karate Track/.test(v) && /Generate Dojo Kun Track/.test(v), v.slice(0, 300))
  const viewAll = r.root.findAll(x => x.props && x.props['data-topic-view-all'] === 'dojo-kun')[0]
  const btnOf = el => { let p = el; while (p && !(p.props && p.props.onClick)) p = p.parent; return p }
  await TR.act(async () => { btnOf(viewAll).props.onClick(); await flush(20) })
  v = textOf(r.toJSON())
  T('U2', 'View all words lists the Dojo Kun by line with readings', /Line 1 · train mind and body/.test(v) && /心身/.test(v) && /しんしん · shinshin/.test(v) && /全うする/.test(v), v.slice(0, 300))
  const entry2 = () => r.root.findAll(x => x.props && x.props['data-topics-entry'] === 'ja' && x.type === 'button')
  const back = r.root.findAll(x => x.type === 'button' && /Back|←/.test(textOf(x.children)))[0]
  if (back) await TR.act(async () => { back.props.onClick(); await flush(20) })
  if (!r.root.findAll(x => x.props && x.props['data-topic-generate'] === 'karate').length && entry2()[0]) await TR.act(async () => { entry2()[0].props.onClick(); await flush(20) })
  const gen = r.root.findAll(x => x.props && x.props['data-topic-generate'] === 'karate')[0]
  if (gen) await TR.act(async () => { btnOf(gen).props.onClick(); await flush(60) })
  v = textOf(r.toJSON())
  const G = r.root.findAll(x => x.type === cx.JapaneseGenerator)[0]
  const gp = G ? G.props : {}
  T('U3', 'Generate opens the generator with the Karate selection: 5 new topic words first, a Daily-mode track', !!gen && gp.trackMode === 'daily' && gp.selection && gp.selection.topicId === 'karate' &&
    gp.targets.slice(0, 5).map(t => t.japanese).join() === '空手,道場,先生,先輩,仲間' && gp.selection.counts.new === 5, { gen: !!gen, sel: gp.selection && gp.selection.topicId, t: (gp.targets || []).map(t => t.japanese) })
  await TR.act(async () => { r.unmount() })
  console.log(out.join('\n')); console.log(`\n${n - fails}/${n} passed`); process.exit(fails ? 1 : 0)
})().catch(e => { console.log(out.join('\n')); console.log('CRASH', e && e.stack); process.exit(1) })
