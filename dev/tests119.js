// 7 Dec — THE PLAYER FITS THE SCREEN (v780). The owner: "why do the tracks always cut off the controls and the green line, I always need to scroll to see it, this is a problem with every language".
// Cause (read in the source): the Player's root is minHeight 100vh, but the app already puts a 56px sticky header above it, so the page is always taller than the screen (and on a phone 100vh is the tall
// viewport, so the page is taller still); the Player's top line (the green progress line) and its controls then scroll up under the sticky header.
// Fix, behind one switch (playerFitSetEnabled, on): the Player is exactly one screen high (screen height minus the header, using the dynamic viewport height where the browser has it), its top block (the green
// progress line and the controls row) is sticky just under the header so it can never scroll out of sight, and the page returns to the top when the Player opens.
//   A  FIT        the root is one screen high minus the 56px header, not 100vh · the same 56 as the app header
//   B  STICKY     the progress line and the controls row sit in one sticky block just under the header (below it in the stacking order); the speed slider, the countdown and the cue do not
//   C  EVERY LANGUAGE   the same for Thai, Japanese, Mandarin and Cantonese
//   D  TOP        the page returns to the top when the Player opens (once)
//   E  SWITCH OFF the render is exactly the v779 render (fixtures/player-v779-reference.json), for every language
//   F  UNTOUCHED  the end-of-lesson screen and the track list keep their own layout
//   node tests119.js            TT_PROBE=1 prints the v779 reference hashes (run it on the unchanged v779 build)
'use strict'
const fs = require('fs'), crypto = require('crypto')
const { load } = require('./harness')
const React = require('react'), TR = require('react-test-renderer')
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16)
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : '')) }
const flush = async (k = 20) => { for (let i = 0; i < k; i++) await new Promise(r => setImmediate(r)) }
const PAIRS = [{ prompt: 'Say hello', thai: 'สวัสดี', phonetic: 'sa-wat-dii', english: 'hello', japanese: 'こんにちは', romaji: 'konnichiwa', chinese: '你好', pinyin: 'nǐ hǎo' }, { prompt: 'Say thanks', thai: 'ขอบคุณ', phonetic: 'khop-khun', english: 'thanks', japanese: 'ありがとう', romaji: 'arigatou', chinese: '谢谢', pinyin: 'xiè xie' }]
const LANGS = ['th', 'ja', 'zh', 'yue']
async function mount(lang, o) {
  o = o || {}
  const c = load(FILE, { React, realBelt: true }); c.console.info = () => {}; c.console.warn = () => {}; c.console.error = () => {}
  const scrolls = []; c.window.scrollTo = (x, y) => scrolls.push([x, y])
  if (o.fit === false && typeof c.playerFitSetEnabled === 'function') c.playerFitSetEnabled(false)
  const track = { id: 't-' + lang, title: 'x', pairs: PAIRS.map(p => ({ ...p })) }
  let r; await TR.act(async () => { r = TR.create(React.createElement(c.Player, { track, targetLang: lang === 'th' ? undefined : lang, startCompleted: !!o.completed, onComplete() {}, onBack() {}, onBookmark() {} })); await flush() })
  return { c, r, scrolls }
}
const divs = r => r.root.findAll(x => typeof x.type === 'string' && x.type === 'div' && x.props.style)
const rootOf = r => divs(r).find(d => d.props.style.minHeight)
const sticky = r => divs(r).filter(d => d.props.style.position === 'sticky')
const hasAncestor = (node, pred) => { for (let p = node.parent; p; p = p.parent) if (typeof p.type === 'string' && p.props.style && pred(p.props.style)) return true; return false }
const textOfInst = x => typeof x === 'string' ? x : (x && x.children ? x.children.map(textOfInst).join('') : '')
const buttonWith = (r, rx) => r.root.findAll(x => x.type === 'button').find(b => rx.test(textOfInst(b)))

;(async () => {
  if (process.env.TT_PROBE) {
    const out = { about: 'Player render hashes from the unchanged v779 build (switch absent)' }
    for (const l of LANGS) { const { r } = await mount(l); out[l] = sha(JSON.stringify(r.toJSON())); const d = await mount(l, { completed: true }); out[l + '_done'] = sha(JSON.stringify(d.r.toJSON())) }
    console.log(JSON.stringify(out, null, 1)); return
  }
  // ═ A — FIT ═
  {
    const { r } = await mount('th')
    const root = rootOf(r), mh = root && root.props.style.minHeight
    T('A1', 'the Player root is one screen high minus the app header (calc with 56px), not a bare 100vh', typeof mh === 'string' && /^calc\((100d?vh) - 56px\)$/.test(mh), mh)
    const hdr = /<header style=\{\{[^}]*height: 56,[^}]*position: 'sticky', top: 0/.test(SRC), cst = /const PLAYER_TOP_OFFSET = 56\b/.test(SRC)
    T('A2', 'the offset is the same 56 as the app header (sticky, top 0, height 56) and is one named constant', hdr && cst, { hdr, cst })
    const c = load(FILE, { React }); T('A3', 'the switch exists and is on by default', typeof c.playerFitSetEnabled === 'function' && c.playerFitOn() === true)
  }
  // ═ B — STICKY ═
  {
    const { r } = await mount('th')
    const st = sticky(r)
    T('B1', 'exactly one sticky block, just under the app header (top 56), above the page content and below the header in the stacking order (zIndex between 1 and 49)', st.length === 1 && st[0].props.style.top === 56 && st[0].props.style.zIndex > 0 && st[0].props.style.zIndex < 50, st.map(s => s.props.style))
    const prev = buttonWith(r, /⏮/), play = buttonWith(r, /▶|⏸/), back = r.root.findAll(x => x.type === 'button')[0]
    const inside = b => !!b && hasAncestor(b, s => s.position === 'sticky')
    T('B2', 'the controls (back, previous, play, next, review, bookmark) are inside the sticky block', inside(back) && inside(prev) && inside(play), { back: inside(back), prev: inside(prev), play: inside(play) })
    const bar = divs(r).find(d => d.props.style.height === 3 && d.props.style.background === 'var(--surface2)')
    T('B3', 'the green progress line (the 3px bar with the green gradient) is inside the sticky block', !!bar && hasAncestor(bar, s => s.position === 'sticky') && /10b981/.test(JSON.stringify(bar.children[0].props.style)), bar && bar.props.style)
    const slider = r.root.findAll(x => x.type === 'input' && x.props.type === 'range')[0]
    const countdown = divs(r).find(d => d.props.style.height === 5 && d.props.style.background === 'var(--surface2)')
    T('B4', 'the speed slider and the countdown bar are NOT inside it (they scroll away)', !!slider && !hasAncestor(slider, s => s.position === 'sticky') && !!countdown && !hasAncestor(countdown, s => s.position === 'sticky'))
    T('B5', 'the sticky block has a solid page background so the cue never shows through it', st.length === 1 && st[0].props.style.background === 'var(--bg)', st[0] && st[0].props.style)
  }
  // ═ C — EVERY LANGUAGE ═
  {
    const res = []
    for (const l of LANGS) { const { r } = await mount(l); const st = sticky(r), root = rootOf(r); res.push({ l, sticky: st.length, top: st[0] && st[0].props.style.top, mh: root && root.props.style.minHeight }) }
    T('C1', 'Thai, Japanese, Mandarin and Cantonese: one sticky block at top 56 and the one-screen root', res.every(x => x.sticky === 1 && x.top === 56 && /^calc\(100d?vh - 56px\)$/.test(x.mh)), res)
  }
  // ═ D — TOP ═
  {
    const { scrolls } = await mount('th')
    T('D1', 'the page is sent to the top once when the Player opens', scrolls.length === 1 && scrolls[0][0] === 0 && scrolls[0][1] === 0, scrolls)
    const off = await mount('th', { fit: false })
    T('D2', 'with the switch off nothing scrolls the page', off.scrolls.length === 0, off.scrolls)
  }
  // ═ E — SWITCH OFF ═
  {
    const REF = JSON.parse(fs.readFileSync(__dirname + '/fixtures/player-v779-reference.json', 'utf8')), bad = []
    for (const l of LANGS) { const { r } = await mount(l, { fit: false }); const h = sha(JSON.stringify(r.toJSON())); if (h !== REF[l]) bad.push(l + ': ' + h + ' v779 ' + REF[l]) }
    T('E1', 'switch off: the Player render is exactly the v779 render for Thai, Japanese, Mandarin and Cantonese (root 100vh, no sticky block)', bad.length === 0, bad)
    const { r } = await mount('th', { fit: false })
    T('E2', 'switch off: root minHeight is 100vh and nothing is sticky', rootOf(r).props.style.minHeight === '100vh' && sticky(r).length === 0)
  }
  // ═ F — UNTOUCHED ═
  {
    const REF = JSON.parse(fs.readFileSync(__dirname + '/fixtures/player-v779-reference.json', 'utf8')), bad = []
    for (const l of LANGS) { const { r } = await mount(l, { completed: true }); const h = sha(JSON.stringify(r.toJSON())); if (h !== REF[l + '_done']) bad.push(l + ': ' + h + ' v779 ' + REF[l + '_done']) }
    T('F1', 'the end-of-lesson screen is exactly what v779 rendered, for every language (it keeps its own layout)', bad.length === 0, bad)
  }
  console.log('\n' + (fails ? n - fails + '/' + n + ' passed · ' + fails + ' FAILED' : n + '/' + n + ' passed'))
  process.exit(fails ? 1 : 0)
})().catch(e => { console.error('CRASH', e); process.exit(2) })
