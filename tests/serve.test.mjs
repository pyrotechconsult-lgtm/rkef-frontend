import assert from "node:assert/strict"; import { spawn } from "node:child_process"; import path from "node:path"; import test from "node:test"; import { fileURLToPath } from "node:url"; import { resolveFile } from "../serve-path.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const [name, P, out] of [["Windows", path.win32, "C:\\Users\\a b\\rkef-frontend\\dist"], ["POSIX", path.posix, "/srv/dist"]]) test(`${name}: home page, assets and escapes`, () => {
  assert.equal(resolveFile(out, "/", P), P.join(out, "index.html")); assert.equal(resolveFile(out, "/?x=1", P), P.join(out, "index.html")); assert.equal(resolveFile(out, "/assets/icon.svg", P), P.join(out, "assets", "icon.svg"));
  for (const u of ["/%2e%2e%2fpackage.json", "/..%2f..%2fx", "/..%5cpackage.json", "/%5c..%5cpackage.json"]) { const f = resolveFile(out, u, P); assert.ok(f === null || f.startsWith(out + P.sep), u); }
});
test("the local server answers the home page and its script", { timeout: 60000 }, async () => {
  const port = 5199, c = spawn(process.execPath, ["build.mjs", "--serve"], { cwd: root, env: { ...process.env, PORT: port, API_BASE_URL: "http://127.0.0.1:8000" } });
  try { await new Promise((ok, no) => { c.stdout.on("data", d => String(d).includes("Operator desk") && ok()); c.on("exit", no); });
    const r = await fetch(`http://127.0.0.1:${port}/`); assert.equal(r.status, 200); const html = await r.text(); const src = html.match(/src="(app-[^"]+)"/)[1]; assert.equal((await fetch(`http://127.0.0.1:${port}/${src}`)).status, 200); assert.equal((await fetch(`http://127.0.0.1:${port}/none.js`)).status, 404); } finally { c.kill(); }
});
