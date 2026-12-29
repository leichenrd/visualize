#!/usr/bin/env node
// Standalone HTML Studio builder for "nuclear-fusion" (Engine A — 3D Physical CAD Studio).
//
//   node build.mjs [--out <page.html>]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveVisualizeSkillDir } from "../scripts/visualize-skill.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolveVisualizeSkillDir();
const { studioPage } = await import(
  pathToFileURL(join(REPO_ROOT, "src", "studio", "director.mjs")).href
);
const { buildSync } = createRequire(join(REPO_ROOT, "package.json"))("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(HERE, "dist", "nuclear-fusion.html");

// Automatically embed offline Kokoro narration when voice.json exists beside build.mjs
const voicePath = join(HERE, "voice.json");
const VOICE = existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8");

const bundleRes = buildSync({
  entryPoints: [join(HERE, "scene.mjs")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  alias: {
    "@visualize/engine-a": join(REPO_ROOT, "src", "studio", "engine-a.ts"),
  },
  nodePaths: [join(REPO_ROOT, "node_modules")],
});
const engineBundle = bundleRes.outputFiles[0].text;

const ALL_PARTS = [
  "cryostat_base",
  "solenoid",
  "tf_coils",
  "pf_coils",
  "blanket_vessel",
  "divertor",
  "plasma",
  "mag_field",
  "neutron_flux",
];

const CORE_REACTION_PARTS = [
  "cryostat_base",
  "solenoid",
  "blanket_vessel",
  "divertor",
  "plasma",
  "mag_field",
  "neutron_flux",
];

const STEPS = [
  {
    step: 0,
    tab: "Overview",
    title: "A star suspended inside a magnetic donut",
    narration:
      "How does a nuclear fusion reactor harvest star power on Earth? Look inside this cutaway tokamak: D-shaped superconducting magnets suspend a ring of deuterium-tritium plasma at 150 million degrees Celsius without touching a single solid wall.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "hero", zoom: 0.90 },
    sim: { tempMK: 150 },
    callouts: [
      { target: "tf_coils", label: "D-shaped TF magnets", place: "top" },
      { target: "plasma", label: "150 M°C D-T plasma", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 1,
    tab: "Heat fuel",
    title: "Ionizing deuterium and tritium at 150 M°C",
    narration:
      "First, hydrogen isotopes deuterium and tritium are heated past 150 million degrees Celsius, stripping electrons away to form a swirling plasma. Ions must move fast enough to overcome electrical repulsion and collide close enough for the strong nuclear force to fuse them.",
    focus: ["plasma"],
    accents: { plasma: "ember" },
    reveal: ALL_PARTS,
    camera: { preset: "plasma_cutaway", zoom: 1.32 },
    sim: { tempMK: 150 },
    callouts: [
      { target: "plasma", label: "Glowing D-T plasma core", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 2,
    tab: "Magnetic cage",
    title: "Twisted helical fields keep plasma off the walls",
    narration:
      "No material can survive touching plasma that hot. Tall toroidal D-coils create the main ring field, while the central solenoid drives a plasma current that twists those lines into a helical magnetic cage, locking charged ions in tight orbits.",
    focus: ["tf_coils", "solenoid", "mag_field"],
    accents: { tf_coils: "cobalt", solenoid: "orange", mag_field: "cobalt" },
    reveal: ALL_PARTS,
    camera: { preset: "magnets", zoom: 1.04 },
    sim: { tempMK: 150 },
    callouts: [
      { target: "solenoid", label: "Central solenoid", place: "top" },
      { target: "mag_field", label: "Helical magnetic cage", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 3,
    tab: "Fuse & split",
    title: "20% alpha self-heating, 80% escaping neutrons",
    narration:
      "When deuterium and tritium fuse, each reaction releases 17.6 MeV split two ways. Twenty percent stays inside the plasma as charged helium-4 alpha particles to self-heat the fuel, while eighty percent flies out as neutral fast neutrons straight across the magnetic cage into the blanket.",
    focus: ["plasma", "neutron_flux", "blanket_vessel"],
    accents: { plasma: "ember", neutron_flux: "orange", blanket_vessel: "gold" },
    reveal: CORE_REACTION_PARTS,
    camera: { preset: "reaction_macro", zoom: 1.18 },
    sim: { tempMK: 150 },
    callouts: [
      { target: "plasma", label: "20% trapped He-4 alphas", place: "bottom" },
      { target: "neutron_flux", label: "80% fast neutrons", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 4,
    tab: "Harvest & exhaust",
    title: "Breeding blanket captures heat; divertor sweeps ash",
    narration:
      "The thick lithium blanket stops the fast neutrons, turning their kinetic energy into heat for steam turbines while breeding fresh tritium fuel. Meanwhile, outer poloidal coils steer spent helium ash down into the armored W-shaped divertor at the floor.",
    focus: ["blanket_vessel", "divertor", "pf_coils"],
    accents: { blanket_vessel: "gold", divertor: "teal", pf_coils: "cobalt" },
    reveal: ALL_PARTS,
    camera: { preset: "blanket_divertor", zoom: 1.18 },
    sim: { tempMK: 150 },
    callouts: [
      { target: "blanket_vessel", label: "Lithium breeding blanket", place: "top" },
      { target: "divertor", label: "Armored helium divertor", place: "bottom" },
    ],
    tryOut: null,
  },
  {
    step: 5,
    tab: "Net gain Q",
    title: "Why stronger magnets unlock burning net gain",
    narration:
      "Starting cool at 75 million degrees yields just 35.2 megawatts and Q = 0.7×—below breakeven. Because fusion power scales with magnetic pressure squared—roughly B to the fourth at fixed beta—switching to 10 Tesla high-field magnets and heating to 150 million degrees lifts output to 640.7 megawatts, raising gain Q to 12.8× with 72% alpha self-heating. Try it below.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "compare", zoom: 0.86 },
    sim: { tempMK: 75 },
    callouts: [
      { target: "tf_coils", label: "High-field B² confinement", place: "top" },
      { target: "neutron_flux", label: "Fast-neutron heat flux", place: "right" },
    ],
    tryOut: {
      prompt:
        "Switch to High-Field HTS (10 T) below and check Tune (Plasma temp ≥140 M°C) until Gain Q passes 10×.",
      checkSrc: "(sim) => sim.fieldT >= 9.5 && sim.tempMK >= 140 && sim.gainQ >= 10",
      successText:
        "Verified! At 10 T and ≥140 M°C, B² magnetic pressure drives dense D-T fusion past Q = 10× into net-gain alpha burn.",
    },
  },
];

const html = studioPage({
  title: "How Nuclear Fusion Works",
  about: "Cutaway D-T tokamak · Interactive 3D CAD studio",
  hint: "Drag to orbit · Scroll to zoom",
  sceneId: "nuclear-fusion",
  themeDefault: "light",
  variants: [
    { name: "standard", label: "Standard Magnet (5.3 T)", defaults: { fieldT: 5.3, tempMK: 150 } },
    { name: "highfield", label: "High-Field HTS (10 T)", defaults: { fieldT: 10.0, tempMK: 150 } },
  ],
  controls: [
    { id: "tempMK", label: "Plasma temp", min: 40, max: 240, step: 5, unit: " M°C" },
    { id: "fieldT", label: "Magnetic field", min: 3.0, max: 12.0, step: 0.1, unit: " T" },
  ],
  telemetry: [
    { id: "tempMK", label: "Temp", formatSrc: "(s) => `${s.tempMK} M°C`" },
    { id: "fieldT", label: "Field", formatSrc: "(s) => `${s.fieldT.toFixed(1)} T`" },
    { id: "fusionMW", label: "Fusion", formatSrc: "(s) => `${s.fusionMW} MW`" },
    { id: "gainQ", label: "Gain Q", formatSrc: "(s) => `${s.gainQ.toFixed(1)}×`" },
  ],
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
