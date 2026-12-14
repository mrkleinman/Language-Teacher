// v802 — a casual Japanese yes/no question with no question word ends in の？ (来るの？): the rule is in the target-group and single-sentence writers' prompts, の？ is free in the grammar gate (never counted, never "not taught yet") in casual / natural speech, and polite speech keeps か. 'tt-ja-noq' = 'off' puts v801 back.
//   node tests141.js      (current build: tt.compiled.js, or TT_FILE)
'use strict'
const { load } = require('./harness'), vm = require('vm')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const out = []; let fails = 0, n = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + String(id).padEnd(3) + ' ' + name + (!pass && detail !== undefined ? '\n      ' + JSON.stringify(detail) : '')) }
const run = (c, code) => JSON.parse(vm.runInContext('JSON.stringify((()=>{' + code + '})())', c))
const GATE = "const mk=r=>({gate:true,stage:false,coreIds:jaGrammarCoreIds(r),introducedIds:[],plannedIds:[]});"
;(async () => {
  const on = load(FILE, { noQuestion: true }), off = load(FILE)
  T('A1', 'the harness has the rule off by default and on when a test asks', run(off, 'return jaNoQuestionOn()') === false && run(on, 'return jaNoQuestionOn()') === true)
  const chk = (c, r, t) => run(c, GATE + "return jaGrammarCheckSentence(" + JSON.stringify(t) + ",mk(" + JSON.stringify(r) + ")).ok")
  T('B1', 'on: の？ is allowed with nothing taught, in natural and casual speech', chk(on, 'natural', '明日来るの？') === true && chk(on, 'casual', '好きなの？') === true)
  T('B2', 'on: polite speech does not get の？ for free (か stays)', chk(on, 'polite', '明日来るの？') === false && chk(on, 'polite', '明日来ますか？') === true)
  T('B3', 'on: a bare rising question and other free grammar are still fine', chk(on, 'natural', '明日来る？') === true)
  T('B4', 'off: the v801 behaviour — の？ is a point that is not taught yet', chk(off, 'natural', '明日来るの？') === false)
  const block = (c, r) => run(c, "return jaGrammarGatePromptBlock({gate:true,coreIds:jaGrammarCoreIds(" + JSON.stringify(r) + ")})")
  T('C1', 'the gate prompt lists の？ as free in natural speech only when on', /の？ at the end/.test(block(on, 'natural')) && !/の？ at the end/.test(block(off, 'natural')) && !/の？ at the end/.test(block(on, 'polite')))
  // the writers' prompts
  const sys = (c, r) => run(c, "const inv={allContent:[],conversationBasics:[],grammarScaffold:[]};const tg={id:1,japanese:'来る',english:'come',reading:'くる'};const p=buildJapaneseGroupPrompt(tg,[{recallIndex:1}],inv,[],'" + r + "',{initial:true,acceptedForTarget:[],usedInTrack:[],rejected:[],objectives:'',grammarProgress:{}});return p.messages?p.messages[0].content:(p.system||'')")
  const s1 = sys(on, 'natural')
  T('D1', 'target-group writer: the question rule and the pronoun line are in the system prompt when on, not when off', /ends in の？ rather than a bare rising verb/.test(s1) && /PRONOUNS/.test(s1) && !/ends in の？/.test(sys(off, 'natural')), s1.slice(0, 80))
  T('D2', 'single-sentence writer carries the rule when on and the v801 text when off', run(on, "return JA_RECALL_POLICY.includes('QUESTIONS:')") === true && run(off, "return jaNoQuestionRule()") === '')
  console.log(out.join('\n')); console.log(`\n${n - fails}/${n} passed`); process.exit(fails ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
