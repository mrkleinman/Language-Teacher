// 8 Dec — WORD TILES: THE SAME SIZES AND THE SAME GOLD IN EVERY LANGUAGE (v782). The owner, looking at the Thai and the Japanese "Repeat aloud" screens: "look at the thai english phonetics and then japanese. all languages except thai have this problem
// ... nono the font sizes ... also use the same yellow font for all english phonetics".
// Thai tiles: the sound (romanisation) 20px bold gold, the English under it 13px slate, 8px / 12px between tiles, at most 380px wide. Japanese had 15px sound in the plain text colour and 10px English; Mandarin and Cantonese
// 13px sound and 10px English; the "no tiles" fallback line was grey in Japanese, Mandarin, Cantonese and (last fallback) Thai. One switch (tileFontSetEnabled, on); off = the v781 sizes and colours.
//   A  THE THAI SIZES      tileFont(...) returns exactly what the Thai tiles use (read from the Thai tile source, not typed twice)
//   B  EVERY LANGUAGE      Japanese, Mandarin and Cantonese tiles take those sizes; the sound is gold everywhere
//   C  FALLBACK LINES      the line shown when a sentence has no tiles is gold in all four languages
//   D  SWITCH OFF          the v781 sizes and colours come back exactly
//   E  UNTOUCHED           the tile content (which words, which text) is not changed
//   node tests123.js
'use strict'
const fs = require('fs')
const { load } = require('./harness')
const React = require('react')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const SRC = fs.readFileSync('tt.jsx', 'utf8')
let n = 0, fails = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + id + '  ' + name + (!pass && detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')) }
const c = load(FILE, { React }); c.console.info = c.console.warn = c.console.error = () => {}
const OLD_ZH = { wrap: { display:'flex', flexWrap:'wrap', justifyContent:'center', gap:12, maxWidth:360 }, cell: { display:'flex', flexDirection:'column', alignItems:'center' }, sound: { fontSize:13, color:'var(--gold)' }, english: { fontSize:10, color:'var(--muted)' }, surface: { fontSize:16, color:'var(--text)' } }
const OLD_JA = { wrap: OLD_ZH.wrap, cell: OLD_ZH.cell, sound: { fontSize:15, color:'var(--text)' }, english: OLD_ZH.english, surface: OLD_ZH.surface }
// the Thai tile, read from the source
const thaiTile = SRC.slice(SRC.indexOf("pair.words && pair.words.length > 0 ? (() => {"), SRC.indexOf("}) : pair.phonetic ?".replace('}) :', '})() :')))
const thaiSound = /<span className="phon" style=\{\{ fontSize:20, color:'var\(--gold\)', fontWeight:700, whiteSpace:'nowrap' \}\}>\{dispPh\}<\/span>/.test(thaiTile)
const thaiEnglish = /fontSize:13, color: w\.e \? '#94a3b8' : 'transparent', whiteSpace:'nowrap', minHeight:18/.test(thaiTile)
const thaiWrap = /display:'flex', flexWrap:'wrap', justifyContent:'center', gap:'8px 12px', maxWidth:380, padding:'4px 0'/.test(thaiTile)
const thaiCell = /display:'flex', flexDirection:'column', alignItems:'center', gap:3/.test(thaiTile)
// ═ A ═
T('A1', 'the switch exists and is on by default', typeof c.tileFontSetEnabled === 'function' && c.tileFontOn() === true)
T('A2', 'the Thai tile source still has the sizes this change copies (20px bold gold sound, 13px slate English, 8px / 12px, 380px)', thaiSound && thaiEnglish && thaiWrap && thaiCell, { thaiSound, thaiEnglish, thaiWrap, thaiCell })
const on = c.ev('tileFont')(OLD_ZH)
T('A3', 'sound: 20px, bold, gold, no wrapping', on.sound.fontSize === 20 && on.sound.fontWeight === 700 && on.sound.color === 'var(--gold)' && on.sound.whiteSpace === 'nowrap', on.sound)
T('A4', 'English: 13px slate (#94a3b8), no wrapping, at least 18px high', on.english.fontSize === 13 && on.english.color === '#94a3b8' && on.english.whiteSpace === 'nowrap' && on.english.minHeight === 18, on.english)
T('A5', 'row: 8px / 12px gap, centred, 380px wide; tile: a column with 3px between sound and English', on.wrap.gap === '8px 12px' && on.wrap.maxWidth === 380 && on.wrap.flexWrap === 'wrap' && on.cell.gap === 3 && on.cell.flexDirection === 'column', { wrap: on.wrap, cell: on.cell })
T('A6', 'the characters / kana above the sound keep their 16px', on.surface.fontSize === 16)
// ═ B ═
const onJa = c.ev('tileFont')(OLD_JA)
T('B1', 'Japanese and Mandarin / Cantonese get exactly the same sizes and colours', JSON.stringify(onJa) === JSON.stringify(on))
T('B2', 'the sound is gold in every language (Japanese was the plain text colour)', onJa.sound.color === 'var(--gold)' && on.sound.color === 'var(--gold)')
const zhBlock = SRC.slice(SRC.indexOf("_tl === 'zh' || _tl === 'yue' ? ("), SRC.indexOf(") : _tl === 'ja' ? ("))
const jaBlock = SRC.slice(SRC.indexOf(") : _tl === 'ja' ? ("), SRC.indexOf(") : pair.words && pair.words.length > 0 ? (() => {"))
T('B3', 'the Mandarin / Cantonese tiles read their styles from tileFont (no 10px / 13px literals left)', /tileFont\(TILE_FONT_OLD\.zh\)\.sound/.test(zhBlock) && /tileFont\(TILE_FONT_OLD\.zh\)\.english/.test(zhBlock) && !/fontSize:10/.test(zhBlock) && !/fontSize:13/.test(zhBlock))
T('B4', 'the Japanese tiles read their styles from tileFont (no 10px / 15px literals left)', /tileFont\(TILE_FONT_OLD\.ja\)\.sound/.test(jaBlock) && /tileFont\(TILE_FONT_OLD\.ja\)\.english/.test(jaBlock) && !/fontSize:10/.test(jaBlock) && !/fontSize:15/.test(jaBlock))
// ═ C ═
const fallbacks = (zhBlock + jaBlock + thaiTile + SRC.slice(SRC.indexOf("})() : pair.phonetic ? ("), SRC.indexOf("})() : pair.phonetic ? (") + 900)).match(/className="phon" style=\{\{ fontSize:2[02], color:tileFontOn\(\) \? 'var\(--gold\)' : 'var\(--muted\)'/g) || []
T('C1', 'the line shown when a sentence has no tiles is gold (switch on) in Mandarin / Cantonese, Japanese and the last Thai fallback: three places', fallbacks.length === 3, fallbacks.length)
T('C2', 'the Thai phonetic fallback paragraph (38px) stays gold', /<p className="phon" style=\{\{ fontSize:38, color:'var\(--gold\)'/.test(SRC))
// ═ D ═
c.tileFontSetEnabled(false)
T('D1', 'switch off: Mandarin / Cantonese tile styles are the v781 object, unchanged', JSON.stringify(c.ev('tileFont')(OLD_ZH)) === JSON.stringify(OLD_ZH))
T('D2', 'switch off: Japanese tile styles are the v781 object, unchanged (15px plain-colour sound, 10px English)', JSON.stringify(c.ev('tileFont')(OLD_JA)) === JSON.stringify(OLD_JA))
T('D3', 'switch off: the tile constants in the source are the v781 literals', JSON.stringify(c.ev('TILE_FONT_OLD').zh) === JSON.stringify(OLD_ZH) && JSON.stringify(c.ev('TILE_FONT_OLD').ja) === JSON.stringify(OLD_JA))
c.tileFontSetEnabled(true)
T('D4', 'switch back on: the Thai sizes return', c.ev('tileFont')(OLD_JA).sound.fontSize === 20)
// ═ E ═
// owner's change (Japanese word tiles show both meanings, tests127): the Japanese tile text is now {jaTileDisplay(s)}, which returns s.english itself unless the tile is exactly the old rule's text for a known word; the old expression is still accepted
T('E1', 'the tile text is untouched: Japanese still shows s.romaji and s.english (through jaTileDisplay(s) since tests127); Mandarin / Cantonese still show s.surface, s.pinyin, s.english; the punctuation filter for Mandarin / Cantonese is kept', /\{s\.romaji \|\| ''\}/.test(jaBlock) && (/\{s\.english \|\| ''\}/.test(jaBlock) || /\{jaTileDisplay\(s\)\}/.test(jaBlock)) && /\{s\.surface\}/.test(zhBlock) && /\{s\.pinyin \|\| ''\}/.test(zhBlock) && /\{s\.english \|\| ''\}/.test(zhBlock) && /segments\.filter\(s => s\.type !== 'punct'\)/.test(zhBlock))
console.log(fails ? '\n' + fails + ' of ' + n + ' FAILED' : 'all passed (' + n + ' checks)')
process.exit(fails ? 1 : 0)
