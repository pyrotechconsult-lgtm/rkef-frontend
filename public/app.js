import { api, follow, onLink, setKey, ApiFail } from "./api.js";
import { S, at, draftFrom, emit, merge, on, persist, restore, setCursor } from "./state.js";
import { el, human, num, select, toast, dialog, field } from "./ui.js";
import { T } from "./i18n.js";
import overview from "./views/overview.js"; import flowsheet from "./views/flowsheet.js"; import plant3d from "./views/plant3d.js"; import kiln from "./views/kiln.js"; import furnace from "./views/furnace.js"; import products from "./views/products.js"; import trends from "./views/trends.js";
import balances from "./views/balances.js"; import thermo from "./views/thermo.js"; import models from "./views/models.js"; import evidence from "./views/evidence.js"; import economics from "./views/economics.js"; import mpc from "./views/mpc.js"; import scenario from "./views/scenario.js"; import blend from "./views/blend.js"; import setup from "./views/setup.js"; import statics from "./views/statics.js"; import data from "./views/data.js"; import guide from "./views/guide.js";

const $ = id => document.getElementById(id);
const V = { overview: ["Operate", "Overview", overview], flowsheet: ["Operate", "Process flowsheet", flowsheet], plant: ["Operate", "3D plant", plant3d], kiln: ["Operate", "Kiln", kiln], furnace: ["Operate", "Furnace", furnace], products: ["Operate", "Products and taps", products], trends: ["Operate", "All trends", trends],
  balances: ["Analyse", "Mass and energy", balances], thermo: ["Analyse", "Thermochemistry", thermo], models: ["Analyse", "Models and estimator", models], evidence: ["Analyse", "Published evidence", evidence], economics: ["Analyse", "Cost and emissions", economics],
  mpc: ["Decide", "MPC review", mpc], scenario: ["Decide", "Scenario lab", scenario], blend: ["Decide", "Blend desk", blend],
  setup: ["Configure", "Plant set-up", setup], static: ["Configure", "Static design", statics], data: ["Configure", "Data pack", data], guide: ["Configure", "Guide", guide] };
const NEEDS_RUN = new Set(["overview", "flowsheet", "plant", "kiln", "furnace", "products", "trends", "balances", "economics", "mpc"]);
export const tr = s => S.lang === "id" ? (T[s] || s) : s;
let cleanup = null, cur = "overview";

function nav() {
  const g = {}; for (const [k, v] of Object.entries(V)) (g[v[0]] ||= []).push([k, v[1]]);
  $("nav").replaceChildren(...Object.entries(g).flatMap(([n, L]) => [el("h2", {}, tr(n)), ...L.map(([k, t]) => el("a", { href: "#" + k, "aria-current": k === cur ? "page" : null }, tr(t)))]));
}
export function show() {
  const k = location.hash.slice(1).split("/")[0]; cur = V[k] ? k : "overview"; nav(); $("nav").classList.remove("open"); $("menu").setAttribute("aria-expanded", "false");
  cleanup?.(); cleanup = null; const root = $("view"); root.classList.remove("busy"); root.replaceChildren(); root.scrollTop = 0; document.title = `${V[cur][1]} | RKEF-TWIN`;
  if (!S.cfg) return offline(root);
  if (NEEDS_RUN.has(cur) && !S.run) return empty(root);
  const offs = []; const ctx = { S, on: (e, f) => { offs.push(on(e, f)); }, reload: show, go: h => { location.hash = h; }, launch, tr };
  try { const c = V[cur][2](root, ctx); cleanup = () => { offs.forEach(f => f()); c?.(); }; } catch (e) { console.error(e); root.append(el("div", { class: "banner crit" }, `This screen could not be drawn: ${e.message}`)); cleanup = () => offs.forEach(f => f()); }
}
function offline(root) { root.append(el("div", { class: "card empty" }, el("h2", {}, "The simulation service is not answering"), el("p", {}, "Results need the backend. Start it, or wait up to a minute if it runs on an instance that sleeps. If the backend is already running, add this page's address to its ALLOWED_ORIGINS setting."), el("button", { class: "btn primary", onclick: boot }, "Try again"), " ", el("button", { class: "btn", onclick: askKey }, "Enter access key"))); }
function empty(root) { root.append(el("div", { class: "card empty" }, el("h2", {}, S.job ? "First run in progress" : "No run on this line yet"), el("p", {}, "Start with the reference FeNi case, or choose a plant size and product first."), el("div", { class: "row", style: "justify-content:center" }, el("button", { class: "btn primary", disabled: !!S.job, onclick: () => launch() }, "Run reference case"), el("a", { class: "btn", href: "#setup", style: "text-decoration:none" }, "Choose plant set-up")))); }
function askKey() { const i = el("input", { type: "password", autocomplete: "off" }); const d = dialog("Access key", field("Key supplied by your administrator", i), el("button", { class: "btn primary mt", onclick: () => { setKey(i.value.trim()); d.close(); boot(); } }, "Connect")); }

async function refreshRuns() { const r = await api.runs(); S.runs = r.runs; const s = $("runsel"); s.replaceChildren(...(S.runs.length ? S.runs.map(q => el("option", { value: q.id }, `${q.name} v${q.version}${q.status === "done" ? "" : " (" + q.status + ")"}`)) : [el("option", { value: "" }, "No runs")])); if (S.runId) s.value = S.runId; }
export async function openRun(id, version) {
  $("view").classList.add("busy");
  try { const r = await api.result(id, version); const same = S.runId === id; S.run = r; S.runId = id; S.version = r.version; S.i = same ? Math.min(S.i, r.times.length - 1) : r.times.length - 1; $("slider").max = r.times.length - 1; $("stale").hidden = true; S.dirty = false; $("runsel").value = id; clock(); show(); }
  catch (e) { toast(e.message); } finally { $("view").classList.remove("busy"); }
}
let ctl = null;
export async function launch(sc) {
  if (S.job) { toast("A run is already in progress. Cancel it first."); return; }
  const d = structuredClone(sc || S.draft); d.events.forEach((e, i) => { e.event_id ||= `e${i + 1}`; }); ctl = new AbortController(); S.job = { id: null }; ui(); let id = null;
  try {
    const r = await api.createRun(d, crypto.randomUUID()); id = S.job.id = r.id; if (!S.run) show();
    const st = await follow(id, s => { $("runbtn").textContent = s.status === "reconnecting" ? "Reconnecting" : s.status === "queued" ? "Queued" : `Running ${Math.round(100 * (s.progress || 0))}%`; }, ctl.signal);
    if (st.status === "done") { await refreshRuns(); S.job = null; ui(); await openRun(id); toast(`${st.name}: finished in ${num(st.elapsed_s, 0)} s`, true); return id; }
    if (st.status !== "cancelled") toast(`Run ${st.status}: ${st.error || "no detail"}`);
  } catch (e) { if (e.code !== "CANCELLED") toast(e.errors?.length ? e.errors.slice(0, 3).map(q => `${q.field}: ${q.detail}`).join("; ") : e.message, false, { label: "Retry", run: () => launch(d) }); }
  finally { S.job = null; ui(); refreshRuns().catch(() => {}); if (!S.run) show(); }
}
function ui() { const b = $("runbtn"); b.disabled = !!S.job; if (!S.job) b.textContent = tr("Run simulation"); $("cancelbtn").hidden = !S.job; }
$("runbtn").onclick = () => S.cfg ? launch() : boot();
$("cancelbtn").onclick = async () => { const id = S.job?.id; ctl?.abort(); if (id) try { await api.cancel(id); toast("Run cancelled", true); } catch (e) { toast(e.message); } };
$("runsel").onchange = e => { const q = S.runs.find(r => r.id === e.target.value); if (q?.status === "done") openRun(q.id); else if (q) { toast(`${q.name} is ${q.status}. ${q.error || ""}`); e.target.value = S.runId || ""; } };

// ---------------- time cursor
function clock() { if (!S.run) return; const t = S.run.times[S.i]; $("slider").value = S.i; const start = Date.UTC(2026, 11, 1, 0, 0) + t * 6e4, z = S.cfg.site_timezone; const f = tz => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(start); $("clock").textContent = `${num(t / 60, 2)} h of ${num(S.run.times.at(-1) / 60, 1)}. Simulated ${f(z)} site, ${f("UTC")} UTC`; }
$("slider").oninput = e => { stop(); setCursor(+e.target.value); }; on("cursor", clock);
let timer = null; const stop = () => { clearInterval(timer); timer = null; $("play").textContent = tr("Play"); document.body.classList.add("paused"); };
$("play").onclick = () => { if (timer) return stop(); if (!S.run) return; if (S.i >= S.run.times.length - 1) setCursor(0); $("play").textContent = tr("Pause"); document.body.classList.remove("paused"); timer = setInterval(() => { if (document.hidden) return; if (S.i >= S.run.times.length - 1) return stop(); setCursor(S.i + 1); }, +$("speed").value); };
$("speed").onchange = () => { if (timer) { stop(); $("play").click(); } }; $("step").onclick = () => { stop(); setCursor(S.i + 1); }; document.body.classList.add("paused");

$("menu").onclick = () => { const o = $("nav").classList.toggle("open"); $("menu").setAttribute("aria-expanded", o); };
const theme = t => { document.documentElement.dataset.theme = t; $("theme").textContent = t === "dark" ? "Day" : "Night"; try { localStorage.setItem("rkef-theme", t); } catch { /* storage unavailable */ } };
$("theme").onclick = () => { theme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); show(); };
$("lang").onclick = () => { S.lang = S.lang === "en" ? "id" : "en"; $("lang").textContent = S.lang === "en" ? "ID" : "EN"; $("lang").title = S.lang === "en" ? "Bahasa Indonesia labels" : "English labels"; document.documentElement.lang = S.lang; $("mode").textContent = tr("Synthetic simulation"); $("step").textContent = tr("Step"); ui(); stop(); persist(); show(); };
onLink((ok, why) => { const l = $("link"); l.textContent = ok ? "Online" : why === "timeout" ? "No answer" : "Offline"; l.className = "link " + (ok ? "ok" : "bad"); });
addEventListener("offline", () => { $("link").textContent = "Offline"; $("link").className = "link bad"; }); addEventListener("online", () => api.health({ timeout: 8000 }).catch(() => {}));
addEventListener("hashchange", show);

export async function boot() {
  try { theme(localStorage.getItem("rkef-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")); } catch { theme("light"); }
  $("view").replaceChildren(el("div", { class: "card empty" }, el("h2", {}, "Connecting to the simulation service"), el("p", {}, "A sleeping instance can take up to a minute to answer.")));
  try {
    S.cfg = await api.config(); $("line").textContent = S.cfg.line; $("mode").textContent = S.cfg.mode === "SIMULATION" ? "Synthetic simulation" : `${human(S.cfg.mode.toLowerCase())} mode, synthetic data`;
    const p = restore(); S.draft = draftFrom(S.cfg.presets[0]); if (p?.draft?.plant) { try { S.draft = merge(S.draft, p.draft); S.draft.events = p.draft.events || []; } catch { /* old draft shape */ } } S.saved = p?.saved || {}; if (p?.lang === "id") { S.lang = "en"; $("lang").click(); }
    await refreshRuns(); const last = S.runs.find(r => r.status === "done"); if (last) await openRun(last.id); else show();
  } catch (e) { if (e.status === 401) { askKey(); } S.cfg = null; show(); if (!(e instanceof ApiFail)) console.error(e); }
}
boot();
export { at, emit };
