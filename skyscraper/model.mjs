// Deterministic Single Source of Truth simulation model for "skyscraper" (3D Physical CAD Studio).
// Models an 80-story, 320 m supertall skyscraper (4.0 m floor height, 48 m x 48 m footprint).
// Imported by model.test.mjs and embedded verbatim into the standalone HTML via build.mjs.

export const VARIANTS = {
  damped: {
    label: "With Damper (600 t)",
    damperMassTons: 600,
    progressPct: 100,
    windKmh: 90,
  },
  undamped: {
    label: "No Damper (0 t)",
    damperMassTons: 0,
    progressPct: 100,
    windKmh: 90,
  },
};

export const BASE_VARIANT = "damped";

function clamp(v, lo, hi) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Pure deterministic structural & aerodynamic simulation model.
 * @param {{ progressPct?: number, windKmh?: number, damperMassTons?: number }} [params]
 * @param {string} [variant]
 * @param {number} [t]
 */
export function simModel(params = {}, variant = BASE_VARIANT, t = 0) {
  const activeVariant = variant in VARIANTS ? variant : BASE_VARIANT;
  const spec = VARIANTS[activeVariant];

  const progressPct = Math.round(clamp(params.progressPct ?? spec.progressPct, 15, 100));
  const windKmh = Math.round(clamp(params.windKmh ?? spec.windKmh, 0, 160));
  const damperMassTons = Math.round(clamp(params.damperMassTons ?? spec.damperMassTons, 0, 800));
  const safeT = Number.isFinite(Number(t)) ? Number(t) : 0;

  // Progressive construction stage fractions (0..1)
  const foundationFrac = clamp(progressPct / 22, 0.65, 1);
  const coreFrac = clamp((progressPct - 18) / 64, 0, 1);
  const frameFrac = clamp((progressPct - 28) / 62, 0, 1);
  const facadeFrac = clamp((progressPct - 46) / 50, 0, 1);
  const damperInstalledFrac = clamp((progressPct - 88) / 10, 0, 1);

  // Physical geometry & dead-weight load accumulation (180.0 kt at 100%)
  const builtHeightM = Math.round(Math.max(coreFrac, frameFrac) * 320);
  const builtFloors = Math.round(frameFrac * 80);
  const coreFloors = Math.round(coreFrac * 80);
  const gravityLoadKt = Number(
    (14 * foundationFrac + 54 * coreFrac + 88 * frameFrac + 24 * facadeFrac).toFixed(1),
  );

  // Aerodynamic wind pressure (q = 0.5 * rho * v^2)
  const windMs = windKmh / 3.6;
  const windPressureKpa = Number(((0.5 * 1.225 * windMs * windMs) / 1000).toFixed(2));

  // Tuned Mass Damper (TMD) effective damping ratio
  // Bare tower structural damping zeta0 = 0.015 (1.5%), effective 1st-mode mass M1 = 46,500 t
  const massRatio = (damperMassTons * damperInstalledFrac) / 46500;
  const dampingRatio = 0.015 + 0.255 * Math.sqrt(massRatio);
  const dampingPct = Number((dampingRatio * 100).toFixed(1));
  const dynamicReductionPct = Math.round((1 - Math.sqrt(0.015 / dampingRatio)) * 100);

  // Peak top-floor lateral sway (static wind drift + resonant gust/vortex component)
  const heightRatio = builtHeightM / 320;
  const hFactor = Math.pow(heightRatio, 2.6);
  const vRatioSq = Math.pow(windKmh / 90, 2);
  const staticSwayCm = 10.0 * vRatioSq * hFactor;
  const dynamicSwayCm = 20.0 * vRatioSq * hFactor * Math.sqrt(0.015 / dampingRatio);
  const topSwayCm = Math.round(staticSwayCm + dynamicSwayCm);

  // Cyclic oscillation phase (90° quadrature lag for optimal TMD energy dissipation)
  const naturalPeriodSec = Number(Math.max(0.8, 0.02 * builtHeightM).toFixed(1));
  const swayPhase = Math.sin(safeT * 2.1);
  const damperPhase = -Math.cos(safeT * 2.1);

  return {
    variant: activeVariant,
    progressPct,
    windKmh,
    damperMassTons,
    foundationFrac,
    coreFrac,
    frameFrac,
    facadeFrac,
    damperInstalledFrac,
    builtHeightM,
    builtFloors,
    coreFloors,
    gravityLoadKt,
    windPressureKpa,
    dampingPct,
    dynamicReductionPct,
    topSwayCm,
    naturalPeriodSec,
    swayPhase,
    damperPhase,
  };
}
