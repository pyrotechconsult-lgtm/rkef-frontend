// Build: node build.mjs            -> dist/ (API_BASE_URL is baked in)
// Dev:   node build.mjs --serve    -> builds, then serves dist on http://127.0.0.1:5173
import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveFile } from "./serve-path.mjs";
const root = path.dirname(fileURLToPath(import.meta.url)), out = path.join(root, "dist"), pub = path.join(root, "public");
const api = (process.env.API_BASE_URL || "http://127.0.0.1:8000").trim().replace(/\/+$/, "");
if (!/^https?:\/\/[^/\s]+$/.test(api)) { console.error(`API_BASE_URL must be an origin such as https://my-api.onrender.com with no path. Received: ${api}`); process.exit(1); }
if (process.env.RENDER && !api.startsWith("https://")) { console.error("On Render set API_BASE_URL to the HTTPS address of the backend service."); process.exit(1); }
await rm(out, { recursive: true, force: true }); await mkdir(path.join(out, "assets"), { recursive: true });
const r = await build({ entryPoints: [path.join(pub, "app.js")], bundle: true, splitting: true, format: "esm", minify: true, target: "es2022", outdir: out, entryNames: "app-[hash]", chunkNames: "chunk-[hash]", metafile: true, legalComments: "linked" });
const entry = Object.entries(r.metafile.outputs).find(([, v]) => v.entryPoint)[0]; const css = await build({ entryPoints: [path.join(pub, "style.css")], minify: true, bundle: true, external: ["assets/*"], outdir: out, entryNames: "style-[hash]", metafile: true }); const cssName = Object.keys(css.metafile.outputs)[0];
let html = await readFile(path.join(pub, "index.html"), "utf8"); html = html.replace('src="app.js"', `src="${path.basename(entry)}"`).replace('href="style.css"', `href="${path.basename(cssName)}"`); await writeFile(path.join(out, "index.html"), html);
await writeFile(path.join(out, "runtime-config.js"), `window.__RKEF__ = ${JSON.stringify({ API_BASE_URL: api })};\n`);
await cp(path.join(pub, "assets"), path.join(out, "assets"), { recursive: true });
for (const w of [400, 500, 600]) await cp(path.join(root, `node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-${w}-normal.woff2`), path.join(out, `assets/barlow-${w}.woff2`));
await cp(path.join(root, "THIRD_PARTY_NOTICES.md"), path.join(out, "THIRD_PARTY_NOTICES.md")).catch(() => {});
console.log(`dist ready. API: ${api}`);
if (process.argv.includes("--serve")) {
  const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".md": "text/plain", ".txt": "text/plain" }; const port = +(process.env.PORT || 5173);
  http.createServer(async (q, s) => { let f; try { f = resolveFile(out, q.url); } catch { s.writeHead(400).end(); return; } if (!f) { s.writeHead(403).end(); return; } try { const b = await readFile(f); s.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" }); s.end(b); } catch { s.writeHead(404, { "Content-Type": "text/plain" }).end("Not found"); } }).listen(port, "127.0.0.1", () => console.log(`Operator desk on http://127.0.0.1:${port}`));
}
