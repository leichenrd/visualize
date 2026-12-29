// Deterministic Single Source of Truth simulation model for "el-nino" (3D Physical CAD Studio).
// Imported by model.test.mjs and embedded verbatim into the standalone HTML via build.mjs.

export const VARIANTS = {
  el_nino: { name: "el_nino", label: "El Niño", tradeWindPct: 20, warmWaterVolPct: 100 },
  normal: { name: "normal", label: "Normal", tradeWindPct: 100, warmWaterVolPct: 100 },
  la_nina: { name: "la_nina", label: "La Niña", tradeWindPct: 140, warmWaterVolPct: 100 },
};

export const BASE_VARIANT = "el_nino";

function clamp(v, lo, hi) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

function cleanZero(n) {
  return Object.is(n, -0) ? 0 : n;
}

/**
 * Pure deterministic equatorial Pacific ENSO coupled ocean-atmosphere model.
 * @param {{ tradeWindPct?: number, warmWaterVolPct?: number }} [params]
 * @param {string} [variant]
 * @param {number} [t]
 */
export function simModel(params = {}, variant = BASE_VARIANT, t = 0) {
  const spec = VARIANTS[variant] || VARIANTS[BASE_VARIANT];
  const rawWind =
    params && params.tradeWindPct != null ? params.tradeWindPct : spec.tradeWindPct;
  const rawWwv =
    params && params.warmWaterVolPct != null ? params.warmWaterVolPct : spec.warmWaterVolPct;

  const tradeWindPct = Math.round(clamp(rawWind, -20, 150));
  const warmWaterVolPct = Math.round(clamp(rawWwv, 75, 125));
  const timeSec = Number.isFinite(Number(t)) ? Number(t) : 0;

  const windNorm = (100 - tradeWindPct) / 80;
  const wwvNorm = (warmWaterVolPct - 100) / 25;

  const nino34AnomC = cleanZero(Number((2.2 * windNorm + 0.45 * wwvNorm).toFixed(1)));
  const eastSstC = Number((22.5 + 2.2 * windNorm + 0.45 * wwvNorm).toFixed(1));
  const westSstC = Number((29.5 - 0.35 * windNorm + 0.25 * wwvNorm).toFixed(1));

  const meanThermoM = 108 + 24 * wwvNorm;
  const tiltHalfM = clamp(62 * (tradeWindPct / 100), -18, 92);
  const thermoWestM = Math.round(clamp(meanThermoM + tiltHalfM, 45, 220));
  const thermoEastM = Math.round(clamp(meanThermoM - tiltHalfM, 20, 180));
  const thermoTiltM = thermoWestM - thermoEastM;

  const sshTiltCm = Math.round(clamp(48 * (tradeWindPct / 100), -12, 76));
  const upwellingPct = Math.round(
    clamp(100 + 0.85 * (tradeWindPct - 100) - 0.55 * (warmWaterVolPct - 100), 5, 165),
  );

  const rainShift = Number(clamp(0.18 + 0.44 * windNorm + 0.06 * wwvNorm, 0.08, 0.88).toFixed(3));
  const phase = nino34AnomC >= 0.5 ? "El Niño" : nino34AnomC <= -0.5 ? "La Niña" : "Neutral";

  return {
    variant: variant in VARIANTS ? variant : BASE_VARIANT,
    tradeWindPct,
    warmWaterVolPct,
    nino34AnomC,
    eastSstC,
    westSstC,
    thermoWestM,
    thermoEastM,
    thermoTiltM,
    sshTiltCm,
    upwellingPct,
    rainShift,
    phase,
    timeSec,
  };
}
