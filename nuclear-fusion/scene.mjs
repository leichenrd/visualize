import * as THREE from "three";
import {
  ACCENT_TOKENS,
  addArchitecturalEdges,
  baseMount,
  boxPlate,
  createClayMaterial,
  createStudioStage,
  cutawayCylinder,
  flowRibbon,
  pipe,
} from "@visualize/engine-a";

/**
 * Architectural Cutaway D-T Tokamak Reactor — Engine A 3D CAD Studio Scene
 *
 * Coordinate convention:
 *   - Y-up vertical tokamak axis at (x = 0, z = 0).
 *   - Azimuth phi in XZ: x = r * sin(phi), z = r * cos(phi).
 *   - 130° cutaway wedge centered at phi = +40° (facing hero camera),
 *     so open gap is phi in [-25°, +105°] and solid sweep is [+105°, +335°].
 */

const DEG = Math.PI / 180;
const PHI_START = 105 * DEG;
const PHI_END = 335 * DEG;
const CUTAWAY_Y_ROT = 25 * DEG; // aligns cutawayCylinder(axis:"y", openDeg:130) +15° gap to +40°

const CAMERA_PRESETS = {
  hero: { position: [6.4, 4.4, 7.6], target: [0.0, -0.42, 0.0], zoom: 0.90 },
  plasma_cutaway: { position: [5.4, 2.8, 6.2], target: [1.05, -0.15, 0.35], zoom: 1.32 },
  magnets: { position: [5.8, 5.2, 7.4], target: [-0.15, -0.22, 0.0], zoom: 1.04 },
  reaction_macro: { position: [5.6, 2.5, 5.8], target: [0.35, -0.26, 0.15], zoom: 1.18 },
  blanket_divertor: { position: [6.0, 2.1, 6.8], target: [0.65, -0.45, 0.25], zoom: 1.18 },
  compare: { position: [6.8, 4.5, 7.8], target: [0.22, -0.44, -0.15], zoom: 0.86 },
};

function dTorusPoint(R, a, kappa, delta, theta) {
  const r = R + a * Math.cos(theta + delta * Math.sin(theta));
  const y = kappa * a * Math.sin(theta);
  return [r, y];
}

function buildDProfile(R, a, kappa, delta, steps = 40) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    pts.push(dTorusPoint(R, a, kappa, delta, theta));
  }
  return pts;
}

/**
 * Watertight revolved cutaway shell between outer & inner closed 2D contours [r, y].
 */
function buildHollowRevolvedShell(outerPts, innerPts, phiStart, phiEnd, segs = 64) {
  const n = outerPts.length;
  const positions = [];
  const indices = [];

  const pushTri = (a, b, c) => indices.push(a, b, c);
  const addWall = (pts, flip) => {
    const base = positions.length / 3;
    for (let j = 0; j <= segs; j++) {
      const phi = phiStart + (j / segs) * (phiEnd - phiStart);
      const s = Math.sin(phi);
      const c = Math.cos(phi);
      for (let i = 0; i <= n; i++) {
        const [r, y] = pts[i % n];
        positions.push(r * s, y, r * c);
      }
    }
    const stride = n + 1;
    for (let j = 0; j < segs; j++) {
      for (let i = 0; i < n; i++) {
        const a = base + j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (flip) {
          pushTri(a, d, c);
          pushTri(a, b, d);
        } else {
          pushTri(a, c, d);
          pushTri(a, d, b);
        }
      }
    }
  };

  addWall(outerPts, false);
  addWall(innerPts, true);

  // Flat cutaway end caps connecting innerPts <-> outerPts
  const addCap = (phi, flip) => {
    const base = positions.length / 3;
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    for (let i = 0; i <= n; i++) {
      const [ro, yo] = outerPts[i % n];
      const [ri, yi] = innerPts[i % n];
      positions.push(ri * s, yi, ri * c);
      positions.push(ro * s, yo, ro * c);
    }
    for (let i = 0; i < n; i++) {
      const i0 = base + i * 2;
      const o0 = i0 + 1;
      const i1 = i0 + 2;
      const o1 = i0 + 3;
      if (flip) {
        pushTri(i0, o0, o1);
        pushTri(i0, o1, i1);
      } else {
        pushTri(i0, o1, o0);
        pushTri(i0, i1, o1);
      }
    }
  };

  addCap(phiStart, false);
  addCap(phiEnd, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Watertight revolved solid profile [r, y] with triangulated flat cutaway end caps.
 */
function buildSolidProfileSweep(pts, phiStart, phiEnd, segs = 56) {
  const n = pts.length;
  const positions = [];
  const indices = [];

  for (let j = 0; j <= segs; j++) {
    const phi = phiStart + (j / segs) * (phiEnd - phiStart);
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    for (let i = 0; i <= n; i++) {
      const [r, y] = pts[i % n];
      positions.push(r * s, y, r * c);
    }
  }
  const stride = n + 1;
  for (let j = 0; j < segs; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  const shape2D = pts.map(([r, y]) => new THREE.Vector2(r, y));
  const capTris = THREE.ShapeUtils.triangulateShape(shape2D, []);
  const addCap = (phi, flip) => {
    const base = positions.length / 3;
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    for (let i = 0; i < n; i++) {
      const [r, y] = pts[i];
      positions.push(r * s, y, r * c);
    }
    for (const [t0, t1, t2] of capTris) {
      if (flip) indices.push(base + t0, base + t2, base + t1);
      else indices.push(base + t0, base + t1, base + t2);
    }
  };
  addCap(phiStart, false);
  addCap(phiEnd, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildPlasmaTorusGeo(R, a, kappa, delta, uSegs = 96, vSegs = 36) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= uSegs; j++) {
    const u = j / uSegs;
    const phi = u * Math.PI * 2;
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    for (let i = 0; i <= vSegs; i++) {
      const v = i / vSegs;
      const theta = v * Math.PI * 2;
      const [r, y] = dTorusPoint(R, a, kappa, delta, theta);
      positions.push(r * s, y, r * c);
      uvs.push(u, v);
    }
  }
  const stride = vSegs + 1;
  for (let j = 0; j < uSegs; j++) {
    for (let i = 0; i < vSegs; i++) {
      const a0 = j * stride + i;
      const b0 = a0 + 1;
      const c0 = a0 + stride;
      const d0 = c0 + 1;
      indices.push(a0, c0, d0, a0, d0, b0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPlasmaShaderMaterial(baseOpacity, layer = 0) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: baseOpacity },
      uTempNorm: { value: 0.55 },
      uFusionNorm: { value: 0.45 },
      uDarkMode: { value: 0 },
      uLayer: { value: layer },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uTempNorm;
      uniform float uFusionNorm;
      uniform float uDarkMode;
      uniform float uLayer;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      void main() {
        float ndot = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float coreFalloff = pow(max(ndot, 0.002), mix(1.5, 0.75, uLayer));
        float helix = vUv.x * 18.0 + vUv.y * 6.0 - uTime * (1.8 + 2.2 * uTempNorm);
        float n1 = vnoise(vec2(helix, vUv.y * 5.0 + uTime * 0.6));
        float n2 = vnoise(vec2(vUv.x * 28.0 - uTime * 2.4, vUv.y * 10.0));
        float filament = 0.58 + 0.42 * (n1 * 0.65 + n2 * 0.35);

        vec3 coolCol = vec3(0.24, 0.42, 0.92);
        vec3 warmCol = vec3(0.94, 0.32, 0.16);
        vec3 hotCol = vec3(1.0, 0.68, 0.22);
        vec3 coreWhite = vec3(1.0, 0.93, 0.78);

        vec3 baseCol = mix(coolCol, warmCol, smoothstep(0.0, 0.55, uTempNorm));
        baseCol = mix(baseCol, hotCol, smoothstep(0.45, 0.95, uTempNorm) * 0.75);
        vec3 col = mix(baseCol, coreWhite, uLayer * (0.38 + 0.42 * uFusionNorm));

        float themeLift = mix(0.95, 1.25, uDarkMode);
        float alpha = clamp(uOpacity * coreFalloff * filament * (0.68 + 0.42 * uFusionNorm), 0.0, 0.95);
        gl_FragColor = vec4(col * themeLift, alpha);
      }
    `,
  });
  mat.userData.isShaderFlame = true;
  mat.userData.baseOpacity = baseOpacity;
  return mat;
}

function buildDCoilGeo() {
  const outer = new THREE.Shape();
  const rIn = 0.56;
  const rOut = 2.94;
  const h = 1.62;
  outer.moveTo(rIn, -h);
  outer.lineTo(1.15, -h);
  outer.bezierCurveTo(2.45, -h, rOut, -1.05, rOut, 0);
  outer.bezierCurveTo(rOut, 1.05, 2.45, h, 1.15, h);
  outer.lineTo(rIn, h);
  outer.closePath();

  const hole = new THREE.Path();
  const rInH = 0.78;
  const rOutH = 2.7;
  const hH = 1.38;
  hole.moveTo(rInH, -hH);
  hole.lineTo(1.18, -hH);
  hole.bezierCurveTo(2.26, -hH, rOutH, -0.88, rOutH, 0);
  hole.bezierCurveTo(rOutH, 0.88, 2.26, hH, 1.18, hH);
  hole.lineTo(rInH, hH);
  hole.closePath();
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geo.translate(0, 0, -0.07);
  return geo;
}

export function mount(canvas, ctx = {}) {
  const stage = createStudioStage(canvas, {
    theme: ctx.theme === "dark" ? "dark" : "light",
    frustumSize: 6.8,
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
    pixelRatioCap: 1.5,
  });

  const regIds = [];
  const reg = (id, obj, opts) => {
    regIds.push(id);
    stage.registerPart(id, obj, opts);
  };

  stage.root.add(baseMount({ y: -2.25, radius: 4.3 }));

  const cutCylY = (opts) => {
    const g = cutawayCylinder({ segments: 48, ...opts, axis: "y" });
    g.rotation.y = CUTAWAY_Y_ROT;
    return g;
  };

  // 1. CRYOSTAT BASE
  const cryostatPart = new THREE.Group();
  cryostatPart.add(cutCylY({ x0: -2.25, length: 0.56, rOuter: 3.16, rInner: 0.44, openDeg: 130, tone: "clayLight" }));
  cryostatPart.add(cutCylY({ x0: -2.25, length: 0.14, rOuter: 3.3, rInner: 3.08, openDeg: 130, tone: "graphite" }));
  const plinthAngles = [];
  for (let i = 0; i < 9; i++) plinthAngles.push((115 + i * 26.25) * DEG);
  for (const phi of plinthAngles) {
    const plinth = boxPlate({ w: 1.9, h: 0.16, d: 0.24, tone: "clayDark" });
    plinth.position.set(1.74 * Math.sin(phi), -1.72, 1.74 * Math.cos(phi));
    plinth.rotation.y = phi - Math.PI / 2;
    cryostatPart.add(plinth);
  }
  reg("cryostat_base", cryostatPart, { anchor: [-2.15, -1.82, 1.25], accent: "cobalt" });

  // 2. CENTRAL SOLENOID
  const solenoidPart = new THREE.Group();
  const coreCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 3.42, 48),
    createClayMaterial("graphite", { roughness: 0.48, metalness: 0.3 }),
  );
  coreCol.castShadow = true;
  coreCol.receiveShadow = true;
  addArchitecturalEdges(coreCol, 24);
  solenoidPart.add(coreCol);
  for (let i = 0; i < 7; i++) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.34, 48),
      createClayMaterial(i % 2 === 0 ? "clayMid" : "clayDark", { roughness: 0.56, metalness: 0.2 }),
    );
    ring.position.y = -1.26 + i * 0.42;
    ring.castShadow = true;
    addArchitecturalEdges(ring, 24);
    solenoidPart.add(ring);
  }
  for (const yCap of [-1.66, 1.66]) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.14, 48),
      createClayMaterial("graphite", { roughness: 0.46, metalness: 0.32 }),
    );
    cap.position.y = yCap;
    addArchitecturalEdges(cap, 24);
    solenoidPart.add(cap);
  }
  reg("solenoid", solenoidPart, { anchor: [0.0, 1.52, 0.54], accent: "orange" });

  // 3. TOROIDAL FIELD D-COILS (9 visible coils + shear rings)
  const tfPart = new THREE.Group();
  const dCoilGeo = buildDCoilGeo();
  const dCoilMeshes = [];
  for (const phi of plinthAngles) {
    const mesh = new THREE.Mesh(dCoilGeo, createClayMaterial("clayLight", { roughness: 0.64, metalness: 0.14 }));
    mesh.rotation.y = phi - Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addArchitecturalEdges(mesh, 26);
    tfPart.add(mesh);
    dCoilMeshes.push(mesh);
  }
  for (const yRing of [-1.52, 1.52]) {
    tfPart.add(cutCylY({ x0: yRing, length: 0.12, rOuter: 2.38, rInner: 2.12, openDeg: 130, tone: "clayDark" }));
  }
  reg("tf_coils", tfPart, { anchor: [0.45, 1.48, -2.05], accent: "cobalt" });

  // 4. POLOIDAL FIELD RINGS + RADIAL BRACKETS
  const pfPart = new THREE.Group();
  const pfSpecs = [
    { y: 1.38, rIn: 2.66, rOut: 2.9 },
    { y: 0.62, rIn: 2.98, rOut: 3.22 },
    { y: -0.62, rIn: 2.98, rOut: 3.22 },
    { y: -1.38, rIn: 2.66, rOut: 2.9 },
  ];
  for (const s of pfSpecs) {
    pfPart.add(cutCylY({ x0: s.y - 0.11, length: 0.22, rOuter: s.rOut, rInner: s.rIn, openDeg: 130, tone: "clayMid" }));
    for (const phi of [141.25 * DEG, 220 * DEG, 298.75 * DEG]) {
      const br = boxPlate({ w: 0.34, h: 0.14, d: 0.16, tone: "graphite" });
      br.position.set((s.rIn - 0.12) * Math.sin(phi), s.y, (s.rIn - 0.12) * Math.cos(phi));
      br.rotation.y = phi - Math.PI / 2;
      pfPart.add(br);
    }
  }
  reg("pf_coils", pfPart, { anchor: [-2.65, 1.26, 1.35], accent: "teal" });

  // 5. LITHIUM BREEDING BLANKET + VACUUM VESSEL + COOLANT MANIFOLDS
  const blanketPart = new THREE.Group();
  const outerShellPts = buildDProfile(1.65, 0.88, 1.36, 0.34, 28);
  const midBlanketPts = buildDProfile(1.65, 0.78, 1.35, 0.34, 28);
  const innerWallPts = buildDProfile(1.65, 0.62, 1.34, 0.34, 28);

  const vesselMesh = new THREE.Mesh(
    buildHollowRevolvedShell(outerShellPts, midBlanketPts, PHI_START, PHI_END, 40),
    createClayMaterial("clayDark", { roughness: 0.6, metalness: 0.2 }),
  );
  vesselMesh.castShadow = true;
  vesselMesh.receiveShadow = true;
  addArchitecturalEdges(vesselMesh, 26);
  blanketPart.add(vesselMesh);

  const blanketMesh = new THREE.Mesh(
    buildHollowRevolvedShell(midBlanketPts, innerWallPts, PHI_START, PHI_END, 40),
    createClayMaterial("clayMid", { roughness: 0.68, metalness: 0.12 }),
  );
  blanketMesh.castShadow = true;
  blanketMesh.receiveShadow = true;
  addArchitecturalEdges(blanketMesh, 26);
  blanketPart.add(blanketMesh);

  for (const phi of [150 * DEG, 235 * DEG, 310 * DEG]) {
    const leg = boxPlate({ w: 0.28, h: 0.72, d: 0.24, tone: "graphite" });
    leg.position.set(1.65 * Math.sin(phi), -1.42, 1.65 * Math.cos(phi));
    leg.rotation.y = phi - Math.PI / 2;
    blanketPart.add(leg);
  }
  blanketPart.add(pipe({ points: [[-2.35, 0.35, -0.55], [-2.95, 0.35, -0.82], [-3.25, -0.95, -0.95], [-3.25, -1.78, -0.95]], r: 0.095, tone: "graphite" }));
  blanketPart.add(pipe({ points: [[-2.2, -0.35, -0.78], [-2.8, -0.35, -1.08], [-3.05, -1.25, -1.2], [-3.05, -1.78, -1.2]], r: 0.095, tone: "clayDark" }));
  reg("blanket_vessel", blanketPart, { anchor: [1.92, 0.96, 1.15], accent: "gold" });

  // 6. W-SHAPED ARMORED DIVERTOR & EXHAUST DUCTS
  const divertorPart = new THREE.Group();
  const wProfile = [
    [1.26, -0.82], [1.34, -0.82], [1.46, -1.04], [1.58, -0.9], [1.68, -0.9],
    [1.8, -1.04], [1.92, -0.82], [2.0, -0.82], [1.94, -1.16], [1.32, -1.16],
  ].reverse();
  const divMesh = new THREE.Mesh(
    buildSolidProfileSweep(wProfile, PHI_START, PHI_END, 40),
    createClayMaterial("graphite", { roughness: 0.48, metalness: 0.28 }),
  );
  divMesh.castShadow = true;
  divMesh.receiveShadow = true;
  addArchitecturalEdges(divMesh, 24);
  divertorPart.add(divMesh);
  for (const phi of [165 * DEG, 230 * DEG, 295 * DEG]) {
    const duct = boxPlate({ w: 0.26, h: 0.62, d: 0.22, tone: "clayDark" });
    duct.position.set(1.63 * Math.sin(phi), -1.46, 1.63 * Math.cos(phi));
    duct.rotation.y = phi - Math.PI / 2;
    divertorPart.add(duct);
  }
  reg("divertor", divertorPart, { anchor: [1.55, -0.96, 0.85], accent: "teal" });

  // 7. VOLUMETRIC GLSL TOROIDAL PLASMA + TRAPPED ALPHA SPARKS
  const plasmaPart = new THREE.Group();
  plasmaPart.userData.isAirVolume = true;
  const outerPlasmaMat = createPlasmaShaderMaterial(0.46, 0.0);
  const innerPlasmaMat = createPlasmaShaderMaterial(0.76, 1.0);
  const initDark = ctx.theme === "dark" ? 1 : 0;
  outerPlasmaMat.uniforms.uDarkMode.value = initDark;
  innerPlasmaMat.uniforms.uDarkMode.value = initDark;
  const plasmaOuter = new THREE.Mesh(buildPlasmaTorusGeo(1.65, 0.47, 1.33, 0.32, 64, 24), outerPlasmaMat);
  const plasmaInner = new THREE.Mesh(buildPlasmaTorusGeo(1.65, 0.25, 1.3, 0.28, 64, 20), innerPlasmaMat);
  plasmaOuter.renderOrder = 4;
  plasmaInner.renderOrder = 5;
  plasmaPart.add(plasmaOuter, plasmaInner);

  const ALPHA_COUNT = 36;
  const alphaMat = new THREE.MeshBasicMaterial({ color: ACCENT_TOKENS.gold, transparent: true, opacity: 0.85, depthWrite: false });
  alphaMat.userData.isFlame = true;
  alphaMat.userData.baseOpacity = 0.85;
  const alphaMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 10, 8), alphaMat, ALPHA_COUNT);
  alphaMesh.renderOrder = 6;
  plasmaPart.add(alphaMesh);
  reg("plasma", plasmaPart, { anchor: [1.68, 0.08, 0.42], accent: "ember" });

  // 8. HELICAL MAGNETIC CAGE STREAMLINES
  const magCurves = [0, 1, 2, 3].map((k) => {
    const pts = [];
    const N = 36;
    const phiOff = (k / 4) * Math.PI * 2;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const phi = phiOff + u * Math.PI * 2;
      const theta = u * Math.PI * 6;
      const [r, y] = dTorusPoint(1.65, 0.53, 1.33, 0.32, theta);
      pts.push([r * Math.sin(phi), y, r * Math.cos(phi)]);
    }
    return pts;
  });
  const magFlow = flowRibbon({ curves: magCurves, radius: 0.02, color: "cobalt", speed: 0.78, particleCount: 44, opacity: 0.46 });
  reg("mag_field", magFlow.group, { anchor: [2.02, 0.62, 0.78], accent: "cobalt" });

  // 9. FAST NEUTRON FLUX DARTS (crossing magnetic cage into blanket)
  const NEUTRON_COUNT = 48;
  const neutronMat = new THREE.MeshBasicMaterial({ color: ACCENT_TOKENS.orange, transparent: true, opacity: 0.9, depthWrite: false });
  neutronMat.userData.isFlame = true;
  neutronMat.userData.baseOpacity = 0.9;
  const neutronGeo = new THREE.CylinderGeometry(0.015, 0.028, 0.38, 8);
  neutronGeo.rotateX(Math.PI / 2);
  const neutronMesh = new THREE.InstancedMesh(neutronGeo, neutronMat, NEUTRON_COUNT);
  neutronMesh.renderOrder = 6;
  const neutronSeeds = Array.from({ length: NEUTRON_COUNT }, (_, i) => ({
    phi: PHI_START + 0.14 + ((i * 0.6180339) % 1) * (PHI_END - PHI_START - 0.28),
    theta: ((i * 2.39996) % (Math.PI * 2)) - Math.PI,
    phase: (i / NEUTRON_COUNT),
  }));
  const neutronPart = new THREE.Group();
  neutronPart.add(neutronMesh);
  reg("neutron_flux", neutronPart, { anchor: [2.28, 0.34, 0.48], accent: "orange" });

  const dummy = new THREE.Object3D();
  const pOrigin = new THREE.Vector3();
  const pTarget = new THREE.Vector3();
  let elapsed = 0;

  return {
    engineKind: "A",
    getRegisteredIds: () => stage.getRegisteredIds(),
    getCameraPresets: () => stage.getCameraPresets(),
    setFocus: (ids, acc) => stage.setFocus(ids ?? null, acc || undefined),
    setReveal: (ids) => stage.setReveal(ids ?? null),
    setCamera: (p, z) => stage.goToCamera(p || "hero", z),
    resetCamera: () => stage.resetCamera(),
    setTheme(theme) {
      const dark = theme === "dark" ? 1 : 0;
      outerPlasmaMat.uniforms.uDarkMode.value = dark;
      innerPlasmaMat.uniforms.uDarkMode.value = dark;
      stage.setTheme(dark ? "dark" : "light");
    },
    resize: () => stage.resize(),
    getCalloutPos: (id) => stage.projectAnchor(id),
    update(dt, sim = {}) {
      const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      elapsed += safeDt;

      const tempNorm = Number(sim.tempNorm ?? 0.55);
      const fieldNorm = Number(sim.fieldNorm ?? 0.26);
      const fusionNorm = Number(sim.fusionNorm ?? 0.45);
      const plasmaSpin = Number(sim.plasmaSpin ?? 1.5);
      const neutronIntensity = Number(sim.neutronIntensity ?? 0.35);
      const alphaIntensity = Number(sim.alphaIntensity ?? 0.45);

      for (const m of dCoilMeshes) {
        const s = 0.92 + fieldNorm * 0.48;
        m.scale.set(1, 1, s);
      }

      outerPlasmaMat.uniforms.uTempNorm.value = tempNorm;
      outerPlasmaMat.uniforms.uFusionNorm.value = fusionNorm;
      innerPlasmaMat.uniforms.uTempNorm.value = tempNorm;
      innerPlasmaMat.uniforms.uFusionNorm.value = fusionNorm;

      for (let i = 0; i < ALPHA_COUNT; i++) {
        const u = ((i / ALPHA_COUNT) + elapsed * 0.16 * (0.7 + alphaIntensity)) % 1;
        const phi = u * Math.PI * 2;
        const theta = u * Math.PI * 10 + i * 1.1;
        const [r, y] = dTorusPoint(1.65, 0.18 + (i % 3) * 0.05, 1.3, 0.28, theta);
        dummy.position.set(r * Math.sin(phi), y, r * Math.cos(phi));
        dummy.scale.setScalar(0.55 + alphaIntensity * 0.75);
        dummy.updateMatrix();
        alphaMesh.setMatrixAt(i, dummy.matrix);
      }
      alphaMesh.instanceMatrix.needsUpdate = true;

      magFlow.update(safeDt, {
        speedScale: 0.6 + plasmaSpin * 0.55,
        opacityScale: 0.55 + fieldNorm * 0.75,
        colorHex: ACCENT_TOKENS.cobalt,
      });

      const activeNeutrons = Math.max(20, Math.round(NEUTRON_COUNT * Math.min(1, 0.42 + neutronIntensity * 0.58)));
      neutronMesh.count = activeNeutrons;

      for (let i = 0; i < activeNeutrons; i++) {
        const sd = neutronSeeds[i];
        const prog = (sd.phase + elapsed * (0.55 + 0.95 * neutronIntensity)) % 1;
        const s = Math.sin(sd.phi);
        const c = Math.cos(sd.phi);
        const [r0, y0] = dTorusPoint(1.65, 0.16, 1.32, 0.3, sd.theta);
        const [r1, y1] = dTorusPoint(1.65, 0.76, 1.35, 0.34, sd.theta);
        pOrigin.set(r0 * s, y0, r0 * c);
        pTarget.set(r1 * s, y1, r1 * c);
        dummy.position.lerpVectors(pOrigin, pTarget, prog);
        dummy.lookAt(pTarget);
        const lenScale = (0.78 + 0.62 * Math.min(1.2, neutronIntensity)) * Math.sin(prog * Math.PI);
        dummy.scale.set(0.8 + 0.4 * neutronIntensity, 0.8 + 0.4 * neutronIntensity, Math.max(0.08, lenScale));
        dummy.updateMatrix();
        neutronMesh.setMatrixAt(i, dummy.matrix);
      }
      neutronMesh.instanceMatrix.needsUpdate = true;

      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
