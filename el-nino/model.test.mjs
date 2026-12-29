import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { VARIANTS, simModel } from "./model.mjs";

describe("el-nino coupled ocean-atmosphere simulation model", () => {
  it("is deterministic and returns finite bounded outputs across all variants and time t", () => {
    for (const v of Object.keys(VARIANTS)) {
      const a = simModel({}, v);
      const b = simModel({}, v);
      const c = simModel({}, v, 4.5);
      assert.deepEqual(a, b);
      assert.equal(a.nino34AnomC, c.nino34AnomC);
      assert.equal(a.upwellingPct, c.upwellingPct);
      for (const [key, val] of Object.entries(a)) {
        if (typeof val === "number") {
          assert.ok(Number.isFinite(val), `Expected finite ${key} for ${v}, got ${val}`);
          assert.ok(!Object.is(val, -0), `Expected no -0 for ${key} in ${v}`);
        }
      }
      assert.ok(a.thermoWestM >= 45 && a.thermoWestM <= 220);
      assert.ok(a.thermoEastM >= 20 && a.thermoEastM <= 180);
      assert.ok(a.upwellingPct >= 5 && a.upwellingPct <= 165);
      assert.ok(a.rainShift >= 0.08 && a.rainShift <= 0.88);
    }
  });

  it("clamps extreme or invalid inputs without NaN, Infinity, or -0", () => {
    const low = simModel({ tradeWindPct: -999, warmWaterVolPct: -50 }, "el_nino");
    const high = simModel({ tradeWindPct: 999, warmWaterVolPct: 500 }, "la_nina");
    const bad = simModel(
      { tradeWindPct: Number.NaN, warmWaterVolPct: Number.POSITIVE_INFINITY },
      "unknown",
    );
    for (const out of [low, high, bad]) {
      for (const [k, v] of Object.entries(out)) {
        if (typeof v === "number") {
          assert.ok(Number.isFinite(v), `Non-finite ${k}: ${v}`);
          assert.ok(!Object.is(v, -0), `Negative zero ${k}: ${v}`);
        }
      }
    }
    assert.equal(low.tradeWindPct, -20);
    assert.equal(low.warmWaterVolPct, 75);
    assert.equal(high.tradeWindPct, 150);
    assert.equal(high.warmWaterVolPct, 125);
  });

  it("enforces physical directionality for trade winds and basin heat content", () => {
    const burst = simModel({ tradeWindPct: -20, warmWaterVolPct: 100 }, "el_nino");
    const elNino = simModel({ tradeWindPct: 20, warmWaterVolPct: 100 }, "el_nino");
    const normal = simModel({ tradeWindPct: 100, warmWaterVolPct: 100 }, "normal");
    const laNina = simModel({ tradeWindPct: 140, warmWaterVolPct: 100 }, "la_nina");

    // Stronger westward trade winds -> cooler east/Nino3.4, steeper tilt, stronger upwelling, westward rain
    assert.ok(burst.nino34AnomC > elNino.nino34AnomC);
    assert.ok(elNino.nino34AnomC > normal.nino34AnomC);
    assert.ok(normal.nino34AnomC > laNina.nino34AnomC);

    assert.ok(laNina.thermoWestM > normal.thermoWestM);
    assert.ok(normal.thermoWestM > elNino.thermoWestM);
    assert.ok(laNina.thermoEastM < normal.thermoEastM);
    assert.ok(normal.thermoEastM < elNino.thermoEastM);
    assert.ok(laNina.thermoTiltM > normal.thermoTiltM);
    assert.ok(normal.thermoTiltM > elNino.thermoTiltM);

    assert.ok(laNina.sshTiltCm > normal.sshTiltCm);
    assert.ok(normal.sshTiltCm > elNino.sshTiltCm);
    assert.ok(laNina.upwellingPct > normal.upwellingPct);
    assert.ok(normal.upwellingPct > elNino.upwellingPct);
    assert.ok(elNino.rainShift > normal.rainShift);
    assert.ok(normal.rainShift > laNina.rainShift);

    // Higher warm water volume -> warmer Nino3.4, deeper mean thermocline, weaker cold upwelling
    const lowWwv = simModel({ tradeWindPct: 100, warmWaterVolPct: 75 }, "normal");
    const highWwv = simModel({ tradeWindPct: 100, warmWaterVolPct: 125 }, "normal");
    assert.ok(highWwv.nino34AnomC > lowWwv.nino34AnomC);
    assert.ok(highWwv.thermoWestM > lowWwv.thermoWestM);
    assert.ok(highWwv.thermoEastM > lowWwv.thermoEastM);
    assert.ok(highWwv.upwellingPct < lowWwv.upwellingPct);
  });

  it("matches exact default telemetry numbers cited in narration", () => {
    const elNino = simModel({}, "el_nino");
    assert.equal(elNino.tradeWindPct, 20);
    assert.equal(elNino.nino34AnomC, 2.2);
    assert.equal(elNino.eastSstC, 24.7);
    assert.equal(elNino.thermoWestM, 120);
    assert.equal(elNino.thermoEastM, 96);
    assert.equal(elNino.upwellingPct, 32);
    assert.equal(elNino.phase, "El Niño");

    const normal = simModel({}, "normal");
    assert.equal(normal.tradeWindPct, 100);
    assert.equal(normal.nino34AnomC, 0);
    assert.equal(normal.eastSstC, 22.5);
    assert.equal(normal.thermoWestM, 170);
    assert.equal(normal.thermoEastM, 46);
    assert.equal(normal.sshTiltCm, 48);
    assert.equal(normal.upwellingPct, 100);
    assert.equal(normal.phase, "Neutral");

    const laNina = simModel({}, "la_nina");
    assert.equal(laNina.tradeWindPct, 140);
    assert.equal(laNina.nino34AnomC, -1.1);
    assert.equal(laNina.thermoWestM, 195);
    assert.equal(laNina.thermoEastM, 21);
    assert.equal(laNina.upwellingPct, 134);
    assert.equal(laNina.phase, "La Niña");
  });

  it("satisfies the interactive micro-challenge only in strong La Niña conditions", () => {
    const challenge = (sim) =>
      sim.tradeWindPct >= 130 && sim.nino34AnomC <= -0.8 && sim.upwellingPct >= 125;

    assert.equal(challenge(simModel({}, "el_nino")), false);
    assert.equal(challenge(simModel({}, "normal")), false);
    assert.equal(challenge(simModel({}, "la_nina")), true);
    assert.equal(challenge(simModel({ tradeWindPct: 130 }, "el_nino")), true);
    assert.equal(challenge(simModel({ tradeWindPct: 125 }, "el_nino")), false);
  });
});
