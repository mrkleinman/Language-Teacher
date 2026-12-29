// The app's own code (netlify/engine/app.js, transpiled from index.html at build time) loaded into a sealed context with just enough
// of a browser around it: in-memory localStorage/sessionStorage, no DOM, no React rendering. The generators only need fetch (Gemini),
// timers and the app's own functions. Each job gets a fresh context, so nothing leaks between jobs.
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { webcrypto } from "node:crypto";

let CODE = null;
function engineCode() {
  if (CODE) return CODE;
  const tries = [path.join(process.cwd(), "netlify/engine/app.js"), "/var/task/netlify/engine/app.js", path.resolve("netlify/engine/app.js")];
  for (const p of tries) { try { CODE = fs.readFileSync(p, "utf8"); return CODE; } catch (e) {} }
  throw new Error("engine not found (netlify/engine/app.js is made by the build command)");
}
function memStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => m.set(String(k), String(v)), removeItem: (k) => m.delete(String(k)),
    key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() };
}
const inert = () => new Proxy(function () {}, { get: (t, p) => (p === Symbol.toPrimitive ? () => "" : inert()), apply: () => inert(), construct: () => inert(), set: () => true });

// names the jobs call; appended to the script so they are reachable from outside the context
const EXPORTS = ["thaiServerTrack", "jaServerTrack", "zhServerTrack", "thaiDailyFromTargets", "GEMINI_DEFAULT_MODEL", "aiBeginRun", "aiUsageSummary", "APP_VERSION", "stTrackId", "stTrackOrder", "aiSetGenerationPreference", "aiSetAnthropicAccess",
];

// opts.signal (optional): once it is aborted (the learner pressed Stop), every request the engine makes, and any still waiting, is aborted
export function loadEngine(log, opts) {
  const timers = new Set();
  const signal = opts && opts.signal;
  const stoppable = !signal ? fetch : (u, o) => {
    if (signal.aborted) return Promise.reject(new Error("stopped by the learner"));
    const own = o && o.signal;
    const s = own && typeof AbortSignal.any === "function" ? AbortSignal.any([own, signal]) : signal;
    return fetch(u, { ...(o || {}), signal: s });
  };
  const ctx = {
    console: { log: () => {}, info: () => {}, debug: () => {}, warn: (...a) => log && log("warn: " + a.join(" ")), error: (...a) => log && log("error: " + a.join(" ")) },
    setTimeout: (f, ms, ...a) => { const t = setTimeout(f, ms, ...a); if (t.unref) t.unref(); return t; }, clearTimeout,
    setInterval: (f, ms, ...a) => { const t = setInterval(f, ms, ...a); if (t.unref) t.unref(); timers.add(t); return t; }, clearInterval,
    queueMicrotask, structuredClone, fetch: stoppable, Request, Response, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, AbortController, AbortSignal, Blob,
    // 18 Dec: the app unpacks its built-in data (Thai / Mandarin / Cantonese gap-fill modules) with DecompressionStream; without these
    // the server wrote every Thai word with a paid request ("THAI_MODULES unavailable (no DecompressionStream)")
    DecompressionStream, CompressionStream, ReadableStream, WritableStream, TransformStream,
    atob, btoa, Promise, JSON, Math, Date, crypto: webcrypto, performance: { now: () => Date.now() },
    localStorage: memStore(), sessionStorage: memStore(),
    navigator: { userAgent: "language-teacher-server", onLine: true, language: "en" },
    location: { hostname: "server.invalid", hash: "", search: "", href: "https://server.invalid/", pathname: "/" },
    document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => inert(), addEventListener() {}, removeEventListener() {},
      body: null, head: inert(), visibilityState: "hidden", hidden: true },
    React: { createElement: () => null, Fragment: "F", useState: (v) => [typeof v === "function" ? v() : v, () => {}], useEffect() {}, useLayoutEffect() {}, useRef: (v) => ({ current: v }),
      useCallback: (f) => f, useMemo: (f) => f(), useContext() {}, createContext: () => ({ Provider: "P" }), memo: (f) => f, forwardRef: (f) => f, Component: class {}, PureComponent: class {} },
    ReactDOM: { createRoot: () => ({ render() {} }) },
    addEventListener() {}, removeEventListener() {},
  };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  ctx.localStorage.setItem("tt-cloud-on", "off");           // the app's own sync never runs inside a job (the job writes through the server store)
  vm.createContext(ctx);
  const tail = "\n;globalThis.__engine = {" + EXPORTS.map((n) => n + ": typeof " + n + " !== 'undefined' ? " + n + " : undefined").join(", ") + "};";
  vm.runInContext(engineCode() + tail, ctx, { filename: "app.js" });
  return { api: ctx.__engine, ctx, stop: () => timers.forEach((t) => clearInterval(t)) };
}
