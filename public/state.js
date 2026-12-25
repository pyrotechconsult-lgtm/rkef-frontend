// Shared desk state. Line, run and time cursor survive every screen change.
export const S = { cfg: null, runs: [], run: null, runId: null, version: null, i: 0, sel: null, draft: null, dirty: false, lang: "en", job: null, models: null, thermo: null, compare: [], saved: {} };
const subs = { cursor: new Set(), run: new Set() };
export const on = (k, f) => { subs[k].add(f); return () => subs[k].delete(f); };
export const emit = k => subs[k].forEach(f => f());
export const at = (k, i = S.i) => S.run?.series?.[k]?.[i] ?? null;
export const meta = k => S.cfg?.series?.[k] || { label: k, unit: "", label_id: k };
const sub = t => t.replace(/CO2/g, "CO₂").replace(/SO2/g, "SO₂").replace(/SiO2/g, "SiO₂").replace(/Al2O3/g, "Al₂O₃").replace(/Cr2O3/g, "Cr₂O₃").replace(/\bO2\b/g, "O₂");
export const lab = k => sub(S.lang === "id" ? meta(k).label_id : meta(k).label);
export const snap = () => S.run?.snapshots?.[S.i];
export const setCursor = i => { const n = S.run?.times.length || 0; S.i = Math.max(0, Math.min(n - 1, i)); emit("cursor"); };
export const get = (o, p) => p.split(".").reduce((a, k) => a?.[k], o);
export const put = (o, p, v) => { const k = p.split("."), l = k.pop(); let a = o; for (const q of k) a = a[q] ??= {}; a[l] = v; };
export const merge = (a, b) => { for (const [k, v] of Object.entries(b || {})) { if (v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object") merge(a[k], v); else a[k] = structuredClone(v); } return a; };
export function draftFrom(preset) { const d = structuredClone(S.cfg.defaults); merge(d, preset?.scenario); d.events = []; return d; }
export const edit = (p, v) => { put(S.draft, p, v); S.dirty = true; document.getElementById("stale").hidden = !S.run; persist(); };
export function persist() { try { localStorage.setItem("rkef-desk", JSON.stringify({ draft: S.draft, saved: S.saved, lang: S.lang })); } catch { /* storage unavailable */ } }
export function restore() { try { return JSON.parse(localStorage.getItem("rkef-desk") || "null"); } catch { return null; } }
