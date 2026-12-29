import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

// ---------------------------------------------------------------------------
// Deterministic Contract & Global Config
// ---------------------------------------------------------------------------
const W = 1280;
const H = 720;
const FPS = 30;
const DURATION = 16.0;
const USE_BLOOM = false; // Crisp ACESFilmic WebGL + additive optical glow (no clearcoat glare)

// Palette & Semantic Colors
const COL_BG = 0x070b14;
const COL_ROAD = 0x131926;
const COL_CYAN = 0x00e5ff;      // LiDAR, point cloud, PC5 Unicast
const COL_AMBER = 0xffb020;     // PC5 Groupcast, PSSCH CPM, turn signal
const COL_EMERALD = 0x22e58b;   // HARQ ACK (PSFCH), merge pocket, trajectory
const COL_CRIMSON = 0xff3b5c;   // Hazard, blocked LOS, RF shadow, HARQ NACK

const LANE_L = -3.4;
const LANE_C = 0.0;
const LANE_R = 3.4;
const ROAD_SPEED = 18.0; // m/s scroll (vehicles travel toward -Z)

// ---------------------------------------------------------------------------
// Seeded PRNG & Pure Math / Easing Helpers
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(0x5eed2026);

const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = x => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const smootherstep = x => {
  const c = clamp01(x);
  return c * c * c * (c * (c * 6 - 15) + 10);
};
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const segSmooth = (t, a, b) => smoothstep(seg(t, a, b));
const pulseWindow = (t, a, b, fade = 0.25) => {
  if (t < a || t > b) return 0;
  const fi = clamp01((t - a) / fade);
  const fo = clamp01((b - t) / fade);
  return Math.min(fi, fo);
};

// ---------------------------------------------------------------------------
// Renderer, Scene, Environment & Lighting
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(COL_BG);
scene.fog = new THREE.FogExp2(COL_BG, 0.0155);

const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
scene.environmentIntensity = 0.6;
roomEnv.dispose();
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(44, W / H, 0.2, 240);

// Lights (high-contrast midnight automotive studio)
const hemi = new THREE.HemisphereLight(0x7aa8f5, 0x080d18, 0.52);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xf2f7ff, 2.15);
keyLight.position.set(12, 20, 13);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x00d9ff, 1.55);
rimLight.position.set(-14, 8, -12);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0x3b82f6, 0.55);
fillLight.position.set(10, 6, -18);
scene.add(fillLight);

const hazardPointLight = new THREE.PointLight(COL_CRIMSON, 3.0, 18, 1.6);
scene.add(hazardPointLight);

// Optional bloom composer (finals only)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.30, 0.32, 0.84);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------------------
// CanvasTexture Generators (Pre-baked Synchronously, High-DPI Crispness)
// ---------------------------------------------------------------------------
function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function makePillTexture(text, opts = {}) {
  const {
    accent = '#00e5ff',
    bg = 'rgba(7, 13, 25, 0.90)',
    fg = '#eef6ff',
    font = '700 28px "Segoe UI", "Inter", system-ui, sans-serif',
    padX = 24,
    padY = 12,
    dot = false,
    borderWidth = 3,
  } = opts;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = font;
  const tm = ctx.measureText(text);
  const dotSpace = dot ? 26 : 0;
  const pw = Math.ceil(tm.width + padX * 2 + dotSpace);
  const ph = Math.ceil(44 + padY * 2);
  c.width = pw;
  c.height = ph;

  // Pill body
  roundRectPath(ctx, borderWidth, borderWidth, pw - borderWidth * 2, ph - borderWidth * 2, (ph - borderWidth * 2) / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = accent;
  ctx.stroke();

  if (dot) {
    ctx.beginPath();
    ctx.arc(padX + 8, ph / 2, 7, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  ctx.font = font;
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, padX + dotSpace, ph / 2 + 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return {tex, aspect: pw / ph, width: pw, height: ph};
}

function makeSpritePill(text, accent, heightWorld = 0.62, opts = {}) {
  const {tex, aspect} = makePillTexture(text, {accent, ...opts});
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(heightWorld * aspect, heightWorld, 1);
  sp.userData.aspect = aspect;
  sp.userData.targetPx = opts.targetPx ?? 24;
  sp.renderOrder = 60;
  return sp;
}

// Constant screen-space sizing so pills are never giant up close or tiny afar
const _tmpCamDir = new THREE.Vector3();
const _tmpToSp = new THREE.Vector3();
function fitPillToScreen(sp, targetPxOverride = null) {
  if (!sp.visible) return;
  camera.getWorldDirection(_tmpCamDir);
  sp.getWorldPosition(_tmpToSp);
  _tmpToSp.sub(camera.position);
  const depth = Math.max(2.5, _tmpToSp.dot(_tmpCamDir));
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const px = targetPxOverride ?? sp.userData.targetPx ?? 24;
  const worldH = 2 * depth * Math.tan(fovRad / 2) * (px / H);
  sp.scale.set(worldH * sp.userData.aspect, worldH, 1);
}

function makeHudPanel(drawFn, cw, ch) {
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');
  drawFn(ctx, cw, ch);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cw / 2, ch / 2), mat);
  mesh.renderOrder = 100;
  return mesh;
}

// ---------------------------------------------------------------------------
// Orthographic HUD Scene (Rendered AFTER bloom so text is razor-sharp)
// ---------------------------------------------------------------------------
const hudScene = new THREE.Scene();
const hudCamera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10);

// Top-left brand / topic header
const hudHeader = makeHudPanel((ctx, cw, ch) => {
  roundRectPath(ctx, 2, 2, cw - 4, ch - 4, 18);
  ctx.fillStyle = 'rgba(7, 13, 25, 0.80)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.42)';
  ctx.stroke();

  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(26, 22, 6, ch - 44);

  ctx.font = '800 32px "Segoe UI", "Inter", system-ui, sans-serif';
  ctx.fillStyle = '#f2f7ff';
  ctx.textBaseline = 'top';
  ctx.fillText('NR V2X SIDELINK', 46, 22);

  ctx.font = '600 21px "Segoe UI", "Inter", system-ui, sans-serif';
  ctx.fillStyle = '#8fa9cc';
  ctx.fillText('PC5 DIRECT  ·  UNICAST / GROUPCAST  ·  HARQ', 46, 62);
}, 560, 104);
hudHeader.position.set(-W / 2 + 24 + 560 / 4, H / 2 - 22 - 104 / 4, 0);
hudScene.add(hudHeader);

// Top-right compact semantic legend
const hudLegend = makeHudPanel((ctx, cw, ch) => {
  roundRectPath(ctx, 2, 2, cw - 4, ch - 4, 16);
  ctx.fillStyle = 'rgba(7, 13, 25, 0.80)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(148, 178, 220, 0.25)';
  ctx.stroke();

  const items = [
    {label: 'UNICAST', color: '#00e5ff', x: 24, y: 31},
    {label: 'GROUPCAST', color: '#ffb020', x: 174, y: 31},
    {label: 'HARQ ACK', color: '#22e58b', x: 24, y: 69},
    {label: 'HARQ NACK', color: '#ff3b5c', x: 174, y: 69},
  ];
  ctx.font = '700 20px "Segoe UI", "Inter", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (const it of items) {
    ctx.beginPath();
    ctx.arc(it.x + 8, it.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = it.color;
    ctx.fill();
    ctx.fillStyle = '#d9e6f7';
    ctx.fillText(it.label, it.x + 24, it.y + 1);
  }
}, 346, 100);
hudLegend.position.set(W / 2 - 24 - 346 / 4, H / 2 - 22 - 100 / 4, 0);
hudScene.add(hudLegend);

// Dynamic Act Badges (top-left under header)
const actSpecs = [
  {t0: 0.0, t1: 3.0, tag: 'ACT 1 / 5', label: 'DIRECT PC5  ·  BLIND SPOT', accent: '#ff3b5c'},
  {t0: 3.0, t1: 6.2, tag: 'ACT 2 / 5', label: 'SENSOR SHARING  ·  LiDAR CPM', accent: '#00e5ff'},
  {t0: 6.2, t1: 10.5, tag: 'ACT 3 / 5', label: 'GROUPCAST  ·  HARQ FEEDBACK', accent: '#ffb020'},
  {t0: 10.5, t1: 13.5, tag: 'ACT 4 / 5', label: 'PC5 UNICAST  ·  MERGE NEGOTIATION', accent: '#00e5ff'},
  {t0: 13.5, t1: 16.01, tag: 'ACT 5 / 5', label: 'COOPERATIVE DRIVING', accent: '#22e58b'},
];
const actBadges = actSpecs.map(s => {
  const m = makeHudPanel((ctx, cw, ch) => {
    roundRectPath(ctx, 2, 2, cw - 4, ch - 4, 24);
    ctx.fillStyle = 'rgba(7, 13, 25, 0.84)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = s.accent;
    ctx.stroke();

    ctx.font = '800 20px "Segoe UI", "Inter", system-ui, sans-serif';
    ctx.fillStyle = s.accent;
    ctx.textBaseline = 'middle';
    ctx.fillText(s.tag, 22, ch / 2 + 1);

    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(126, 13, 2, ch - 26);

    ctx.font = '700 20px "Segoe UI", "Inter", system-ui, sans-serif';
    ctx.fillStyle = '#eef5ff';
    ctx.fillText(s.label, 142, ch / 2 + 1);
  }, 560, 52);
  m.position.set(-W / 2 + 24 + 560 / 4, H / 2 - 22 - 104 / 2 - 10 - 52 / 4, 0);
  hudScene.add(m);
  return {spec: s, mesh: m};
});

// Beat captions along bottom
const captionSpecs = [
  {t0: 0.0, t1: 3.0, text: 'Tall truck blocks V2 forward radar from seeing the stalled hazard', accent: '#ff3b5c'},
  {t0: 3.0, t1: 6.2, text: 'V1 LiDAR scans hazard and packages a Collective Perception Message (CPM)', accent: '#00e5ff'},
  {t0: 6.2, t1: 7.45, text: 'V1 broadcasts CPM over PC5 Groupcast (1-to-M) via PSSCH', accent: '#ffb020'},
  {t0: 7.45, t1: 9.35, text: 'RF shadow causes V3 CRC fail  ·  PSFCH returns ACK / NACK', accent: '#ff3b5c'},
  {t0: 9.35, t1: 10.5, text: 'V1 retransmits HARQ RV1 to V3  ·  all peers share hazard X-ray', accent: '#22e58b'},
  {t0: 10.5, t1: 13.5, text: 'PC5 Unicast (V2 ↔ V4) negotiates merge  ·  V4 ACKs and yields gap', accent: '#00e5ff'},
  {t0: 13.5, t1: 16.01, text: 'V2 executes synchronized cooperative lane change past hazard', accent: '#22e58b'},
];
const captionPanels = captionSpecs.map(s => {
  const m = makeHudPanel((ctx, cw, ch) => {
    roundRectPath(ctx, 2, 2, cw - 4, ch - 4, 28);
    ctx.fillStyle = 'rgba(7, 13, 25, 0.86)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = s.accent;
    ctx.stroke();

    ctx.font = '600 25px "Segoe UI", "Inter", system-ui, sans-serif';
    ctx.fillStyle = '#f2f7ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.text, cw / 2, ch / 2 + 1);
  }, 1080, 62);
  m.position.set(0, -H / 2 + 34, 0);
  hudScene.add(m);
  return {spec: s, mesh: m};
});

// Thin bottom progress bar
const progBg = new THREE.Mesh(
  new THREE.PlaneGeometry(W, 4),
  new THREE.MeshBasicMaterial({color: 0x162238, depthTest: false, toneMapped: false}),
);
progBg.position.set(0, -H / 2 + 2, 0);
progBg.renderOrder = 105;
hudScene.add(progBg);

const progFillGeo = new THREE.PlaneGeometry(1, 4);
progFillGeo.translate(0.5, 0, 0);
const progFill = new THREE.Mesh(
  progFillGeo,
  new THREE.MeshBasicMaterial({color: COL_CYAN, depthTest: false, toneMapped: false}),
);
progFill.position.set(-W / 2, -H / 2 + 2, 0.1);
progFill.renderOrder = 106;
hudScene.add(progFill);

// ---------------------------------------------------------------------------
// 3-Lane Scrolling Highway & Environment
// ---------------------------------------------------------------------------
const roadGroup = new THREE.Group();
scene.add(roadGroup);

// Wide dark ground plane + subtle grid
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(240, 240),
  new THREE.MeshStandardMaterial({color: 0x060a12, roughness: 0.96, metalness: 0.05}),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
roadGroup.add(ground);

const gridMat = new THREE.MeshBasicMaterial({color: 0x13223b, transparent: true, opacity: 0.45});
const gridXCount = 26;
const gridZCount = 28;
const gridXGeo = new THREE.PlaneGeometry(0.05, 180);
gridXGeo.rotateX(-Math.PI / 2);
for (let i = 0; i < gridXCount; i++) {
  const gx = -52 + i * 4;
  if (Math.abs(gx) < 6.0) continue;
  const line = new THREE.Mesh(gridXGeo, gridMat);
  line.position.set(gx, -0.04, -18);
  roadGroup.add(line);
}
const gridZGeo = new THREE.PlaneGeometry(110, 0.06);
gridZGeo.rotateX(-Math.PI / 2);
const gridZInst = new THREE.InstancedMesh(gridZGeo, gridMat, gridZCount);
gridZInst.position.y = -0.035;
roadGroup.add(gridZInst);

// Asphalt road deck
const asphalt = new THREE.Mesh(
  new THREE.PlaneGeometry(11.8, 220),
  new THREE.MeshStandardMaterial({color: COL_ROAD, roughness: 0.78, metalness: 0.14}),
);
asphalt.rotation.x = -Math.PI / 2;
asphalt.position.set(0, 0.0, -25);
roadGroup.add(asphalt);

// Subtle shoulder rumble strips
const shoulderGeo = new THREE.PlaneGeometry(0.35, 220);
shoulderGeo.rotateX(-Math.PI / 2);
const shoulderMat = new THREE.MeshStandardMaterial({color: 0x1f2b3f, roughness: 0.85, metalness: 0.1});
for (const side of [-1, 1]) {
  const s = new THREE.Mesh(shoulderGeo, shoulderMat);
  s.position.set(side * 5.75, 0.005, -25);
  roadGroup.add(s);

  // Outer solid lane edge lines
  const edgeLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 220).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({color: 0x8ea3c4, transparent: true, opacity: 0.75}),
  );
  edgeLine.position.set(side * 5.1, 0.012, -25);
  roadGroup.add(edgeLine);

  // Metallic guardrail rail
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.34, 220),
    new THREE.MeshStandardMaterial({color: 0x435069, roughness: 0.42, metalness: 0.72}),
  );
  rail.position.set(side * 6.3, 0.62, -25);
  roadGroup.add(rail);
}

// Scrolling dashed lane dividers (x = -1.7 and +1.7)
const DASH_COUNT = 26;
const DASH_SPACING = 6.5;
const dashGeo = new THREE.PlaneGeometry(0.13, 2.7);
dashGeo.rotateX(-Math.PI / 2);
const dashMat = new THREE.MeshBasicMaterial({color: 0xc8d8ee, transparent: true, opacity: 0.72});
const dashes = new THREE.InstancedMesh(dashGeo, dashMat, DASH_COUNT * 2);
roadGroup.add(dashes);

// Scrolling guardrail posts & subtle reflector caps
const POST_COUNT = 26;
const POST_SPACING = 6.5;
const postGeo = new THREE.BoxGeometry(0.14, 0.85, 0.14);
const postMat = new THREE.MeshStandardMaterial({color: 0x2f3b50, roughness: 0.6, metalness: 0.6});
const posts = new THREE.InstancedMesh(postGeo, postMat, POST_COUNT * 2);
roadGroup.add(posts);

const reflGeo = new THREE.BoxGeometry(0.08, 0.12, 0.18);
const reflMat = new THREE.MeshBasicMaterial({color: 0x38bdf8});
const reflectors = new THREE.InstancedMesh(reflGeo, reflMat, POST_COUNT * 2);
roadGroup.add(reflectors);

// Seeded distant skyline monoliths for subtle parallax depth
const skylineCount = 34;
const skylineGeo = new THREE.BoxGeometry(1, 1, 1);
const skylineMat = new THREE.MeshStandardMaterial({color: 0x0b1220, roughness: 0.85, metalness: 0.3});
const skyline = new THREE.InstancedMesh(skylineGeo, skylineMat, skylineCount);
const skylineData = [];
for (let i = 0; i < skylineCount; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  skylineData.push({
    x: side * (16 + rng() * 34),
    z: -75 + rng() * 115,
    w: 2.2 + rng() * 4.8,
    h: 5.0 + rng() * 20.0,
    d: 2.5 + rng() * 5.0,
  });
}
scene.add(skyline);

// Distant dimmed cellular gNB tower (bypassed by direct PC5 sidelink)
const gnbGroup = new THREE.Group();
gnbGroup.position.set(-10.8, 0, -17.5);
const gnbMastMat = new THREE.MeshStandardMaterial({color: 0x3f4f66, roughness: 0.55, metalness: 0.65, transparent: true, opacity: 0.7});
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 8.2, 8), gnbMastMat);
mast.position.y = 4.1;
gnbGroup.add(mast);
for (let a = 0; a < 3; a++) {
  const ang = (a / 3) * Math.PI * 2;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.52), gnbMastMat);
  panel.position.set(Math.cos(ang) * 0.48, 7.6, Math.sin(ang) * 0.48);
  panel.rotation.y = -ang;
  gnbGroup.add(panel);
}
const gnbBeacon = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 12, 12),
  new THREE.MeshBasicMaterial({color: 0x7c93b5, transparent: true, opacity: 0.65}),
);
gnbBeacon.position.y = 8.55;
gnbGroup.add(gnbBeacon);
const gnbLabel = makeSpritePill('gNB BYPASSED  ·  DIRECT PC5', '#8fa8cc', 0.8, {
  bg: 'rgba(11, 17, 30, 0.85)',
  fg: '#bfd0e8',
  targetPx: 22,
});
gnbLabel.position.set(0, 9.75, 0);
gnbGroup.add(gnbLabel);
scene.add(gnbGroup);

// ---------------------------------------------------------------------------
// Procedural Sculpted Vehicles (ExtrudeGeometry silhouettes, clearcoat)
// ---------------------------------------------------------------------------
function createSedan({bodyColor, accentColor = COL_CYAN, isLead = false, isEgo = false, isHazard = false}) {
  const g = new THREE.Group();

  // Side profile in (x = along vehicle length [-2.2, 2.2], y = height [0.34, 1.48])
  // Front points toward -Z after rotation.y = PI/2!
  const shape = new THREE.Shape();
  shape.moveTo(-2.15, 0.36);
  shape.lineTo(-2.22, 0.66); // front bumper
  shape.lineTo(-1.92, 0.88); // nose
  shape.lineTo(-0.92, 0.96); // hood
  shape.lineTo(-0.28, 1.46); // windshield base -> roof
  shape.lineTo(0.88, 1.44);  // roof line
  shape.lineTo(1.76, 1.00);  // fastback hatch
  shape.lineTo(2.15, 0.92);  // spoiler lip
  shape.lineTo(2.20, 0.42);  // rear bumper
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 8,
  });
  bodyGeo.translate(0, 0, -0.78);
  bodyGeo.rotateY(Math.PI / 2); // local +X -> -Z, so front (-2.2) now points toward +Z? Let's verify: rotateY(+pi/2) maps (x,0,z) -> (z,0,-x), so -2.2 becomes +2.2 (rear)!
  // Fix: rotateY(-PI/2) maps (x,0,z) -> (-z,0,x), so -2.2 -> -Z (front)!
  bodyGeo.rotateY(Math.PI); // total rotation: -PI/2 -> front is -Z

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.10,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  g.add(body);

  // Crisp protruding dark tinted glass cabin canopy (windshield + side windows + rear glass)
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-0.88, 0.95);
  glassShape.lineTo(-0.30, 1.43);
  glassShape.lineTo(0.86, 1.41);
  glassShape.lineTo(1.62, 0.99);
  glassShape.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 1.68,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  glassGeo.translate(0, 0, -0.84);
  glassGeo.rotateY(-Math.PI / 2);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x070e1b,
    metalness: 0.55,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  g.add(new THREE.Mesh(glassGeo, glassMat));

  // Painted roof cap sitting flush on top of the glass canopy for realistic A/C-pillar look
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.065, 1.24),
    bodyMat,
  );
  roofCap.position.set(0, 1.46, 0.28);
  g.add(roofCap);

  // Rear window dark inset (extra readable from chase cameras)
  const rearGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.46, 0.42, 0.06),
    glassMat,
  );
  rearGlass.position.set(0, 1.21, 1.32);
  rearGlass.rotation.x = -0.98;
  g.add(rearGlass);

  // Subtle side accent sill strip for crisp silhouette separation
  const sillMat = new THREE.MeshBasicMaterial({
    color: isHazard ? COL_CRIMSON : accentColor,
    transparent: true,
    opacity: isEgo || isLead ? 0.85 : isHazard ? 0.55 : 0.32,
  });
  for (const s of [-1, 1]) {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 2.7), sillMat);
    sill.position.set(s * 0.94, 0.42, 0);
    g.add(sill);
  }

  // 4 Wheels + alloy rims
  const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({color: 0x10141c, roughness: 0.9, metalness: 0.1});
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.255, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({color: 0x9fb2cc, roughness: 0.3, metalness: 0.85});
  const wheelCoords = [
    [-0.86, 0.35, -1.36],
    [0.86, 0.35, -1.36],
    [-0.86, 0.35, 1.36],
    [0.86, 0.35, 1.36],
  ];
  const wheels = [];
  for (const [wx, wy, wz] of wheelCoords) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.add(new THREE.Mesh(tireGeo, tireMat));
    wg.add(new THREE.Mesh(rimGeo, rimMat));
    g.add(wg);
    wheels.push(wg);
  }

  // LED Headlight bar (front is -Z)
  const headMat = new THREE.MeshBasicMaterial({color: isHazard ? 0xff7050 : 0xeef8ff, toneMapped: false});
  const headBar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.06), headMat);
  headBar.position.set(0, 0.72, -2.26);
  g.add(headBar);

  // LED Taillight bar (rear is +Z)
  const tailMat = new THREE.MeshBasicMaterial({color: 0xff2f4f, toneMapped: false});
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.09, 0.06), tailMat);
  tailBar.position.set(0, 0.86, 2.24);
  g.add(tailBar);

  // Right & Left amber turn/hazard lamps
  const blinkerMatR = new THREE.MeshBasicMaterial({color: COL_AMBER, transparent: true, opacity: 0.0, toneMapped: false});
  const blinkerMatL = new THREE.MeshBasicMaterial({color: COL_AMBER, transparent: true, opacity: 0.0, toneMapped: false});
  const blinkerGeo = new THREE.BoxGeometry(0.32, 0.11, 0.10);
  const bRF = new THREE.Mesh(blinkerGeo, blinkerMatR);
  bRF.position.set(0.76, 0.74, -2.24);
  const bRR = new THREE.Mesh(blinkerGeo, blinkerMatR);
  bRR.position.set(0.76, 0.86, 2.24);
  const bLF = new THREE.Mesh(blinkerGeo, blinkerMatL);
  bLF.position.set(-0.76, 0.74, -2.24);
  const bLR = new THREE.Mesh(blinkerGeo, blinkerMatL);
  bLR.position.set(-0.76, 0.86, 2.24);
  g.add(bRF, bRR, bLF, bLR);

  // Roof V2X shark-fin antenna & transceiver pulse ring
  let antennaRing = null;
  let antennaRingMat = null;
  let lidarSpinner = null;
  const antennaPos = new THREE.Vector3(0, 1.62, 0.35);

  if (!isHazard) {
    const fin = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.24, 4),
      new THREE.MeshStandardMaterial({color: 0x0e1726, roughness: 0.3, metalness: 0.7}),
    );
    fin.position.copy(antennaPos);
    fin.rotation.y = Math.PI / 4;
    g.add(fin);

    antennaRingMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    antennaRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 32), antennaRingMat);
    antennaRing.rotation.x = -Math.PI / 2;
    antennaRing.position.set(0, 1.68, 0.35);
    g.add(antennaRing);

    // Subtle ground underglow halo for strong figure-ground readability
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.72, 40),
      new THREE.MeshBasicMaterial({
        color: isEgo ? COL_CYAN : isLead ? 0x9fdfff : 0x3b82f6,
        transparent: true,
        opacity: isEgo ? 0.28 : isLead ? 0.22 : 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    g.add(halo);
  }

  if (isLead) {
    lidarSpinner = new THREE.Group();
    lidarSpinner.position.set(0, 1.66, -0.05);
    const puck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.23, 0.18, 20),
      new THREE.MeshStandardMaterial({color: 0x162235, metalness: 0.75, roughness: 0.25}),
    );
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.218, 0.218, 0.06, 20),
      new THREE.MeshBasicMaterial({color: COL_CYAN, toneMapped: false}),
    );
    lidarSpinner.add(puck, band);
    g.add(lidarSpinner);
  }

  return {
    group: g,
    wheels,
    headMat,
    tailMat,
    blinkerMatR,
    blinkerMatL,
    antennaRing,
    antennaRingMat,
    lidarSpinner,
    antennaOffset: antennaPos.clone(),
  };
}

function createCargoTruck() {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({color: 0x263042, roughness: 0.62, metalness: 0.28});
  const trimMat = new THREE.MeshStandardMaterial({color: 0x161d29, roughness: 0.7, metalness: 0.4});

  // Tall cargo box (blocks V2 sightline cleanly)
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.75, 5.25), darkMat);
  box.position.set(0, 2.02, 0.78);
  g.add(box);

  // Box edges outline for industrial crispness
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.39, 2.76, 5.26)),
    new THREE.LineBasicMaterial({color: 0x475975, transparent: true, opacity: 0.65}),
  );
  edges.position.copy(box.position);
  g.add(edges);

  // Cab in front (-Z)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.05, 1.55), new THREE.MeshStandardMaterial({color: 0x2e3a4f, roughness: 0.48, metalness: 0.35}));
  cab.position.set(0, 1.48, -2.65);
  g.add(cab);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 0.85, 0.08),
    new THREE.MeshPhysicalMaterial({color: 0x0b1220, roughness: 0.1, metalness: 0.3, clearcoat: 1.0}),
  );
  windshield.position.set(0, 1.88, -3.41);
  g.add(windshield);

  // Rear chassis frame + marker lights
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.36, 6.75), trimMat);
  chassis.position.set(0, 0.52, -0.05);
  g.add(chassis);

  const markerMat = new THREE.MeshBasicMaterial({color: 0xff3b5c, toneMapped: false});
  for (const s of [-1, 1]) {
    const mTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), markerMat);
    mTop.position.set(s * 1.02, 3.24, 3.42);
    const mBot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), markerMat);
    mBot.position.set(s * 0.90, 0.72, 3.42);
    g.add(mTop, mBot);
  }

  // Wheels (6)
  const tireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({color: 0x10141c, roughness: 0.9, metalness: 0.1});
  for (const wz of [-2.45, 0.95, 2.25]) {
    for (const sx of [-1.06, 1.06]) {
      const w = new THREE.Mesh(tireGeo, tireMat);
      w.position.set(sx, 0.46, wz);
      g.add(w);
    }
  }

  return g;
}

// Create actors
const v1 = createSedan({bodyColor: 0xcbd9eb, accentColor: COL_CYAN, isLead: true});
const v2 = createSedan({bodyColor: 0x3b6ba5, accentColor: COL_CYAN, isEgo: true});
const v3 = createSedan({bodyColor: 0x335582, accentColor: COL_AMBER});
const v4 = createSedan({bodyColor: 0x335582, accentColor: COL_CYAN});
const hazardCar = createSedan({bodyColor: 0x202530, accentColor: COL_CRIMSON, isHazard: true});
const truck = createCargoTruck();

scene.add(v1.group, v2.group, v3.group, v4.group, hazardCar.group, truck);

// Subtle hazard warning glow ring on road under stalled car
const hazardFloorRingMat = new THREE.MeshBasicMaterial({
  color: COL_CRIMSON,
  transparent: true,
  opacity: 0.5,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const hazardFloorRing = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.15, 40), hazardFloorRingMat);
hazardFloorRing.rotation.x = -Math.PI / 2;
hazardFloorRing.position.y = 0.04;
hazardCar.group.add(hazardFloorRing);

// Vehicle ID 3D floating pills (screen-space normalized)
const pillV1 = makeSpritePill('V1 · TX', '#00e5ff', 0.58, {targetPx: 23});
const pillV2 = makeSpritePill('V2 · EGO', '#38bdf8', 0.58, {targetPx: 24});
const pillV3 = makeSpritePill('V3', '#94b8e8', 0.52, {targetPx: 22});
const pillV4 = makeSpritePill('V4', '#94b8e8', 0.52, {targetPx: 22});
const pillTruck = makeSpritePill('NON-V2X TRUCK', '#7f93b0', 0.52, {bg: 'rgba(12, 18, 30, 0.85)', fg: '#b8c8de', targetPx: 21});
const pillHazard = makeSpritePill('STALLED HAZARD', '#ff3b5c', 0.58, {targetPx: 22});
scene.add(pillV1, pillV2, pillV3, pillV4, pillTruck, pillHazard);

// ---------------------------------------------------------------------------
// Act 1: V2 Forward Radar Cone + Blocked Line-of-Sight Barrier
// ---------------------------------------------------------------------------
const radarMat = new THREE.MeshBasicMaterial({
  color: 0x5ba3d9,
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const radarShape = new THREE.Shape();
radarShape.moveTo(-0.35, 0);
radarShape.lineTo(-1.35, 6.2);
radarShape.lineTo(1.35, 6.2);
radarShape.lineTo(0.35, 0);
radarShape.closePath();
const radarGeo = new THREE.ShapeGeometry(radarShape);
radarGeo.rotateX(-Math.PI / 2); // +Y in shape -> -Z in world
const radarCone = new THREE.Mesh(radarGeo, radarMat);
radarCone.position.y = 0.72;
scene.add(radarCone);

const blockedBarrierMat = new THREE.MeshBasicMaterial({
  color: COL_CRIMSON,
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false,
});
const blockedBarrier = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 2.55), blockedBarrierMat);
scene.add(blockedBarrier);

const pillBlocked = makeSpritePill('LOS BLOCKED', '#ff3b5c', 0.62, {targetPx: 24});
scene.add(pillBlocked);

// ---------------------------------------------------------------------------
// Act 2: V1 LiDAR Fan, Instanced Point Cloud, Wireframe Box & CPM Packet
// ---------------------------------------------------------------------------
const lidarFanMat = new THREE.MeshBasicMaterial({
  color: COL_CYAN,
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const fanGeo = new THREE.PlaneGeometry(1.0, 1.0);
fanGeo.translate(0, 0.5, 0);
const lidarFan = new THREE.Mesh(fanGeo, lidarFanMat);
scene.add(lidarFan);

// ~280 instanced LiDAR hit points on hazard silhouette (seeded deterministically)
const LIDAR_N = 280;
const lidarPtsGeo = new THREE.SphereGeometry(0.055, 6, 6);
const lidarPtsMat = new THREE.MeshBasicMaterial({
  color: COL_CYAN,
  transparent: true,
  opacity: 0.0,
  toneMapped: false,
  depthWrite: false,
});
const lidarPts = new THREE.InstancedMesh(lidarPtsGeo, lidarPtsMat, LIDAR_N);
const lidarLocalPts = [];
for (let i = 0; i < LIDAR_N; i++) {
  const face = rng();
  let lx, ly, lz;
  if (face < 0.45) {
    // Left flank facing V1
    lx = -0.96 - (rng() - 0.5) * 0.08;
    ly = 0.25 + rng() * 1.15;
    lz = (rng() - 0.5) * 4.2;
  } else if (face < 0.72) {
    // Roof & hood
    lx = (rng() - 0.5) * 1.75;
    ly = 1.0 + rng() * 0.48;
    lz = (rng() - 0.5) * 3.4;
  } else {
    // Rear face facing V2
    lx = (rng() - 0.5) * 1.85;
    ly = 0.25 + rng() * 0.95;
    lz = 2.18 + (rng() - 0.5) * 0.08;
  }
  lidarLocalPts.push({x: lx, y: ly, z: lz, sweepKey: (lz + 2.2) / 4.4});
}
scene.add(lidarPts);

// Wireframe detection bounding box around hazard
const bboxMat = new THREE.LineBasicMaterial({
  color: COL_CYAN,
  transparent: true,
  opacity: 0.0,
  toneMapped: false,
});
const bboxWire = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(2.2, 1.65, 4.75)),
  bboxMat,
);
bboxWire.position.y = 0.88;
hazardCar.group.add(bboxWire);

// Shared perception X-ray hazard ghost (remains visible after Groupcast/HARQ)
const xrayMat = new THREE.MeshBasicMaterial({
  color: COL_CYAN,
  wireframe: true,
  transparent: true,
  opacity: 0.0,
  depthTest: false,
  toneMapped: false,
});
const xrayGhost = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.55, 4.6), xrayMat);
xrayGhost.renderOrder = 30;
scene.add(xrayGhost);

// CPM rising packet from hazard -> V1 antenna
const cpmPacketMat = new THREE.MeshBasicMaterial({color: COL_AMBER, transparent: true, opacity: 0.0, toneMapped: false});
const cpmPacket = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), cpmPacketMat);
scene.add(cpmPacket);
const pillCpm = makeSpritePill('CPM PACKET', '#ffb020', 0.60, {targetPx: 24});
scene.add(pillCpm);

// ---------------------------------------------------------------------------
// Act 3: PC5 Groupcast Range Ring, Parabolic Signal Arcs, RF Shadow & HARQ
// ---------------------------------------------------------------------------
const gcRingMat = new THREE.MeshBasicMaterial({
  color: COL_AMBER,
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false,
});
const gcRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 64), gcRingMat);
gcRing.rotation.x = -Math.PI / 2;
gcRing.position.y = 0.06;
scene.add(gcRing);

const gcRingFillMat = new THREE.MeshBasicMaterial({
  color: COL_AMBER,
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const gcRingFill = new THREE.Mesh(new THREE.CircleGeometry(1.0, 64), gcRingFillMat);
gcRingFill.rotation.x = -Math.PI / 2;
gcRingFill.position.y = 0.05;
scene.add(gcRingFill);

// Utility: dynamic curved link tube + moving capsule packet
function createArcLink(color, radius = 0.055) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  scene.add(mesh);

  const pktMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.0,
    toneMapped: false,
  });
  const pkt = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 12), pktMat);
  scene.add(pkt);

  const setArc = (p0, p2, arcH, vis, pktU = -1) => {
    const mid = p0.clone().add(p2).multiplyScalar(0.5);
    mid.y += arcH;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    if (vis > 0.005) {
      mesh.geometry.dispose();
      mesh.geometry = new THREE.TubeGeometry(curve, 24, radius, 6, false);
      mesh.visible = true;
      mat.opacity = vis;
    } else {
      mesh.visible = false;
    }
    if (pktU >= 0 && pktU <= 1 && vis > 0.005) {
      pkt.visible = true;
      pktMat.opacity = Math.min(1, vis * 1.6);
      const pos = curve.getPointAt(pktU);
      const tan = curve.getTangentAt(pktU);
      pkt.position.copy(pos);
      pkt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    } else {
      pkt.visible = false;
    }
  };
  return {mesh, mat, pkt, pktMat, setArc};
}

// Groupcast PSSCH arcs (V1 -> V2, V3, V4)
const arcV1V2 = createArcLink(COL_AMBER, 0.055);
const arcV1V3 = createArcLink(COL_AMBER, 0.055);
const arcV1V4 = createArcLink(COL_AMBER, 0.055);

// PSFCH HARQ feedback arcs (V2->V1 ACK, V4->V1 ACK, V3->V1 NACK, V3->V1 final ACK)
const harqAckV2 = createArcLink(COL_EMERALD, 0.05);
const harqAckV4 = createArcLink(COL_EMERALD, 0.05);
const harqNackV3 = createArcLink(COL_CRIMSON, 0.06);
const harqRetxV3 = createArcLink(COL_AMBER, 0.07);
const harqAckV3Final = createArcLink(COL_EMERALD, 0.055);

// RF Shadowing interference shards on truck right flank
const SHARD_N = 18;
const shardGeo = new THREE.OctahedronGeometry(0.18, 0);
const shardMat = new THREE.MeshBasicMaterial({
  color: COL_CRIMSON,
  transparent: true,
  opacity: 0.0,
  toneMapped: false,
  blending: THREE.AdditiveBlending,
});
const rfShards = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_N);
const shardDirs = [];
for (let i = 0; i < SHARD_N; i++) {
  shardDirs.push({
    dx: (rng() - 0.5) * 2.4,
    dy: (rng() - 0.3) * 2.0,
    dz: (rng() - 0.5) * 2.6,
    scale: 0.6 + rng() * 0.9,
  });
}
scene.add(rfShards);

// Expanding antenna ripple rings for reception feedback (V2, V3, V4, V1)
function createPulseHalo(color) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.86, 40), mat);
  m.rotation.x = -Math.PI / 2;
  scene.add(m);
  return {mesh: m, mat};
}
const haloV1 = createPulseHalo(COL_EMERALD);
const haloV2 = createPulseHalo(COL_EMERALD);
const haloV3Fail = createPulseHalo(COL_CRIMSON);
const haloV3Ok = createPulseHalo(COL_EMERALD);
const haloV4 = createPulseHalo(COL_EMERALD);

// Shared perception X-ray rays (V2, V3, V4 -> hazard)
function createRayLine(color) {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const mat = new THREE.LineBasicMaterial({color, transparent: true, opacity: 0.0, depthTest: false, toneMapped: false});
  const line = new THREE.Line(geo, mat);
  line.renderOrder = 25;
  scene.add(line);
  return {line, geo, mat};
}
const xrayRayV2 = createRayLine(COL_CYAN);
const xrayRayV3 = createRayLine(COL_CYAN);
const xrayRayV4 = createRayLine(COL_CYAN);

// Event floating pills (screen-space normalized)
const pillGroupcast = makeSpritePill('PC5 GROUPCAST · PSSCH', '#ffb020', 0.60, {targetPx: 24});
const pillRfShadow = makeSpritePill('RF SHADOW · CRC FAIL', '#ff3b5c', 0.58, {targetPx: 24});
const pillAckV2 = makeSpritePill('PSFCH ACK', '#22e58b', 0.50, {targetPx: 21});
const pillAckV4 = makeSpritePill('PSFCH ACK', '#22e58b', 0.50, {targetPx: 21});
const pillNackV3 = makeSpritePill('PSFCH NACK', '#ff3b5c', 0.56, {targetPx: 22});
const pillRetx = makeSpritePill('HARQ RETX (RV1)', '#ffb020', 0.58, {targetPx: 24});
const pillAckV3 = makeSpritePill('PSFCH ACK', '#22e58b', 0.54, {targetPx: 22});
scene.add(pillGroupcast, pillRfShadow, pillAckV2, pillAckV4, pillNackV3, pillRetx, pillAckV3);

// ---------------------------------------------------------------------------
// Act 4: PC5 Unicast Dual-Rail Link (V2 <-> V4) & Merge Pocket
// ---------------------------------------------------------------------------
const unicastReq = createArcLink(COL_CYAN, 0.062);
const unicastAck = createArcLink(COL_EMERALD, 0.056);

const mergePocketGroup = new THREE.Group();
const pocketFillMat = new THREE.MeshBasicMaterial({
  color: COL_EMERALD,
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const pocketFill = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 5.6), pocketFillMat);
pocketFill.rotation.x = -Math.PI / 2;
pocketFill.position.y = 0.04;
mergePocketGroup.add(pocketFill);

const pocketEdgeMat = new THREE.LineBasicMaterial({
  color: COL_EMERALD,
  transparent: true,
  opacity: 0.0,
  toneMapped: false,
});
const pocketEdge = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(2.65, 0.08, 5.6)),
  pocketEdgeMat,
);
pocketEdge.position.y = 0.06;
mergePocketGroup.add(pocketEdge);
scene.add(mergePocketGroup);

const pillUnicast = makeSpritePill('PC5 UNICAST · MCM', '#00e5ff', 0.60, {targetPx: 24});
const pillYieldAck = makeSpritePill('ACK + YIELD', '#22e58b', 0.54, {targetPx: 23});
const pillMergeGap = makeSpritePill('OPEN MERGE GAP', '#22e58b', 0.54, {targetPx: 22});
scene.add(pillUnicast, pillYieldAck, pillMergeGap);

// ---------------------------------------------------------------------------
// Act 5: Road-Hugging Glowing Chevron Merge Path (replaces bulky side tube)
// ---------------------------------------------------------------------------
const chevronGroup = new THREE.Group();
const CHEVRON_N = 8;
const chevronShape = new THREE.Shape();
chevronShape.moveTo(-0.52, -0.18);
chevronShape.lineTo(0.0, 0.28);
chevronShape.lineTo(0.52, -0.18);
chevronShape.lineTo(0.36, -0.32);
chevronShape.lineTo(0.0, 0.0);
chevronShape.lineTo(-0.36, -0.32);
chevronShape.closePath();
const chevronGeo = new THREE.ShapeGeometry(chevronShape);
chevronGeo.rotateX(-Math.PI / 2); // +Y in shape -> -Z in world (forward!)

const chevronPts = [];
for (let i = 0; i <= CHEVRON_N; i++) {
  const u = i / CHEVRON_N;
  chevronPts.push(new THREE.Vector3(lerp(LANE_C, LANE_R, smootherstep(u)), 0.045, lerp(5.0, 2.6, u)));
}
const chevronCurve = new THREE.CatmullRomCurve3(chevronPts);
const chevrons = [];
for (let i = 0; i < CHEVRON_N; i++) {
  const u = (i + 0.5) / CHEVRON_N;
  const p = chevronCurve.getPointAt(u);
  const tan = chevronCurve.getTangentAt(u);
  const mat = new THREE.MeshBasicMaterial({
    color: COL_EMERALD,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const m = new THREE.Mesh(chevronGeo, mat);
  m.position.copy(p);
  m.rotation.y = Math.atan2(-tan.x, -tan.z); // align shape forward (-Z) to tangent
  chevronGroup.add(m);
  chevrons.push({mesh: m, mat, u});
}
scene.add(chevronGroup);

// Reusable temp objects to avoid allocations per frame
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();

function setPulseHalo(halo, center, p, maxScale = 2.6, baseOp = 0.85) {
  if (p <= 0 || p >= 1) {
    halo.mesh.visible = false;
    return;
  }
  halo.mesh.visible = true;
  halo.mesh.position.set(center.x, 1.65, center.z + 0.3);
  const s = 0.55 + p * maxScale;
  halo.mesh.scale.set(s, s, s);
  halo.mat.opacity = baseOp * (1 - p);
}

// ---------------------------------------------------------------------------
// Camera Choreography (smooth piecewise interpolation across 5 Acts)
// ---------------------------------------------------------------------------
function updateCamera(t) {
  if (t < 3.0) {
    // Act 1: Framed chase behind V2 + V4 showing truck blind spot and bypassed gNB
    const u = smootherstep(seg(t, 0.0, 3.0));
    _camPos.set(lerp(5.4, 2.8, u), lerp(5.4, 5.7, u), lerp(16.8, 14.5, u));
    _camLook.set(lerp(-0.8, -0.5, u), 1.3, lerp(-6.2, -7.2, u));
  } else if (t < 6.2) {
    // Act 2: Left flank dolly beside V1 showing full V1, LiDAR sweep & hazard
    const u = smootherstep(seg(t, 3.0, 4.4));
    const d = smoothstep(seg(t, 4.4, 6.2));
    const p1 = new THREE.Vector3(2.8, 5.7, 14.5);
    const p2 = new THREE.Vector3(-9.4, 6.0, -2.0);
    const p3 = new THREE.Vector3(-10.0, 6.4, -3.6);
    const l1 = new THREE.Vector3(-0.5, 1.3, -7.2);
    const l2 = new THREE.Vector3(-1.2, 0.85, -14.8);
    if (t < 4.4) {
      _camPos.lerpVectors(p1, p2, u);
      _camLook.lerpVectors(l1, l2, u);
    } else {
      _camPos.lerpVectors(p2, p3, d);
      _camLook.copy(l2);
    }
  } else if (t < 10.5) {
    // Act 3: Elevated tactical 3/4 view keeping hazard cleanly below top-left HUD
    const u = smootherstep(seg(t, 6.2, 7.3));
    const orbit = seg(t, 7.3, 10.5);
    const pStart = new THREE.Vector3(-10.0, 6.4, -3.6);
    const pTac = new THREE.Vector3(-10.8, 14.4, 12.2);
    const pTacEnd = new THREE.Vector3(-7.6, 14.8, 13.8);
    const lStart = new THREE.Vector3(-1.2, 0.85, -14.8);
    const lTac = new THREE.Vector3(0.0, 0.4, -4.4);
    if (t < 7.3) {
      _camPos.lerpVectors(pStart, pTac, u);
      _camLook.lerpVectors(lStart, lTac, u);
    } else {
      _camPos.lerpVectors(pTac, pTacEnd, smoothstep(orbit));
      _camLook.copy(lTac);
    }
  } else if (t < 13.5) {
    // Act 4: Right flank close focus on V2 <-> V4 Unicast negotiation & merge gap
    const u = smootherstep(seg(t, 10.5, 11.6));
    const drift = smoothstep(seg(t, 11.6, 13.5));
    const pStart = new THREE.Vector3(-7.6, 14.8, 13.8);
    const pUni = new THREE.Vector3(11.6, 6.4, 13.8);
    const pUniEnd = new THREE.Vector3(12.2, 6.9, 15.2);
    const lStart = new THREE.Vector3(0.0, 0.4, -4.4);
    const lUni = new THREE.Vector3(1.8, 0.75, 5.2);
    if (t < 11.6) {
      _camPos.lerpVectors(pStart, pUni, u);
      _camLook.lerpVectors(lStart, lUni, u);
    } else {
      _camPos.lerpVectors(pUni, pUniEnd, drift);
      _camLook.lerpVectors(lUni, new THREE.Vector3(2.0, 0.7, 4.8), drift);
    }
  } else {
    // Act 5: Wide establishing orbit showing full platoon + bypass trajectory
    const u = smootherstep(seg(t, 13.5, 16.0));
    _camPos.set(lerp(12.2, -3.2, u), lerp(6.9, 13.2, u), lerp(15.2, 22.0, u));
    _camLook.set(lerp(2.0, 0.6, u), lerp(0.7, 0.4, u), lerp(4.8, -0.8, u));
  }
  camera.position.copy(_camPos);
  camera.lookAt(_camLook);
}

// ---------------------------------------------------------------------------
// Main Pure Deterministic Render Function
// ---------------------------------------------------------------------------
window.__renderAt = tRaw => {
  const t = Math.max(0, Math.min(DURATION, tRaw));
  const roadOffset = (t * ROAD_SPEED) % DASH_SPACING;
  const gridOffset = (t * ROAD_SPEED) % 4.0;

  // --- Highway scroll (InstancedMesh) ---
  let dIdx = 0;
  for (const dx of [-1.7, 1.7]) {
    for (let i = 0; i < DASH_COUNT; i++) {
      const z = -90 + i * DASH_SPACING + roadOffset;
      _pos.set(dx, 0.015, z);
      _scale.set(1, 1, 1);
      _mat4.compose(_pos, _quat.identity(), _scale);
      dashes.setMatrixAt(dIdx++, _mat4);
    }
  }
  dashes.instanceMatrix.needsUpdate = true;

  let pIdx = 0;
  for (const sx of [-6.3, 6.3]) {
    for (let i = 0; i < POST_COUNT; i++) {
      const z = -90 + i * POST_SPACING + roadOffset;
      _pos.set(sx, 0.425, z);
      _mat4.compose(_pos, _quat.identity(), _scale);
      posts.setMatrixAt(pIdx, _mat4);

      _pos.set(sx > 0 ? sx - 0.1 : sx + 0.1, 0.64, z);
      _mat4.compose(_pos, _quat.identity(), _scale);
      reflectors.setMatrixAt(pIdx, _mat4);
      pIdx++;
    }
  }
  posts.instanceMatrix.needsUpdate = true;
  reflectors.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < gridZCount; i++) {
    const z = -80 + i * 4.0 + gridOffset;
    _pos.set(0, -0.035, z);
    _mat4.compose(_pos, _quat.identity(), _scale);
    gridZInst.setMatrixAt(i, _mat4);
  }
  gridZInst.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < skylineCount; i++) {
    const b = skylineData[i];
    const z = ((b.z + t * (ROAD_SPEED * 0.25) + 75) % 115) - 75;
    _pos.set(b.x, b.h / 2 - 0.1, z);
    _scale.set(b.w, b.h, b.d);
    _mat4.compose(_pos, _quat.identity(), _scale);
    skyline.setMatrixAt(i, _mat4);
  }
  skyline.instanceMatrix.needsUpdate = true;

  // Dimmed bypassed gNB tower fades cleanly after Act 1
  const gnbAlpha = t < 2.6 ? 0.65 : t < 3.5 ? lerp(0.65, 0.18, seg(t, 2.6, 3.5)) : 0.18;
  gnbMastMat.opacity = gnbAlpha;
  gnbBeacon.material.opacity = gnbAlpha;
  gnbLabel.material.opacity = t < 2.8 ? 0.88 : Math.max(0, 0.88 * (1 - seg(t, 2.8, 3.6)));
  gnbLabel.visible = gnbLabel.material.opacity > 0.02;

  // --- Vehicle Positions (carefully cleared against clipping) ---
  // Truck (non-V2X occluder) in Center Lane
  const truckZ = -6.0 + smoothstep(seg(t, 0, DURATION)) * 0.4;
  truck.position.set(LANE_C, 0, truckZ);

  // Stalled Hazard ahead in Center Lane (approaches smoothly in relative frame)
  const hazardZ = lerp(-21.5, -15.8, smoothstep(seg(t, 0, DURATION)));
  hazardCar.group.position.set(LANE_C, 0, hazardZ);

  // V1 (Lead TX) in Left Lane, always ahead of truck front bumper
  const v1Z = -10.2 + Math.sin(t * 0.6) * 0.12;
  v1.group.position.set(LANE_L, 0, v1Z);

  // V3 (Groupcast peer) in Right Lane — aligned so V1 -> V3 passes straight through the tall truck!
  const v3Z = -2.2;
  v3.group.position.set(LANE_R, 0, v3Z);

  // V4 (Groupcast & Unicast peer) yields cleanly in Act 4 to open 7m merge gap behind V3
  const yieldU = smootherstep(seg(t, 12.0, 13.55));
  const v4Z = lerp(5.4, 10.4, yieldU);
  v4.group.position.set(LANE_R, 0, v4Z);

  // V2 (Ego) starts Center Lane behind truck, merges smoothly into opened Right Lane gap in Act 5
  const mergeU = smootherstep(seg(t, 13.55, 15.35));
  const v2X = lerp(LANE_C, LANE_R, mergeU);
  const v2Z = lerp(4.2, 3.3, mergeU);
  v2.group.position.set(v2X, 0, v2Z);

  // Realistic steering yaw during cooperative merge (tangent to lateral shift)
  const eps = 0.02;
  const mergeU2 = smootherstep(seg(t + eps, 13.55, 15.35));
  const dvx = (lerp(LANE_C, LANE_R, mergeU2) - v2X) / eps;
  const dvz = (lerp(4.2, 3.3, mergeU2) - v2Z) / eps;
  const v2Yaw = t > 13.5 && t < 15.4 ? -Math.atan2(dvx, 14.0 - dvz) * 1.35 : 0;
  v2.group.rotation.y = v2Yaw;

  // Spin wheels deterministically
  const wheelAngle = -t * ROAD_SPEED / 0.35;
  for (const veh of [v1, v2, v3, v4]) {
    for (const w of veh.wheels) w.rotation.x = wheelAngle;
  }

  // LiDAR puck rotation on V1
  if (v1.lidarSpinner) v1.lidarSpinner.rotation.y = t * 8.0;

  // Hazard flashers + pulsing crimson road light
  const hazBlink = Math.sin(t * 14.0) > -0.1 ? 1.0 : 0.12;
  hazardCar.blinkerMatL.opacity = hazBlink;
  hazardCar.blinkerMatR.opacity = hazBlink;
  hazardPointLight.position.set(LANE_C, 2.2, hazardZ);
  hazardPointLight.intensity = 1.6 + hazBlink * 2.8;
  hazardFloorRingMat.opacity = 0.25 + hazBlink * 0.45;
  const hazScale = 1.0 + (t * 1.2 % 1.0) * 0.55;
  hazardFloorRing.scale.set(hazScale, hazScale, 1);

  // V2 right amber turn signal during Act 4 end & Act 5 merge
  const signalActive = t > 12.6 && t < 15.45;
  v2.blinkerMatR.opacity = signalActive && Math.sin(t * 13.0) > 0 ? 1.0 : 0.0;

  // Vehicle antenna world positions
  const aV1 = v1.group.position.clone().add(v1.antennaOffset);
  const aV2 = v2.group.position.clone().add(v2.antennaOffset);
  const aV3 = v3.group.position.clone().add(v3.antennaOffset);
  const aV4 = v4.group.position.clone().add(v4.antennaOffset);

  // Vehicle ID pills positioned cleanly above vehicles
  pillV1.position.set(v1.group.position.x, 2.75, v1.group.position.z);
  pillV2.position.set(v2.group.position.x, 2.75, v2.group.position.z);
  pillV3.position.set(v3.group.position.x, 2.65, v3.group.position.z);
  pillV4.position.set(v4.group.position.x, 2.65, v4.group.position.z);
  pillTruck.position.set(LANE_C, 4.55, truckZ + 0.5);
  pillHazard.position.set(LANE_C, 3.35, hazardZ);

  // -------------------------------------------------------------------------
  // Act 1: Blocked Radar Cone & LOS Barrier
  // -------------------------------------------------------------------------
  const act1Vis = pulseWindow(t, 0.2, 3.2, 0.45);
  radarCone.visible = act1Vis > 0.01;
  if (radarCone.visible) {
    radarCone.position.set(v2X, 0.65, v2Z - 2.3);
    const truckRearZ = truckZ + 3.42;
    const dist = Math.max(1.2, (v2Z - 2.3) - truckRearZ);
    radarCone.scale.set(1, 1, dist / 6.2);
    radarMat.opacity = act1Vis * (0.28 + 0.08 * Math.sin(t * 9.0));
  }
  blockedBarrier.visible = act1Vis > 0.01;
  pillBlocked.visible = act1Vis > 0.01;
  if (blockedBarrier.visible) {
    blockedBarrier.position.set(LANE_C, 1.98, truckZ + 3.46);
    blockedBarrierMat.opacity = act1Vis * (0.22 + 0.14 * (Math.sin(t * 10.0) * 0.5 + 0.5));
    pillBlocked.position.set(LANE_C, 3.0, truckZ + 3.6);
    pillBlocked.material.opacity = act1Vis;
  }

  // -------------------------------------------------------------------------
  // Act 2: V1 LiDAR Fan, Point Cloud, Bounding Box & CPM Packet
  // -------------------------------------------------------------------------
  const lidarVis = pulseWindow(t, 3.0, 6.3, 0.4);
  lidarFan.visible = lidarVis > 0.01;
  if (lidarFan.visible) {
    // Fan sweeps back & forth across stalled hazard
    const sweepU = 0.5 + 0.5 * Math.sin((t - 3.0) * 3.8);
    const target = new THREE.Vector3(LANE_C, 0.85, hazardZ + lerp(2.1, -2.1, sweepU));
    const dir = target.clone().sub(aV1);
    const len = dir.length();
    lidarFan.position.copy(aV1);
    lidarFan.scale.set(1.6, len, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    lidarFan.quaternion.copy(q);
    lidarFanMat.opacity = lidarVis * 0.34;
  }

  const ptsReveal = smoothstep(seg(t, 3.2, 4.9));
  const ptsFade = t < 6.4 ? 1.0 : Math.max(0, 1 - seg(t, 6.4, 7.6));
  const ptsOp = ptsReveal * ptsFade;
  lidarPts.visible = ptsOp > 0.01;
  if (lidarPts.visible) {
    lidarPtsMat.opacity = ptsOp * 0.95;
    for (let i = 0; i < LIDAR_N; i++) {
      const p = lidarLocalPts[i];
      const shown = p.sweepKey <= ptsReveal * 1.15 ? 1 : 0;
      _pos.set(LANE_C + p.x, p.y, hazardZ + p.z);
      _scale.set(shown, shown, shown);
      _mat4.compose(_pos, _quat.identity(), _scale);
      lidarPts.setMatrixAt(i, _mat4);
    }
    lidarPts.instanceMatrix.needsUpdate = true;
  }

  const bboxVis = t < 4.3 ? 0 : t < 16.0 ? smoothstep(seg(t, 4.3, 4.9)) : 0;
  bboxMat.opacity = bboxVis * (t > 6.4 ? 0.55 : 0.95);
  bboxWire.visible = bboxMat.opacity > 0.02;

  // CPM packet floats from hazard bounding box into V1 antenna
  const cpmU = seg(t, 5.0, 6.1);
  cpmPacket.visible = t >= 4.95 && t <= 6.2;
  pillCpm.visible = t >= 4.8 && t <= 6.25;
  if (cpmPacket.visible) {
    const startP = new THREE.Vector3(LANE_C, 1.85, hazardZ);
    cpmPacket.position.lerpVectors(startP, aV1, smootherstep(cpmU));
    cpmPacket.position.y += Math.sin(cpmU * Math.PI) * 1.5;
    cpmPacket.rotation.y = t * 5.0;
    cpmPacket.rotation.x = t * 3.0;
    cpmPacketMat.opacity = pulseWindow(t, 4.95, 6.2, 0.15);
    pillCpm.position.copy(cpmPacket.position).add(new THREE.Vector3(0, 0.85, 0));
    pillCpm.material.opacity = pulseWindow(t, 4.8, 6.25, 0.18);
  }

  // -------------------------------------------------------------------------
  // Act 3: PC5 Groupcast Range Ring, PSSCH, RF Shadow & HARQ Feedback
  // -------------------------------------------------------------------------
  const gcVis = pulseWindow(t, 6.2, 10.6, 0.45);
  gcRing.visible = gcVis > 0.01;
  gcRingFill.visible = gcVis > 0.01;
  if (gcVis > 0.01) {
    const expand = smoothstep(seg(t, 6.2, 7.25));
    const r = 1.5 + expand * 16.5;
    gcRing.position.set(v1.group.position.x, 0.06, v1.group.position.z);
    gcRing.scale.set(r, r, 1);
    gcRingMat.opacity = gcVis * lerp(0.85, 0.34, expand);
    gcRingFill.position.set(v1.group.position.x, 0.05, v1.group.position.z);
    gcRingFill.scale.set(r, r, 1);
    gcRingFillMat.opacity = gcVis * 0.05;
  }

  // Groupcast PSSCH TX arcs (6.35 -> 7.45s, lingering softly during HARQ)
  const txVis = pulseWindow(t, 6.3, 8.35, 0.25);
  const txU = seg(t, 6.35, 7.42);
  arcV1V2.setArc(aV1, aV2, 2.2, txVis * (t > 7.45 ? 0.35 : 0.9), t <= 7.45 ? txU : -1);
  arcV1V3.setArc(aV1, aV3, 0.65, txVis * (t > 7.45 ? 0.28 : 0.9), t <= 7.22 ? Math.min(txU * 1.12, 0.62) : -1);
  arcV1V4.setArc(aV1, aV4, 2.9, txVis * (t > 7.45 ? 0.35 : 0.9), t <= 7.45 ? txU : -1);

  pillGroupcast.visible = pulseWindow(t, 6.35, 8.0, 0.22) > 0.02;
  if (pillGroupcast.visible) {
    pillGroupcast.position.set(LANE_L - 0.6, 3.85, v1Z + 2.2);
    pillGroupcast.material.opacity = pulseWindow(t, 6.35, 8.0, 0.22);
  }

  // RF Shadowing burst right inside the tall truck's right flank on V1->V3 path
  const rfVis = pulseWindow(t, 6.95, 8.45, 0.2);
  rfShards.visible = rfVis > 0.01;
  pillRfShadow.visible = rfVis > 0.01;
  if (rfVis > 0.01) {
    const burst = seg(t, 6.95, 8.1);
    const center = new THREE.Vector3(0.45, 2.25, (aV1.z + aV3.z) / 2);
    shardMat.opacity = rfVis * (0.5 + 0.45 * Math.sin(t * 28.0));
    for (let i = 0; i < SHARD_N; i++) {
      const sd = shardDirs[i];
      const rad = 0.25 + burst * 1.45;
      _pos.set(center.x + sd.dx * rad, center.y + sd.dy * rad * 0.6, center.z + sd.dz * rad);
      const s = sd.scale * (1.0 - burst * 0.35);
      _scale.set(s, s, s);
      _quat.setFromEuler(new THREE.Euler(t * 4 + i, t * 5 + i * 0.7, 0));
      _mat4.compose(_pos, _quat, _scale);
      rfShards.setMatrixAt(i, _mat4);
    }
    rfShards.instanceMatrix.needsUpdate = true;
    pillRfShadow.position.set(1.85, 3.05, center.z + 1.0);
    pillRfShadow.material.opacity = rfVis;
  }

  // Decode halos at V2, V4 (ACK) and V3 (CRC FAIL -> crimson)
  setPulseHalo(haloV2, v2.group.position, seg(t, 7.35, 8.2), 2.5, 0.9);
  setPulseHalo(haloV4, v4.group.position, seg(t, 7.35, 8.2), 2.5, 0.9);
  setPulseHalo(haloV3Fail, v3.group.position, seg(t, 7.25, 8.25), 2.6, 0.95);

  // HARQ PSFCH feedback slot (8.15 -> 9.25s)
  const fbVis = pulseWindow(t, 8.1, 9.35, 0.2);
  const fbU = seg(t, 8.15, 9.15);
  harqAckV2.setArc(aV2, aV1, 1.85, fbVis * 0.85, fbU);
  harqAckV4.setArc(aV4, aV1, 2.55, fbVis * 0.85, fbU);
  harqNackV3.setArc(aV3, aV1, 3.2, fbVis * 0.95, fbU);

  pillAckV2.visible = fbVis > 0.02;
  pillAckV4.visible = fbVis > 0.02;
  pillNackV3.visible = fbVis > 0.02;
  if (fbVis > 0.02) {
    pillAckV2.position.set(lerp(aV2.x, aV1.x, 0.42), 3.35, lerp(aV2.z, aV1.z, 0.42));
    pillAckV2.material.opacity = fbVis;
    pillAckV4.position.set(lerp(aV4.x, aV1.x, 0.25) + 0.9, 3.45, lerp(aV4.z, aV1.z, 0.25));
    pillAckV4.material.opacity = fbVis;
    pillNackV3.position.set(aV3.x + 0.9, 4.3, aV3.z - 0.8);
    pillNackV3.material.opacity = fbVis;
  }

  // Targeted HARQ Retransmission RV1 (high arc over truck: 9.25 -> 10.05s) + Final ACK (9.95 -> 10.55s)
  const retxVis = pulseWindow(t, 9.22, 10.22, 0.15);
  const retxU = seg(t, 9.25, 9.95);
  harqRetxV3.setArc(aV1, aV3, 4.4, retxVis * 0.98, retxU);
  pillRetx.visible = retxVis > 0.02;
  if (pillRetx.visible) {
    pillRetx.position.set(0.0, 5.55, (aV1.z + aV3.z) / 2);
    pillRetx.material.opacity = retxVis;
  }

  setPulseHalo(haloV3Ok, v3.group.position, seg(t, 9.88, 10.6), 2.8, 0.95);
  const ack3Vis = pulseWindow(t, 9.92, 10.72, 0.15);
  harqAckV3Final.setArc(aV3, aV1, 3.85, ack3Vis * 0.9, seg(t, 9.95, 10.55));
  pillAckV3.visible = ack3Vis > 0.02;
  if (pillAckV3.visible) {
    pillAckV3.position.set(aV3.x + 0.3, 3.65, aV3.z);
    pillAckV3.material.opacity = ack3Vis;
  }

  // Shared Perception X-Ray Ghost of Hazard + rays through truck (9.3s onward)
  const xrayVis = t < 8.0 ? 0 : smoothstep(seg(t, 8.0, 9.2));
  xrayGhost.visible = xrayVis > 0.02;
  if (xrayGhost.visible) {
    xrayGhost.position.set(LANE_C, 0.85, hazardZ);
    xrayMat.opacity = xrayVis * (0.28 + 0.12 * Math.sin(t * 7.0));
  }
  const updateRay = (r, from, to, op) => {
    r.line.visible = op > 0.02;
    if (r.line.visible) {
      r.geo.setFromPoints([from, to]);
      r.mat.opacity = op;
    }
  };
  const rayOp = xrayVis * (t > 13.5 ? 0.32 : 0.42);
  updateRay(xrayRayV2, aV2, new THREE.Vector3(LANE_C, 1.0, hazardZ), t >= 7.5 ? rayOp : 0);
  updateRay(xrayRayV4, aV4, new THREE.Vector3(LANE_C, 1.0, hazardZ), t >= 7.5 ? rayOp * 0.8 : 0);
  updateRay(xrayRayV3, aV3, new THREE.Vector3(LANE_C, 1.0, hazardZ), t >= 9.95 ? rayOp : 0);

  // -------------------------------------------------------------------------
  // Act 4: PC5 Unicast Negotiation (V2 <-> V4) & Merge Pocket
  // -------------------------------------------------------------------------
  const uniVis = pulseWindow(t, 10.6, 15.85, 0.35);
  const reqU = t < 11.75 ? seg(t, 10.8, 11.65) : ((t - 13.5) * 0.7) % 1;
  const ackU = t < 12.75 ? seg(t, 11.8, 12.65) : ((t - 13.9) * 0.7) % 1;
  _pA.copy(aV2).add(new THREE.Vector3(0.18, 0, 0));
  _pB.copy(aV4).add(new THREE.Vector3(-0.18, 0, 0));
  unicastReq.setArc(_pA, _pB, 1.15, uniVis * (t < 13.5 ? 0.95 : 0.62), t >= 10.8 ? reqU : -1);
  unicastAck.setArc(
    aV4.clone().add(new THREE.Vector3(0.22, 0.08, 0)),
    aV2.clone().add(new THREE.Vector3(0.22, 0.08, 0)),
    1.75,
    t >= 11.75 ? uniVis * (t < 13.5 ? 0.95 : 0.58) : 0,
    t >= 11.8 ? ackU : -1,
  );

  setPulseHalo(haloV1, v1.group.position, seg(t, 10.45, 11.05), 2.2, 0.75);

  const pUniVis = pulseWindow(t, 10.75, 13.55, 0.25);
  pillUnicast.visible = pUniVis > 0.02;
  if (pillUnicast.visible) {
    pillUnicast.position.set(lerp(aV2.x, aV4.x, 0.42), 4.05, lerp(aV2.z, aV4.z, 0.42));
    pillUnicast.material.opacity = pUniVis;
  }
  const pYieldVis = pulseWindow(t, 11.8, 13.5, 0.22);
  pillYieldAck.visible = pYieldVis > 0.02;
  if (pillYieldAck.visible) {
    pillYieldAck.position.set(aV4.x + 1.15, 3.85, aV4.z + 1.0);
    pillYieldAck.material.opacity = pYieldVis;
  }

  // Glowing emerald Merge Pocket in Right Lane between V3 and yielded V4
  const pocketVis = pulseWindow(t, 12.1, 15.6, 0.35);
  mergePocketGroup.visible = pocketVis > 0.02;
  pillMergeGap.visible = pulseWindow(t, 12.35, 14.3, 0.25) > 0.02;
  if (mergePocketGroup.visible) {
    mergePocketGroup.position.set(LANE_R, 0, 3.9);
    const pulse = 0.75 + 0.25 * Math.sin(t * 7.0);
    pocketFillMat.opacity = pocketVis * 0.18 * pulse * (1 - 0.55 * mergeU);
    pocketEdgeMat.opacity = pocketVis * 0.9 * pulse * (1 - 0.4 * mergeU);
    pillMergeGap.position.set(LANE_R + 0.2, 1.15, 3.9);
    pillMergeGap.material.opacity = pulseWindow(t, 12.35, 14.3, 0.25);
  }

  // -------------------------------------------------------------------------
  // Act 5: Glowing Chevron Merge Path (waves forward, fades behind V2)
  // -------------------------------------------------------------------------
  const trajVis = pulseWindow(t, 13.2, 16.0, 0.35);
  chevronGroup.visible = trajVis > 0.02;
  if (chevronGroup.visible) {
    for (const ch of chevrons) {
      const aheadFade = ch.u < mergeU - 0.12 ? 0.14 : 1.0;
      const wave = 0.45 + 0.55 * Math.max(0, Math.sin(t * 7.5 - ch.u * 6.0));
      ch.mat.opacity = trajVis * wave * aheadFade * 0.85;
    }
  }

  // Subtle antenna transceiver glows synchronized to active states
  if (v1.antennaRingMat) v1.antennaRingMat.opacity = gcVis > 0.05 ? 0.55 : lidarVis > 0.05 ? 0.5 : 0.0;
  if (v2.antennaRingMat) v2.antennaRingMat.opacity = uniVis > 0.05 ? 0.65 : fbVis > 0.05 ? 0.5 : 0.0;
  if (v3.antennaRingMat) {
    v3.antennaRingMat.color.setHex(t >= 7.2 && t < 9.9 ? COL_CRIMSON : COL_EMERALD);
    v3.antennaRingMat.opacity = t >= 7.2 && t < 10.6 ? 0.65 : 0.0;
  }
  if (v4.antennaRingMat) v4.antennaRingMat.opacity = uniVis > 0.05 ? 0.65 : 0.0;

  // --- Camera Update ---
  updateCamera(t);

  // Normalize all visible 3D pill sprites to crisp, constant screen-space height
  camera.updateMatrixWorld();
  const allPills = [
    gnbLabel, pillV1, pillV2, pillV3, pillV4, pillTruck, pillHazard,
    pillBlocked, pillCpm, pillGroupcast, pillRfShadow, pillAckV2,
    pillAckV4, pillNackV3, pillRetx, pillAckV3, pillUnicast, pillYieldAck, pillMergeGap,
  ];
  for (const sp of allPills) fitPillToScreen(sp);

  // --- HUD Update ---
  for (const ab of actBadges) {
    const active = t >= ab.spec.t0 && t < ab.spec.t1;
    ab.mesh.visible = active;
  }
  for (const cp of captionPanels) {
    const active = t >= cp.spec.t0 && t < cp.spec.t1;
    cp.mesh.visible = active;
    if (active) {
      const fi = clamp01((t - cp.spec.t0) / 0.22);
      const fo = cp.spec.t1 > 16.0 ? 1 : clamp01((cp.spec.t1 - t) / 0.2);
      cp.mesh.material.opacity = Math.min(fi, fo);
    }
  }
  progFill.scale.set(Math.max(1, W * (t / DURATION)), 1, 1);

  // --- Render 3D Scene (with optional bloom), THEN crisp un-bloomed HUD ---
  if (USE_BLOOM) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(hudScene, hudCamera);
  renderer.autoClear = true;
};

window.__meta = {fps: FPS, duration: DURATION, width: W, height: H};
window.__renderAt(0);
