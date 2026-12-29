import * as THREE from "three";
import {
  ACCENT_TOKENS,
  addArchitecturalEdges,
  airVolume,
  baseMount,
  boxPlate,
  createClayMaterial,
  createStudioStage,
  flowRibbon,
} from "@visualize/engine-a";

/**
 * 80-Story Cutaway Supertall Skyscraper — 3D Physical CAD Studio Scene (Engine A)
 *
 * Coordinate convention:
 *   - Y-up; floor shadow pad at y = -2.46.
 *   - Bedrock granite: y = -2.45 .. -1.95; soil & 16 caisson piles: y = -2.30 .. -1.20.
 *   - Reinforced concrete mat foundation: y = -1.42 .. -1.18 (top at y = -1.18).
 *   - Superstructure sway pivot bolted at y = -1.18; tower rises 3.60 units (320 m) + crown spire to +4.04.
 *   - Front-right (+X, +Z) quadrant cut open to expose caissons, elevator core, outriggers, and TMD.
 */

const CAMERA_PRESETS = {
  hero: { position: [7.6, 3.1, 8.8], target: [0.0, -0.48, 0.0], zoom: 1.0 },
  foundation: { position: [6.8, 2.3, 7.6], target: [0.0, -1.85, 0.0], zoom: 2.1 },
  core_rise: { position: [7.2, 2.7, 8.2], target: [0.0, -0.82, 0.0], zoom: 1.48 },
  frame_crane: { position: [7.6, 3.3, 8.4], target: [0.0, -0.32, 0.0], zoom: 1.04 },
  curtain_wall: { position: [6.4, 2.9, 9.2], target: [0.0, -0.15, 0.0], zoom: 1.06 },
  crown_damper: { position: [6.6, 2.9, 7.6], target: [0.0, 1.98, 0.0], zoom: 2.35 },
  compare: { position: [7.8, 3.0, 9.0], target: [0.0, -0.52, 0.0], zoom: 0.96 },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function addPlate(parent, w, h, d, x, y, z, tone = "clayMid", edgeDeg = 22) {
  const plate = boxPlate({ w, h, d, tone, edgeThresholdDeg: edgeDeg });
  plate.position.set(x, y, z);
  parent.add(plate);
  return plate;
}

function addDiagonalBrace(parent, p1, p2, thick = 0.036, tone = "clayDark") {
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const dir = v2.clone().sub(v1);
  const len = dir.length();
  const geo = new THREE.BoxGeometry(thick, len, thick);
  const mat = createClayMaterial(tone, { roughness: 0.58, metalness: 0.22 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(v1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addArchitecturalEdges(mesh, 24);
  parent.add(mesh);
  return mesh;
}

export function mount(canvas, ctx = {}) {
  const stage = createStudioStage(canvas, {
    theme: ctx.theme === "dark" ? "dark" : "light",
    frustumSize: 8.8,
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
    pixelRatioCap: 2,
  });

  const registeredIds = [];
  const register = (id, object, opts) => {
    registeredIds.push(id);
    stage.registerPart(id, object, opts);
  };

  stage.root.add(baseMount({ y: -2.46, radius: 3.3 }));

  // -------------------------------------------------------------------------
  // 1. BEDROCK, EXCAVATION SOIL & 16 DRILLED CAISSON PILES (foundation)
  // -------------------------------------------------------------------------
  const foundationPart = new THREE.Group();
  foundationPart.name = "part_foundation";

  // Cutaway granite bedrock stratum (y = -2.45 .. -1.95), +X/+Z quadrant open
  addPlate(foundationPart, 2.2, 0.5, 1.1, 0.0, -2.2, -0.55, "graphite", 22);
  addPlate(foundationPart, 1.1, 0.5, 1.1, -0.55, -2.2, 0.55, "graphite", 22);

  // Lower overburden soil stratum (y = -1.95 .. -1.42), +X/+Z quadrant open
  addPlate(foundationPart, 2.2, 0.53, 1.1, 0.0, -1.685, -0.55, "clayDark", 22);
  addPlate(foundationPart, 1.1, 0.53, 1.1, -0.55, -1.685, 0.55, "clayDark", 22);

  // Retaining soil rim behind mat foundation (-Z and -X faces)
  addPlate(foundationPart, 2.2, 0.24, 0.16, 0.0, -1.3, -1.02, "clayDark", 22);
  addPlate(foundationPart, 0.16, 0.24, 2.04, -1.02, -1.3, 0.08, "clayDark", 22);

  // 16 drilled caisson piles socketed into bedrock (-2.30) and terminating inside mat (-1.32)
  const pileCoords = [-0.66, -0.22, 0.22, 0.66];
  const pileGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.98, 20);
  const pileMat = createClayMaterial("clayMid", { roughness: 0.72, metalness: 0.08 });
  for (const px of pileCoords) {
    for (const pz of pileCoords) {
      const pile = new THREE.Mesh(pileGeo, pileMat);
      pile.position.set(px, -1.81, pz);
      pile.castShadow = true;
      pile.receiveShadow = true;
      addArchitecturalEdges(pile, 26);
      foundationPart.add(pile);
    }
  }
  register("foundation", foundationPart, { anchor: [0.22, -1.82, 0.66], accent: "gold" });

  // -------------------------------------------------------------------------
  // 2. REINFORCED CONCRETE MAT FOUNDATION SLAB (mat_slab)
  // -------------------------------------------------------------------------
  const matSlabPart = new THREE.Group();
  matSlabPart.name = "part_mat_slab";
  addPlate(matSlabPart, 1.84, 0.24, 1.84, 0.0, -1.3, 0.0, "clayLight", 20);
  addPlate(matSlabPart, 1.62, 0.03, 1.62, 0.0, -1.165, 0.0, "clayMid", 20);
  register("mat_slab", matSlabPart, { anchor: [0.76, -1.3, 0.68], accent: "orange" });

  // -------------------------------------------------------------------------
  // SUPERSTRUCTURE SWAY PIVOT (bolted to top of mat slab at y = -1.18)
  // -------------------------------------------------------------------------
  const towerSwayGroup = new THREE.Group();
  towerSwayGroup.name = "tower_sway_pivot";
  towerSwayGroup.position.set(0, -1.18, 0);
  stage.root.add(towerSwayGroup);

  // -------------------------------------------------------------------------
  // 3. JUMP-FORMED CONCRETE CORE & ELEVATOR SPINE (core)
  // -------------------------------------------------------------------------
  const corePart = new THREE.Group();
  corePart.name = "part_core";
  towerSwayGroup.add(corePart);

  const coreTiers = [];
  const TIER_H = 0.45;
  for (let i = 0; i < 8; i++) {
    const tier = new THREE.Group();
    tier.position.y = i * TIER_H;
    const cy = TIER_H * 0.5;
    // Cutaway core walls (-Z back, -X left, partial +X/-Z wing, partial -X/+Z wing)
    addPlate(tier, 0.62, TIER_H, 0.08, 0.0, cy, -0.27, "clayMid", 24);
    addPlate(tier, 0.08, TIER_H, 0.54, -0.27, cy, 0.04, "clayMid", 24);
    addPlate(tier, 0.08, TIER_H, 0.24, 0.27, cy, -0.11, "clayMid", 24);
    addPlate(tier, 0.24, TIER_H, 0.08, -0.11, cy, 0.27, "clayMid", 24);
    // Recessed elevator shaft backplate & divider ribs
    addPlate(tier, 0.46, TIER_H, 0.03, 0.0, cy, -0.18, "graphite", 24);
    addPlate(tier, 0.035, TIER_H, 0.28, -0.07, cy, -0.04, "graphite", 24);
    addPlate(tier, 0.035, TIER_H, 0.28, 0.08, cy, -0.04, "graphite", 24);
    // Horizontal tier lintel collar
    addPlate(tier, 0.64, 0.035, 0.64, 0.0, TIER_H - 0.018, 0.0, "clayDark", 24);
    corePart.add(tier);
    coreTiers.push(tier);
  }

  // Hydraulic Jump-Form Rig Collar tracking the active top of the rising core
  const jumpFormGroup = new THREE.Group();
  jumpFormGroup.name = "jump_form_collar";
  addPlate(jumpFormGroup, 0.74, 0.09, 0.07, 0.0, 0.02, -0.34, "clayDark", 24);
  addPlate(jumpFormGroup, 0.74, 0.09, 0.07, 0.0, 0.02, 0.34, "clayDark", 24);
  addPlate(jumpFormGroup, 0.07, 0.09, 0.62, -0.34, 0.02, 0.0, "clayDark", 24);
  addPlate(jumpFormGroup, 0.07, 0.09, 0.62, 0.34, 0.02, 0.0, "clayDark", 24);
  for (const jx of [-0.32, 0.32]) {
    for (const jz of [-0.32, 0.32]) {
      addPlate(jumpFormGroup, 0.05, 0.22, 0.05, jx, -0.08, jz, "graphite", 24);
    }
  }
  corePart.add(jumpFormGroup);
  register("core", corePart, { anchor: [0.0, 0.85, 0.34], accent: "orange" });

  // -------------------------------------------------------------------------
  // 4. STEEL MEGA-COLUMNS, FLOOR SLABS & OUTRIGGER TRUSSES (steel_frame)
  // -------------------------------------------------------------------------
  const framePart = new THREE.Group();
  framePart.name = "part_steel_frame";
  towerSwayGroup.add(framePart);

  const frameBays = [];
  const BAY_H = 0.225;
  const colPositions = [
    [-0.73, -0.73],
    [0.0, -0.73],
    [0.73, -0.73],
    [0.73, 0.0],
    [0.73, 0.73],
    [0.0, 0.73],
    [-0.73, 0.73],
    [-0.73, 0.0],
  ];

  for (let i = 0; i < 16; i++) {
    const bay = new THREE.Group();
    bay.position.y = i * BAY_H;
    const cy = BAY_H * 0.5;

    // 8 perimeter steel mega-columns
    for (const [cx, cz] of colPositions) {
      // Leave front corner column open above lobby bays so interior core/outriggers read cleanly
      if (i >= 2 && cx > 0.5 && cz > 0.5) continue;
      addPlate(bay, 0.065, BAY_H, 0.065, cx, cy, cz, "graphite", 24);
    }

    // Perimeter spandrel beams
    addPlate(bay, 1.52, 0.036, 0.045, 0.0, BAY_H - 0.018, -0.73, "clayDark", 24);
    addPlate(bay, 0.045, 0.036, 1.52, -0.73, BAY_H - 0.018, 0.0, "clayDark", 24);
    if (i < 2) {
      addPlate(bay, 1.52, 0.036, 0.045, 0.0, BAY_H - 0.018, 0.73, "clayDark", 24);
      addPlate(bay, 0.045, 0.036, 1.52, 0.73, BAY_H - 0.018, 0.0, "clayDark", 24);
      addPlate(bay, 1.5, 0.028, 1.5, 0.0, BAY_H - 0.014, 0.0, "clayLight", 22);
    } else {
      // L-shaped cutaway composite floor slabs (cut open on front-right +X/+Z quadrant)
      addPlate(bay, 1.5, 0.028, 0.75, 0.0, BAY_H - 0.014, -0.375, "clayLight", 22);
      addPlate(bay, 0.75, 0.028, 0.75, -0.375, BAY_H - 0.014, 0.375, "clayLight", 22);
    }

    // Outrigger & belt trusses at Floor 30 (bay 5) and Floor 60 (bay 11)
    if (i === 5 || i === 11) {
      // Radial outrigger X-braces connecting core to perimeter mega-columns
      addDiagonalBrace(bay, [-0.71, 0.01, 0.0], [-0.31, BAY_H - 0.02, 0.0]);
      addDiagonalBrace(bay, [-0.71, BAY_H - 0.02, 0.0], [-0.31, 0.01, 0.0]);
      addDiagonalBrace(bay, [0.71, 0.01, 0.0], [0.31, BAY_H - 0.02, 0.0]);
      addDiagonalBrace(bay, [0.71, BAY_H - 0.02, 0.0], [0.31, 0.01, 0.0]);
      addDiagonalBrace(bay, [0.0, 0.01, -0.71], [0.0, BAY_H - 0.02, -0.31]);
      addDiagonalBrace(bay, [0.0, BAY_H - 0.02, -0.71], [0.0, 0.01, -0.31]);
      // Perimeter belt truss diagonals
      addDiagonalBrace(bay, [-0.73, 0.01, -0.73], [0.0, BAY_H - 0.02, -0.73]);
      addDiagonalBrace(bay, [0.0, BAY_H - 0.02, -0.73], [0.73, 0.01, -0.73]);
      addDiagonalBrace(bay, [-0.73, 0.01, 0.73], [-0.73, BAY_H - 0.02, 0.0]);
      addDiagonalBrace(bay, [-0.73, BAY_H - 0.02, 0.0], [-0.73, 0.01, -0.73]);
    }

    framePart.add(bay);
    frameBays.push(bay);
  }
  register("steel_frame", framePart, { anchor: [-0.76, 1.35, 0.45], accent: "cobalt" });

  // -------------------------------------------------------------------------
  // 5. CORE-TIED SELF-CLIMBING TOWER CRANE (crane)
  // -------------------------------------------------------------------------
  const cranePart = new THREE.Group();
  cranePart.name = "part_crane";
  towerSwayGroup.add(cranePart);

  const craneAssembly = new THREE.Group();
  cranePart.add(craneAssembly);

  // Two horizontal steel tie-in collars bolting crane mast (-0.58) directly into core (-0.31)
  addPlate(craneAssembly, 0.34, 0.055, 0.14, -0.44, -0.28, 0.0, "graphite", 24);
  addPlate(craneAssembly, 0.34, 0.055, 0.14, -0.44, -0.56, 0.0, "graphite", 24);
  // Vertical crane mast
  addPlate(craneAssembly, 0.11, 1.32, 0.11, -0.58, 0.0, 0.0, "clayDark", 24);

  const craneSlew = new THREE.Group();
  craneSlew.position.set(-0.58, 0.66, 0.0);
  craneAssembly.add(craneSlew);

  // Operator cab & turntable
  addPlate(craneSlew, 0.22, 0.14, 0.2, 0.0, 0.06, 0.0, "clayLight", 24);
  // Apex A-frame mast
  addDiagonalBrace(craneSlew, [-0.05, 0.12, 0.0], [0.0, 0.38, 0.0], 0.032, "clayDark");
  addDiagonalBrace(craneSlew, [0.05, 0.12, 0.0], [0.0, 0.38, 0.0], 0.032, "clayDark");
  // Main horizontal jib boom (+X) and counter-jib (-X)
  addPlate(craneSlew, 1.72, 0.08, 0.1, 0.86, 0.13, 0.0, "clayDark", 24);
  addPlate(craneSlew, 0.64, 0.075, 0.1, -0.32, 0.13, 0.0, "clayDark", 24);
  // Counterweight blocks
  addPlate(craneSlew, 0.22, 0.15, 0.18, -0.54, 0.08, 0.0, "graphite", 24);
  // Pendant stay rods
  addDiagonalBrace(craneSlew, [0.0, 0.37, 0.0], [1.45, 0.16, 0.0], 0.016, "graphite");
  addDiagonalBrace(craneSlew, [0.0, 0.37, 0.0], [-0.52, 0.16, 0.0], 0.016, "graphite");

  // Animated trolley, hoist cable, and steel I-beam
  const craneTrolley = new THREE.Group();
  craneTrolley.position.set(1.1, 0.07, 0.0);
  craneSlew.add(craneTrolley);
  addPlate(craneTrolley, 0.14, 0.05, 0.12, 0.0, 0.0, 0.0, "graphite", 24);

  const hoistCable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 1.0, 8),
    createClayMaterial("graphite", { roughness: 0.45, metalness: 0.35 }),
  );
  hoistCable.position.y = -0.22;
  craneTrolley.add(hoistCable);

  const hoistedBeam = boxPlate({ w: 0.42, h: 0.045, d: 0.05, tone: "graphite", edgeThresholdDeg: 24 });
  hoistedBeam.position.y = -0.44;
  craneTrolley.add(hoistedBeam);

  register("crane", cranePart, { anchor: [-0.58, 0.72, 0.08], accent: "gold" });

  // -------------------------------------------------------------------------
  // 6. HUNG UNITIZED GLASS CURTAIN WALL (curtain_wall)
  // -------------------------------------------------------------------------
  const curtainPart = new THREE.Group();
  curtainPart.name = "part_curtain_wall";
  towerSwayGroup.add(curtainPart);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef2,
    roughness: 0.16,
    metalness: 0.1,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  glassMat.userData.isGlass = true;
  glassMat.userData.baseColorHex = 0xe6eef2;
  glassMat.userData.baseOpacity = 0.3;
  glassMat.userData.baseTransparent = true;

  const facadeBands = [];
  const addGlassPanel = (parent, w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
    m.position.set(x, y, z);
    m.renderOrder = 4;
    m.userData.isGlass = true;
    addArchitecturalEdges(m, 26, { opacity: 0.34 });
    parent.add(m);
  };

  for (let i = 0; i < 16; i++) {
    const band = new THREE.Group();
    band.position.y = i * BAY_H;
    const cy = BAY_H * 0.5;
    // Full -Z and -X curtain faces + outer halves of +X and +Z (leaving +X/+Z cutaway corner open)
    addGlassPanel(band, 1.56, BAY_H - 0.02, 0.022, 0.0, cy, -0.78);
    addGlassPanel(band, 0.022, BAY_H - 0.02, 1.56, -0.78, cy, 0.0);
    addGlassPanel(band, 0.022, BAY_H - 0.02, 0.76, 0.78, cy, -0.39);
    addGlassPanel(band, 0.76, BAY_H - 0.02, 0.022, -0.39, cy, 0.78);
    // Horizontal aluminum spandrel mullions clipped directly to slab edge
    addPlate(band, 1.58, 0.024, 0.032, 0.0, BAY_H - 0.012, -0.78, "clayLight", 26);
    addPlate(band, 0.032, 0.024, 1.58, -0.78, BAY_H - 0.012, 0.0, "clayLight", 26);
    addPlate(band, 0.032, 0.024, 0.78, 0.78, BAY_H - 0.012, -0.39, "clayLight", 26);
    addPlate(band, 0.78, 0.024, 0.032, -0.39, BAY_H - 0.012, 0.78, "clayLight", 26);
    curtainPart.add(band);
    facadeBands.push(band);
  }
  register("curtain_wall", curtainPart, { anchor: [-0.78, 2.05, 0.55], accent: "teal" });

  // -------------------------------------------------------------------------
  // 7. CROWN ATRIUM & 600-TON TUNED MASS DAMPER PENDULUM (damper)
  // -------------------------------------------------------------------------
  const damperPart = new THREE.Group();
  damperPart.name = "part_damper";
  towerSwayGroup.add(damperPart);

  const crownGroup = new THREE.Group();
  damperPart.add(crownGroup);
  // Crown floor & roof transfer cap (y = 3.05 .. 3.62)
  addPlate(crownGroup, 1.34, 0.05, 1.34, 0.0, 3.07, 0.0, "clayMid", 22);
  addPlate(crownGroup, 1.18, 0.07, 1.18, 0.0, 3.62, 0.0, "clayMid", 22);
  // 3 visible crown corner piers (front-right pier cutaway for crystal clear view of TMD)
  for (const [px, pz] of [[-0.54, -0.54], [0.54, -0.54], [-0.54, 0.54]]) {
    addPlate(crownGroup, 0.09, 0.54, 0.09, px, 3.345, pz, "graphite", 24);
  }
  // Architectural spire mast atop roof cap
  const spireMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.055, 0.44, 20),
    createClayMaterial("graphite", { roughness: 0.44, metalness: 0.34 }),
  );
  spireMesh.position.set(0.0, 3.84, 0.0);
  spireMesh.castShadow = true;
  addArchitecturalEdges(spireMesh, 26);
  crownGroup.add(spireMesh);

  // Suspended Pendulum Pivot at underside of roof cap (0, 3.58, 0)
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0.0, 3.58, 0.0);
  crownGroup.add(pendulumPivot);

  const pendulumMassGroup = new THREE.Group();
  pendulumMassGroup.position.set(0.0, -0.31, 0.0);
  pendulumPivot.add(pendulumMassGroup);

  // 4 steel hanger cables connecting roof anchor to pendulum mass
  for (const [hx, hz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) {
    addDiagonalBrace(pendulumPivot, [hx * 1.3, 0.0, hz * 1.3], [hx, -0.31, hz], 0.014, "graphite");
  }

  // Tiered steel Tuned Mass Damper sphere + equatorial collar
  const sphereMat = createClayMaterial("clayDark", { roughness: 0.42, metalness: 0.36 });
  const tmdSphere = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 18), sphereMat);
  tmdSphere.castShadow = true;
  tmdSphere.receiveShadow = true;
  addArchitecturalEdges(tmdSphere, 26);
  pendulumMassGroup.add(tmdSphere);

  const tmdCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.06, 24),
    createClayMaterial("graphite", { roughness: 0.45, metalness: 0.35 }),
  );
  addArchitecturalEdges(tmdCollar, 24);
  pendulumMassGroup.add(tmdCollar);

  // 4 hydraulic viscous damper pistons connecting atrium floor to pendulum base collar
  const damperStruts = [];
  const floorAnchors = [
    [-0.42, 3.09, -0.42],
    [0.42, 3.09, -0.42],
    [-0.42, 3.09, 0.42],
    [0.42, 3.09, 0.42],
  ];
  const strutGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.0, 10);
  const strutMat = createClayMaterial("graphite", { roughness: 0.46, metalness: 0.34 });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(strutGeo, strutMat);
    m.castShadow = true;
    crownGroup.add(m);
    damperStruts.push(m);
  }

  register("damper", damperPart, { anchor: [0.22, 3.3, 0.25], accent: "orange" });

  // -------------------------------------------------------------------------
  // 8. VOLUMETRIC WIND FLOW & LEEWARD VORTEX STREAMLINES (wind_flow)
  // -------------------------------------------------------------------------
  const windFlowPart = new THREE.Group();
  windFlowPart.name = "part_wind_flow";
  windFlowPart.position.set(0.0, 1.35, 0.0);

  const windMist = airVolume({
    x0: -3.2,
    length: 6.4,
    rInner: 0.78,
    rOuter: 1.48,
    rInnerEnd: 0.85,
    rOuterEnd: 1.62,
    intakeFlare: 0.14,
    color: "cobalt",
    secondaryColor: 0x60a5fa,
    opacity: 0.34,
    speed: 0.78,
    puffCount: 130,
    swirl: 0.45,
  });
  windFlowPart.add(windMist.group);

  const vortexRibbons = flowRibbon({
    curves: [
      [
        [-2.8, 0.5, 0.35],
        [-1.1, 0.56, 0.85],
        [0.0, 0.62, 1.04],
        [1.2, 0.52, 0.76],
        [2.8, 0.58, 0.42],
      ],
      [
        [-2.8, -0.2, -0.35],
        [-1.1, -0.15, -0.88],
        [0.0, -0.1, -1.06],
        [1.2, -0.22, -0.74],
        [2.8, -0.16, -0.38],
      ],
    ],
    radius: 0.022,
    color: "cobalt",
    speed: 0.9,
    particleCount: 28,
    opacity: 0.28,
    swirlAmp: 0.04,
    swirlFreq: 2.2,
  });
  windFlowPart.add(vortexRibbons.group);

  register("wind_flow", windFlowPart, { anchor: [-1.38, 1.55, 0.35], accent: "cobalt" });

  let elapsed = 0;
  let currentDamperScale = 1.0;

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
    setFocus(ids, accents) {
      stage.setFocus(ids ?? null, accents || undefined);
    },
    setReveal(ids) {
      stage.setReveal(ids ?? null);
    },
    setCamera(preset, zoom) {
      stage.goToCamera(preset || "hero", zoom);
    },
    resetCamera() {
      stage.resetCamera();
    },
    setTheme(theme) {
      stage.setTheme(theme === "dark" ? "dark" : "light");
    },
    resize() {
      stage.resize();
    },
    getCalloutPos(targetId) {
      return stage.projectAnchor(targetId);
    },
    update(dt, sim = {}, params = {}) {
      const safeDt = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0.016;
      elapsed += safeDt;

      const progressPct = Number(sim.progressPct ?? params.progressPct ?? 100);
      const windKmh = Number(sim.windKmh ?? params.windKmh ?? 90);
      const damperMassTons = Number(sim.damperMassTons ?? params.damperMassTons ?? 600);
      const coreFrac = clamp(sim.coreFrac ?? 1, 0, 1);
      const frameFrac = clamp(sim.frameFrac ?? 1, 0, 1);
      const facadeFrac = clamp(sim.facadeFrac ?? 1, 0, 1);
      const damperInstalledFrac = clamp(sim.damperInstalledFrac ?? 1, 0, 1);
      const topSwayCm = Number(sim.topSwayCm ?? 22);

      // 1. Progressive tier-by-tier construction of core, steel frame, and curtain wall
      for (let i = 0; i < coreTiers.length; i++) {
        const local = clamp(coreFrac * coreTiers.length - i, 0, 1);
        coreTiers[i].visible = local > 0.02;
        coreTiers[i].scale.set(1, Math.max(0.02, local), 1);
      }
      const coreTop = coreFrac * 3.6;
      jumpFormGroup.visible = coreFrac > 0.02 && coreFrac < 0.97;
      jumpFormGroup.position.y = coreTop;

      for (let i = 0; i < frameBays.length; i++) {
        const local = clamp(frameFrac * frameBays.length - i, 0, 1);
        frameBays[i].visible = local > 0.02;
        frameBays[i].scale.set(1, Math.max(0.02, local), 1);
      }

      for (let i = 0; i < facadeBands.length; i++) {
        const local = clamp(facadeFrac * facadeBands.length - i, 0, 1);
        facadeBands[i].visible = local > 0.02;
        facadeBands[i].scale.set(1, Math.max(0.02, local), 1);
      }

      // 2. Self-climbing tower crane tied to the rising core
      const frameTop = frameFrac * 3.6;
      cranePart.position.y = Math.max(coreTop, frameTop) + 0.05;
      const craneActive = progressPct < 97 && Math.max(coreFrac, frameFrac) > 0.05;
      craneAssembly.visible = craneActive;
      if (craneActive) {
        craneSlew.rotation.y = Math.sin(elapsed * 0.65) * 0.42;
        const drop = 0.25 + 0.22 * (Math.sin(elapsed * 1.25) * 0.5 + 0.5);
        hoistCable.scale.y = drop * 2.0;
        hoistCable.position.y = -drop;
        hoistedBeam.position.y = -drop * 2.0;
      }

      // 3. Lateral tower sway & counter-phase Tuned Mass Damper oscillation
      const swayPhase = Math.sin(elapsed * 2.1);
      const damperPhase = -Math.cos(elapsed * 2.1);
      const swayRad = (topSwayCm / 75) * 0.038 * swayPhase;
      towerSwayGroup.rotation.z = -swayRad;

      crownGroup.visible = coreFrac >= 0.92;
      const hasDamper = damperMassTons > 0 && damperInstalledFrac > 0.1;
      pendulumPivot.visible = hasDamper;
      const targetScale = hasDamper ? clamp(Math.cbrt(damperMassTons / 600), 0.38, 1.18) : 0.01;
      currentDamperScale += (targetScale - currentDamperScale) * (safeDt > 0 ? 1 - Math.exp(-safeDt * 8) : 1);
      pendulumMassGroup.scale.setScalar(currentDamperScale);

      const damperAmp = hasDamper ? clamp(windKmh / 140, 0.05, 1.0) * 0.26 : 0;
      pendulumPivot.rotation.z = damperPhase * damperAmp;

      // Update hydraulic damper piston rods connecting atrium floor to swinging pendulum
      const swingX = Math.sin(pendulumPivot.rotation.z) * 0.34;
      const swingY = 3.58 - Math.cos(pendulumPivot.rotation.z) * 0.34;
      for (let i = 0; i < damperStruts.length; i++) {
        const strut = damperStruts[i];
        strut.visible = hasDamper;
        if (!hasDamper) continue;
        const fa = new THREE.Vector3(...floorAnchors[i]);
        const pa = new THREE.Vector3(swingX, swingY, 0);
        const diff = pa.clone().sub(fa);
        const dist = Math.max(0.05, diff.length());
        strut.position.copy(fa).addScaledVector(diff, 0.5);
        strut.scale.set(1, dist, 1);
        strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
      }

      // 4. Volumetric wind mist & vortex streamlines scaled by windKmh
      const windNorm = clamp(windKmh / 90, 0, 1.8);
      windMist.update(safeDt, {
        speedScale: 0.15 + windNorm * 1.15,
        opacityScale: windKmh <= 5 ? 0.04 : 0.28 + windNorm * 0.65,
      });
      vortexRibbons.update(safeDt, {
        speedScale: 0.2 + windNorm * 1.25,
        opacityScale: windKmh <= 5 ? 0.04 : 0.25 + windNorm * 0.72,
        colorHex: ACCENT_TOKENS.cobalt,
      });

      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
