#!/usr/bin/env node
// Standalone HTML Studio builder for "skyscraper" (3D Physical CAD Studio).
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
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(HERE, "dist", "skyscraper.html");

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
  "foundation",
  "mat_slab",
  "core",
  "steel_frame",
  "crane",
  "curtain_wall",
  "damper",
  "wind_flow",
];

const STEPS = [
  {
    step: 0,
    tab: "Overview",
    title: "From bedrock caissons to a 320 m crown",
    narration:
      "How does an eighty-story skyscraper stand three hundred twenty meters tall and carry one hundred eighty kilotons without tipping in the wind? Slice open the tower from bedrock up to the crown damper to trace every load path.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "hero", zoom: 1.0 },
    sim: { progressPct: 100, windKmh: 90 },
    callouts: [
      { target: "foundation", label: "Bedrock caisson piles", place: "left" },
      { target: "damper", label: "600 t tuned mass damper", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 1,
    tab: "Bedrock base",
    title: "Drilled caissons lock into solid granite",
    narration:
      "Before a single floor rises, engineers drill sixteen reinforced caisson piles forty-five meters through soft soil into solid granite bedrock, then pour a thick concrete mat foundation to spread the eventual one hundred eighty kiloton weight and resist overturning.",
    focus: ["foundation", "mat_slab"],
    accents: { foundation: "gold", mat_slab: "orange" },
    reveal: ["foundation", "mat_slab"],
    camera: { preset: "foundation", zoom: 2.1 },
    sim: { progressPct: 18, windKmh: 40 },
    callouts: [
      { target: "foundation", label: "45 m drilled caissons", place: "left" },
      { target: "mat_slab", label: "Concrete mat foundation", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 2,
    tab: "Concrete core",
    title: "The jump-formed core climbs first",
    narration:
      "Next, hydraulic jump-forms push the central reinforced-concrete core up ahead of the surrounding floors—reaching one hundred twenty meters early in construction. This hollow spine houses the elevators and resists most of the tower's bending and shear.",
    focus: ["core"],
    accents: { core: "orange" },
    reveal: ["foundation", "mat_slab", "core"],
    camera: { preset: "core_rise", zoom: 1.48 },
    sim: { progressPct: 42, windKmh: 50 },
    callouts: [
      { target: "core", label: "Jump-formed concrete core", place: "left" },
      { target: "mat_slab", label: "Core anchored to mat", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 3,
    tab: "Steel & crane",
    title: "Climbing crane, mega-columns, and outriggers",
    narration:
      "Bolted straight onto the rising core, a self-climbing tower crane hoists perimeter steel mega-columns and composite floor decks. At key mechanical levels, diagonal outrigger trusses lock the outer columns to the core so the whole width fights bending.",
    focus: ["steel_frame", "crane"],
    accents: { steel_frame: "cobalt", crane: "gold" },
    reveal: ["foundation", "mat_slab", "core", "steel_frame", "crane"],
    camera: { preset: "frame_crane", zoom: 1.04 },
    sim: { progressPct: 68, windKmh: 65 },
    callouts: [
      { target: "steel_frame", label: "Mega-columns & outriggers", place: "left" },
      { target: "crane", label: "Core-tied climbing crane", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 4,
    tab: "Glass curtain",
    title: "Unitized glass panels hang from floor edges",
    narration:
      "Trailing a few floors below the crane, pre-assembled glass curtain wall panels clip directly onto the steel floor edges. Because the curtain wall hangs like a skin rather than carrying structural weight, it seals out rain and wind without thickening the frame.",
    focus: ["curtain_wall"],
    accents: { curtain_wall: "teal" },
    reveal: ["foundation", "mat_slab", "core", "steel_frame", "crane", "curtain_wall"],
    camera: { preset: "curtain_wall", zoom: 1.06 },
    sim: { progressPct: 88, windKmh: 75 },
    callouts: [
      { target: "curtain_wall", label: "Hung glass curtain panels", place: "left" },
      { target: "steel_frame", label: "Load-bearing steel frame", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 5,
    tab: "Wind & damper",
    title: "A 600-ton crown pendulum cancels gale sway",
    narration:
      "At three hundred twenty meters, a one hundred forty kilometer per hour gale sheds alternating vortices that push the tower sideways. The suspended six hundred ton crown pendulum swings out of phase, lifting damping from 1.5% to 4.4%, cutting dynamic vibration by 42%, and holding peak sway to 52 centimeters instead of 73.",
    focus: ["damper", "wind_flow"],
    accents: { damper: "orange", wind_flow: "cobalt" },
    reveal: ALL_PARTS,
    camera: { preset: "crown_damper", zoom: 2.35 },
    sim: { progressPct: 100, windKmh: 140 },
    callouts: [
      { target: "wind_flow", label: "140 km/h gale & vortices", place: "left" },
      { target: "damper", label: "Counter-swinging 600 t TMD", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 6,
    tab: "Storm test",
    title: "With vs without a tuned mass damper",
    narration:
      "Compare the full tower with its crown pendulum active versus unballasted. Switch to No Damper below and push Wind speed up to gale force in Tune to see how top-floor sway surges without counter-phase damping.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "compare", zoom: 0.96 },
    sim: { progressPct: 100, windKmh: 110 },
    callouts: [
      { target: "wind_flow", label: "Lateral wind load", place: "bottom" },
      { target: "damper", label: "Crown damper atrium", place: "right" },
    ],
    tryOut: {
      prompt:
        "Switch to No Damper (0 t) below and open Tune to push Wind speed to at least 140 km/h — watch top sway surge past 70 cm.",
      checkSrc: "(sim) => sim.damperMassTons === 0 && sim.windKmh >= 140 && sim.progressPct >= 95",
      successText:
        "Verified! Without a crown damper in a ≥140 km/h gale, damping drops to 1.5% and peak top sway surges past 70 cm.",
    },
  },
];

const html = studioPage({
  title: "How a Skyscraper Is Built",
  about: "80-story cutaway supertall · Interactive 3D CAD studio",
  hint: "Drag to orbit · Scroll to zoom",
  sceneId: "skyscraper",
  themeDefault: "light",
  variants: [
    { name: "damped", label: "With Damper (600 t)", defaults: { damperMassTons: 600, progressPct: 100, windKmh: 90 } },
    { name: "undamped", label: "No Damper (0 t)", defaults: { damperMassTons: 0, progressPct: 100, windKmh: 90 } },
  ],
  controls: [
    { id: "progressPct", label: "Build stage", min: 15, max: 100, step: 1, unit: "%" },
    { id: "windKmh", label: "Wind speed", min: 0, max: 160, step: 5, unit: " km/h" },
    { id: "damperMassTons", label: "Damper mass", min: 0, max: 800, step: 50, unit: " t" },
  ],
  telemetry: [
    { id: "builtHeightM", label: "Height", formatSrc: "(s) => `${s.builtHeightM} m`" },
    { id: "gravityLoadKt", label: "Load", formatSrc: "(s) => `${s.gravityLoadKt} kt`" },
    { id: "topSwayCm", label: "Top sway", formatSrc: "(s) => `${s.topSwayCm} cm`" },
    { id: "dampingPct", label: "Damping", formatSrc: "(s) => `${s.dampingPct}%`" },
  ],
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
