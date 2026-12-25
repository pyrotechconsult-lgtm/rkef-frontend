// Small DOM helpers. Text always goes through textContent.
export const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== "string") e[k] = v; else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
const NS = "http://www.w3.org/2000/svg";
export const sv = (tag, props = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) if (v != null) k.startsWith("on") ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  for (const c of kids.flat(3)) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
export const unit = u => (u || "").replace("degC", "°C").replace("CO2", "CO₂").replace(/^-$/, "").replace("mOhm", "mΩ").replace("Pa.s", "Pa·s");
export function num(v, d) {
  if (v == null || !Number.isFinite(+v)) return "n/a";
  v = +v; const a = Math.abs(v); if (a === 0) return "0";
  if (d == null) d = a >= 1000 ? 0 : a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 3 : 4;
  if (a < 5e-5) return v > 0 ? "<0.0001" : ">-0.0001";
  return v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}
const SUBS = "₀₁₂₃₄₅₆₇₈₉"; export const chem = t => typeof t === "string" ? t.replace(/(SiO2|Al2O3|Cr2O3|CO2|H2O|TiO2|SO2|P2O5|Fe2O3|Fe3O4)(?![\w])/g, m => m.replace(/\d/g, d => SUBS[d])) : t;
export const val = (v, u, d) => v == null ? "n/a" : `${num(v, d)}${unit(u) ? " " + unit(u) : ""}`;
export const head = (title, sub, ...right) => el("div", { class: "head" }, el("h1", {}, title), sub && el("p", {}, sub), right.length ? el("div", { class: "right" }, right) : null);
export const card = (span, title, sub, ...kids) => el("section", { class: `card c${span}` }, title && el("h2", {}, title), sub && el("p", { class: "sub" }, sub), kids);
export const dl = rows => el("dl", { class: "dl" }, rows.filter(Boolean).map(([k, v]) => [el("dt", {}, chem(k)), el("dd", {}, v)]));
export function table(cols, rows, { sum, cls } = {}) {
  return el("div", { class: "scroll" }, el("table", { class: cls }, el("thead", {}, el("tr", {}, cols.map(c => el("th", { class: c.t ? "t" : "", scope: "col" }, chem(c.h))))),
    el("tbody", {}, rows.map((r, i) => el("tr", { class: sum && i >= rows.length - sum ? "sum" : "" }, cols.map(c => { const v = c.f(r, i); return el("td", { class: c.t ? "t" : "" }, v == null ? "n/a" : chem(v)); }))))));
}
export function toast(msg, ok = false, action) {
  const t = document.getElementById("toast"); const d = el("div", { class: ok ? "ok" : "" }, msg, action && el("button", { class: "btn small", onclick: () => { d.remove(); action.run(); } }, action.label)); t.append(d);
  setTimeout(() => d.remove(), ok ? 4500 : 11000); while (t.children.length > 4) t.firstChild.remove();
}
export function dialog(title, ...kids) {
  const d = document.getElementById("dlg"); d.replaceChildren(el("h2", {}, title), ...kids.flat(), el("div", { class: "row mt" }, el("button", { class: "btn", onclick: () => d.close() }, "Close"))); d.showModal(); return d;
}
export function save(name, data, type = "text/plain") {
  const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); const a = el("a", { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
export const tag = (t, c) => el("span", { class: "tag " + (c || "") }, ({ good: "✓ ", warning: "! ", serious: "▲ ", critical: "■ ", warn: "! ", crit: "■ " }[c] || "") + t);
export function field(label, input, hint) { const id = "f" + Math.random().toString(36).slice(2, 9); input.id ||= id; return el("div", { class: "f" }, el("label", { for: input.id }, chem(label)), input, hint && el("div", { class: "h" }, hint)); }
export function numberInput(value, { min, max, step = "any", onchange, placeholder } = {}) {
  const i = el("input", { type: "number", value: value ?? "", min, max, step, placeholder }); i.addEventListener("input", () => { i.classList.toggle("bad", !i.checkValidity()); if (i.checkValidity()) onchange?.(i.value === "" ? null : +i.value); }); return i;
}
export const select = (opts, value, onchange) => { const s = el("select", {}, opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return el("option", { value: v }, l); })); if (value != null) s.value = value; if (onchange) s.addEventListener("change", () => onchange(s.value)); return s; };
export const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export const human = s => ({ high_alumina_70: "70% alumina", fireclay_42: "42% alumina fireclay", magnesia_chrome: "Magnesia-chrome", magnesia_97: "97% magnesia", magnesia_carbon: "Magnesia-carbon", alumina_castable: "Alumina castable", insulating_brick: "Insulating brick", calcium_silicate: "Calcium silicate", mpc_physics: "MPC, physics only", mpc_hybrid: "MPC with residual model", local_pid: "Two PI loops", fixed: "Fixed set-points" }[s] || String(s).replace(/_/g, " ").replace(/^./, c => c.toUpperCase()));
