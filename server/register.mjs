// makes `import "@netlify/blobs"` resolve to the file-based stand-in (see blobs-shim.mjs)
import { register } from "node:module";
register("./resolve-hook.mjs", import.meta.url);
