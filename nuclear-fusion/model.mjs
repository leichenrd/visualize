// Deterministic Single Source of Truth D-T Tokamak Fusion Simulation Model.
// Imported by model.test.mjs and embedded verbatim into the standalone HTML via build.mjs.

export const VARIANTS = {
  standard: { label: "Standard Magnet (5.3 T)", fieldT: 5.3, tempMK: 150 },
  highfield: { label: "High-Field HTS (10 T)", fieldT: 10.0, tempMK: 150 },
};

export const BASE_VARIANT = "standard";

const MU0 = 4 * Math.PI * 1e-7; // T*m/A
const KEV_TO_MK = 11.6045; // 1 keV = 11.6045 million °C (approx. K -> °C offset negligible at 10^8 K)
const KEV_TO_J = 1.602176634e-16;
const E_FUS_MEV = 17.59;
const E_ALPHA_FRAC = 3.52 / E_FUS_MEV; // ~20.0%
const E_NEUTRON_FRAC = 14.07 / E_FUS_MEV; // ~80.0%
const E_FUS_J = E_FUS_MEV * 1e6 * 1.602176634e-19;
const VOLUME_M3 = 135; // Pilot-plant tokamak plasma volume (R ~ 3.3 m, a ~ 1.1 m, kappa ~ 1.7)
const AUX_HEAT_MW = 50; // External neutral-beam + RF heating power

function clamp(v, lo, hi) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Bosch-Hale (1992) parameterization for D(t,n)4He reactivity <sigma*v> in m^3/s.
 * Valid across 0.2 <= T_keV <= 100 keV.
 * @param {number} T_keV
 */
function boschHaleDT(T_keV) {
  const T = Math.max(0.5, T_keV);
  const BG = 34.3827;
  const MRC2 = 1124656;
  const C1 = 1.17302e-9;
  const C2 = 1.51361e-2;
  const C3 = 7.51886e-2;
  const C4 = 4.60643e-3;
  const C5 = 1.35000e-2;
  const C6 = -1.06750e-4;
  const C7 = 1.36600e-5;

  const denom = 1 + T * (C3 + T * (C5 + T * C7));
  const numer = T * (C2 + T * (C4 + T * C6));
  const theta = T / (1 - numer / denom);
  const xi = Math.pow((BG * BG) / (4 * theta), 1 / 3);
  const sigmaV_cm3s = C1 * theta * Math.sqrt(xi / (MRC2 * T * T * T)) * Math.exp(-3 * xi);
  return sigmaV_cm3s * 1e-6;
}

/**
 * Pure deterministic D-T tokamak simulation model.
 * @param {{ tempMK?: number, fieldT?: number }} [params]
 * @param {string} [variant]
 * @param {number} [_t]
 */
export function simModel(params = {}, variant = BASE_VARIANT, _t = 0) {
  const activeVariant = variant in VARIANTS ? variant : BASE_VARIANT;
  const spec = VARIANTS[activeVariant];

  const tempMK = Math.round(clamp(params?.tempMK ?? spec.tempMK, 40, 240));
  const fieldT = Number(clamp(params?.fieldT ?? spec.fieldT, 3.0, 12.0).toFixed(1));

  const tempKeV = Number((tempMK / KEV_TO_MK).toFixed(2));
  const T_eff_keV = 0.72 * (tempMK / KEV_TO_MK); // Volume-averaged core-peaked profile

  const magPressureMPaRaw = (fieldT * fieldT) / (2 * MU0) / 1e6;
  const beta = 0.025 * Math.pow(5.3 / fieldT, 0.35);
  const plasmaPressureMPaRaw = beta * magPressureMPaRaw;

  const density20Raw = (plasmaPressureMPaRaw * 1e6) / (2 * T_eff_keV * KEV_TO_J) / 1e20;
  const n_e = density20Raw * 1e20;
  const sigmaV_m3s = boschHaleDT(T_eff_keV);

  const fusionMW_raw = (0.25 * n_e * n_e * sigmaV_m3s * E_FUS_J * VOLUME_M3) / 1e6;
  const fusionMW = Number(fusionMW_raw.toFixed(1));
  const alphaMW = Number((fusionMW_raw * E_ALPHA_FRAC).toFixed(1));
  const neutronMW = Number((fusionMW_raw * E_NEUTRON_FRAC).toFixed(1));

  const gainQ = Number((fusionMW_raw / AUX_HEAT_MW).toFixed(1));
  const alphaHeatPct = Math.round((alphaMW / (AUX_HEAT_MW + alphaMW)) * 100);

  const regime =
    gainQ < 1
      ? "Sub-breakeven"
      : gainQ < 5
        ? "Breakeven"
        : gainQ < 10
          ? "Burning"
          : "Net-gain burn";

  const tempNorm = Number(clamp((tempMK - 40) / 200, 0, 1).toFixed(4));
  const fieldNorm = Number(clamp((fieldT - 3.0) / 9.0, 0, 1).toFixed(4));
  const fusionNorm = Number(
    clamp(Math.log10(1 + fusionMW_raw) / Math.log10(1 + 900), 0, 1).toFixed(4),
  );
  const plasmaSpin = Number((0.65 + 1.35 * tempNorm + 0.55 * fieldNorm).toFixed(3));
  const neutronIntensity = Number(clamp(fusionMW_raw / 650, 0.04, 1.35).toFixed(3));
  const alphaIntensity = Number(clamp(alphaHeatPct / 75, 0.05, 1.25).toFixed(3));

  return {
    variant: activeVariant,
    tempMK,
    fieldT,
    tempKeV,
    magPressureMPa: Number(magPressureMPaRaw.toFixed(1)),
    plasmaPressureMPa: Number(plasmaPressureMPaRaw.toFixed(2)),
    density20: Number(density20Raw.toFixed(2)),
    auxHeatMW: AUX_HEAT_MW,
    fusionMW,
    alphaMW,
    neutronMW,
    gainQ,
    alphaHeatPct,
    regime,
    tempNorm,
    fieldNorm,
    fusionNorm,
    plasmaSpin,
    neutronIntensity,
    alphaIntensity,
  };
}
