import assert from "node:assert/strict"; import test from "node:test"; import { chem, num, unit } from "../public/ui.js";
test("missing numbers are never shown as zero", () => { assert.equal(num(null), "n/a"); assert.equal(num(NaN), "n/a"); assert.equal(num(undefined), "n/a"); assert.equal(num(0), "0"); });
test("number format", () => { assert.equal(num(1234.5), "1,235"); assert.equal(num(18.68), "18.7"); assert.equal(num(0.147), "0.147"); assert.equal(num(1e-9), "<0.0001"); });
test("units and formulas", () => { assert.equal(unit("degC"), "°C"); assert.equal(chem("SiO2 and CO2"), "SiO₂ and CO₂"); assert.equal(chem("S001"), "S001"); });
