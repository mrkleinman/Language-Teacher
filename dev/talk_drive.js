const { chromium } = require('playwright'), D=__dirname+'/', fs=require('fs')
;(async()=>{
 const b=await chromium.launch(), p=await b.newPage({viewport:{width:412,height:860}})
 p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)))
 await p.route('**/*',r=>r.request().url()==='https://x.test/'?r.fulfill({contentType:'text/html',body:'<style>:root{--text:#eee;--muted:#8899bb;--border:#234;--surface:#141d33;--gold:#d4a843;--gold-dim:#8a6d2a}body{background:#0b1020;color:#eee;font-family:sans-serif;margin:0}</style><div id=root></div><div id=t></div>'}):r.abort())
 await p.goto('https://x.test/')
 for(const f of ['node_modules/react/umd/react.development.js','node_modules/react-dom/umd/react-dom.development.js','tt.compiled.js']) await p.addScriptTag({content:fs.readFileSync(D+f,'utf8')})
 const ok=await p.evaluate(()=>{ if(typeof TalkPractice!=='function') return 'no TalkPractice'
  window.asks=0; window.fail=0
  window.talkAskOnce=async(ctx,stage,prompt)=>{ asks++; if(window.fail>0){window.fail--; const e=new Error('CLAUDE UNREACHABLE (Failed to fetch) — x'); e.fatalProvider={reason:'UNREACHABLE'}; throw e}
   const m=/LESSON WORD FOR THIS TURN: ([^ ]+)/.exec(prompt); return JSON.stringify({understood:true,acceptable:true,used_correctly:[],heard_en:'yes',thai:'ชอบ'+m[1]+'ไหมครับ',english:'q'}) }
  window.appSleep=async()=>{}; window.talkSpeak=async()=>'ms'; window.talkSayEnglish=async()=>{}
  const W=['ข้าว','ซ่อม','ลง','เกิด','ธนาคาร','เตรียม','รถ','บ้าน'], vocab=W.concat(['ชอบ']).map((w,i)=>({id:i,thai:w,english:'w'+i,status:'learning'}))
  ReactDOM.createRoot(document.getElementById('t')).render(React.createElement(TalkPractice,{track:{id:'t1',date:'d',pairs:[],keywords:W.map(t=>({thai:t,english:t}))},vocab,apiKey:'k',onBack(){}})); return 'ok' })
 console.log(ok); await p.waitForTimeout(800)
 console.log(await p.$$eval('#t button',x=>x.map(e=>e.innerText)))
 const click=t=>p.locator('#t button',{hasText:t}).first().click()
 const seg=async(ans,failAt)=>{ let n=0; for(;n<40;n++){ await p.waitForTimeout(250); const txt=await p.innerText('#t'); if(/Segment finished/.test(txt)) break
   if(n===failAt){ await p.evaluate(()=>{window.fail=2}) }
   await p.fill('#t input:not([type=range])',await ans(n)); await click('Send')
   if(n===failAt){ await p.waitForTimeout(400); console.log('ERR:',(await p.innerText('#t')).match(/Your desktop[^\n]*/)?.[0]); await p.screenshot({path:'/tmp/err.png'}); await click('Try again') } }
   return n }
 await click(/Start/); console.log('answers, never says a word:',await seg(async()=>'ใช่ครับ',3)); console.log((await p.innerText('#t')).slice(0,900)); await p.screenshot({path:'/tmp/end.png'})
 await click('Next segment'); await p.waitForTimeout(400); console.log('SEG2', (await p.innerText('#t')).match(/Segment \d\/\d[^\n]*/)?.[0])
 console.log('answers, says each asked word:',await seg(async()=>p.evaluate(()=>{const m=[...document.querySelector('#t').innerText.matchAll(/ชอบ(\S+?)ไหมครับ/g)].pop(); return 'ชอบ'+m[1]+'ครับ'})),-1)
 console.log((await p.innerText('#t')).slice(0,400))
 // v824: hands-free, a fake recogniser answers every line; nothing is tapped after Start
 const p2=await b.newPage({viewport:{width:412,height:860}}); p2.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)))
 await p2.route('**/*',r=>r.request().url()==='https://x.test/'?r.fulfill({contentType:'text/html',body:'<div id=root></div><div id=t></div>'}):r.abort()); await p2.goto('https://x.test/')
 await p2.evaluate(()=>{ window.n=0; window.said=[]; window.SpeechRecognition=window.webkitSpeechRecognition=class{ start(){ this.tm=setTimeout(()=>{ if(!this.onresult) return; n++; const t=n===3?'next':'ใช่ครับ'; const r=[{transcript:t}]; r.isFinal=true; this.onresult({results:[r]}) },20) } stop(){this.abort()} abort(){ clearTimeout(this.tm); const f=this.onend; this.onend=null; f&&f() } } })
 for(const f of ['node_modules/react/umd/react.development.js','node_modules/react-dom/umd/react-dom.development.js','tt.compiled.js']) await p2.addScriptTag({content:fs.readFileSync(D+f,'utf8')})
 await p2.evaluate(()=>{ localStorage.setItem('tt-talk-handsfree','on'); window.asks=0
  window.talkAskOnce=async(ctx,stage,prompt)=>{ asks++; if(asks>=5&&asks<=8){const e=new Error('CLAUDE UNREACHABLE (Failed to fetch) — x'); e.fatalProvider={reason:'UNREACHABLE'}; throw e}
   const m=/LESSON WORD FOR THIS TURN: ([^ ]+)/.exec(prompt); return JSON.stringify({understood:true,acceptable:true,thai:'ชอบ'+m[1]+'ไหมครับ',english:'q'}) }
  window.appSleep=async()=>{}; window.talkPauseMs=()=>20; window.talkSpeak=()=>new Promise(r=>setTimeout(()=>r('ms'),40)); window.talkSayEnglish=async t=>{said.push(t)}
  const W=['ข้าว','ซ่อม','ลง','เกิด','ธนาคาร','เตรียม','รถ','บ้าน'], vocab=W.concat(['ชอบ']).map((w,i)=>({id:i,thai:w,english:'w'+i,status:'learning'}))
  ReactDOM.createRoot(document.getElementById('t')).render(React.createElement(TalkPractice,{track:{id:'t2',date:'d',pairs:[],keywords:W.map(t=>({thai:t,english:t}))},vocab,apiKey:'k',onBack(){}})) })
 await p2.waitForTimeout(400); console.log('hands-free button:',await p2.locator('#t [data-talk-handsfree]').innerText())
 await p2.locator('#t button',{hasText:/Start/}).first().click(); await p2.waitForFunction(()=>/Segment finished/.test(document.querySelector('#t').innerText),null,{timeout:15000}).catch(async()=>console.log('STUCK',await p2.evaluate(()=>[n,asks,said,document.querySelector('#t').innerText.slice(-900)])))
 console.log('hands-free: ended by itself after',await p2.evaluate(()=>n),'spoken answers; said aloud:',await p2.evaluate(()=>said)); await b.close()
})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
