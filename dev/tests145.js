// v807 — Talk practice (Thai): the app's code enforces the lesson rules (approved words, one short question, listened/spoken
// checklist, no ending while words remain, cost per lesson); Microsoft voices through the learner's server for every spoken line.
//   node tests145.js      (current build: tt.compiled.js, or TT_FILE)
'use strict'
const { load } = require('./harness')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const out = []; let fails = 0, n = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + String(id).padEnd(3) + ' ' + name + (!pass && detail !== undefined ? '\n      ' + JSON.stringify(detail).slice(0, 400) : '')) }
;(async () => {
  const c = load(FILE)
  const J = x => JSON.parse(JSON.stringify(x))
  const vocab = [
    { id: 1, thai: 'กิน', english: 'eat', status: 'known' }, { id: 2, thai: 'ข้าว', english: 'rice', status: 'learning', dueDate: '2000-01-01' },
    { id: 3, thai: 'ชอบ', english: 'like', status: 'learning' }, { id: 4, thai: 'คุณ', english: 'you', status: 'known' },
    { id: 5, thai: 'ร้าน', english: 'shop', status: 'learning' }, { id: 6, thai: 'มวย', english: 'boxing', status: 'new' },
    { id: 7, thai: 'อร่อย', english: 'delicious', status: 'learning' }, { id: 8, thai: 'ไป / ไปที่', english: 'go', status: 'known' }]
  const track = { date: '16 Dec 2026', keywords: [{ thai: 'ชอบ', english: 'like' }, { thai: 'ข้าว', english: 'rice' }, { thai: 'มวย', english: 'boxing' }],
    framingWords: [{ thai: 'อร่อย', english: 'delicious' }], pairs: [{ thai: 'คุณชอบข้าวไหมครับ' }, { thai: 'ชอบครับ' }, { thai: 'อร่อยครับ' }] }
  const W = J(c.talkLessonWords(track, vocab))
  T('A1', 'lesson words: a word still new is held back, overdue words come first', W.held.join() === 'มวย' && W.focus[0].thai === 'ข้าว' && W.focus.map(f => f.thai).sort().join() === ['ชอบ', 'ข้าว', 'อร่อย'].sort().join(), W)
  T('A2', 'approved words never include a new word; multi-form entries count every form', !W.approved.some(a => a.thai === 'มวย') && c.talkForms('ไป / ไปที่').join() === 'ไป,ไปที่')
  const lex = c.talkLexicon(W.approved)
  const cov = J(c.talkCoverLine('คุณชอบกินข้าวไหมครับ?', lex))
  T('B1', 'a line of approved words + particles is fully covered', cov.unknown.length === 0 && cov.words.join(' ') === 'คุณ ชอบ กิน ข้าว ไหม ครับ', cov)
  const bad = J(c.talkCoverLine('คุณชอบต้มยำไหม', lex))
  T('B2', 'an unapproved word is reported', bad.unknown.join() === 'ต้มยำ', bad)
  const ck = (thai, turn) => J(c.talkCheckLine({ thai }, lex, turn))
  T('C1', 'check: a short approved line with one question passes', ck('คุณชอบข้าวไหมครับ?', { mode: 'listen', words: ['ข้าว'] }).ok === true)
  T('C2', 'check: no question mark, two questions, or Latin letters fail', !ck('คุณชอบข้าวครับ', null).ok && !ck('คุณชอบข้าวไหม? กินไหม?', null).ok && !ck('คุณ like ข้าวไหม?', null).ok)
  T('C3', 'check: too long fails', /too long/.test(ck('คุณ ชอบ กิน ข้าว คุณ ชอบ กิน ข้าว คุณ ชอบ กิน ข้าว คุณ ชอบ กิน ข้าว ไหม?', null).problems.join()))
  T('C4', 'check: a listening line must contain its target word', /must contain: อร่อย/.test(ck('คุณชอบข้าวไหม?', { mode: 'listen', words: ['อร่อย'] }).problems.join()))
  T('C5', 'check: a speaking line must not say the answer word', /must NOT say/.test(ck('คุณชอบข้าวไหม?', { mode: 'speak', words: ['ข้าว'] }).problems.join()))
  T('C6', 'check: the held-back new word is refused', /not approved: มวย/.test(ck('คุณชอบมวยไหม?', null).problems.join()))
  const plan = J(c.talkNormalisePlan({ scenes: [{ title: 'Lunch', intro: 'Scene 1: lunch.', words: ['ข้าว', 'ชอบ', 'ต้มยำ'] }, { title: 'Again', words: ['ข้าว'] }] }, W.focus))
  const all = plan.flatMap(s => s.words)
  T('D1', 'plan: every lesson word in exactly one scene, invented words dropped, missing words added', all.length === 3 && new Set(all).size === 3 && !all.includes('ต้มยำ'), plan)
  T('D2', 'plan: no plan from the model → scenes of the lesson words', J(c.talkNormalisePlan(null, W.focus)).flatMap(s => s.words).length === 3)
  // a whole lesson: listening first, then speaking, never done while a word is outstanding
  const st = { scenes: plan, sceneIdx: 0, progress: {}, mistakes: [], log: [] }
  W.focus.forEach(f => { st.progress[f.thai] = { listened: false, spoken: false, tries: 0 } })
  c.__st = st
  const t1 = J(c.ev('talkNextTurn(__st)'))
  T('E1', 'first turn of a scene is a listening turn on its words', t1.mode === 'listen' && t1.words.length >= 1, t1)
  c.ev("var __t = talkNextTurn(__st); __t.line = 'คุณชอบ' + __t.words.join('') + 'ไหม?'; talkApplyVerdict(__st, __t, { understood: true, acceptable: true, used_correctly: [] }, 'ใช่ครับ')")
  T('E2', 'understood listening answer marks the line\'s words listened (not spoken)', c.ev('__t.words.every(w => __st.progress[w].listened && !__st.progress[w].spoken)'))
  c.ev("talkApplyVerdict(__st, null, { used_correctly: ['อร่อย', 'ข้าว'] }, 'อร่อยมาก')")
  T('F1', 'spoken only when the word is really in what the learner said (the model cannot invent it)', c.ev("__st.progress['อร่อย'].spoken === true && __st.progress['ข้าว'].spoken === false"))
  // finish every word: the lesson ends only after the last one
  let guard = 0, ended = false
  while (guard++ < 200) {
    const t = c.ev('__t = talkNextTurn(__st); __t && (__t.line = __t.words.join("") + "ไหม?"); __t')
    if (!t) { ended = true; break }
    c.ev("talkApplyVerdict(__st, __t, { understood: true, used_correctly: __t.words }, __t.words.join(' '))")
  }
  T('E3', 'the lesson ends (no turn) when every lesson word is said', ended && c.ev('Object.values(__st.progress).every(talkCovered)'))
  // v823 (owner: "still neverending"): words that keep failing are let go; the segment ends after 2 answers per word at most
  const st2 = { scenes: J(c.talkNormalisePlan(null, W.focus)), sceneIdx: 0, progress: {}, mistakes: [], log: [] }
  W.focus.forEach(f => { st2.progress[f.thai] = { listened: false, spoken: false, tries: 0 } })
  c.__st2 = st2
  let n4 = 0; while (n4 < 100 && c.ev('talkNextTurn(__st2)')) { n4++; c.ev("var __u = talkNextTurn(__st2); __u.line = ''; __u.free = true; talkApplyVerdict(__st2, __u, { understood: false }, '')") }
  T('E4', 'words that keep failing are let go: the segment ends after at most 2 answers per word, no Review loop', n4 === W.focus.length * 2 && !c.ev('__st2.scenes.some(s => s.review)'))
  // model calls: tagged T_talk_*, no thinking, the per-lesson limit
  c.mockGeminiGenerate = async () => '{"thai":"คุณชอบข้าวไหม?","english":"Do you like rice?","romanization":"khun chôop khâao mǎi"}'
  const ctx = { runId: 'talk-t', startedAt: '2000-01-01', trackId: 'x', apiKey: 'AIzaTEST', controller: c.aiNewController(), limitUsd: 0.5 }
  c.__ctx = ctx
  const r = await c.ev("talkAsk(__ctx, 'T_talk_turn', 'p', 300, 0.7)")
  T('G1', 'a turn is one request tagged T_talk_turn', /คุณชอบข้าว/.test(r) && c.__geminiMockCalls.slice(-1)[0].stage === 'T_talk_turn')
  T('G2', 'the talk stages answer without thinking (fast)', c.ev("ANTHROPIC_NO_THINKING_STAGES.test('T_talk_turn') && ANTHROPIC_NO_THINKING_STAGES.test('T_talk_plan')"))
  c.ev("AI_LEDGER.push({ stage: 'T_talk_turn', at: '2030-01-01', costUsd: 0.6 })")
  let limited = false; try { await c.ev("talkAsk(__ctx, 'T_talk_turn', 'p', 300, 0.7)") } catch (e) { limited = !!e.talkLimit }
  T('G3', 'the per-lesson cost limit stops further requests', limited)
  const prompt = c.ev("talkTurnPrompt({ focus: [{thai:'ข้าว',english:'rice'}], male: true, reg: { polite: true, samples: ['ชอบครับ'] }, approvedText: 'กิน ข้าว' }, { scenes: [{ intro: 'Scene 1: lunch.' }], log: [], sceneChanged: true }, { mode: 'listen', words: ['ข้าว'], scene: 0 }, { answer: 'ชอบ', line: 'ชอบไหม?' }, '')")
  T('G4', 'one turn prompt both judges the answer and writes the next line', /FIRST judge what they said/.test(prompt) && /THEN write your next turn/.test(prompt) && /"used_correctly"/.test(prompt) && /LESSON WORD FOR THIS TURN: ข้าว/.test(prompt))
  // problems: the learner's 🐞 notes + what the code saw, summarised in the report
  c.ev("__st.events = []; talkEvent(__st, 'learner_report', 'too fast'); talkEvent(__st, 'rejected', 'not approved: มวย')")
  const ip = c.ev('talkIssuesPrompt(__st.events)')
  T('K1', 'the problem summary prompt carries the learner\'s report and the app\'s technical log', /learner_report: too fast/.test(ip) && /rejected: not approved: มวย/.test(ip) && /TECHNICAL/.test(ip))
  const rep = c.ev("talkReportText({ date: 'd' }, Object.assign(__st, { issuesSummary: 'Voice too fast: lower the rate.' }), [{thai:'ข้าว',english:'rice'}], [], { usd: 0.01, n: 3, byStage: {} })")
  T('K2', 'the report has a PROBLEMS (technical) section with the summary and the raw log', /PROBLEMS \(technical\):\nVoice too fast/.test(rep) && /learner_report: too fast/.test(rep))
  T('H1', 'progress syncs with the online copy, merged per track', c.ev("cloudIsDataKey('tt-talk-progress') && cloudSpec('tt-talk-progress').kind === 'map'"))
  // Microsoft voices
  T('I1', 'speaking rate → the voice service\'s percent', c.msTtsRate(0.8) === '-20%' && c.msTtsRate(1) === '+0%' && c.msTtsRate(1.25) === '+25%' && c.msTtsRate(0.05) === '-90%')
  T('I2', 'no server address → the Microsoft voice is not used', c.msTtsReady() === false)
  const v = load(FILE, { cloud: true })
  v.localStorage.setItem('tt-cloud-url', 'https://desk.example.ts.net')
  v.aiSetAnthropicAccess('code-1')
  const calls = []
  v.fetch = async (u, o) => { calls.push({ u, body: o && o.body, h: o && o.headers }); if (/\/api\/tts$/.test(u)) return { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }; return { ok: true, json: async () => ({ audioContent: 'GOOGLE' }) } }
  const d = await v.ttsSynthesize('', 'สวัสดี', 'th', true, 0.8)
  const b = JSON.parse(calls[0].body)
  T('I3', 'every spoken line asks the learner\'s server first, with the language\'s Microsoft voice, the rate and the access code',
    calls[0].u === 'https://desk.example.ts.net/api/tts' && b.voice === 'th-TH-NiwatNeural' && b.rate === '-20%' && calls[0].h['x-lt-access'] === 'code-1' && d.audioContent === v.btoa('\x01\x02\x03'), { calls, d })
  const all4 = []
  for (const [l, m] of [['ja', false], ['zh', true], ['yue', false]]) { calls.length = 0; await v.ttsSynthesize('', 'x', l, m, 1); all4.push(JSON.parse(calls[0].body).voice) }
  T('I4', 'Japanese, Mandarin and Cantonese get their Microsoft voices', all4.join() === 'ja-JP-NanamiNeural,zh-CN-YunxiNeural,zh-HK-HiuGaaiNeural', all4)
  v.fetch = async (u) => { calls.push({ u }); if (/\/api\/tts$/.test(u)) return { ok: false, status: 502 }; return { ok: true, json: async () => ({ audioContent: 'GOOGLE' }) } }
  calls.length = 0
  const f = await v.ttsSynthesize('KEY', 'สวัสดี', 'th', true, 1)
  await v.ttsSynthesize('KEY', 'สวัสดี', 'th', true, 1)   // v812: the pause starts after the second failure in a row
  calls.length = 2
  T('I5', 'server voice fails → the cloud voice (with a key), and the server is not asked again for a minute', f.audioContent === 'GOOGLE' && calls.length === 2)
  calls.length = 0; const f2 = await v.ttsSynthesize('KEY', 'ครับ', 'th', true, 1)
  T('I6', 'during the pause the cloud voice answers at once', f2.audioContent === 'GOOGLE' && calls.length === 1 && !/api\/tts/.test(calls[0].u))
  const nk = await v.ttsSynthesize('', 'ครับ', 'th', true, 1)
  T('I7', 'no server voice and no key → no audio (the browser voice speaks)', nk === null)
  v.localStorage.setItem('tt-ms-voices', 'off')
  T('I8', 'per-device off switch', v.msTtsReady() === false)
  console.log(out.join('\n')); console.log(`\n${n - fails}/${n} passed`); process.exit(fails ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
