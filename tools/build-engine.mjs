// Netlify build step: the app's own code (the text/babel script in index.html) transpiled once, so the server jobs run exactly the
// generator the app runs. Output: netlify/engine/app.js (not committed; made on every deploy).
import fs from "node:fs";
import Babel from "@babel/standalone";

const html = fs.readFileSync("index.html", "utf8");
const m = html.match(/<script type="text\/babel"[^>]*>([\s\S]*?)<\/script>/);
if (!m) throw new Error("index.html: the app script (type=text/babel) was not found");
const t0 = Date.now();
const out = Babel.transform(m[1], { presets: ["react"], compact: true, comments: false }).code;
fs.mkdirSync("netlify/engine", { recursive: true });
fs.writeFileSync("netlify/engine/app.js", out);
console.log("engine: " + (out.length / 1e6).toFixed(1) + " MB in " + (Date.now() - t0) + " ms");
