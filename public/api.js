// One place for every network call: timeouts, typed errors, retry on cold start, and no late answers after a cancel.
const BASE = (window.__RKEF__?.API_BASE_URL || "").replace(/\/+$/, "");
export const API_BASE = BASE;
const listeners = new Set();
let online = true;
export const onLink = f => { listeners.add(f); return () => listeners.delete(f); };
const setLink = (v, why) => { if (v !== online || why) { online = v; listeners.forEach(f => f(v, why)); } };
export class ApiFail extends Error { constructor(m, o = {}) { super(m); Object.assign(this, o); } }
let key = "";
try { key = sessionStorage.getItem("rkef-key") || ""; } catch { /* private mode */ }
export const setKey = k => { key = k; try { sessionStorage.setItem("rkef-key", k); } catch { /* private mode */ } };

export async function call(method, path, body, { timeout = 90000, signal, raw = false, headers = {} } = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort("timeout"), timeout);
  signal?.addEventListener("abort", () => ctl.abort("cancelled"), { once: true });
  let r;
  try {
    r = await fetch(BASE + path, { method, signal: ctl.signal, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(key ? { "X-API-Key": key } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  } catch (e) {
    if (signal?.aborted) throw new ApiFail("Request cancelled", { code: "CANCELLED" });
    setLink(false, ctl.signal.reason === "timeout" ? "timeout" : "network");
    throw new ApiFail(ctl.signal.reason === "timeout" ? "The service did not answer in time. A sleeping instance needs up to a minute: try again." : `Cannot reach the service at ${BASE || "this address"}. Check that it is running and that this page's origin is in ALLOWED_ORIGINS.`, { code: "OFFLINE" });
  } finally { clearTimeout(t); }
  setLink(true);
  if (!r.ok) {
    let e = {}; try { e = (await r.json()).error || {}; } catch { /* not JSON */ }
    throw new ApiFail([e.detail || `Service answered ${r.status}`, e.remediation].filter(Boolean).join(". ").replace(/\.\./g, "."), { status: r.status, ...e });
  }
  return raw ? r : r.json();
}
const get = (p, o) => call("GET", p, null, o), post = (p, b, o) => call("POST", p, b, o);
const q = o => { const s = new URLSearchParams(Object.entries(o).filter(([, v]) => v != null)).toString(); return s ? "?" + s : ""; };
export const api = {
  health: o => get("/health", o),
  config: () => get("/api/v1/config"),
  runs: () => get("/api/v1/runs"),
  createRun: (s, key_) => post("/api/v1/runs", s, { headers: { "Idempotency-Key": key_ } }),
  run: id => get(`/api/v1/runs/${id}`),
  result: (id, version, o) => get(`/api/v1/runs/${id}/result${q({ version })}`, o),
  cancel: id => post(`/api/v1/runs/${id}/cancel`),
  events: (id, b) => post(`/api/v1/runs/${id}/events`, b),
  replay: (id, t_min) => get(`/api/v1/runs/${id}/replay${q({ t_min })}`),
  forecast: (id, b) => post(`/api/v1/runs/${id}/forecast`, b, { timeout: 180000 }),
  mpc: (id, b) => post(`/api/v1/runs/${id}/mpc/solve`, b, { timeout: 180000 }),
  review: (rec, b) => post(`/api/v1/recommendations/${rec}/review`, b),
  recs: id => get(`/api/v1/runs/${id}/recommendations`),
  observer: id => get(`/api/v1/runs/${id}/observer`),
  reconcile: (id, gross) => get(`/api/v1/runs/${id}/reconcile${q({ gross })}`),
  field: (id, i, cell, o) => get(`/api/v1/runs/${id}/field${q({ i, cell })}`, o),
  economics: (id, b) => post(`/api/v1/runs/${id}/economics`, b),
  models: () => get("/api/v1/models"),
  literature: () => get("/api/v1/literature"),
  thermo: () => get("/api/v1/thermo"),
  statics: b => post("/api/v1/static", b),
  blend: b => post("/api/v1/blend", b),
  templates: () => get("/api/v1/templates"),
  template: n => call("GET", `/api/v1/templates/${n}`, null, { raw: true }).then(r => r.text()),
  importCheck: b => post("/api/v1/import/validate", b),
  exportRun: (id, format) => call("GET", `/api/v1/runs/${id}/export${q({ format })}`, null, { raw: true }).then(r => r.blob()),
};
// bounded polling with back-off; a gap longer than 15 s is shown as stale by the caller
export async function follow(id, onTick, signal) {
  let wait = 500, fails = 0;
  for (;;) {
    if (signal.aborted) throw new ApiFail("Cancelled", { code: "CANCELLED" });
    try { const s = await api.run(id); fails = 0; onTick(s); if (!["queued", "running"].includes(s.status)) return s; }
    catch (e) { if (e.status || ++fails > 8) throw e; onTick({ status: "reconnecting", progress: null, gap: fails }); wait = Math.min(wait * 2, 8000); }
    await new Promise(r => setTimeout(r, wait)); if (!fails) wait = Math.min(wait + 150, 1500);
  }
}
