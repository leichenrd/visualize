#!/usr/bin/env node
// Standalone HTML Studio builder for "el-nino" (3D Physical CAD Studio).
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
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(HERE, "dist", "el-nino.html");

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
  "basin_frame",
  "west_land",
  "east_land",
  "deep_cold",
  "warm_pool",
  "thermocline",
  "upwelling",
  "trade_winds",
  "rain_clouds",
  "walker_loop",
];

const OCEAN_ONLY = ["basin_frame", "west_land", "east_land", "deep_cold", "warm_pool", "thermocline"];
const OCEAN_WINDS = [...OCEAN_ONLY, "trade_winds"];
const OCEAN_UPWELLING = [...OCEAN_WINDS, "upwelling"];

const STEPS = [
  {
    step: 0,
    tab: "Overview",
    title: "When the Pacific trades slacken, El Niño wakes",
    narration:
      "Every few years, steady tropical winds across the Pacific weaken from 100% down to 20%, letting vast warm surface waters slosh eastward toward South America. Rainfall follows the warmth, reshaping weather around the globe.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "hero", zoom: 0.98 },
    sim: {},
    callouts: [
      { target: "warm_pool", label: "Shifting warm pool", place: "top" },
      { target: "rain_clouds", label: "Migrating storm belt", place: "top" },
    ],
    tryOut: null,
  },
  {
    step: 1,
    tab: "Ocean layers",
    title: "Warm surface water vs the cold abyss",
    narration:
      "Slice open the equatorial Pacific from Indonesia to Peru. A thin layer of sun-warmed water floats atop a vast, chilly deep ocean, separated by a sharp boundary called the thermocline.",
    focus: ["warm_pool", "thermocline", "deep_cold"],
    accents: { warm_pool: "orange", thermocline: "gold", deep_cold: "cobalt" },
    reveal: OCEAN_ONLY,
    camera: { preset: "basin_layers", zoom: 1.12 },
    sim: {},
    callouts: [
      { target: "thermocline", label: "Tilting thermocline", place: "bottom" },
      { target: "west_land", label: "Indonesia shelf", place: "left" },
    ],
    tryOut: null,
  },
  {
    step: 2,
    tab: "Trade winds",
    title: "Trade winds pile warmth in the West",
    narration:
      "Under Normal 100% trade winds, air skims westward and pushes warm water toward Indonesia, raising western sea level by 48 cm and tilting the thermocline down to 170 m in the West. When trades collapse to 20% during El Niño, that warm pool surges back east.",
    focus: ["trade_winds", "warm_pool"],
    accents: { trade_winds: "teal", warm_pool: "orange" },
    reveal: OCEAN_WINDS,
    camera: { preset: "winds_surface", zoom: 1.08 },
    sim: {},
    callouts: [
      { target: "trade_winds", label: "Equatorial trade winds", place: "top" },
      { target: "warm_pool", label: "Warm surface pool", place: "bottom" },
    ],
    tryOut: null,
  },
  {
    step: 3,
    tab: "Upwelling",
    title: "A deeper lid shuts off Peruvian upwelling",
    narration:
      "Normally, a shallow 46 m eastern thermocline lets cold, nutrient-rich water well up along the Peruvian coast at 100% strength. During El Niño, the thermocline sinks to 96 m off Peru, capping upwelling down to 32% and warming eastern seas by +2.2°C.",
    focus: ["thermocline", "upwelling", "east_land"],
    accents: { thermocline: "gold", upwelling: "cobalt", east_land: "orange" },
    reveal: OCEAN_UPWELLING,
    camera: { preset: "peru_upwelling", zoom: 1.38 },
    sim: {},
    callouts: [
      { target: "upwelling", label: "Coastal cold upwelling", place: "left" },
      { target: "east_land", label: "Peru & Andes coast", place: "top" },
    ],
    tryOut: null,
  },
  {
    step: 4,
    tab: "Walker loop",
    title: "Rising storm clouds reverse the sky loop",
    narration:
      "Heat feeds the atmosphere. Normally, warm western seas lift towering rain clouds over Indonesia in a single Walker circulation cell. As El Niño drags warmth into the central and eastern Pacific, storms migrate eastward and split the upper winds.",
    focus: ["walker_loop", "rain_clouds", "warm_pool"],
    accents: { walker_loop: "orange", rain_clouds: "cobalt", warm_pool: "orange" },
    reveal: ALL_PARTS,
    camera: { preset: "walker_sky", zoom: 0.96 },
    sim: {},
    callouts: [
      { target: "walker_loop", label: "Walker circulation", place: "top" },
      { target: "rain_clouds", label: "Deep storm convection", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 5,
    tab: "Compare & try",
    title: "El Niño vs Normal vs La Niña",
    narration:
      "Compare all three phases using the presets below. El Niño weakens the trades and warms Niño 3.4 by +2.2°C; La Niña cranks trades to 140%, cooling Niño 3.4 to −1.1°C and turbocharging cold Peruvian upwelling to 134%.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "compare", zoom: 0.92 },
    sim: {},
    callouts: [
      { target: "west_land", label: "Western warm pool", place: "left" },
      { target: "east_land", label: "Eastern cold tongue", place: "right" },
    ],
    tryOut: {
      prompt:
        "Switch to La Niña below — or open Tune and push Trade winds to 130% or higher — to tilt the thermocline steeply and surge cold Peruvian upwelling above 125%.",
      checkSrc:
        "(sim) => sim.tradeWindPct >= 130 && sim.nino34AnomC <= -0.8 && sim.upwellingPct >= 125",
      successText:
        "Verified! At ≥130% trade winds, La Niña locks in: the thermocline tilts steeply, cold upwelling surges past 125%, and Niño 3.4 cools to −0.8°C or below.",
    },
  },
];

const html = studioPage({
  title: "How El Niño Works",
  about: "Equatorial Pacific ocean–atmosphere coupling · 3D CAD Studio",
  hint: "Drag to orbit · Scroll to zoom",
  sceneId: "el-nino",
  themeDefault: "light",
  variants: [
    { name: "el_nino", label: "El Niño", defaults: { tradeWindPct: 20, warmWaterVolPct: 100 } },
    { name: "normal", label: "Normal", defaults: { tradeWindPct: 100, warmWaterVolPct: 100 } },
    { name: "la_nina", label: "La Niña", defaults: { tradeWindPct: 140, warmWaterVolPct: 100 } },
  ],
  controls: [
    { id: "tradeWindPct", label: "Trade winds", min: -20, max: 150, step: 5, unit: "%" },
    { id: "warmWaterVolPct", label: "Basin heat content", min: 75, max: 125, step: 5, unit: "%" },
  ],
  telemetry: [
    { id: "tradeWindPct", label: "TRADE", formatSrc: "(s) => `${s.tradeWindPct}%`" },
    {
      id: "nino34AnomC",
      label: "NIÑO 3.4",
      formatSrc: "(s) => `${s.nino34AnomC > 0 ? '+' : ''}${s.nino34AnomC.toFixed(1)}°C`",
    },
    { id: "upwellingPct", label: "UPWELL", formatSrc: "(s) => `${s.upwellingPct}%`" },
    { id: "phase", label: "PHASE", formatSrc: "(s) => s.phase" },
  ],
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
