import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, EASE_IN_OUT, FONT_MONO, FONT_SANS, hexToRgba } from "../theme";
import {
  HazardObstacle,
  HighwayRoad,
  TopDownVehicle,
  TruckOccluder,
} from "../components/Vehicles";

// Smooth lane-change curve helper (parametric y + yaw angle)
const smoothStep = (t: number) => t * t * (3 - 2 * t);

const sampleLaneChange = (
  progress: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  turnStart: number,
  turnEnd: number
) => {
  const x = x0 + (x1 - x0) * progress;
  const localT = Math.max(0, Math.min(1, (progress - turnStart) / (turnEnd - turnStart)));
  const s = smoothStep(localT);
  const y = y0 + (y1 - y0) * s;

  // Approximate derivative for smooth heading yaw
  const eps = 0.005;
  const tNext = Math.min(1, progress + eps);
  const lNext = Math.max(0, Math.min(1, (tNext - turnStart) / (turnEnd - turnStart)));
  const dy = (y0 + (y1 - y0) * smoothStep(lNext)) - y;
  const dx = (x1 - x0) * eps;
  const yawDeg = Math.max(-18, Math.min(18, (Math.atan2(dy, dx) * 180) / Math.PI));

  return { x, y, yawDeg };
};

export const Scene5Cooperative: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const p = interpolate(frame, [0, 128], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IN_OUT,
  });

  // Lane Y centers inside highway y=316..876 (height 560, 3 lanes => ~186.6px each)
  const L1 = 410;
  const L2 = 596;
  const L3 = 782;

  const v1 = sampleLaneChange(p, 980, 1660, L1, L1, 0.0, 1.0);
  const v2 = sampleLaneChange(p, 650, 1360, L1, L1, 0.0, 1.0);
  const v3 = sampleLaneChange(p, 350, 1180, L2, L1, 0.14, 0.56);
  const v4 = sampleLaneChange(p, 560, 1480, L3, L3, 0.0, 1.0);

  const hazardPulse = 0.5 + 0.5 * Math.sin(frame * 0.24);

  const bannerSpring = spring({
    frame: frame - 36,
    fps,
    config: { mass: 0.72, stiffness: 155, damping: 16 },
  });

  const kpis = [
    {
      label: "PC5 DIRECT V2V",
      value: "Unicast + Groupcast",
      sub: "No cell tower hop required",
      color: COLORS.cyan,
    },
    {
      label: "PSFCH HARQ LOOP",
      value: "< 5 ms • 99.99%",
      sub: "Instant NACK → RV1 recovery",
      color: COLORS.amber,
    },
    {
      label: "SHARED PERCEPTION",
      value: "Zero Blind Spots",
      sub: "Synchronized platoon maneuver",
      color: COLORS.green,
    },
  ];

  return (
    <AbsoluteFill>
      {/* Top Summary Strip — placed well above highway (y: 108..270) so zero vehicle overlap */}
      <div
        style={{
          position: "absolute",
          top: 106,
          left: 64,
          right: 64,
          display: "flex",
          gap: 28,
          transform: `translateY(${(1 - bannerSpring) * -24}px)`,
          opacity: Math.min(1, bannerSpring * 1.15),
        }}
      >
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            style={{
              flex: 1,
              padding: "20px 28px",
              borderRadius: 18,
              background: COLORS.surface,
              border: `1.5px solid ${hexToRgba(kpi.color, 0.5)}`,
              boxShadow: `0 16px 36px rgba(0, 0, 0, 0.4), 0 0 28px ${hexToRgba(kpi.color, 0.12)}`,
            }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: "0.09em",
                color: kpi.color,
                marginBottom: 8,
              }}
            >
              {kpi.label}
            </div>
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 30,
                fontWeight: 800,
                color: COLORS.text,
                marginBottom: 4,
              }}
            >
              {kpi.value}
            </div>
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 18,
                color: COLORS.textSoft,
              }}
            >
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Highway SVG (y: 316..876, safely below KPI strip & above caption bar) */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <HighwayRoad
          x={64}
          y={316}
          width={1792}
          height={560}
          lanes={3}
          scrollOffset={frame * 7.5}
          showScale
        />

        {/* Glowing Coordinated Maneuver Trajectory (V3 merges smoothly L2 -> L1) */}
        <path
          d={`M 260 ${L2} C 520 ${L2}, 580 ${L1}, 840 ${L1} L 1760 ${L1}`}
          fill="none"
          stroke={hexToRgba(COLORS.green, 0.22)}
          strokeWidth={28}
          strokeLinecap="round"
        />
        <path
          d={`M 260 ${L2} C 520 ${L2}, 580 ${L1}, 840 ${L1} L 1760 ${L1}`}
          fill="none"
          stroke={COLORS.green}
          strokeWidth={4}
          strokeDasharray="16 12"
          strokeDashoffset={-frame * 5}
        />

        {/* Cooperative label on trajectory */}
        <rect
          x={1418}
          y={334}
          width={338}
          height={32}
          rx={16}
          fill="rgba(6, 36, 28, 0.92)"
          stroke={COLORS.green}
          strokeWidth={1.6}
        />
        <text
          x={1587}
          y={355}
          textAnchor="middle"
          fill={COLORS.green}
          fontFamily={FONT_MONO}
          fontSize={14}
          fontWeight={800}
          letterSpacing="0.06em"
        >
          SYNCHRONIZED MERGE PATH
        </text>

        {/* Obstacle & Semi-truck in middle lane being safely passed */}
        <TruckOccluder x={1020} y={L2} showShadow={false} opacity={0.85} />
        <HazardObstacle x={1440} y={L2} pulse={hazardPulse} label="HAZARD" detected />

        {/* Cooperative V2V inter-vehicle links */}
        <line
          x1={v1.x}
          y1={v1.y}
          x2={v2.x}
          y2={v2.y}
          stroke={hexToRgba(COLORS.cyan, 0.55)}
          strokeWidth={2.5}
          strokeDasharray="8 8"
        />
        <line
          x1={v2.x}
          y1={v2.y}
          x2={v3.x}
          y2={v3.y}
          stroke={hexToRgba(COLORS.green, 0.6)}
          strokeWidth={2.5}
          strokeDasharray="8 8"
        />
        <line
          x1={v1.x}
          y1={v1.y}
          x2={v4.x}
          y2={v4.y}
          stroke={hexToRgba(COLORS.teal, 0.45)}
          strokeWidth={2.5}
          strokeDasharray="8 8"
        />

        {/* Vehicles executing collision-free cooperative driving */}
        <TopDownVehicle
          x={v1.x}
          y={v1.y}
          id="V1"
          roleColor={COLORS.cyan}
          yawDeg={v1.yawDeg}
          statusBadge="LEAD SYNC ✓"
          statusColor={COLORS.green}
          badgePosition="below"
          haloColor={COLORS.cyan}
        />
        <TopDownVehicle
          x={v2.x}
          y={v2.y}
          id="V2"
          roleColor={COLORS.indigo}
          yawDeg={v2.yawDeg}
          statusBadge="PASSING ✓"
          statusColor={COLORS.green}
          badgePosition="above"
        />
        <TopDownVehicle
          x={v3.x}
          y={v3.y}
          id="V3"
          roleColor={COLORS.green}
          yawDeg={v3.yawDeg}
          statusBadge="MERGED SAFE ✓"
          statusColor={COLORS.green}
          badgePosition="below"
          haloColor={COLORS.green}
        />
        <TopDownVehicle
          x={v4.x}
          y={v4.y}
          id="V4"
          roleColor={COLORS.teal}
          yawDeg={v4.yawDeg}
          statusBadge="CLEAR LANE ✓"
          statusColor={COLORS.green}
          badgePosition="above"
        />
      </svg>
    </AbsoluteFill>
  );
};
