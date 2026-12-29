import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONT_MONO, FONT_SANS, hexToRgba } from "../theme";
import {
  HazardObstacle,
  HighwayRoad,
  TopDownVehicle,
  TruckOccluder,
} from "../components/Vehicles";
import { ExpandingWave, PacketPill } from "../components/SignalEffects";

export const Scene3Groupcast: React.FC = () => {
  const frame = useCurrentFrame();

  const hazardPulse = 0.5 + 0.5 * Math.sin(frame * 0.22);
  const lidarAngle = Math.sin(frame * 0.08) * 14;

  // V1 detects hazard around f 25
  const hazardDetected = frame >= 24;

  // Groupcast CPM broadcast starts at f 48 and completes cleanly by f 104
  const cpmProgress = interpolate(frame, [48, 104], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // V3 packet stalls at truck RF shadow (~54% along path)
  const v3FailProgress = interpolate(frame, [48, 86], [0, 0.54], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const wave1 = frame >= 48 ? ((frame - 48) % 52) / 52 : 0;
  const wave2 = frame >= 64 ? ((frame - 64) % 52) / 52 : 0;

  const rxDone = frame >= 104;
  const v3Failed = frame >= 86;

  const v1Pos = { x: 1200, y: 318 };
  const v2Pos = { x: 650, y: 318 };
  const v3Pos = { x: 540, y: 492 };
  const v4Pos = { x: 740, y: 666 };
  const truckPos = { x: 1120, y: 492 };
  const hazardPos = { x: 1580, y: 492 };

  return (
    <AbsoluteFill>
      {/* Header & Live Telemetry */}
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
            Groupcast Sensor Sharing (CPM) &amp; Blind-Spot Occlusion
          </h2>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          <div
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              background: COLORS.surface,
              border: `1.5px solid ${hexToRgba(COLORS.teal, 0.55)}`,
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 700,
              color: COLORS.teal,
            }}
          >
            GROUP ID: PLATOON-A &nbsp;•&nbsp; R_min = 120m
          </div>
          <div
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              background: v3Failed
                ? "rgba(45, 16, 26, 0.9)"
                : COLORS.surface,
              border: `1.5px solid ${v3Failed ? COLORS.coral : COLORS.borderStrong}`,
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 800,
              color: v3Failed ? COLORS.coral : COLORS.textSoft,
            }}
          >
            {rxDone
              ? "PLATOON RX: 2/3 — V3 MISSED"
              : frame >= 48
              ? "BROADCASTING CPM..."
              : "LIDAR SCANNING..."}
          </div>
        </div>
      </div>

      {/* Full-stage 3-lane highway SVG */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <HighwayRoad
          x={64}
          y={204}
          width={1792}
          height={572}
          lanes={3}
          scrollOffset={frame * 5.5}
          showScale
        />

        {/* Groupcast communication range ring R_min centered on V1 */}
        <circle
          cx={v1Pos.x}
          cy={v1Pos.y + 110}
          r={480}
          fill={hexToRgba(COLORS.teal, 0.03)}
          stroke={hexToRgba(COLORS.teal, 0.28)}
          strokeWidth={2}
          strokeDasharray="12 10"
          opacity={frame >= 40 ? 1 : 0.35}
        />
        <text
          x={v1Pos.x - 456}
          y={246}
          fill={COLORS.teal}
          fontFamily={FONT_MONO}
          fontSize={14}
          fontWeight={700}
          opacity={frame >= 40 ? 0.9 : 0.4}
        >
          GROUPCAST ZONE (R_min = 120m)
        </text>

        {/* Expanding RF broadcast waves from V1 */}
        <ExpandingWave
          cx={v1Pos.x}
          cy={v1Pos.y}
          progress={wave1}
          maxRadius={660}
          color={COLORS.teal}
          strokeWidth={3}
        />
        <ExpandingWave
          cx={v1Pos.x}
          cy={v1Pos.y}
          progress={wave2}
          maxRadius={660}
          color={COLORS.cyan}
          strokeWidth={2}
        />

        {/* See-Through Sightlines from V2 & V4 to Hazard after CPM decode */}
        {rxDone && (
          <g>
            <line
              x1={v2Pos.x + 56}
              y1={v2Pos.y}
              x2={hazardPos.x - 52}
              y2={hazardPos.y - 16}
              stroke={COLORS.green}
              strokeWidth={2.5}
              strokeDasharray="10 8"
              opacity={0.78}
            />
            <line
              x1={v4Pos.x + 56}
              y1={v4Pos.y}
              x2={hazardPos.x - 52}
              y2={hazardPos.y + 16}
              stroke={COLORS.green}
              strokeWidth={2.5}
              strokeDasharray="10 8"
              opacity={0.78}
            />
            <rect
              x={1360}
              y={612}
              width={260}
              height={32}
              rx={16}
              fill="rgba(6, 36, 28, 0.92)"
              stroke={COLORS.green}
              strokeWidth={1.6}
            />
            <text
              x={1490}
              y={633}
              textAnchor="middle"
              fill={COLORS.green}
              fontFamily={FONT_MONO}
              fontSize={14}
              fontWeight={800}
            >
              SEE-THROUGH SHARE ✓
            </text>
          </g>
        )}

        {/* Truck Occluder & Blind-Spot Shadow */}
        <TruckOccluder x={truckPos.x} y={truckPos.y} showShadow />

        {/* Stalled Hazard ahead of truck */}
        <HazardObstacle
          x={hazardPos.x}
          y={hazardPos.y}
          pulse={hazardPulse}
          detected={hazardDetected}
          label={hazardDetected ? "HAZARD 38m" : "STALLED"}
        />

        {/* CPM Groupcast Packets (rendered in front of vehicles for zero clipping) */}
        {frame >= 48 && !v3Failed && (
          <PacketPill
            x1={v1Pos.x - 50}
            y1={v1Pos.y + 18}
            x2={v3Pos.x + 62}
            y2={v3Pos.y - 4}
            progress={v3FailProgress}
            label="CPM"
            color={COLORS.teal}
            arcHeight={32}
          />
        )}
        {frame >= 48 && v3Failed && (
          <line
            x1={v1Pos.x - 50}
            y1={v1Pos.y + 18}
            x2={896}
            y2={428}
            stroke={hexToRgba(COLORS.coral, 0.55)}
            strokeWidth={2.5}
            strokeDasharray="8 8"
          />
        )}

        {/* V3 CRC Fail starburst marker + non-overlapping DROPPED tag */}
        {v3Failed && (
          <g transform="translate(896, 428)">
            <circle cx={0} cy={0} r={22} fill="rgba(251, 113, 133, 0.24)" stroke={COLORS.coral} strokeWidth={2.5} />
            <text
              x={0}
              y={7}
              textAnchor="middle"
              fill={COLORS.coral}
              fontFamily={FONT_MONO}
              fontSize={22}
              fontWeight={900}
            >
              ✕
            </text>
            <rect
              x={-54}
              y={-56}
              width={108}
              height={26}
              rx={13}
              fill="rgba(45, 16, 26, 0.96)"
              stroke={COLORS.coral}
              strokeWidth={1.8}
            />
            <text
              x={0}
              y={-38}
              textAnchor="middle"
              fill={COLORS.coral}
              fontFamily={FONT_MONO}
              fontSize={13}
              fontWeight={800}
              letterSpacing="0.06em"
            >
              DROPPED
            </text>
          </g>
        )}

        {/* Vehicles */}
        <TopDownVehicle
          x={v1Pos.x}
          y={v1Pos.y}
          id="V1"
          roleColor={COLORS.cyan}
          lidarActive
          lidarAngleDeg={22 + lidarAngle * 0.25}
          lidarRange={430}
          statusBadge={hazardDetected ? "HAZARD DETECTED" : "SCANNING"}
          statusColor={COLORS.teal}
          badgePosition="above"
          haloColor={COLORS.teal}
        />
        <TopDownVehicle
          x={v2Pos.x}
          y={v2Pos.y}
          id="V2"
          roleColor={COLORS.indigo}
          statusBadge={rxDone ? "CPM RX ✓" : "LISTENING"}
          statusColor={rxDone ? COLORS.green : COLORS.indigo}
          badgePosition="above"
          haloColor={rxDone ? COLORS.green : undefined}
        />
        <TopDownVehicle
          x={v3Pos.x}
          y={v3Pos.y}
          id="V3"
          roleColor={v3Failed ? COLORS.coral : COLORS.amber}
          statusBadge={v3Failed ? "CRC FAIL ✕" : "OCCLUDED"}
          statusColor={COLORS.coral}
          badgePosition="below"
          haloColor={v3Failed ? COLORS.coral : undefined}
        />
        <TopDownVehicle
          x={v4Pos.x}
          y={v4Pos.y}
          id="V4"
          roleColor={COLORS.teal}
          statusBadge={rxDone ? "CPM RX ✓" : "LISTENING"}
          statusColor={rxDone ? COLORS.green : COLORS.teal}
          badgePosition="below"
          haloColor={rxDone ? COLORS.green : undefined}
        />

        {/* In-flight CPM packets to V2 & V4 drawn on top for zero clipping */}
        {frame >= 48 && (
          <>
            <PacketPill
              x1={v1Pos.x - 54}
              y1={v1Pos.y - 6}
              x2={v2Pos.x + 56}
              y2={v2Pos.y - 6}
              progress={cpmProgress}
              label="CPM"
              color={COLORS.teal}
              arcHeight={-70}
            />
            <PacketPill
              x1={v1Pos.x - 40}
              y1={v1Pos.y + 20}
              x2={v4Pos.x + 52}
              y2={v4Pos.y - 12}
              progress={cpmProgress}
              label="CPM"
              color={COLORS.teal}
              arcHeight={90}
            />
          </>
        )}

        {/* In-highway crisp alert banner for V3 occlusion */}
        {v3Failed && (
          <g transform="translate(540, 610)">
            <rect
              x={-168}
              y={-18}
              width={336}
              height={34}
              rx={17}
              fill="rgba(45, 16, 26, 0.94)"
              stroke={COLORS.coral}
              strokeWidth={1.8}
            />
            <text
              x={0}
              y={4}
              textAnchor="middle"
              fill={COLORS.coral}
              fontFamily={FONT_MONO}
              fontSize={14}
              fontWeight={800}
              letterSpacing="0.05em"
            >
              SHADOWING • NEEDS HARQ RE-TX
            </text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
