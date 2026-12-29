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
T('B1', 'a finished-sounding answer is sent sooner than an open one', c.talkPauseMs('ผมซ้อมทุกวันครับ') < c.talkPauseMs('ผมซ้อม') && c.talkPauseMs('ใช่ค่ะ') === 1000 && c.talkPauseMs('ผมซ้อม') === 2000)
T('C1', 'hands-free listens continuously in Thai, restarts when the phone ends recognition, and repeats slower after silence',
  /r\.continuous = true/.test(src) && /function hfRestart\(/.test(src) && /quietRepeatMs/.test(src) && /hfRepeat\(\)/.test(src))
T('C2', 'the screen is kept awake (wake lock) and released when the lesson ends', /navigator\.wakeLock\.request\('screen'\)/.test(src) && /function finish\(done\) \{\n\s+stopRef\.current = true; hfClear\(\); try \{ recRef\.current && recRef\.current\.abort\(\) \} catch \(e\) \{\}; hfUnlock\(\)/.test(src))
T('C3', 'notes, corrections and help are spoken (English voice; the Thai correction in the Thai voice)', /function talkSayEnglish\(/.test(src) && /'en-US'/.test(src) && /await talkSpeak\(m\[1\]/.test(src))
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
  /REACT to what they said/.test(src) && /if they asked you something, ANSWER it/.test(src) && /NOT an interview or a quiz/.test(src) && /A question is welcome but NOT needed every time/.test(src))
T('D5', 'English typed or spoken goes to the teacher, is answered aloud in English, and is never judged as a Thai answer',
  /if \(talkIsEnglish\(a\)\) \{/.test(src) && /return askHelp\(true, a, talkAsksMeaning\(a\)\)/.test(src) && /s\.log\.push\(\{ who: 'teacher', text: h \}\)/.test(src))
T('D6', 'v823: every answer uses up a try, also after a line without the word (else a segment never ends)', !/turn && !turn\.free/.test(src) && /turn\.counted = true/.test(src))

// v809 (plan approved 16 Dec): a partner character, two-way turns, listening proof, English answers, things to learn, server model
const pm = c.talkPickPersona(true, 1), pf = c.talkPickPersona(false, 2)
T('E1', 'the partner is a named person whose gender matches the voice, with a personality and backstory', pm.male === true && /[\u0E00-\u0E7F]/.test(pm.name) && pm.about.length > 40 && pf.male === false && pf.name !== pm.name)
T('E2', 'the partner\'s name is allowed in the word check (and fillers like อ๋อ / ฮ่าๆ / เหรอ are particles)',
  c.talkCheckLine({ thai: 'อ๋อ ฮ่าๆ ' + pm.name + ' ชอบข้าว คุณกินไหมครับ?' }, c.talkLexicon([{ thai: 'ชอบ' }, { thai: 'ข้าว' }, { thai: 'คุณ' }, { thai: 'กิน' }, { thai: pm.name }]), null).ok)
T('E3', 'English: a question or request goes to the partner in English; an English ANSWER is judged as understanding',
  c.talkEnglishIsRequest('what does that mean') && c.talkEnglishIsRequest('I don\'t understand') && c.talkEnglishIsRequest('is it rice?') && !c.talkEnglishIsRequest('yes, I like rice') && !c.talkEnglishIsRequest('at the gym'))
const st = { progress: { 'ข้าว': { listened: false, spoken: false, tries: 0 }, 'ชอบ': { listened: false, spoken: false, tries: 0 } }, mistakes: [], facts: [] }
c.talkApplyVerdict(st, { mode: 'speak', words: ['ชอบ'], line: 'ผมชอบข้าวมาก คุณล่ะ?' }, { understood: true, used_correctly: [], learner_fact: 'goes to the gym every day' }, 'yes, me too')
T('E4', 'listening proof: understanding a line counts every lesson word in it as heard, in any turn; an English answer never counts as said',
  st.progress['ข้าว'].listened && st.progress['ชอบ'].listened && !st.progress['ข้าว'].spoken && !st.progress['ชอบ'].spoken)
T('E5', 'the partner remembers what the learner told it', st.facts[0] === 'goes to the gym every day' && /WHAT THE LEARNER HAS TOLD YOU/.test(src))
T('E6', 'the turn prompt: the persona, react → tell or ask, the learner may lead, and a tell turn asks something only answerable if understood',
  /Stay this person all lesson/.test(src) && /they may lead the conversation/.test(src) && /natural Thai answer REPEATS the word/.test(src) && /Vary how your turns start/.test(src))
T('E7', 'English questions go in the report as things to learn', /'YOU ASKED \(things to learn\):'/.test(src) && /s\.asked\.push\(\{ q, a:/.test(src))
T('E8', 'talk practice always uses the owner\'s server model, never Gemini', /AI_RUN_GEN_MODEL\.set\(ctx\.runId, aiServerModelId\(\)\)/.test(src) && c.aiServerModelId() !== c.GEMINI_DEFAULT_MODEL && !!c.aiServerModelId())
T('E9', 'the help answer comes from the partner as a friend, not a help page', /Answer like that friend: warm, natural/.test(src))

// v810 (owner, 16 Dec): speed slider, one clip per line, English and Thai voices in one explanation, faster turns
const parts = c.talkSplitScripts('It means "rice": ข้าว, as in กินข้าว ไหม. Say it slowly.')
T('F1', 'an explanation is split by script, in order: English parts for the English voice, Thai script for the Thai voice',
  parts.map(x => x.th ? 'T' : 'E').join('') === 'ETETE' && parts[1].text === 'ข้าว' && parts[3].text === 'กินข้าว ไหม')
T('F2', 'English parts use an English Microsoft voice that matches the partner; Thai parts the Thai voice at the learner\'s speed',
  /TALK_EN_VOICES = \{ male: 'en-US-AndrewNeural', female: 'en-US-AvaNeural' \}/.test(src) && /p\.th \? msTtsSynthesize\(p\.text, TALK_L\.tts, male, rate\)/.test(src) && c.ev('TALK_L.tts') === 'th')
T('F3', 'a Thai line plays phrase by phrase (split only at its own spaces, never between words), all fetched at once, with a short even gap', /phrases\.map\(p => msTtsSynthesize\(p, TALK_L\.tts, male, rate\)\)/.test(src) && /phraseGapMs: 180/.test(src))
c.ev('TALK_VOICE_NOW.rate = 1.1')
T('F4', 'the speed slider: 0.5x to 1.3x, remembered; "again" is a little slower', c.talkRateNow() === 1.1 && Math.abs(c.talkRepeatRate() - 0.88) < 1e-9 && /const TALK_RATE_KEY = 'tt-talk-rate'/.test(src) && /type="range" min="0.5" max="1.3"/.test(src))
c.ev('TALK_VOICE_NOW.rate = 9')
T('F5', 'an out-of-range speed is clamped', c.talkRateNow() === 1.3)
const sp = c.talkSplitScripts('It means rice: ข้าว [khâao], as in กินข้าว (gin khâao). OK?')
T('F6', 'romanization is shown but never read aloud: [..] or (..) after Thai is skipped by the voices', sp.map(x => x.text).join('|') === 'It means rice:|ข้าว|, as in|กินข้าว|. OK?' && /put its romanization in square brackets right after it/.test(src))
T('F7', 'the fixed part of the turn prompt is cached (faster, cheaper): it ends at the cache mark before the scene and history', /return fixed \+ PROMPT_CACHE_MARK \+/.test(src))

// v811 (owner, 17 Dec): start at scene 1 at once, Thai "I don't understand / again" is a request, intro not read aloud, speed in the report
T('G1', 'a Thai request anywhere in a short utterance: help or repeat, never judged as an answer',
  c.talkThaiRequest('พูดอีกครั้งผมไม่เข้าใจคุณพูดอะไรครับ') === 'help' && c.talkThaiRequest('พูดอีกครั้งได้ไหมครับ') === 'repeat' && c.talkThaiRequest('ช้าๆหน่อยครับ') === 'repeat' && c.talkThaiRequest('ผมซ้อมมวยทุกวันครับ') === null && /const thReq = talkIsEnglish\(a\) \? null : talkThaiRequest\(a\)/.test(src))
const lp = c.talkLocalPlan({ topicTitle: 'At the gym' }, [1,2,3,4,5,6,7].map(i => ({ thai: 'w' + i })))
T('G2', 'no planning request: scenes come from the track topic at once, every word in one scene', lp.scenes.length === 2 && lp.scenes[0].words.length === 6 && /At the gym/.test(lp.scenes[0].intro) && !/await talkAsk\(ctx, 'T_talk_plan'/.test(src))
T('G3', 'the partner intro and scene notes are not read aloud (only corrections are)', /scene notes stay on screen, never read aloud/.test(src))
T('G4', 'the report shows how long replies and the voice took', /'SPEED: '/.test(src) && /the voice took ' \+ vs\.toFixed\(1\)/.test(src))

// v811 free chat (owner, 17 Dec: "yes build")
const flex = c.talkLexicon([{ thai: 'ผม' }, { thai: 'ชอบ' }, { thai: 'ข้าว' }, { thai: 'กิน' }])
T('H1', 'free chat: a line without a question, without the lesson word or a little long still passes; only unlearnt words fail',
  c.talkCheckFree({ thai: 'ฮ่าๆ ผมชอบกินข้าวมากครับ' }, flex).ok && c.talkCheckFree({ thai: 'ผมชอบกินข้าว ผมชอบกินข้าว ผมชอบกินข้าว ผมชอบกินข้าว' }, flex).ok &&
  /not on the learner's list, use others: ต้มยำ/.test(c.talkCheckFree({ thai: 'ผมชอบต้มยำ' }, flex).problems.join()))
const fbm = c.talkFallbackLine({ pairs: [{ thai: 'พี่ซ้อมกับใครคะ' }] }, c.talkLexicon([]), [], true), fbf = c.talkFallbackLine({}, c.talkLexicon([]), [], false)
T('H2', 'after a failed rewrite: a short reaction in Ton\'s own gender, never a lesson sentence, not the same twice in a row',
  fbm.fallback && /ครับ/.test(fbm.thai) && !/ค่ะ|คะ|หนู/.test(fbm.thai) && /คะ/.test(fbf.thai) && !/ครับ/.test(fbf.thai) &&
  c.talkFallbackLine({}, c.talkLexicon([]), [{ who: 'app', text: fbm.thai }], true).thai !== fbm.thai)
T('H3', 'the lesson word is optional, with a nudge after a few turns without one', /turn\.nudge = \(s\.sinceWord \|\| 0\) >= TALK\.nudgeAfter/.test(src) && /Do this NOW, in this turn/.test(src) && /talkPickCandidate\(out, ctx\.lex, turn\.words, s\.log, talkOverused/.test(src))

// v812 (17 Dec report): Send button, English "report", a missing clip is never skipped
T('I1', 'the Send button no longer passes the tap event as the answer', /onClick=\{\(\) => send\(\)\}>Send<\/button>/.test(src) && !/onClick=\{send\}/.test(src))
T('I2', '"can I have the report" / "the report" stop the lesson', cmd('can i have the report') === 'stop' && cmd('the report please') === 'stop' && cmd('what is the report') === null)
T('I3', 'a missing voice clip is retried and then spoken by the phone, never skipped', /one retry/.test(src) && /never skip part of a sentence silently/.test(src))
// v812 (17 Dec: 0 of 18 words covered): six words per chat, a question whose answer is the word, a mic tone slip still counts, everyday words allowed
const sw = { progress: { 'ซ้อม': { listened: true, spoken: false, tries: 0 } }, mistakes: [], facts: [] }
c.talkApplyVerdict(sw, { mode: 'speak', words: ['ซ้อม'], line: 'วันนี้ซ้อมไหมครับ' }, { understood: true, acceptable: true, used_correctly: [] }, 'ซ่อมครับ')
T('J1', 'a tone-mark slip from the microphone (ซ่อม for ซ้อม) still counts as said when that word was asked for', sw.progress['ซ้อม'].spoken)
const ev = c.talkLexicon([{ thai: 'ชอบ' }])
T('J2', 'the partner still uses only learnt words (the learner may say anything)', !c.talkCheckFree({ thai: 'ผมชอบแมวครับ' }, ev).ok)
T('J3', 'six words per chat; the rest carry over', /sessionWords: 6/.test(src) && /\.slice\(0, TALK\.sessionWords\)/.test(src) && /LESSON WORD FOR THIS TURN/.test(src) && /nudgeAfter: 1/.test(src))
console.log('\n' + (fail ? fail + ' FAILED' : 'all passed') + ' (' + (pass + fail) + ' checks)')
const cl = c.talkLexicon([{ thai: 'ชอบ' }, { thai: 'ซ้อม' }, { thai: 'ไหม' }])
const pk = c.talkPickCandidate({ thai: 'ผมชอบแมว', more: [{ thai: 'ชอบไหมครับ' }, { thai: 'ซ้อมไหมครับ' }, { thai: 'ครับ' }] }, cl, ['ซ้อม'])
T('J4', 'four candidate lines per request: the first that passes the word check, one with the lesson word preferred', pk.line && pk.line.thai === 'ซ้อมไหมครับ' && !c.talkPickCandidate({ thai: 'ผมชอบแมว' }, cl, []).line)
const s5 = { progress: { 'ข่าว': { listened: true, spoken: false, tries: 0 }, 'ลง': { listened: false, spoken: false, tries: 0 } }, mistakes: [], facts: [] }
c.talkApplyVerdict(s5, { mode: 'speak', words: ['ข่าว'], line: 'วันนี้มีข่าวอะไรไหมครับ' }, { understood: true, acceptable: true, used_correctly: [] }, 'วันนี้ผมไม่มีข่าวอะไรครับ')
T('J5', 'a lesson word that is really in the learner\'s text counts as said even when the judge forgot to list it', s5.progress['ข่าว'].spoken && !s5.progress['ลง'].spoken && /log: \(st\.log \|\| \[\]\)\.slice\(-40\)/.test(src))
T('J6', 'a laugh/filler opener is dropped when a recent line already had one', c.talkTrimFiller('ฮ่าๆ ซ้อมไหมครับ', [{ who: 'app', text: 'โอ้ เก่งจัง' }]) === 'ซ้อมไหมครับ' && c.talkTrimFiller('ฮ่าๆ ซ้อมไหมครับ', [{ who: 'app', text: 'ซ้อมไหมครับ' }]) === 'ฮ่าๆ ซ้อมไหมครับ')
T('K1', 'a "correction" that only swaps in a lesson word the learner did not say is treated as a mic slip', c.talkMicSuspect({ 'ลง': {} }, 'ผมไปหนอง', 'ผมไปลง') && !c.talkMicSuspect({ 'ลง': {} }, 'ผมไปลง', 'ผมไปลงครับ'))
const rp = c.talkPickCandidate({ thai: 'ซ้อมกับกระสอบทรายที่บ้านไหมครับ', more: [{ thai: 'ร้านไหนครับ' }] }, c.talkLexicon([{ thai: 'ซ้อม' }, { thai: 'กับ' }, { thai: 'กระสอบทราย' }, { thai: 'ที่บ้าน' }, { thai: 'ร้าน' }, { thai: 'ไหน' }]), [], [{ who: 'app', text: 'ซ้อมกับกระสอบทรายที่บ้านไหมครับ' }])
T('K2', 'a question that closely repeats one of the last turns is not chosen when another passes', rp.line && rp.line.thai === 'ร้านไหนครับ')
T('K3', 'segments follow one another (v832: by themselves), newest words first', /function endSegment\(s\)/.test(src) && !/Next segment \(/.test(src) && /b\.intro\)\.localeCompare\(String\(a\.intro\)\)|String\(b\.intro\)\.localeCompare/.test(src) && /THEY ASKED YOU SOMETHING/.test(src))
const sq = { scenes: [{ words: ['ก', 'ข'], intro: '' }], sceneIdx: 0, progress: { 'ก': { listened: true, spoken: false, tries: 0 }, 'ข': { listened: false, spoken: false, tries: 0 } } }
const nt = c.talkNextTurn(sq)
T('L1', 'a heard word gets its speaking turn right away, before the next word is introduced', nt.mode === 'speak' && nt.words[0] === 'ก' && /Try to answer using/.test(src) && /safe-area-inset-bottom/.test(src))
T('M1', '🔁 switches the microphone off while the voice repeats; ⏸ Pause saves the chat and leaves', /async function repeatBtn\(\)/.test(src) && /onClick=\{repeatBtn\}/.test(src) && /async function pauseChat\(\)/.test(src) && /onClick=\{pauseChat\}/.test(src) && /log: \(st\.log \|\| \[\]\)\.slice\(-40\)/.test(src))
T('M2', 'the chat is saved when the page is hidden', /addEventListener\('visibilitychange'/.test(src) && c.talkMicSuspect({ 'มีด': {} }, 'ผมกินมีด', 'ผมกินส้มตำ', 'ไปกินมีดไหม'))
T('N1', 'sound-alike: ไม่ชื่น and ไม่ถึง count as ไม่เชิง; an unrelated answer does not', c.talkSaidSound('ไม่ชื่นทุกวันครับ', 'ไม่เชิง') && c.talkSaidSound('ไม่ถึงทุกวันครับ', 'ไม่เชิง') && !c.talkSaidSound('มีรถติดมากครับ', 'ไม่เชิง'))
const sn = { progress: { 'ไม่เชิง': { listened: true, spoken: false, tries: 0 } }, mistakes: [], facts: [] }
c.talkApplyVerdict(sn, { mode: 'speak', words: ['ไม่เชิง'], line: 'รถติดไหมครับ' }, { understood: true, acceptable: true, used_correctly: [] }, 'ไม่ถึงทุกวันครับ')
T('N2', 'the asked-for word is credited on a sound-alike in a speak turn', sn.progress['ไม่เชิง'].spoken)
T('N3', 'a spoken line is one clip with commas instead of spaces', /\[clean\.replace\(\/\\s\+\/g, ', '\)\]/.test(src))
T('O1', 'the judge gives a literal English gloss + meant + garbled flag; the gloss shows under the learner line and in the report; a garbled line gets a short ask-again', /heard_en/.test(src) && /ly\.gloss = 'heard: '/.test(src) && /e\.who === 'you' && \(e\.gloss/.test(src) && /\(e\.gloss \? '  \['/.test(src) && /ไม่ได้ยินครับ/.test(c.talkAgainLine(true).thai) && /ค่ะ|คะ/.test(c.talkAgainLine(false).thai) && /if \(garbledNow\) got = talkAgainLine/.test(src))
T('P1', 'v822: the desktop listener sends 16 kHz mono WAV to /api/stt with the access header, and the phone listener stays the default', (() => { const w = c.talkWavBytes([new Float32Array(24000).fill(0.5), new Float32Array(24000).fill(-0.5)], 48000), v = new DataView(w), tag = o => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3)); return w.byteLength === 44 + 16000 * 2 && tag(0) === 'RIFF' && tag(8) === 'WAVE' && v.getUint32(24, true) === 16000 && v.getUint16(22, true) === 1 && v.getInt16(44, true) > 16000 && v.getInt16(44 + 2 * 9000, true) < -16000 })() && /fetch\(base \+ '\/api\/stt', \{ method: 'POST', headers: \{ 'Content-Type': 'audio\/wav', 'x-lt-access': code \}/.test(src) && c.talkListenerChoice() === 'phone')
T('P2', 'v822: both mic paths use the chosen listener; an unreachable desktop falls back to the phone for 60 s with a note', /function newRec\(\)/.test(src) && /talkDeskUsable\(\)/.test(src) && !/new SR\(\)/.test(src.replace("return new SR()", '')) && /Date\.now\(\) - TALK_DESK\.failedAt > 60000/.test(src) && /The desktop listener did not answer/.test(src))
T('P3', 'v822: each line says which listener produced it, on screen and in the report; a switch button sits by hands-free', /via: viaRef\.current === 'typed'/.test(src) && /desktop listener' : 'phone listener'/.test(src) && /pickListener\(listener === 'desk' \? 'phone' : 'desk'\)/.test(src))
T('Q1', 'v823: a denied Chrome permission is named; otherwise the message says the chat is safe and carries the real reason', (() => { const raw = 'CLAUDE HAIKU UNREACHABLE: no answer (https://x) after 3 tries — check (Failed to fetch) — your model choice was NOT changed'; return /Chrome is blocking/.test(c.talkUnreachableText('denied', raw)) && /Try again/.test(c.talkUnreachableText('', raw)) && /\[Failed to fetch\]/.test(c.talkUnreachableText('', raw)) && /tap Allow/.test(c.talkUnreachableText('prompt', raw)) })())
T('Q2', 'v823: a stalled live-chat request is dropped after 20 s; track writing keeps its own timeouts', c.anthropicTimeoutFor('T_talk_turn') === 20000 && c.anthropicTimeoutFor('T_talk_issues') === 180000 && c.anthropicTimeoutFor('A_x') === 90000)
T('Q3', 'v823: Try again resends the lost turn', /nextTurn\(retryTurn\.answer\)/.test(src))
T('R1', 'v823: said words count at once and are not asked again; untried words come before let-go ones; a covered track starts over', (() => {
  const st = { progress: { 'ซ่อม': { tries: 0 }, 'ลง': { tries: 0 } } }, turn = { words: ['ลง'], free: true }
  c.talkCountAnswer(st, turn, 'ผมซ่อมรถครับ'); c.talkCountAnswer(st, turn, 'ผมซ่อมรถครับ')
  const f = ['a', 'b', 'c'].map(thai => ({ thai })), n = c.talkSegmentWords(f, { a: { tries: 2 }, b: { spoken: true } }), z = c.talkSegmentWords(f, { a: { spoken: true }, b: { spoken: true }, c: { spoken: true } })
  return st.progress['ซ่อม'].spoken && !st.progress['ลง'].spoken && st.progress['ลง'].tries === 1 && n.left === 2 && n.words.map(x => x.thai).join('') === 'ca' && z.left === 0 && z.words.length === 3 })())
const rl = ['ซ้อมไหมครับ', 'ดีจังครับ', 'ซ้อมกี่รอบครับ'].map(text => ({ who: 'app', text }))
T('R2', 'v823: a topic word used twice lately is avoided when another line is there, unless it is the lesson word', (() => { const o = c.talkOverused(rl, ['ซ้อม', 'ชอบ', 'ครับ'], []), k = c.talkPickCandidate({ thai: 'ซ้อมไหม', more: [{ thai: 'ชอบไหม' }] }, cl, [], [], o); return o.join() === 'ซ้อม' && k.line.thai === 'ชอบไหม' && !c.talkOverused(rl, ['ซ้อม'], ['ซ้อม']).length })())
T('R3', 'v823: never corrected away from a lesson word', c.talkMicSuspect({ 'ซ่อม': {} }, 'ผมซ่อมที่ไหนครับ', 'ซ้อมครับ', ''))
T('S1', 'v824: "next" / "skip" / ต่อไป move on; a real answer does not', cmd('next') === 'next' && cmd('Next segment please') === 'next' && cmd('skip') === 'next' && cmd('ต่อไปครับ') === 'next' && cmd('วันต่อไปผมซ้อมครับ') === null && cmd('what is next to the bank') === null)
T('S2', 'v824: hands-free rolls on to words this chat has not had, so it still ends', (() => { const f = 'abcdefghi'.split('').map(thai => ({ thai })), n = c.talkRollWords(f, { session: ['a', 'b'], progress: { a: {}, b: {} }, prior: { c: { spoken: true }, d: { tries: 2 } } }).map(x => x.thai).join(''); return n === 'efghid' && !c.talkRollWords(f, { session: f.map(x => x.thai), again: f.map(x => x.thai), progress: {}, prior: {} }).length })())
T('S3', 'v824: the result of the segment is said aloud', c.talkSegmentSummary({ segNo: 2, segWords: ['a', 'b'], progress: { a: { spoken: true }, b: {} } }) === 'Segment 2 finished. You said 1 of 2 words.')
// v832 (Leon 29 Dec): one chat for the whole track; missed words come back once at its end; his own line (ผมจองไว้ครับ) counts as he says it and as the phone writes it
{ const f = 'abc'.split('').map(thai => ({ thai })), st = { session: ['a', 'b', 'c'], progress: { a: { spoken: true }, b: { tries: 2 }, c: { tries: 2 } }, prior: {} }
  T('X1', 'the missed words come back once in the same chat, then it ends', c.talkRollWords(f, st).map(x => x.thai).join('') === 'bc' && !c.talkRollWords(f, Object.assign({ again: ['b', 'c'] }, st)).length)
  const W = 'ผมจองไว้ครับ', said = (a, mode = 'speak') => { const s = { progress: { [W]: { listened: true, spoken: false, tries: 0 } }, mistakes: [], facts: [] }; c.talkApplyVerdict(s, { mode, words: [W], line: 'จองไว้ไหมครับ' }, { understood: true, acceptable: true, used_correctly: [] }, a); return s.progress[W].spoken }
  const heard = ['ใช่ครับผมจ้องไว้แล้วครับ', 'ใช่ครับผมจะจงไหวพักห้องครับ', 'ใช่ครับขุนจงวายห้องพัก 1 ห้องครับ', 'ผมจองไวคล่องแล้ว', 'ผมจองไว้แล้วครับ'].map(a => said(a))
  T('X2', "Leon's own answers with จองไว้ count, as the phone wrote them", heard.every(Boolean)); if (!heard.every(Boolean)) console.log(heard)
  T('X3', 'other answers do not', !['ใช่ครับ', 'ผมไม่เข้าใจครับ', 'วันนี้ผมอยากสอนมวยไทยครับ', 'ผมชอบข้าวเหนียวครับ', 'ผมจะไปกลับครับ', 'ผมจอดรถที่ซอย 18 ครับ', 'ของผมหนักด้วยครับ'].some(a => said(a)))
  T('X4', 'a line that is his to say is never used up by the partner: it starts on his turn; other words still start with listening', c.talkFreshWord(W).listened && !c.talkFreshWord('เดินทาง').listened && c.talkFreshWord('เดินทาง', true).listened && /YOU are the receptionist or waiter and ask "จองไว้ไหมครับ"/.test(src))
  T('X5', 'the partner may ask จองไว้ไหมครับ', c.talkCheckFree({ thai: 'จองไว้ไหมครับ' }, c.talkLexicon([{ thai: W }])).ok) }
// v826 (owner 23 Dec): "I don't understand" is answered in three short parts
{ const lx = c.talkLexicon([{ thai: 'กิน' }, { thai: 'ยา' }, { thai: 'แล้ว' }, { thai: 'หรือยัง' }]), L = 'ยาดีไหมครับ ทานแล้วหรือยัง', E = 'Is the medicine good? Have you taken it?'
  const j = (o) => JSON.stringify(Object.assign({ meaning: 'm', simpler: 'กินยาแล้วหรือยังครับ', simpler_roman: 'gin yaa', answer: 'กินแล้วครับ', answer_roman: 'gin laeo khrap', answer_en: 'I have taken it' }, o))
  const r = c.talkStuckReply(j({}), L, E, lx)
  T('U1', 'help = meaning, an answer to copy, a simpler way to say it; short', r.text.split('\n').length === 3 && /^It means: Is the medicine good/.test(r.text) && /You can say: กินแล้วครับ \[gin laeo khrap\]/.test(r.text) && /Simpler: กินยาแล้วหรือยังครับ/.test(r.text) && r.simpler && c.talkStripRoman(r.text).split(/\s+/).length < 30, r)
  T('U2', 'a simpler line with an unlearnt word, or the same line again, is left out', !c.talkStuckReply(j({ simpler: 'รับประทานยา' }), L, E, lx).simpler && !c.talkStuckReply(j({ simpler: L }), L, E, lx).simpler)
  T('U3', 'when the AI fails, the meaning still comes', c.talkStuckReply('', L, E, lx).text === 'It means: ' + E)
  T('U5', '"what does that mean" gets the short help too; a question about one thing is answered as asked', ['What does that mean?', "I don't understand", 'explain that please', 'give me another example'].every(c.talkAsksMeaning) && !c.talkAsksMeaning('how do I say tired') && !c.talkAsksMeaning('what does khao mean'))
  T('U4', 'a question of their own gets at most 25 words', /at most 25 words/.test(c.talkHelpPrompt('ก', '', 'why', '', null)) && !/90 words/.test(c.talkHelpPrompt('ก', '', 'why', '', null))) }
// v828 (owner 23 Dec: "the track is really struggling with me saying supermarket"): the listener writes borrowed words in English letters
{ const L = c.talkLoanMap([['ซูเปอร์มาร์เก็ต', 'supermarket'], ['กาแฟ', 'coffee'], ['แท็กซี่', 'taxi'], ['ลิฟต์', 'lift / elevator'], ['ข้าว', 'rice'], ['ครู', 'teacher'], ['แผน', 'plan'], ['ชุด', 'set'], ['ไฟ', 'fire'], ['ตาย', 'die']].map(([thai, english]) => ({ thai, english })))
  const f = t => c.talkFixLoans(t, L), W = 'ซูเปอร์มาร์เก็ต'
  T('W1', "Leon's two answers count", c.talkSaid(f('ใช่ครับวันนี้ผมไป Supermarket ครับ'), W) && c.talkSaid(f('ผมไป Supermarket หรือสนมครับ'), W) && !c.talkIsEnglish(f('ผมไป Supermarket ครับ')))
  T('W2', '"super market" in two words, coffee, taxi, and the word alone', f('ไป super market ครับ').includes(W) && f('ดื่ม Coffee ครับ').includes('กาแฟ') && f('นั่ง taxi ครับ').includes('แท็กซี่') && f('Supermarket') === W && f('ขึ้น lift ครับ').includes('ลิฟต์'))
  T('W3', 'an English word that is not borrowed is never turned into Thai', ['กิน rice ครับ', 'ผมเป็น teacher', 'มี plan ครับ', 'ซื้อ set นี้', 'ไม่ die', 'มี fire'].every(t => f(t) === t))
  T('W4', 'a question in English stays English', f('what does supermarket mean') === 'what does supermarket mean' && f('next') === 'next')
  T('W5', 'other Thai spellings of supermarket count', c.talkSaid('ผมไปซุปเปอร์มาร์เก็ตครับ', W) && c.talkSaid('ไปซุปเปอร์มาเก็ต', W) && !c.talkSaid('ไปตลาดครับ', W))
  T('W6', 'only the microphone is corrected, not typing', /viaRef\.current !== 'typed' && ctxRef\.current \? talkFixLoans/.test(src)) }
;(async () => {
  const vm = require('vm'), body = src.slice(src.indexOf('function talkUnreachable(e)'), src.indexOf('// Chrome asks before a website may reach'))
  const run = async (fails, reason) => { const x = { calls: 0, AI_ANTHROPIC_LATCH: new Map([['r', 1]]), appSleep: async () => {}, Date }; x.aiForgetOutage = id => x.AI_ANTHROPIC_LATCH.delete(id); vm.createContext(x)
    x.talkAskOnce = async () => { x.calls++; if (x.calls <= fails) { x.AI_ANTHROPIC_LATCH.set('r', 1); const e = new Error('x'); e.fatalProvider = { reason }; throw e } return 'ok' }
    vm.runInContext(body, x); let r; try { r = await x.talkAsk({ runId: 'r' }, 'T_talk_turn', 'p', 1, 0) } catch (e) { r = 'threw' } return { r, calls: x.calls, latched: x.AI_ANTHROPIC_LATCH.has('r') } }
  const a = await run(1, 'UNREACHABLE'), b = await run(9, 'UNREACHABLE'), d = await run(9, 'AUTH')
  T('Q4', 'v823: one outage no longer ends the chat: a second round runs and the dead mark is cleared; a wrong key still stops at once', a.r === 'ok' && a.calls === 2 && b.r === 'threw' && b.calls === 2 && !b.latched && d.calls === 1 && d.latched)
  process.exit(fail ? 1 : 0)
})()
