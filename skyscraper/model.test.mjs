import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { VARIANTS, simModel } from "./model.mjs";

describe("skyscraper structural & aerodynamic simulation model", () => {
  it("is deterministic and returns finite bounded outputs across variants and t", () => {
    const a = simModel({ progressPct: 100, windKmh: 90 }, "damped");
    const b = simModel({ progressPct: 100, windKmh: 90 }, "damped", 0);
    const c = simModel({ progressPct: 100, windKmh: 90 }, "undamped", 1.5);
    assert.deepEqual(a, b);
    for (const out of [a, c]) {
      for (const [k, v] of Object.entries(out)) {
        if (typeof v === "number") {
          assert.ok(Number.isFinite(v), `Non-finite ${k}: ${v}`);
        }
      }
    }
    assert.equal(a.variant, "damped");
    assert.equal(c.variant, "undamped");
    assert.ok(a.swayPhase >= -1 && a.swayPhase <= 1);
    assert.ok(c.damperPhase >= -1 && c.damperPhase <= 1);
  });

  it("clamps extreme or invalid inputs without NaN or Infinity", () => {
    const low = simModel({ progressPct: -100, windKmh: -50, damperMassTons: -200 }, "damped");
    const high = simModel({ progressPct: 500, windKmh: 999, damperMassTons: 9999 }, "undamped");
    const bad = simModel(
      { progressPct: Number.NaN, windKmh: Number.POSITIVE_INFINITY, damperMassTons: Number.NaN },
      "unknown",
      Number.NaN,
    );
    for (const out of [low, high, bad]) {
      for (const [k, v] of Object.entries(out)) {
        if (typeof v === "number") {
          assert.ok(Number.isFinite(v), `Non-finite ${k}: ${v}`);
        }
      }
    }
    assert.equal(low.progressPct, 15);
    assert.equal(low.windKmh, 0);
    assert.equal(low.damperMassTons, 0);
    assert.equal(high.progressPct, 100);
    assert.equal(high.windKmh, 160);
    assert.equal(high.damperMassTons, 800);
    assert.equal(bad.variant, "damped");
  });

  it("maintains physical monotonicity across progress, wind speed, and damper mass", () => {
    const p18 = simModel({ progressPct: 18, windKmh: 90 }, "damped");
    const p42 = simModel({ progressPct: 42, windKmh: 90 }, "damped");
    const p68 = simModel({ progressPct: 68, windKmh: 90 }, "damped");
    const p100 = simModel({ progressPct: 100, windKmh: 90 }, "damped");

    assert.ok(p42.builtHeightM > p18.builtHeightM);
    assert.ok(p68.builtHeightM > p42.builtHeightM);
    assert.ok(p100.builtHeightM > p68.builtHeightM);
    assert.ok(p42.gravityLoadKt > p18.gravityLoadKt);
    assert.ok(p68.gravityLoadKt > p42.gravityLoadKt);
    assert.ok(p100.gravityLoadKt > p68.gravityLoadKt);
    assert.ok(p68.coreFrac > p42.coreFrac);
    assert.ok(p68.frameFrac > p42.frameFrac);
    assert.ok(p100.facadeFrac > p68.facadeFrac);

    const w40 = simModel({ progressPct: 100, windKmh: 40 }, "damped");
    const w90 = simModel({ progressPct: 100, windKmh: 90 }, "damped");
    const w140 = simModel({ progressPct: 100, windKmh: 140 }, "damped");
    assert.ok(w90.windPressureKpa > w40.windPressureKpa);
    assert.ok(w140.windPressureKpa > w90.windPressureKpa);
    assert.ok(w90.topSwayCm > w40.topSwayCm);
    assert.ok(w140.topSwayCm > w90.topSwayCm);

    const d0 = simModel({ progressPct: 100, windKmh: 140, damperMassTons: 0 }, "damped");
    const d300 = simModel({ progressPct: 100, windKmh: 140, damperMassTons: 300 }, "damped");
    const d600 = simModel({ progressPct: 100, windKmh: 140, damperMassTons: 600 }, "damped");
    assert.ok(d300.dampingPct > d0.dampingPct);
    assert.ok(d600.dampingPct > d300.dampingPct);
    assert.ok(d300.dynamicReductionPct > d0.dynamicReductionPct);
    assert.ok(d600.dynamicReductionPct > d300.dynamicReductionPct);
    assert.ok(d300.topSwayCm < d0.topSwayCm);
    assert.ok(d600.topSwayCm < d300.topSwayCm);
  });

  it("matches exact reference numbers cited in narration and telemetry", () => {
    const damped90 = simModel({ progressPct: 100, windKmh: 90 }, "damped");
    assert.equal(damped90.builtHeightM, 320);
    assert.equal(damped90.gravityLoadKt, 180);
    assert.equal(damped90.dampingPct, 4.4);
    assert.equal(damped90.topSwayCm, 22);
    assert.equal(damped90.windPressureKpa, 0.38);

    const undamped90 = simModel({ progressPct: 100, windKmh: 90 }, "undamped");
    assert.equal(undamped90.dampingPct, 1.5);
    assert.equal(undamped90.topSwayCm, 30);

    const damped140 = simModel({ progressPct: 100, windKmh: 140 }, "damped");
    assert.equal(damped140.topSwayCm, 52);
    assert.equal(damped140.dynamicReductionPct, 42);
    assert.equal(damped140.windPressureKpa, 0.93);

    const undamped140 = simModel({ progressPct: 100, windKmh: 140 }, "undamped");
    assert.equal(undamped140.topSwayCm, 73);

    const baseStep = simModel({ progressPct: 18, windKmh: 40 }, "damped");
    assert.equal(baseStep.builtHeightM, 0);
    assert.equal(baseStep.topSwayCm, 0);
    assert.equal(baseStep.gravityLoadKt, 11.5);
  });

  it("satisfies the Storm test tryOut challenge only when undamped in a >=140 km/h gale", () => {
    const challenge = (sim) => sim.damperMassTons === 0 && sim.windKmh >= 140 && sim.progressPct >= 95;
    assert.equal(challenge(simModel({ progressPct: 100, windKmh: 110 }, "damped")), false);
    assert.equal(challenge(simModel({ progressPct: 100, windKmh: 140 }, "damped")), false);
    assert.equal(challenge(simModel({ progressPct: 100, windKmh: 110 }, "undamped")), false);

    const passed = simModel({ progressPct: 100, windKmh: 140 }, "undamped");
    assert.equal(challenge(passed), true);
    assert.ok(passed.topSwayCm > 70);
    assert.ok(VARIANTS.damped.damperMassTons === 600 && VARIANTS.undamped.damperMassTons === 0);
  });
});
