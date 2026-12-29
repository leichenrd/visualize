import { Easing } from "remotion";

export const WIDTH = 1920;
export const HEIGHT = 1080;
export const FPS = 30;
export const TOTAL_FRAMES = 840;

export const COLORS = {
  bg: "#080D16",
  bgDeep: "#050911",
  surface: "rgba(15, 23, 42, 0.86)",
  surfaceSolid: "#0F172A",
  surfaceLight: "rgba(30, 41, 59, 0.78)",
  road: "#111A2B",
  roadDark: "#0C1422",
  shoulder: "#334155",
  border: "rgba(148, 163, 184, 0.22)",
  borderStrong: "rgba(148, 163, 184, 0.36)",
  cyan: "#38BDF8",
  indigo: "#818CF8",
  teal: "#2DD4BF",
  green: "#34D399",
  coral: "#FB7185",
  amber: "#F59E0B",
  text: "#F8FAFC",
  textSoft: "#CBD5E1",
  muted: "#94A3B8",
} as const;

export const FONT_SANS =
  "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
export const FONT_MONO =
  "'Consolas', 'Cascadia Mono', 'Courier New', monospace";

export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);

export const SCENES = {
  s1: { from: 0, dur: 135, label: "01 / PC5 SIDELINK", color: COLORS.cyan },
  s2: { from: 135, dur: 180, label: "02 / UNICAST & SLOT", color: COLORS.indigo },
  s3: { from: 315, dur: 180, label: "03 / GROUPCAST CPM", color: COLORS.teal },
  s4: { from: 495, dur: 195, label: "04 / HARQ RECOVERY", color: COLORS.amber },
  s5: { from: 690, dur: 150, label: "05 / COOP MANEUVER", color: COLORS.green },
} as const;

export const CAPTIONS = {
  s1: "Direct V2V over 3GPP PC5 Sidelink bypasses the cell tower for sub-5 ms cooperative driving.",
  s2: "Unicast links pair two vehicles with PSCCH/PSSCH data and dedicated PSFCH HARQ-ACK feedback.",
  s3: "Groupcast shares lead-vehicle LiDAR detections across the platoon—extending sight through blind spots.",
  s4: "When shadowing drops a packet, PSFCH NACK triggers an instant HARQ retransmission for 99.99% reliability.",
  s5: "NR V2X Sidelink turns isolated sensors into a synchronized, fault-tolerant cooperative driving network.",
} as const;

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};
