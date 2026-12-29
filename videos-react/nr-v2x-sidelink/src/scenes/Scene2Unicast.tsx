import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_MONO, FONT_SANS, hexToRgba } from "../theme";
import { HighwayRoad, TopDownVehicle } from "../components/Vehicles";
import { PacketPill, SidelinkSlotGrid } from "../components/SignalEffects";

export const Scene2Unicast: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Timeline inside 180-frame sequence
  const lockOpacity = interpolate(frame, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // V1 -> V2 forward transmission (PSCCH + PSSCH)
  const txProgress = interpolate(frame, [35, 95], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // V2 -> V1 return HARQ ACK on PSFCH
  const ackProgress = interpolate(frame, [102, 148], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Playhead across slot grid Sym 0..13 mapped in lockstep
  const playheadProgress = interpolate(frame, [28, 154], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let highlightStage: "idle" | "pscch" | "pssch" | "gap" | "psfch" = "idle";
  if (frame >= 35 && frame < 55) highlightStage = "pscch";
  else if (frame >= 55 && frame < 95) highlightStage = "pssch";
  else if (frame >= 95 && frame < 102) highlightStage = "gap";
  else if (frame >= 102 && frame <= 165) highlightStage = "psfch";

  const ackPop = spring({
    frame: frame - 144,
    fps,
    config: { mass: 0.6, stiffness: 200, damping: 14 },
  });

  const v1X = 560;
  const v1Y = 342;
  const v2X = 1290;
  const v2Y = 238;

  const v1Badge =
    frame >= 145
      ? "HARQ ACK ✓"
      : frame >= 35 && frame < 95
      ? "TX: SCI+MCM"
      : "SRC ID: V1";
  const v1BadgeColor = frame >= 145 ? COLORS.green : COLORS.cyan;

  const v2Badge =
    frame >= 102
      ? "CRC OK • ACK"
      : frame >= 92
      ? "DECODING..."
      : "DST ID: V2";
  const v2BadgeColor = frame >= 102 ? COLORS.green : COLORS.indigo;

  return (
    <AbsoluteFill>
      {/* Upper stage header strip */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 64,
          right: 64,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 34,
              fontWeight: 800,
              color: COLORS.text,
            }}
          >
            Unicast 1-to-1 Link &amp; Physical Slot Mapping
          </h2>
        </div>

        <div
          style={{
            opacity: lockOpacity,
            padding: "8px 20px",
            borderRadius: 999,
            background: hexToRgba(COLORS.indigo, 0.16),
            border: `1.5px solid ${COLORS.indigo}`,
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 700,
            color: COLORS.text,
            letterSpacing: "0.05em",
          }}
        >
          PC5-RRC LOCKED &nbsp;•&nbsp; Src: V1 → Dst: V2
        </div>
      </div>

      {/* Highway SVG (y: 162..498) */}
      <svg width={1920} height={540} style={{ position: "absolute", top: 0, left: 0 }}>
        <HighwayRoad
          x={64}
          y={162}
          width={1792}
          height={316}
          lanes={3}
          scrollOffset={frame * 7}
          showScale
        />

        {/* Lane-label hints on left edge */}
        <text x={92} y={222} fill="rgba(148,163,184,0.45)" fontFamily={FONT_MONO} fontSize={14} fontWeight={700}>
          L1
        </text>
        <text x={92} y={326} fill="rgba(148,163,184,0.45)" fontFamily={FONT_MONO} fontSize={14} fontWeight={700}>
          L2
        </text>
        <text x={92} y={432} fill="rgba(148,163,184,0.45)" fontFamily={FONT_MONO} fontSize={14} fontWeight={700}>
          L3
        </text>

        {/* PC5-RRC dedicated tunnel line */}
        <line
          x1={v1X + 66}
          y1={v1Y - 6}
          x2={v2X - 66}
          y2={v2Y + 8}
          stroke={hexToRgba(COLORS.indigo, 0.35)}
          strokeWidth={22}
          strokeLinecap="round"
          opacity={lockOpacity}
        />

        {/* Background non-participating vehicle dimmed in Lane 3 */}
        <TopDownVehicle
          x={1560}
          y={426}
          id="BG"
          roleColor="#64748B"
          opacity={0.32}
        />

        {/* Forward Packet: SCI 1-A + Maneuver Coordination Message (MCM) */}
        <PacketPill
          x1={v1X + 60}
          y1={v1Y - 12}
          x2={v2X - 60}
          y2={v2Y + 12}
          progress={txProgress}
          label="SCI 1-A + MCM"
          color={COLORS.cyan}
          arcHeight={-72}
          opacity={frame >= 30 ? 1 : 0}
        />

        {/* Return Packet: PSFCH HARQ ACK */}
        <PacketPill
          x1={v2X - 60}
          y2={v1Y + 12}
          y1={v2Y + 18}
          x2={v1X + 60}
          progress={ackProgress}
          label="PSFCH ACK"
          color={COLORS.green}
          arcHeight={66}
          opacity={frame >= 98 ? 1 : 0}
        />

        {/* Vehicles */}
        <TopDownVehicle
          x={v1X}
          y={v1Y}
          id="V1"
          roleColor={COLORS.cyan}
          statusBadge={v1Badge}
          statusColor={v1BadgeColor}
          badgePosition="below"
          haloColor={frame >= 145 ? COLORS.green : COLORS.cyan}
        />
        <TopDownVehicle
          x={v2X}
          y={v2Y}
          id="V2"
          roleColor={COLORS.indigo}
          statusBadge={v2Badge}
          statusColor={v2BadgeColor}
          badgePosition="above"
          haloColor={frame >= 102 ? COLORS.green : COLORS.indigo}
        />

        {/* Final HARQ Confirmed stamp */}
        {frame >= 144 && (
          <g transform={`translate(930, 398) scale(${ackPop})`}>
            <rect
              x={-166}
              y={-26}
              width={332}
              height={52}
              rx={26}
              fill="rgba(6, 36, 28, 0.94)"
              stroke={COLORS.green}
              strokeWidth={2.5}
            />
            <text
              x={0}
              y={8}
              textAnchor="middle"
              fill={COLORS.green}
              fontFamily={FONT_MONO}
              fontSize={20}
              fontWeight={800}
              letterSpacing="0.06em"
            >
              ✓  HARQ ACK CONFIRMED
            </text>
          </g>
        )}
      </svg>

      {/* Lower stage: 14-symbol NR Sidelink Slot Grid */}
      <div
        style={{
          position: "absolute",
          top: 552,
          left: 64,
        }}
      >
        <SidelinkSlotGrid
          playheadProgress={playheadProgress}
          ackMode="ack"
          highlightStage={highlightStage}
        />
      </div>
    </AbsoluteFill>
  );
};
