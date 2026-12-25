import { chartKeys } from "./overview.js"; import { el, head, select } from "../ui.js"; import { lab } from "../state.js";
const SETS = {
  "Feed & dryer": [["wet_tph", "dry_tph"], ["moisture_in", "moisture_out"], ["evap_tph"], ["hgg_mw"], ["dryer_Tin", "dryer_Tout"], ["ore_Ni"], ["ore_Fe"], ["ni_feed_tph"]],
  Kiln: [["kiln_mw_sp", "burner_mw", "hgg_mw"], ["calcine_T", "bed_Tmax"], ["gas_Tmax"], ["offgas_T"], ["calcine_tph"], ["calc_C"], ["calc_Nimet"], ["calc_Femet"], ["calc_Fe2", "calc_Fe3"], ["calc_Ored"], ["calc_LOI"], ["og_CO2", "og_O2", "og_CO"], ["shell_mw", "heat_resid"], ["shell_Tmax"], ["fill_max"], ["res_h"], ["gas_v"], ["dust_tph"], ["dustbin_t"], ["torque_idx"], ["carbon_tph", "flux_tph"], ["rpm"]],
  Transfer: [["transit_t", "bin_t"], ["bin_T"], ["charge_tph", "melt_tph", "calcine_tph"], ["holdback"]],
  Furnace: [["ef_mw"], ["slag_T", "liq_T", "metal_T"], ["superheat"], ["bank_t"], ["bank_T", "freeboard_T"], ["z_metal", "z_slag", "z_bank"], ["slag_inv", "metal_inv"], ["char_kg"], ["visc"], ["cond"], ["settle_min"], ["I_kA"], ["R_mohm"], ["pf"], ["mva"], ["arc_pct"], ["freeze_mm"], ["q_side", "q_roof", "q_hearth"], ["hearth_T"]],
  "Metal and slag": [["m_Ni", "make_grade"], ["m_Fe"], ["m_Co"], ["m_C", "m_Si", "m_Cr"], ["m_P", "m_S"], ["s_SiO2", "s_MgO"], ["s_FeO", "s_Al2O3", "s_CaO", "s_Cr2O3"], ["s_SM"], ["s_Ni", "s_Nidis", "s_Nient"], ["alloy_tph", "slag_tph"], ["ni_tph"]],
  "KPIs and totals": [["rec_inst"], ["kwh_t_calc"], ["kwh_t_ni"], ["gj_t_dry"], ["co2_tph"], ["co2_t_ni"], ["so2_kgph"], ["c_ore_dry", "c_calcine", "c_slag"], ["c_metal"], ["c_ni"], ["c_mwh"], ["c_co2"]],
};
let pick = "Kiln";
export default function (root, { S, on }) {
  const g = el("div", { class: "grid" }); let C = [];
  const draw = () => { C = SETS[pick].map(k => chartKeys(S, k, { title: k.map(lab).join(", "), h: 200, w: 410 })); g.replaceChildren(...C.map(c => el("section", { class: "card c4" }, c))); f(); };
  root.append(head("All trends", "Every recorded variable. Click a chart to move the time cursor.", select(Object.keys(SETS), pick, v => { pick = v; draw(); })), g); const f = () => C.forEach(c => c.cursor(S.run.times[S.i])); on("cursor", f); draw();
}
