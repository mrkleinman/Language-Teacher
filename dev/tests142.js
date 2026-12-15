// v804 — Claude Haiku follows the Online copy address: with an Online copy address set, an empty Claude address or an old Netlify one (another site) is replaced by <online copy>/api/anthropic; any other saved address is kept; with no Online copy address nothing changes.
//   node tests142.js      (current build: tt.compiled.js, or TT_FILE)
'use strict'
const { load } = require('./harness'), vm = require('vm')
const FILE = process.env.TT_FILE || 'tt.compiled.js'
const out = []; let fails = 0, n = 0
const T = (id, name, pass, detail) => { n++; if (!pass) fails++; out.push((pass ? 'PASS ' : 'FAIL ') + id.padEnd(3) + ' ' + name + (!pass && detail !== undefined ? '\n      ' + JSON.stringify(detail) : '')) }
const NET = 'https://lt-language-teacher.netlify.app/api/anthropic', DESK = 'https://desktop-3iuq2ud.taile9618c.ts.net', RUN = 'https://fn-abc.a.run.app/claude'
const url = (cloud, saved) => { const c = load(FILE); if (cloud) c.localStorage.setItem('tt-cloud-url', cloud); return vm.runInContext('aiSetGenerationPreference({ model: "claude-haiku-5-5", serverUrl: ' + JSON.stringify(saved) + ' }); anthropicServerUrl()', c) }
T('A1', 'no Online copy address: the saved address is used as before (Netlify, Cloud Run, or the site\'s own path when empty)', url('', NET) === NET && url('', RUN) === RUN && url('', '') === '/api/anthropic')
T('B1', 'Online copy address set, Claude address still the old Netlify one: Claude goes to the Online copy server', url(DESK, NET) === DESK + '/api/anthropic', url(DESK, NET))
T('B2', 'Online copy address set, Claude address empty: same', url(DESK, '') === DESK + '/api/anthropic')
T('B3', 'a trailing slash on the Online copy address is fine', url(DESK + '/', NET) === DESK + '/api/anthropic')
T('C1', 'a different saved address (Cloud Run) is kept on purpose', url(DESK, RUN) === RUN)
T('C2', 'Online copy on the same Netlify site as the saved address: unchanged', url('https://lt-language-teacher.netlify.app', NET) === NET)
console.log(out.join('\n')); console.log(`\n${n - fails}/${n} passed`); process.exit(fails ? 1 : 0)
