import React from "react";
import { COLORS, FONT_MONO, hexToRgba } from "../theme";

export const HighwayRoad: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  lanes: number;
  scrollOffset: number;
  showScale?: boolean;
  borderRadius?: number;
}> = ({
  x,
  y,
  width,
  height,
  lanes,
  scrollOffset,
  showScale = false,
  borderRadius = 18,
}) => {
  const laneH = height / lanes;
  const dashPeriod = 84;
  const modOffset = ((scrollOffset % dashPeriod) + dashPeriod) % dashPeriod;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={borderRadius}
        fill={COLORS.road}
        stroke={COLORS.borderStrong}
        strokeWidth={2}
      />
      {/* Subtle asphalt band variation */}
      {Array.from({ length: lanes }).map((_, idx) => (
        <rect
          key={`band-${idx}`}
          x={x + 2}
          y={y + idx * laneH + 1}
          width={width - 4}
          height={laneH - 2}
          rx={idx === 0 || idx === lanes - 1 ? borderRadius - 4 : 0}
          fill={idx % 2 === 0 ? "rgba(15, 23, 42, 0.35)" : "rgba(30, 41, 59, 0.22)"}
        />
      ))}

      {/* Top and bottom solid shoulders */}
      <line
        x1={x + 14}
        y1={y + 10}
        x2={x + width - 14}
        y2={y + 10}
        stroke="rgba(226, 232, 240, 0.35)"
        strokeWidth={3}
      />
      <line
        x1={x + 14}
        y1={y + height - 10}
        x2={x + width - 14}
        y2={y + height - 10}
        stroke="rgba(226, 232, 240, 0.35)"
        strokeWidth={3}
      />

      {/* Dashed lane dividers */}
      {Array.from({ length: lanes - 1 }).map((_, idx) => {
        const ly = y + (idx + 1) * laneH;
        return (
          <line
            key={`div-${idx}`}
            x1={x + 12}
            y1={ly}
            x2={x + width - 12}
            y2={ly}
            stroke="rgba(148, 163, 184, 0.42)"
            strokeWidth={3}
            strokeDasharray="36 48"
            strokeDashoffset={modOffset}
          />
        );
      })}

      {/* Optional distance scale ticks along bottom edge */}
      {showScale && (
        <g opacity={0.55}>
          {[0, 20, 40, 60, 80, 100, 120].map((m, idx) => {
            const tx = x + 120 + idx * ((width - 240) / 6);
            return (
              <g key={`tick-${m}`}>
                <line
                  x1={tx}
                  y1={y + height + 6}
                  x2={tx}
                  y2={y + height + 16}
                  stroke={COLORS.muted}
                  strokeWidth={2}
                />
                <text
                  x={tx}
                  y={y + height + 34}
                  textAnchor="middle"
                  fill={COLORS.muted}
                  fontFamily={FONT_MONO}
                  fontSize={14}
                  fontWeight={600}
                >
                  {m}m
                </text>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

export const TopDownVehicle: React.FC<{
  x: number;
  y: number;
  id: string;
  roleColor: string;
  yawDeg?: number;
  lidarActive?: boolean;
  lidarAngleDeg?: number;
  lidarRange?: number;
  statusBadge?: string;
  statusColor?: string;
  badgePosition?: "above" | "below";
  haloColor?: string;
  opacity?: number;
  scale?: number;
}> = ({
  x,
  y,
  id,
  roleColor,
  yawDeg = 0,
  lidarActive = false,
  lidarAngleDeg = 0,
  lidarRange = 280,
  statusBadge,
  statusColor,
  badgePosition = "above",
  haloColor,
  opacity = 1,
  scale = 1,
}) => {
  const badgeColor = statusColor ?? roleColor;
  const badgeOffsetY = badgePosition === "above" ? -56 : 56;
  const pillWidth = statusBadge ? Math.max(96, statusBadge.length * 10.6 + 24) : 0;

  return (
    <g transform={`translate(${x}, ${y})`} opacity={opacity}>
      {/* Optional rotating LiDAR FoV wedge */}
      {lidarActive && (
        <g transform={`rotate(${lidarAngleDeg})`}>
          <path
            d={`M 0 0 L ${lidarRange} -${Math.round(lidarRange * 0.42)} A ${lidarRange} ${lidarRange} 0 0 1 ${lidarRange} ${Math.round(lidarRange * 0.42)} Z`}
            fill={hexToRgba(COLORS.teal, 0.14)}
            stroke={hexToRgba(COLORS.teal, 0.52)}
            strokeWidth={2}
          />
          <path
            d={`M 0 0 L ${lidarRange * 0.72} -${Math.round(lidarRange * 0.25)} A ${lidarRange * 0.72} ${lidarRange * 0.72} 0 0 1 ${lidarRange * 0.72} ${Math.round(lidarRange * 0.25)} Z`}
            fill={hexToRgba(COLORS.teal, 0.12)}
            stroke="none"
          />
        </g>
      )}

      {/* Halo ring */}
      {haloColor && (
        <ellipse
          cx={0}
          cy={0}
          rx={84 * scale}
          ry={48 * scale}
          fill={hexToRgba(haloColor, 0.14)}
          stroke={hexToRgba(haloColor, 0.65)}
          strokeWidth={2}
        />
      )}

      {/* Rotatable chassis body */}
      <g transform={`rotate(${yawDeg}) scale(${scale})`}>
        {/* Soft under-shadow */}
        <rect
          x={-68}
          y={-30}
          width={140}
          height={68}
          rx={18}
          fill="rgba(0,0,0,0.45)"
        />
        {/* Wheels */}
        <rect x={-48} y={-35} width={24} height={8} rx={3} fill="#020617" />
        <rect x={24} y={-35} width={24} height={8} rx={3} fill="#020617" />
        <rect x={-48} y={27} width={24} height={8} rx={3} fill="#020617" />
        <rect x={24} y={27} width={24} height={8} rx={3} fill="#020617" />

        {/* Main body */}
        <rect
          x={-66}
          y={-30}
          width={132}
          height={60}
          rx={16}
          fill="#1E293B"
          stroke={roleColor}
          strokeWidth={3}
        />
        {/* Hood chamfer */}
        <path
          d="M 24 -26 L 54 -22 Q 64 -18 64 0 Q 64 18 54 22 L 24 26 Z"
          fill={hexToRgba(roleColor, 0.18)}
        />
        {/* Windshield */}
        <path
          d="M 10 -22 L 28 -18 L 28 18 L 10 22 Z"
          fill="#0F172A"
          stroke={hexToRgba(roleColor, 0.55)}
          strokeWidth={1.5}
        />
        {/* Rear glass */}
        <path
          d="M -38 -19 L -52 -16 L -52 16 L -38 19 Z"
          fill="#0F172A"
          stroke="rgba(148,163,184,0.35)"
          strokeWidth={1.2}
        />
        {/* Roof panel */}
        <rect
          x={-36}
          y={-19}
          width={44}
          height={38}
          rx={6}
          fill="#263449"
        />
        {/* Headlights */}
        <rect x={60} y={-21} width={6} height={11} rx={2} fill="#FEF3C7" />
        <rect x={60} y={10} width={6} height={11} rx={2} fill="#FEF3C7" />
        {/* Taillights */}
        <rect x={-66} y={-21} width={5} height={10} rx={2} fill={COLORS.coral} />
        <rect x={-66} y={11} width={5} height={10} rx={2} fill={COLORS.coral} />

        {/* Roof LiDAR dome */}
        <circle
          cx={-14}
          cy={0}
          r={8}
          fill={COLORS.bgDeep}
          stroke={roleColor}
          strokeWidth={2}
        />
        <circle cx={-14} cy={0} r={3} fill={roleColor} />

        {/* Vehicle ID badge */}
        <text
          x={-14}
          y={5}
          textAnchor="middle"
          fill="none"
          fontFamily={FONT_MONO}
          fontSize={1}
        >
          .
        </text>
      </g>

      {/* Upright ID tag on hood-center for crisp readability regardless of yaw */}
      <rect
        x={-22}
        y={-12}
        width={44}
        height={24}
        rx={6}
        fill={COLORS.bgDeep}
        stroke={roleColor}
        strokeWidth={1.8}
      />
      <text
        x={0}
        y={5}
        textAnchor="middle"
        fill={COLORS.text}
        fontFamily={FONT_MONO}
        fontSize={15}
        fontWeight={800}
      >
        {id}
      </text>

      {/* Floating status pill */}
      {statusBadge && (
        <g transform={`translate(0, ${badgeOffsetY})`}>
          <rect
            x={-pillWidth / 2}
            y={-16}
            width={pillWidth}
            height={32}
            rx={16}
            fill="rgba(8, 13, 22, 0.94)"
            stroke={badgeColor}
            strokeWidth={1.8}
          />
          <text
            x={0}
            y={6}
            textAnchor="middle"
            fill={badgeColor}
            fontFamily={FONT_MONO}
            fontSize={15}
            fontWeight={700}
            letterSpacing="0.04em"
          >
            {statusBadge}
          </text>
        </g>
      )}
    </g>
  );
};

export const TruckOccluder: React.FC<{
  x: number;
  y: number;
  showShadow?: boolean;
  opacity?: number;
  label?: string;
}> = ({
  x,
  y,
  showShadow = true,
  opacity = 1,
  label = "SEMI-TRUCK",
}) => {
  return (
    <g transform={`translate(${x}, ${y})`} opacity={opacity}>
      {/* Blind-spot RF & optical occlusion polygon behind the truck */}
      {showShadow && (
        <g>
          <polygon
            points="-130,-42 -660,-84 -660,84 -130,42"
            fill={hexToRgba(COLORS.coral, 0.13)}
            stroke={hexToRgba(COLORS.coral, 0.45)}
            strokeWidth={2}
            strokeDasharray="10 8"
          />
          <text
            x={-330}
            y={50}
            textAnchor="middle"
            fill={hexToRgba(COLORS.coral, 0.88)}
            fontFamily={FONT_MONO}
            fontSize={14}
            fontWeight={700}
            letterSpacing="0.08em"
          >
            OCCLUDED / RF SHADOW ZONE
          </text>
        </g>
      )}

      {/* Trailer shadow */}
      <rect
        x={-130}
        y={-36}
        width={266}
        height={84}
        rx={10}
        fill="rgba(0,0,0,0.5)"
      />

      {/* Trailer body */}
      <rect
        x={-130}
        y={-41}
        width={194}
        height={82}
        rx={8}
        fill="#334155"
        stroke="#64748B"
        strokeWidth={2.5}
      />
      {/* Trailer roof ribs */}
      {[-105, -75, -45, -15, 15, 45].map((rx) => (
        <line
          key={`rib-${rx}`}
          x1={rx}
          y1={-37}
          x2={rx}
          y2={37}
          stroke="rgba(148, 163, 184, 0.25)"
          strokeWidth={2}
        />
      ))}
      {/* Hitch connector */}
      <rect x={64} y={-14} width={14} height={28} fill="#0F172A" />
      {/* Cab */}
      <rect
        x={76}
        y={-36}
        width={54}
        height={72}
        rx={12}
        fill="#475569"
        stroke="#94A3B8"
        strokeWidth={2.5}
      />
      {/* Cab windshield */}
      <path
        d="M 106 -26 L 122 -22 L 122 22 L 106 26 Z"
        fill="#0F172A"
      />
      {/* Headlights */}
      <rect x={126} y={-26} width={4} height={12} rx={2} fill="#FEF3C7" />
      <rect x={126} y={14} width={4} height={12} rx={2} fill="#FEF3C7" />

      <text
        x={-33}
        y={6}
        textAnchor="middle"
        fill="#E2E8F0"
        fontFamily={FONT_MONO}
        fontSize={16}
        fontWeight={800}
        letterSpacing="0.08em"
      >
        {label}
      </text>
    </g>
  );
};

export const HazardObstacle: React.FC<{
  x: number;
  y: number;
  pulse: number; // 0..1 deterministic wave
  label?: string;
  detected?: boolean;
}> = ({ x, y, pulse, label = "HAZARD", detected = true }) => {
  const pad = 12 + pulse * 8;
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Pulsing dashed bounding box */}
      {detected && (
        <rect
          x={-54 - pad}
          y={-36 - pad * 0.6}
          width={108 + pad * 2}
          height={72 + pad * 1.2}
          rx={12}
          fill={hexToRgba(COLORS.coral, 0.08 + pulse * 0.08)}
          stroke={COLORS.coral}
          strokeWidth={2.5}
          strokeDasharray="10 6"
        />
      )}

      {/* Stalled vehicle silhouette */}
      <rect
        x={-48}
        y={-26}
        width={96}
        height={52}
        rx={12}
        fill="#2B1620"
        stroke={COLORS.coral}
        strokeWidth={2.5}
      />
      {/* Hazard lights */}
      <circle
        cx={-42}
        cy={-18}
        r={4 + pulse * 2}
        fill={COLORS.amber}
        opacity={0.55 + pulse * 0.45}
      />
      <circle
        cx={-42}
        cy={18}
        r={4 + pulse * 2}
        fill={COLORS.amber}
        opacity={0.55 + pulse * 0.45}
      />
      <circle
        cx={42}
        cy={-18}
        r={4 + pulse * 2}
        fill={COLORS.amber}
        opacity={0.55 + pulse * 0.45}
      />
      <circle
        cx={42}
        cy={18}
        r={4 + pulse * 2}
        fill={COLORS.amber}
        opacity={0.55 + pulse * 0.45}
      />

      {/* Warning triangle */}
      <polygon
        points="0,-16 17,12 -17,12"
        fill={COLORS.amber}
        stroke={COLORS.bgDeep}
        strokeWidth={2}
      />
      <text
        x={0}
        y={9}
        textAnchor="middle"
        fill={COLORS.bgDeep}
        fontFamily={FONT_MONO}
        fontSize={16}
        fontWeight={900}
      >
        !
      </text>

      {/* Label pill above */}
      <rect
        x={-54}
        y={-68}
        width={108}
        height={26}
        rx={13}
        fill="rgba(8, 13, 22, 0.94)"
        stroke={COLORS.coral}
        strokeWidth={1.6}
      />
      <text
        x={0}
        y={-50}
        textAnchor="middle"
        fill={COLORS.coral}
        fontFamily={FONT_MONO}
        fontSize={14}
        fontWeight={800}
        letterSpacing="0.06em"
      >
        {label}
      </text>
    </g>
  );
};
