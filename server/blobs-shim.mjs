// A file-based stand-in for @netlify/blobs, so the Netlify functions run unchanged on an ordinary computer.
// Only what the app's functions use: getStore({name}) -> get / getWithMetadata / set / setJSON / delete / list, with
// onlyIfMatch (etag) and onlyIfNew. Everything is synchronous file work inside one Node process, so a
// check-then-write can never interleave with another request.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = () => process.env.LT_DATA_DIR || path.resolve("server-data");
const etagOf = (text) => crypto.createHash("sha1").update(text).digest("hex");
const fileFor = (dir, key) => path.join(dir, encodeURIComponent(key) + ".json");

export function getStore(opts) {
  const name = typeof opts === "string" ? opts : opts.name;
  const dir = path.join(ROOT(), name);
  fs.mkdirSync(dir, { recursive: true });
  const read = (key) => { try { const t = fs.readFileSync(fileFor(dir, key), "utf8"); return { text: t, etag: etagOf(t) }; } catch (e) { return null; } };
  const convert = (text, type) => (type === "json" ? JSON.parse(text) : text);
  return {
    async get(key, o) { const r = read(key); return r ? convert(r.text, o && o.type) : null; },
    async getWithMetadata(key, o) { const r = read(key); return r ? { data: convert(r.text, o && o.type), etag: r.etag, metadata: {} } : null; },
    async set(key, value, o) {
      const cur = read(key);
      if (o && o.onlyIfNew && cur) return { modified: false };
      if (o && o.onlyIfMatch && (!cur || cur.etag !== o.onlyIfMatch)) return { modified: false };
      const text = typeof value === "string" ? value : String(value);
      const tmp = fileFor(dir, key) + "." + process.pid + ".tmp";
      fs.writeFileSync(tmp, text); fs.renameSync(tmp, fileFor(dir, key));
      return { modified: true, etag: etagOf(text) };
    },
    async setJSON(key, value, o) { return this.set(key, JSON.stringify(value), o); },
    async delete(key) { try { fs.unlinkSync(fileFor(dir, key)); } catch (e) {} },
    async list(o) {
      const prefix = (o && o.prefix) || "";
      const blobs = [];
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith(".json")) continue;
        const key = decodeURIComponent(f.slice(0, -5));
        if (!key.startsWith(prefix)) continue;
        const r = read(key); if (r) blobs.push({ key, etag: r.etag });
      }
      return { blobs };
    },
  };
}
