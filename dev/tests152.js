// v829: conversation practice on an Android phone speaks with the phone's voices, except the man (Microsoft; v830: in every language). Elsewhere nothing changes.
const { chromium } = require('playwright'), fs = require('fs'), D = __dirname + '/'
let fail = 0; const T = (id, name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + id + '  ' + name + (ok ? '' : ' ' + JSON.stringify(info))); if (!ok) fail++ }
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
;(async () => {
  const b = await chromium.launch()
  const open = async ua => {
    const p = await (await b.newContext(ua ? { userAgent: ua, viewport: { width: 412, height: 860 } } : {})).newPage()
    await p.route('**/*', r => r.request().url() === 'https://x.test/' ? r.fulfill({ contentType: 'text/html', body: '<div id=root></div><div id=t></div>' }) : r.abort()); await p.goto('https://x.test/')
    await p.evaluate(() => { window.log = []; window.mode = 'ok'
      const syn = { cur: null, getVoices: () => [], cancel() { const u = this.cur; this.cur = null; if (u && u.onerror) u.onerror({ error: 'canceled' }) },
        speak(u) { this.cur = u; log.push('phone ' + u.lang); if (mode === 'silent') return
          setTimeout(() => { if (mode === 'error') { this.cur = null; return u.onerror({ error: 'language-unavailable' }) } u.onstart && u.onstart(); if (mode === 'hold') return; setTimeout(() => { if (this.cur === u) { this.cur = null; u.onend() } }, 10) }, 10) } }
      Object.defineProperty(window, 'speechSynthesis', { value: syn, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t } })
    for (const f of ['node_modules/react/umd/react.development.js', 'node_modules/react-dom/umd/react-dom.development.js', process.env.TT_FILE || 'tt.compiled.js']) await p.addScriptTag({ content: fs.readFileSync(D + f, 'utf8') })
    await p.evaluate(() => { localStorage.setItem(CLOUD_URL_KEY, 'https://desk.example.ts.net')
      window.msTtsSynthesize = async (t, l, male, r, v) => { log.push('ms ' + l + ' ' + (male ? 'man' : 'woman')); return { audioContent: 'x' } }; window.talkPlayClip = async () => {}
      window.go = async (lang, male, how) => { log.length = 0; TALK_L = TALK_PACKS[lang]; TALK_VOICE_NOW.male = male; const text = { th: 'สวัสดี', ja: '今日は', zh: '你好' }[lang]
        const r = how === 'en' ? await talkSayEnglish('Better: ' + text, { current: false }) : await talkSpeak(text, male, 1, { current: false }); return [r].concat(log).join(' | ') } })
    return p }
  const a = await open(ANDROID), go = (p, ...x) => p.evaluate(x => go(...x), x)
  const r = {}; for (const [l, m] of [['th', true], ['th', false], ['ja', true], ['ja', false], ['zh', true], ['zh', false]]) r[l + (m ? 'M' : 'W')] = await go(a, l, m)
  T('A1', 'Thai man is Microsoft', r.thM === 'true | ms th man', r)
  T('A2', 'Thai woman is the phone', r.thW === 'true | phone th-TH', r)
  T('A3', 'v830: Japanese and Mandarin: the man is Microsoft, the woman is the phone', r.jaM === 'true | ms ja man' && r.jaW === 'true | phone ja-JP' && r.zhM === 'true | ms zh man' && r.zhW === 'true | phone zh-CN', r)
  const e1 = await go(a, 'th', true, 'en'), e2 = await go(a, 'ja', false, 'en')
  T('A4', 'help: English is the phone; the words inside follow the same rule', e1 === 'true | ms th man | phone en-US' && e2 === 'true | phone en-US | phone ja-JP', [e1, e2])
  await a.evaluate(() => { mode = 'error' }); const f1 = await go(a, 'ja', false)
  T('B1', 'the phone has no such voice: Microsoft speaks, and the report is told', f1 === 'server | phone ja-JP | ms ja woman', f1)
  await a.evaluate(() => { mode = 'silent' }); const t0 = Date.now(), f2 = await go(a, 'ja', false), took = Date.now() - t0
  T('B2', 'the phone stays silent with no event: Microsoft after about 5 s, never a hang', f2 === 'server | phone ja-JP | ms ja woman' && took < 7000, [f2, took])
  await a.evaluate(() => { mode = 'hold' }); const f3 = await a.evaluate(async () => { const q = go('ja', false); await new Promise(r => setTimeout(r, 100)); speechSynthesis.cancel(); return q })
  T('B3', 'stopped on purpose: nothing else starts speaking', f3 === 'true | phone ja-JP', f3)
  const d = await open(null), k = []; for (const [l, m] of [['th', true], ['th', false], ['ja', true], ['zh', false]]) k.push(await go(d, l, m))
  T('C1', 'on a computer every voice stays Microsoft', k.join() === 'true | ms th man,true | ms th woman,true | ms ja man,true | ms zh woman', k)
  const src = fs.readFileSync(D + 'tt.jsx', 'utf8')
  T('C2', 'tracks and word cards do not use the new rule', (src.match(/talkPhoneVoice\(|talkOnAndroid\(/g) || []).length === src.slice(src.indexOf('const TALK_VOICE_NOW'), src.indexOf('function TalkPractice(') + 60000).match(/talkPhoneVoice\(|talkOnAndroid\(/g).length)
  const note = async (lang, w) => a.evaluate(async ([lang, w]) => { const el = document.createElement('div'); document.body.appendChild(el); const v = lang === 'ja' ? RAW_JAPANESE_VOCAB.slice(0, 9).map(x => ({ ...x, status: 'learning' })) : [{ id: 1, thai: 'ข้าว', english: 'rice', status: 'learning' }]
    const root = ReactDOM.createRoot(el); root.render(React.createElement(TalkPractice, { lang, track: { id: 'q', createdAt: 'q', date: 'd', pairs: [], keywords: [] }, vocab: v, apiKey: 'k', onBack() {} })); await new Promise(r => setTimeout(r, 300))
    ;[...el.querySelectorAll('button')].find(x => x.innerText === w).click(); await new Promise(r => setTimeout(r, 100)); const t = el.innerText; root.unmount(); return (/Microsoft voice|Your phone's voice[^\n]*/.exec(t) || [''])[0] }, [lang, w])
  const n = [await note('th', 'Man'), await note('th', 'Woman'), await note('ja', 'Man'), await note('ja', 'Woman')]
  T('D1', 'the start screen says which voice speaks', n[0] === 'Microsoft voice' && n[1] === "Your phone's voice" && n[2] === 'Microsoft voice' && /^Your phone's voice\. To change it/.test(n[3]), n)
  await b.close(); process.exit(fail ? 1 : 0)
})().catch(e => { console.log('ERR', e.message); process.exit(1) })
