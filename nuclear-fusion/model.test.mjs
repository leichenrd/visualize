import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BASE_VARIANT, VARIANTS, simModel } from "./model.mjs";

describe("nuclear-fusion D-T tokamak simulation model", () => {
  it("is deterministic and returns finite bounded outputs across variants", () => {
    for (const v of Object.keys(VARIANTS)) {
      const a = simModel({}, v, 0);
      const b = simModel({}, v, 12.5);
      assert.deepEqual(a, b);
      for (const [k, val] of Object.entries(a)) {
        if (typeof val === "number") {
          assert.ok(Number.isFinite(val), `Expected finite ${k} for ${v}, got ${val}`);
        }
      }
      assert.ok(a.tempNorm >= 0 && a.tempNorm <= 1);
      assert.ok(a.fieldNorm >= 0 && a.fieldNorm <= 1);
      assert.ok(a.fusionNorm >= 0 && a.fusionNorm <= 1);
      assert.ok(a.alphaHeatPct >= 0 && a.alphaHeatPct <= 100);
    }
    assert.equal(simModel({}, "nonexistent").variant, BASE_VARIANT);
  });

  it("clamps extreme and invalid inputs cleanly without NaN or Infinity", () => {
    const low = simModel({ tempMK: -100, fieldT: 0.1 }, "standard");
    const high = simModel({ tempMK: 5000, fieldT: 99 }, "highfield");
    const bad = simModel({ tempMK: Number.NaN, fieldT: Number.POSITIVE_INFINITY }, "unknown");

    for (const out of [low, high, bad]) {
      for (const [k, val] of Object.entries(out)) {
        if (typeof val === "number") {
          assert.ok(Number.isFinite(val), `Non-finite ${k}: ${val}`);
        }
      }
    }
    assert.equal(low.tempMK, 40);
    assert.equal(low.fieldT, 3.0);
    assert.equal(high.tempMK, 240);
    assert.equal(high.fieldT, 12.0);
  });

  it("conserves the 20% alpha / 80% neutron D-T energy partition", () => {
    for (const fieldT of [5.3, 8.0, 10.0, 12.0]) {
      for (const tempMK of [60, 100, 150, 200]) {
        const s = simModel({ fieldT, tempMK });
        assert.ok(
          Math.abs(s.alphaMW + s.neutronMW - s.fusionMW) <= 0.25,
          `Energy sum mismatch at ${fieldT}T, ${tempMK}MK: ${s.alphaMW} + ${s.neutronMW} != ${s.fusionMW}`,
        );
        if (s.fusionMW > 1) {
          const alphaFrac = s.alphaMW / s.fusionMW;
          const neutronFrac = s.neutronMW / s.fusionMW;
          assert.ok(Math.abs(alphaFrac - 0.2) < 0.02, `Expected ~20% alpha, got ${alphaFrac}`);
          assert.ok(Math.abs(neutronFrac - 0.8) < 0.02, `Expected ~80% neutron, got ${neutronFrac}`);
        }
      }
    }
  });

  it("obeys physical directionality with magnetic field and temperature", () => {
    const fLow = simModel({ fieldT: 4.0, tempMK: 150 });
    const fMid = simModel({ fieldT: 5.3, tempMK: 150 });
    const fHigh = simModel({ fieldT: 10.0, tempMK: 150 });

    assert.ok(fMid.magPressureMPa > fLow.magPressureMPa);
    assert.ok(fHigh.magPressureMPa > fMid.magPressureMPa);
    assert.ok(fMid.fusionMW > fLow.fusionMW);
    assert.ok(fHigh.fusionMW > fMid.fusionMW);
    assert.ok(fHigh.gainQ > fMid.gainQ);
    assert.ok(fHigh.alphaHeatPct > fMid.alphaHeatPct);

    const t40 = simModel({ fieldT: 10.0, tempMK: 40 });
    const t100 = simModel({ fieldT: 10.0, tempMK: 100 });
    const t150 = simModel({ fieldT: 10.0, tempMK: 150 });
    const t185 = simModel({ fieldT: 10.0, tempMK: 185 });

    assert.ok(t100.fusionMW > t40.fusionMW);
    assert.ok(t150.fusionMW > t100.fusionMW);
    assert.ok(t185.fusionMW > t150.fusionMW);
    assert.ok(t185.gainQ > t150.gainQ);
  });

  it("matches benchmark regimes and alpha self-heating physics", () => {
    const stdCool = simModel({ tempMK: 75 }, "standard");
    const stdHot = simModel({ tempMK: 150 }, "standard");
    const htsCool = simModel({ tempMK: 75 }, "highfield");
    const htsHot = simModel({ tempMK: 150 }, "highfield");

    console.log("BENCHMARK stdCool (5.3T, 75MK):", {
      fusionMW: stdCool.fusionMW,
      gainQ: stdCool.gainQ,
      alphaHeatPct: stdCool.alphaHeatPct,
      regime: stdCool.regime,
    });
    console.log("BENCHMARK stdHot (5.3T, 150MK):", {
      fusionMW: stdHot.fusionMW,
      gainQ: stdHot.gainQ,
      alphaHeatPct: stdHot.alphaHeatPct,
      regime: stdHot.regime,
    });
    console.log("BENCHMARK htsCool (10.0T, 75MK):", {
      fusionMW: htsCool.fusionMW,
      gainQ: htsCool.gainQ,
      alphaHeatPct: htsCool.alphaHeatPct,
      regime: htsCool.regime,
    });
    console.log("BENCHMARK htsHot (10.0T, 150MK):", {
      fusionMW: htsHot.fusionMW,
      gainQ: htsHot.gainQ,
      alphaHeatPct: htsHot.alphaHeatPct,
      regime: htsHot.regime,
    });

    assert.ok(stdCool.gainQ < 1.0, `Expected stdCool Q < 1, got ${stdCool.gainQ}`);
    assert.ok(stdHot.gainQ >= 1.2 && stdHot.gainQ <= 3.0, `Expected stdHot Q ~1.5-2.2, got ${stdHot.gainQ}`);
    assert.ok(htsCool.gainQ < 10.0, `Expected htsCool Q < 10, got ${htsCool.gainQ}`);
    assert.ok(htsHot.gainQ >= 10.0, `Expected htsHot Q >= 10, got ${htsHot.gainQ}`);
    assert.ok(htsHot.alphaHeatPct >= 70, `Expected htsHot alphaHeatPct >= 70, got ${htsHot.alphaHeatPct}`);
  });

  it("satisfies the interactive micro-challenge only when both high field and fusion temp are reached", () => {
    const check = (sim) => sim.fieldT >= 9.5 && sim.tempMK >= 140 && sim.gainQ >= 10;
    assert.equal(check(simModel({ tempMK: 75 }, "standard")), false);
    assert.equal(check(simModel({ tempMK: 150 }, "standard")), false);
    assert.equal(check(simModel({ tempMK: 75 }, "highfield")), false);
    assert.equal(check(simModel({ tempMK: 120 }, "highfield")), false);
    assert.equal(check(simModel({ tempMK: 140 }, "highfield")), true);
    assert.equal(check(simModel({ tempMK: 150 }, "highfield")), true);
    assert.equal(check(simModel({ tempMK: 240 }, "highfield")), true);
  });
});
