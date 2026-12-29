import * as THREE from "three";
import {
  ACCENT_TOKENS,
  baseMount,
  boxPlate,
  createClayMaterial,
  createStudioStage,
  flowRibbon,
  mistCone,
} from "@visualize/engine-a";

/**
 * Equatorial Pacific ENSO Cutaway Diorama — Engine A (3D Physical CAD Studio)
 * Coordinate convention:
 *   - X: West (Indonesia, -3.55..-2.62) -> Central Ocean -> East (Peru/Andes, +2.62..+3.55)
 *   - Y: Seabed (-1.50) -> Ocean Surface (~+0.04) -> Walker Circulation Loop (+1.85)
 *   - Z: Back bulkhead (-1.12) -> Front cutaway face (+1.06) facing hero camera
 */

const CAMERA_PRESETS = {
  hero: { position: [-2.2, 2.35, 11.4], target: [0.0, -0.28, 0], zoom: 0.98 },
  basin_layers: { position: [-1.6, 1.65, 10.8], target: [0.0, -0.62, 0], zoom: 1.12 },
  winds_surface: { position: [-2.4, 2.55, 10.6], target: [-0.2, 0.05, 0], zoom: 1.08 },
  peru_upwelling: { position: [1.8, 1.65, 9.6], target: [1.55, -0.58, 0], zoom: 1.38 },
  walker_sky: { position: [-1.8, 2.55, 11.2], target: [0.0, 0.25, 0], zoom: 0.96 },
  compare: { position: [-2.0, 2.25, 11.8], target: [0.25, -0.35, 0], zoom: 0.92 },
};

const SEGS = 24;
const X_MIN = -2.62;
const X_MAX = 2.62;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function depthMetersToY(d) {
  return -0.14 - ((clamp(d, 20, 220) - 20) / 200) * 1.12;
}

function seabedY(u) {
  let y = -1.5;
  if (u < 0.14) {
    const s = (0.14 - u) / 0.14;
    y += 0.35 * s * s;
  } else if (u > 0.78) {
    const s = (u - 0.78) / 0.22;
    y += 0.55 * s * s;
  }
  return y;
}

function buildWatertightPrismGeometry(segs, halfD) {
  // 6 separate face groups so face normals stay razor-sharp along cutaway edges:
  //   Front (+Z): segs quads = 4 * segs? Better: shared grid per face:
  //   0: front (2*(segs+1)), 1: back (2*(segs+1)), 2: top (2*(segs+1)),
  //   3: bottom (2*(segs+1)), 4: left cap (4), 5: right cap (4)
  const stride = (segs + 1) * 2;
  const totalVerts = stride * 4 + 8;
  const positions = new Float32Array(totalVerts * 3);
  const indices = [];

  for (let i = 0; i < segs; i++) {
    // Front (+Z): bot_i, top_i, bot_{i+1}, top_{i+1}
    const f = i * 2;
    indices.push(f, f + 2, f + 3, f, f + 3, f + 1);
    // Back (-Z)
    const b = stride + i * 2;
    indices.push(b, b + 3, b + 2, b, b + 1, b + 3);
    // Top (+Y): backTop_i, frontTop_i
    const t = stride * 2 + i * 2;
    indices.push(t, t + 1, t + 3, t, t + 3, t + 2);
    // Bottom (-Y): backBot_i, frontBot_i
    const bt = stride * 3 + i * 2;
    indices.push(bt, bt + 3, bt + 1, bt, bt + 2, bt + 3);
  }
  // Left cap (-X): lbB, lfB, lfT, lbT
  const lc = stride * 4;
  indices.push(lc, lc + 1, lc + 2, lc, lc + 2, lc + 3);
  // Right cap (+X): rbB, rfB, rfT, rbT
  const rc = lc + 4;
  indices.push(rc, rc + 3, rc + 2, rc, rc + 2, rc + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);

  const updateProfile = (yBotArr, yTopArr) => {
    const pos = geo.attributes.position.array;
    const setV = (idx, x, y, z) => {
      const k = idx * 3;
      pos[k] = x;
      pos[k + 1] = y;
      pos[k + 2] = z;
    };
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = X_MIN + u * (X_MAX - X_MIN);
      const yb = yBotArr[i];
      const yt = yTopArr[i];
      const f = i * 2;
      setV(f, x, yb, halfD);
      setV(f + 1, x, yt, halfD);
      const b = stride + i * 2;
      setV(b, x, yb, -halfD);
      setV(b + 1, x, yt, -halfD);
      const t = stride * 2 + i * 2;
      setV(t, x, yt, -halfD);
      setV(t + 1, x, yt, halfD);
      const bt = stride * 3 + i * 2;
      setV(bt, x, yb, -halfD);
      setV(bt + 1, x, yb, halfD);
    }
    setV(lc, X_MIN, yBotArr[0], -halfD);
    setV(lc + 1, X_MIN, yBotArr[0], halfD);
    setV(lc + 2, X_MIN, yTopArr[0], halfD);
    setV(lc + 3, X_MIN, yTopArr[0], -halfD);

    setV(rc, X_MAX, yBotArr[segs], -halfD);
    setV(rc + 1, X_MAX, yBotArr[segs], halfD);
    setV(rc + 2, X_MAX, yTopArr[segs], halfD);
    setV(rc + 3, X_MAX, yTopArr[segs], -halfD);

    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  };

  return { geo, updateProfile };
}

function makePlateAt(w, h, d, x, y, z, tone, opts = {}) {
  const g = boxPlate({ w, h, d, tone, ...opts });
  g.position.set(x, y, z);
  return g;
}

export function mount(canvas, ctx = {}) {
  const stage = createStudioStage(canvas, {
    theme: ctx.theme === "dark" ? "dark" : "light",
    frustumSize: 6.6,
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
    pixelRatioCap: 2,
  });

  const registeredIds = [];
  const register = (id, obj, opts) => {
    registeredIds.push(id);
    stage.registerPart(id, obj, opts);
  };

  stage.root.add(baseMount({ y: -1.92, radius: 4.5 }));

  // 1. Cutaway architectural basin frame (plinth, seabed, back bulkhead, corner rails)
  const frameGroup = new THREE.Group();
  frameGroup.name = "part_basin_frame";
  frameGroup.add(makePlateAt(7.24, 0.2, 2.56, 0, -1.82, -0.02, "graphite"));
  frameGroup.add(makePlateAt(5.32, 0.22, 2.24, 0, -1.61, -0.04, "clayDark"));
  frameGroup.add(makePlateAt(7.24, 1.98, 0.16, 0, -0.74, -1.22, "clayMid"));
  frameGroup.add(makePlateAt(5.36, 0.1, 0.12, 0, -1.67, 1.12, "graphite"));
  register("basin_frame", frameGroup, { anchor: [0, -1.66, 1.12], accent: "cobalt" });

  // 2. Western Pacific / Indonesia Island Shelf
  const westLand = new THREE.Group();
  westLand.name = "part_west_land";
  westLand.add(makePlateAt(1.02, 1.88, 2.28, -3.11, -0.78, -0.02, "clayMid"));
  westLand.add(makePlateAt(0.76, 0.36, 1.86, -3.14, 0.34, -0.04, "clayLight"));
  westLand.add(makePlateAt(0.46, 0.24, 1.18, -3.22, 0.64, -0.1, "clayLight"));
  register("west_land", westLand, { anchor: [-3.12, 0.52, 0.22], accent: "gold" });

  // 3. Eastern Pacific / Peru Coast & Stepped Andes Cordillera
  const eastLand = new THREE.Group();
  eastLand.name = "part_east_land";
  eastLand.add(makePlateAt(1.02, 1.96, 2.28, 3.11, -0.74, -0.02, "clayMid"));
  eastLand.add(makePlateAt(0.76, 0.44, 1.96, 3.22, 0.46, -0.04, "clayLight"));
  eastLand.add(makePlateAt(0.48, 0.34, 1.54, 3.34, 0.85, -0.06, "clayLight"));
  register("east_land", eastLand, { anchor: [3.16, 0.78, 0.2], accent: "orange" });

  // 4, 5, 6. Parametric Cutaway Ocean Layers (Deep Cold, Warm Pool, Thermocline)
  const deepBuilder = buildWatertightPrismGeometry(SEGS, 1.04);
  const deepMat = new THREE.MeshStandardMaterial({
    color: ACCENT_TOKENS.cobalt,
    emissive: ACCENT_TOKENS.cobalt,
    emissiveIntensity: 0.14,
    roughness: 0.32,
    metalness: 0.04,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  deepMat.userData = { isLiquid: true, baseOpacity: 0.74, baseTransparent: true };
  const deepMesh = new THREE.Mesh(deepBuilder.geo, deepMat);
  deepMesh.renderOrder = 2;
  const deepPart = new THREE.Group();
  deepPart.add(deepMesh);
  register("deep_cold", deepPart, { anchor: [0.55, -1.12, 1.04], accent: "cobalt" });

  const warmBuilder = buildWatertightPrismGeometry(SEGS, 1.05);
  const warmMat = new THREE.MeshStandardMaterial({
    color: ACCENT_TOKENS.orange,
    emissive: ACCENT_TOKENS.orange,
    emissiveIntensity: 0.22,
    roughness: 0.24,
    metalness: 0.04,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  warmMat.userData = { isLiquid: true, baseOpacity: 0.8, baseTransparent: true };
  const warmMesh = new THREE.Mesh(warmBuilder.geo, warmMat);
  warmMesh.renderOrder = 3;
  const warmPart = new THREE.Group();
  warmPart.add(warmMesh);
  register("warm_pool", warmPart, { anchor: [-0.85, -0.14, 1.05], accent: "orange" });

  const thermoBuilder = buildWatertightPrismGeometry(SEGS, 1.08);
  const thermoMat = new THREE.MeshStandardMaterial({
    color: ACCENT_TOKENS.gold,
    emissive: ACCENT_TOKENS.gold,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  thermoMat.userData = { isLiquid: true, baseOpacity: 0.92, baseTransparent: true };
  const thermoMesh = new THREE.Mesh(thermoBuilder.geo, thermoMat);
  thermoMesh.renderOrder = 4;
  const thermoPart = new THREE.Group();
  thermoPart.add(thermoMesh);
  register("thermocline", thermoPart, { anchor: [0.22, -0.58, 1.08], accent: "gold" });

  // 7. Peruvian Coastal Cold Upwelling Ribbons (scaled from seabed pivot)
  const upwellingPart = new THREE.Group();
  const upwellingPivot = new THREE.Group();
  upwellingPivot.position.set(2.02, -1.22, 0);
  upwellingPart.add(upwellingPivot);

  const upwelling = flowRibbon({
    curves: [
      [
        [-0.56, 0.02, -0.36],
        [-0.12, 0.45, -0.36],
        [0.34, 0.94, -0.36],
        [-0.22, 1.06, -0.36],
      ],
      [
        [-0.52, 0.02, 0.36],
        [-0.1, 0.44, 0.36],
        [0.34, 0.92, 0.36],
        [-0.22, 1.04, 0.36],
      ],
    ],
    radius: 0.038,
    color: "cobalt",
    speed: 0.68,
    particleCount: 18,
    opacity: 0.72,
  });
  upwellingPivot.add(upwelling.group);
  register("upwelling", upwellingPart, { anchor: [2.15, -0.55, 0.36], accent: "cobalt" });

  // 8. Equatorial Surface Trade Winds (westward normal + optional westerly burst reversal)
  const tradeWindsPart = new THREE.Group();
  const westwardTrades = flowRibbon({
    curves: [-0.55, 0.0, 0.55].map((z, idx) => [
      [2.45, 0.3 + (idx % 2) * 0.08, z],
      [0.85, 0.34 + (idx % 2) * 0.08, z],
      [-0.85, 0.36 + (idx % 2) * 0.08, z],
      [-2.45, 0.32 + (idx % 2) * 0.08, z],
    ]),
    radius: 0.034,
    color: "teal",
    speed: 0.85,
    particleCount: 24,
    opacity: 0.62,
  });
  tradeWindsPart.add(westwardTrades.group);

  const westerlyBurst = flowRibbon({
    curves: [-0.36, 0.36].map((z) => [
      [-2.25, 0.34, z],
      [-0.8, 0.38, z],
      [0.6, 0.36, z],
      [1.75, 0.32, z],
    ]),
    radius: 0.036,
    color: "orange",
    speed: 0.9,
    particleCount: 18,
    opacity: 0.72,
  });
  westerlyBurst.group.visible = false;
  tradeWindsPart.add(westerlyBurst.group);
  register("trade_winds", tradeWindsPart, { anchor: [0.0, 0.44, 0.45], accent: "teal" });

  // 9. Migrating Convective Rain Cloud Anvil + Downpour MistCone
  const rainPart = new THREE.Group();
  const cloudMat = createClayMaterial("clayLight", { roughness: 0.88, metalness: 0.02 });
  const puffs = [
    [0.0, 1.56, 0.0, 0.38, 0.27, 0.34],
    [-0.35, 1.48, 0.05, 0.29, 0.22, 0.28],
    [0.35, 1.48, -0.05, 0.3, 0.22, 0.28],
    [-0.14, 1.67, -0.04, 0.26, 0.22, 0.26],
    [0.16, 1.68, 0.04, 0.25, 0.22, 0.26],
  ];
  for (const [px, py, pz, sx, sy, sz] of puffs) {
    const g = new THREE.SphereGeometry(1, 14, 10);
    g.scale(sx, sy, sz);
    const m = new THREE.Mesh(g, cloudMat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    rainPart.add(m);
  }
  const rainCone = mistCone({
    origin: [0, 1.38, 0],
    direction: [0, -1, 0],
    length: 1.3,
    startRadius: 0.3,
    endRadius: 0.56,
    count: 64,
    color: "cobalt",
    speed: 1.0,
    dropletRadius: 0.032,
    opacity: 0.72,
  });
  rainPart.add(rainCone.group);
  register("rain_clouds", rainPart, { anchor: [0.0, 1.64, 0.28], accent: "cobalt" });

  // 10. Upper-Tropospheric Walker Circulation Loops (Normal single-cell vs El Nino split)
  const walkerPart = new THREE.Group();
  const normalWalker = flowRibbon({
    curves: [-0.22, 0.22].map((z) => [
      [-2.05, 0.54, z],
      [-1.95, 1.62, z],
      [-0.4, 1.9, z],
      [1.3, 1.84, z],
      [2.22, 1.48, z],
      [2.28, 0.54, z],
    ]),
    radius: 0.03,
    color: "orange",
    colorStops: { start: "orange", mid: "gold", end: "cobalt", midAt: 0.52 },
    speed: 0.52,
    particleCount: 20,
    opacity: 0.62,
  });
  walkerPart.add(normalWalker.group);

  const elninoWalker = flowRibbon({
    curves: [
      [
        [0.45, 0.48, -0.18],
        [0.35, 1.55, -0.18],
        [-0.9, 1.88, -0.18],
        [-2.05, 1.56, -0.18],
        [-2.18, 0.54, -0.18],
      ],
      [
        [0.54, 0.48, 0.14],
        [0.72, 1.46, 0.14],
        [1.68, 1.64, 0.14],
        [2.32, 0.58, 0.14],
      ],
    ],
    radius: 0.03,
    color: "orange",
    colorStops: { start: "orange", mid: "gold", end: "cobalt", midAt: 0.52 },
    speed: 0.52,
    particleCount: 20,
    opacity: 0.62,
  });
  walkerPart.add(elninoWalker.group);
  register("walker_loop", walkerPart, { anchor: [-0.35, 1.86, 0.12], accent: "orange" });

  // Pre-allocated profile arrays & smooth state
  const yBotArr = new Float32Array(SEGS + 1);
  const yThermoBotArr = new Float32Array(SEGS + 1);
  const yThermoTopArr = new Float32Array(SEGS + 1);
  const yWarmBotArr = new Float32Array(SEGS + 1);
  const yWarmTopArr = new Float32Array(SEGS + 1);
  const colorWarmBase = new THREE.Color(ACCENT_TOKENS.orange);
  const colorWarmHot = new THREE.Color(ACCENT_TOKENS.ember);
  const colorWarmOut = new THREE.Color();

  let curThermoW = 120;
  let curThermoE = 96;
  let curSshCm = 10;
  let curRainShift = 0.62;
  let curUpwell = 32;
  let elapsed = 0;

  return {
    engineKind: "A",
    getRegisteredIds() {
      return typeof stage.getRegisteredIds === "function"
        ? stage.getRegisteredIds()
        : [...registeredIds];
    },
    getCameraPresets() {
      return typeof stage.getCameraPresets === "function"
        ? stage.getCameraPresets()
        : Object.keys(CAMERA_PRESETS);
    },
    setFocus: (ids, acc) => stage.setFocus(ids ?? null, acc || undefined),
    setReveal: (ids) => stage.setReveal(ids ?? null),
    setCamera: (p, z) => stage.goToCamera(p || "hero", z),
    resetCamera: () => stage.resetCamera(),
    setTheme: (t) => stage.setTheme(t === "dark" ? "dark" : "light"),
    resize: () => stage.resize(),
    getCalloutPos: (id) => stage.projectAnchor(id),
    update(dt, sim = {}) {
      const safeDt = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0.016;
      elapsed += safeDt;
      const ease = safeDt > 0 ? 1 - Math.exp(-safeDt * 7.0) : 1;

      const tW = Number(sim.thermoWestM ?? 120);
      const tE = Number(sim.thermoEastM ?? 96);
      const sshCm = Number(sim.sshTiltCm ?? 10);
      const rainShift = Number(sim.rainShift ?? 0.62);
      const upwellPct = Number(sim.upwellingPct ?? 32);
      const windPct = Number(sim.tradeWindPct ?? 20);
      const anomC = Number(sim.nino34AnomC ?? 2.2);

      curThermoW += (tW - curThermoW) * ease;
      curThermoE += (tE - curThermoE) * ease;
      curSshCm += (sshCm - curSshCm) * ease;
      curRainShift += (rainShift - curRainShift) * ease;
      curUpwell += (upwellPct - curUpwell) * ease;

      const yW = depthMetersToY(curThermoW);
      const yE = depthMetersToY(curThermoE);
      const sshSlope = (curSshCm / 76) * 0.1;

      for (let i = 0; i <= SEGS; i++) {
        const u = i / SEGS;
        const yb = seabedY(u);
        const ripple = 0.012 * Math.sin(u * 10 - elapsed * 2.4);
        const ySurf = 0.04 + sshSlope * (1 - 2 * u) + ripple;
        const smoothU = 0.25 * u + 0.75 * (u * u * (3 - 2 * u));
        const yTh = clamp(yW + (yE - yW) * smoothU, yb + 0.14, ySurf - 0.08);

        yBotArr[i] = yb;
        yThermoBotArr[i] = yTh - 0.028;
        yThermoTopArr[i] = yTh + 0.028;
        yWarmBotArr[i] = yTh + 0.026;
        yWarmTopArr[i] = ySurf;
      }

      deepBuilder.updateProfile(yBotArr, yThermoBotArr);
      thermoBuilder.updateProfile(yThermoBotArr, yThermoTopArr);
      warmBuilder.updateProfile(yWarmBotArr, yWarmTopArr);

      const hotT = clamp((anomC + 1.1) / 3.5, 0, 1);
      colorWarmOut.copy(colorWarmBase).lerp(colorWarmHot, hotT);
      warmMat.color.copy(colorWarmOut);
      warmMat.emissive.copy(colorWarmOut);

      // Upwelling scales smoothly with curUpwell (suppressed in El Nino, surging in La Nina)
      const upNorm = clamp(curUpwell / 100, 0.12, 1.5);
      upwellingPivot.scale.y = clamp(0.28 + upNorm * 0.72, 0.3, 1.12);
      upwelling.update(safeDt, {
        speedScale: 0.35 + upNorm * 0.95,
        opacityScale: clamp(0.32 + upNorm * 0.72, 0.25, 1.35),
      });

      // Trade winds vs Westerly wind burst
      const posWind = Math.max(0, windPct) / 100;
      westwardTrades.group.visible = posWind > 0.05;
      westwardTrades.update(safeDt, {
        speedScale: 0.25 + posWind * 1.1,
        opacityScale: clamp(posWind * 1.05, 0.15, 1.3),
      });
      const revWind = windPct < 5 ? clamp((5 - windPct) / 25, 0, 1) : 0;
      westerlyBurst.group.visible = revWind > 0.02;
      if (westerlyBurst.group.visible) {
        westerlyBurst.update(safeDt, {
          speedScale: 0.6 + revWind * 0.9,
          opacityScale: 0.4 + revWind * 0.75,
        });
      }

      // Rain cloud migration & intensity
      rainPart.position.x = -2.15 + curRainShift * 4.15;
      rainCone.update(safeDt, {
        speedScale: 0.85 + Math.abs(anomC) * 0.12,
        opacityScale: 0.85,
      });

      // Walker loop regime crossfade
      const elWeight = clamp((curRainShift - 0.26) / 0.24, 0, 1);
      const normWeight = 1 - elWeight;
      normalWalker.group.visible = normWeight > 0.03;
      elninoWalker.group.visible = elWeight > 0.03;
      if (normalWalker.group.visible) {
        normalWalker.update(safeDt, { speedScale: 0.75 + posWind * 0.4, opacityScale: normWeight * 1.1 });
      }
      if (elninoWalker.group.visible) {
        elninoWalker.update(safeDt, { speedScale: 0.8 + elWeight * 0.4, opacityScale: elWeight * 1.15 });
      }

      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
