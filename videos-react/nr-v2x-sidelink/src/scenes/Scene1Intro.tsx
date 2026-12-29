import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  COLORS,
  EASE_OUT,
  FONT_MONO,
  FONT_SANS,
  hexToRgba,
} from "../theme";
import { HighwayRoad, TopDownVehicle } from "../components/Vehicles";
import { ExpandingWave } from "../components/SignalEffects";

export const Scene1Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const eyebrowOpacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });

  const titleOpacity = interpolate(frame, [6, 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });
  const titleY = interpolate(frame, [6, 28], [32, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });

  const subOpacity = interpolate(frame, [16, 38], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });

  const diagramOpacity = interpolate(frame, [24, 48], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });

  const wave1 = (frame % 48) / 48;
  const wave2 = ((frame + 24) % 48) / 48;
  const beamDash = -(frame * 4.5);

  const pills = [
    { label: "Direct PC5 Link", sub: "< 5 ms latency", color: COLORS.cyan, delay: 44 },
    { label: "Unicast & Groupcast", sub: "1-to-1 & platoon", color: COLORS.indigo, delay: 54 },
    { label: "PSFCH HARQ", sub: "99.99% reliability", color: COLORS.green, delay: 64 },
  ];

  const v1X = interpolate(frame, [24, 135], [590, 625], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const v2X = interpolate(frame, [24, 135], [1285, 1320], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      {/* Hero Title Block */}
      <div
        style={{
          position: "absolute",
          top: 112,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <div
          style={{
            opacity: eyebrowOpacity,
            padding: "6px 18px",
            borderRadius: 999,
            background: hexToRgba(COLORS.cyan, 0.14),
            border: `1px solid ${hexToRgba(COLORS.cyan, 0.45)}`,
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: COLORS.cyan,
            marginBottom: 18,
          }}
        >
          3GPP RELEASE 16 / 17 • DIRECT V2V ARCHITECTURE
        </div>

        <h1
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 82,
            fontWeight: 800,
            letterSpacing: "-0.02em",
            color: COLORS.text,
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            lineHeight: 1.05,
          }}
        >
          NR V2X{" "}
          <span
            style={{
              background: `linear-gradient(90deg, ${COLORS.cyan}, ${COLORS.teal})`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Sidelink
          </span>
        </h1>

        <p
          style={{
            margin: "16px 0 0 0",
            fontFamily: FONT_SANS,
            fontSize: 28,
            fontWeight: 500,
            color: COLORS.textSoft,
            opacity: subOpacity,
            letterSpacing: "0.01em",
          }}
        >
          Unicast &amp; Groupcast &nbsp;•&nbsp; HARQ Feedback &nbsp;•&nbsp; Sensor Sharing
        </p>
      </div>

      {/* Central Visual: Faded gNB vs Active Direct PC5 Highway */}
      <svg
        width={1920}
        height={1080}
        style={{ position: "absolute", inset: 0, opacity: diagramOpacity }}
      >
        {/* Faded cellular base station (gNB) above highway */}
        <g transform="translate(960, 466)">
          <line x1={-46} y1={42} x2={0} y2={-48} stroke="#475569" strokeWidth={4} opacity={0.5} />
          <line x1={46} y1={42} x2={0} y2={-48} stroke="#475569" strokeWidth={4} opacity={0.5} />
          <line x1={-28} y1={6} x2={28} y2={6} stroke="#475569" strokeWidth={3} opacity={0.5} />
          <line x1={-16} y1={-20} x2={16} y2={-20} stroke="#475569" strokeWidth={3} opacity={0.5} />
          <circle cx={0} cy={-50} r={8} fill="#64748B" opacity={0.55} />
          <text
            x={0}
            y={-72}
            textAnchor="middle"
            fill={COLORS.muted}
            fontFamily={FONT_MONO}
            fontSize={16}
            fontWeight={700}
            opacity={0.75}
          >
            CELL TOWER (gNB / Uu)
          </text>

          {/* Diagonal crossed-out dashed uplink paths */}
          <line
            x1={-14}
            y1={-44}
            x2={-310}
            y2={132}
            stroke={hexToRgba(COLORS.coral, 0.35)}
            strokeWidth={2.5}
            strokeDasharray="8 8"
          />
          <line
            x1={14}
            y1={-44}
            x2={310}
            y2={132}
            stroke={hexToRgba(COLORS.coral, 0.35)}
            strokeWidth={2.5}
            strokeDasharray="8 8"
          />

          {/* Coral bypass pill */}
          <rect
            x={-168}
            y={12}
            width={336}
            height={36}
            rx={18}
            fill="rgba(25, 14, 22, 0.94)"
            stroke={COLORS.coral}
            strokeWidth={2}
          />
          <text
            x={0}
            y={36}
            textAnchor="middle"
            fill={COLORS.coral}
            fontFamily={FONT_MONO}
            fontSize={16}
            fontWeight={800}
            letterSpacing="0.06em"
          >
            ✕  BYPASSES CELL TOWER
          </text>
        </g>

        {/* Active 2-lane highway strip */}
        <HighwayRoad
          x={140}
          y={570}
          width={1640}
          height={224}
          lanes={2}
          scrollOffset={frame * 6}
          showScale={false}
        />

        {/* Direct PC5 Expanding RF waves */}
        <ExpandingWave cx={v1X} cy={682} progress={wave1} maxRadius={200} color={COLORS.cyan} />
        <ExpandingWave cx={v1X} cy={682} progress={wave2} maxRadius={200} color={COLORS.teal} />

        {/* Glowing Direct PC5 Sidelink Beam */}
        <line
          x1={v1X + 68}
          y1={682}
          x2={v2X - 68}
          y2={682}
          stroke={hexToRgba(COLORS.cyan, 0.25)}
          strokeWidth={18}
          strokeLinecap="round"
        />
        <line
          x1={v1X + 68}
          y1={682}
          x2={v2X - 68}
          y2={682}
          stroke={COLORS.cyan}
          strokeWidth={4}
          strokeDasharray="18 14"
          strokeDashoffset={beamDash}
        />

        {/* Center PC5 badge */}
        <rect
          x={960 - 154}
          y={612}
          width={308}
          height={42}
          rx={21}
          fill="#0A1628"
          stroke={COLORS.cyan}
          strokeWidth={2.2}
        />
        <text
          x={960}
          y={639}
          textAnchor="middle"
          fill={COLORS.text}
          fontFamily={FONT_MONO}
          fontSize={18}
          fontWeight={800}
          letterSpacing="0.06em"
        >
          ◄── PC5 DIRECT &lt; 5 ms ──►
        </text>

        {/* V1 and V2 */}
        <TopDownVehicle
          x={v1X}
          y={682}
          id="V1"
          roleColor={COLORS.cyan}
          statusBadge="EGO TX"
          statusColor={COLORS.cyan}
          badgePosition="below"
          haloColor={COLORS.cyan}
        />
        <TopDownVehicle
          x={v2X}
          y={682}
          id="V2"
          roleColor={COLORS.indigo}
          statusBadge="PEER RX"
          statusColor={COLORS.indigo}
          badgePosition="below"
          haloColor={COLORS.indigo}
        />
      </svg>

      {/* 3 Spring-Popped Feature Pills */}
      <div
        style={{
          position: "absolute",
          top: 826,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 32,
        }}
      >
        {pills.map((pill) => {
          const s = spring({
            frame: frame - pill.delay,
            fps,
            config: { mass: 0.65, stiffness: 185, damping: 14 },
          });
          return (
            <div
              key={pill.label}
              style={{
                transform: `scale(${s})`,
                opacity: s > 0.02 ? 1 : 0,
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 28px",
                borderRadius: 999,
                background: COLORS.surface,
                border: `1.5px solid ${hexToRgba(pill.color, 0.55)}`,
                boxShadow: `0 12px 32px rgba(0,0,0,0.38), 0 0 24px ${hexToRgba(pill.color, 0.14)}`,
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  background: pill.color,
                  boxShadow: `0 0 12px ${pill.color}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 22,
                  fontWeight: 700,
                  color: COLORS.text,
                }}
              >
                {pill.label}
              </span>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 16,
                  fontWeight: 600,
                  color: pill.color,
                }}
              >
                {pill.sub}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
