import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_MONO, FONT_SANS, hexToRgba } from "../theme";
import { HighwayRoad, TopDownVehicle, TruckOccluder } from "../components/Vehicles";
import { PacketPill } from "../components/SignalEffects";

export const Scene4HarqRecovery: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1 (0..52): V2 & V4 ACK slightly ahead, V3 fires PSFCH NACK back to V1
  const nackProgress = interpolate(frame, [10, 56], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ack24Progress = interpolate(frame, [2, 36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Phase 2 (54..112): V1 sends HARQ Re-Tx (RV1) routed cleanly around shadow to V3
  const retxProgress = interpolate(frame, [54, 112], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Phase 3 (120..168): V3 soft-combines -> CRC PASS -> final ACK
  const finalAckProgress = interpolate(frame, [122, 166], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const v3Recovered = frame >= 118;
  const relValue = interpolate(frame, [112, 152], [91.2, 99.99], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const v1Pos = { x: 1360, y: 238 };
  const v2Pos = { x: 700, y: 238 };
  const v3Pos = { x: 460, y: 342 };
  const v4Pos = { x: 790, y: 446 };

  const cardIn = spring({
    frame: frame - 8,
    fps,
    config: { mass: 0.7, stiffness: 150, damping: 16 },
  });

  return (
    <AbsoluteFill>
      {/* Header */}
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
        <h2
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 34,
            fontWeight: 800,
            color: COLORS.text,
          }}
        >
          PSFCH HARQ Feedback &amp; Closed-Loop Recovery
        </h2>

        <div
          style={{
            padding: "8px 20px",
            borderRadius: 999,
            background: v3Recovered
              ? "rgba(6, 36, 28, 0.92)"
              : "rgba(45, 28, 8, 0.9)",
            border: `1.5px solid ${v3Recovered ? COLORS.green : COLORS.amber}`,
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 800,
            color: v3Recovered ? COLORS.green : COLORS.amber,
          }}
        >
          {v3Recovered
            ? "RECOVERY COMPLETE • 3/3 SYNCED"
            : frame >= 52
            ? "HARQ RE-TX IN FLIGHT (RV1)"
            : "NACK RECEIVED FROM V3"}
        </div>
      </div>

      {/* Upper Highway Stage */}
      <svg width={1920} height={540} style={{ position: "absolute", top: 0, left: 0 }}>
        <HighwayRoad
          x={64}
          y={162}
          width={1792}
          height={348}
          lanes={3}
          scrollOffset={frame * 5}
        />

        {/* Faded semi-truck so RF packets stay sharp and legible */}
        <TruckOccluder x={1060} y={342} showShadow={false} opacity={0.34} />

        {/* Vehicles (drawn beneath in-flight packets so pills never clip under chassis) */}
        <TopDownVehicle
          x={v1Pos.x}
          y={v1Pos.y}
          id="V1"
          roleColor={COLORS.cyan}
          statusBadge={
            v3Recovered
              ? "3/3 ACK ✓"
              : frame >= 52
              ? "HARQ RE-TX"
              : "RX NACK"
          }
          statusColor={
            v3Recovered ? COLORS.green : frame >= 52 ? COLORS.amber : COLORS.coral
          }
          badgePosition="above"
          haloColor={v3Recovered ? COLORS.green : frame >= 52 ? COLORS.amber : COLORS.cyan}
        />
        <TopDownVehicle
          x={v2Pos.x}
          y={v2Pos.y}
          id="V2"
          roleColor={COLORS.indigo}
          statusBadge="ACK ✓"
          statusColor={COLORS.green}
          badgePosition="above"
        />
        <TopDownVehicle
          x={v3Pos.x}
          y={v3Pos.y}
          id="V3"
          roleColor={v3Recovered ? COLORS.green : COLORS.coral}
          statusBadge={v3Recovered ? "IR 100% • OK" : "CRC FAIL → NACK"}
          statusColor={v3Recovered ? COLORS.green : COLORS.coral}
          badgePosition="below"
          haloColor={v3Recovered ? COLORS.green : COLORS.coral}
        />
        <TopDownVehicle
          x={v4Pos.x}
          y={v4Pos.y}
          id="V4"
          roleColor={COLORS.teal}
          statusBadge="ACK ✓"
          statusColor={COLORS.green}
          badgePosition="below"
        />

        {/* Phase 1: NACK from V3, ACK from V2 & V4 */}
        {frame < 56 && (
          <>
            <PacketPill
              x1={v2Pos.x + 60}
              y1={v2Pos.y}
              x2={v1Pos.x - 62}
              y2={v1Pos.y}
              progress={ack24Progress}
              label="ACK"
              color={COLORS.green}
              arcHeight={-46}
            />
            <PacketPill
              x1={v4Pos.x + 60}
              y1={v4Pos.y - 8}
              x2={v1Pos.x - 56}
              y2={v1Pos.y + 18}
              progress={ack24Progress}
              label="ACK"
              color={COLORS.green}
              arcHeight={62}
            />
          </>
        )}
        <PacketPill
          x1={v3Pos.x + 64}
          y1={v3Pos.y - 8}
          x2={v1Pos.x - 60}
          y2={v1Pos.y + 10}
          progress={nackProgress}
          label="PSFCH NACK"
          color={COLORS.coral}
          arcHeight={-80}
          opacity={frame <= 58 ? 1 : 0.22}
        />

        {/* Phase 2: Re-Tx (RV1) from V1 to V3 arching cleanly over truck */}
        {frame >= 50 && (
          <PacketPill
            x1={v1Pos.x - 64}
            y1={v1Pos.y - 10}
            x2={v3Pos.x + 62}
            y2={v3Pos.y - 12}
            progress={retxProgress}
            label="Re-Tx (RV1)"
            color={COLORS.amber}
            arcHeight={-105}
            opacity={frame <= 122 ? 1 : 0.28}
          />
        )}

        {/* Phase 3: Final ACK from V3 after soft combining */}
        {frame >= 118 && (
          <PacketPill
            x1={v3Pos.x + 64}
            y1={v3Pos.y + 8}
            x2={v1Pos.x - 56}
            y2={v1Pos.y + 22}
            progress={finalAckProgress}
            label="FINAL ACK ✓"
            color={COLORS.green}
            arcHeight={122}
          />
        )}
      </svg>

      {/* Lower Stage: Side-by-Side Groupcast HARQ Option 1 vs Option 2 */}
      <div
        style={{
          position: "absolute",
          top: 552,
          left: 64,
          right: 64,
          height: 364,
          display: "flex",
          gap: 32,
          transform: `translateY(${(1 - cardIn) * 28}px)`,
          opacity: cardIn,
        }}
      >
        {/* Option 1 Card */}
        <div
          style={{
            flex: 1,
            borderRadius: 20,
            background: COLORS.surface,
            border: `1.5px solid ${hexToRgba(COLORS.amber, 0.45)}`,
            padding: "26px 32px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 16,
                  fontWeight: 800,
                  color: COLORS.amber,
                  letterSpacing: "0.08em",
                }}
              >
                GROUPCAST HARQ • OPTION 1
              </span>
              <span
                style={{
                  padding: "4px 12px",
                  borderRadius: 999,
                  background: hexToRgba(COLORS.amber, 0.16),
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: 700,
                  color: COLORS.amber,
                }}
              >
                LOW OVERHEAD
              </span>
            </div>
            <h3
              style={{
                margin: "10px 0 8px 0",
                fontFamily: FONT_SANS,
                fontSize: 28,
                fontWeight: 800,
                color: COLORS.text,
              }}
            >
              NACK-Only (Distance-Based R_min)
            </h3>
            <p
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 20,
                lineHeight: 1.45,
                color: COLORS.textSoft,
              }}
            >
              All members inside <span style={{ fontFamily: FONT_MONO, color: COLORS.cyan }}>R_min</span> share one PSFCH resource. Successful receivers stay silent; only failing receivers (<span style={{ fontFamily: FONT_MONO, color: COLORS.coral }}>V3</span>) transmit <span style={{ fontFamily: FONT_MONO, color: COLORS.coral }}>NACK</span>.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              gap: 12,
              padding: "16px 20px",
              borderRadius: 14,
              background: "rgba(8, 13, 22, 0.72)",
              border: `1px solid ${COLORS.border}`,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: COLORS.muted }}>
              SHARED PSFCH SLOT:
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <span style={{ padding: "6px 14px", borderRadius: 8, background: "rgba(51,65,85,0.45)", fontFamily: FONT_MONO, fontSize: 15, color: COLORS.muted }}>
                V2: silent
              </span>
              <span style={{ padding: "6px 14px", borderRadius: 8, background: hexToRgba(COLORS.coral, 0.25), border: `1px solid ${COLORS.coral}`, fontFamily: FONT_MONO, fontSize: 15, fontWeight: 800, color: COLORS.coral }}>
                V3: NACK
              </span>
              <span style={{ padding: "6px 14px", borderRadius: 8, background: "rgba(51,65,85,0.45)", fontFamily: FONT_MONO, fontSize: 15, color: COLORS.muted }}>
                V4: silent
              </span>
            </div>
          </div>
        </div>

        {/* Option 2 Card */}
        <div
          style={{
            flex: 1,
            borderRadius: 20,
            background: COLORS.surface,
            border: `1.5px solid ${hexToRgba(COLORS.green, 0.48)}`,
            padding: "26px 32px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 16,
                  fontWeight: 800,
                  color: COLORS.green,
                  letterSpacing: "0.08em",
                }}
              >
                GROUPCAST HARQ • OPTION 2
              </span>
              <span
                style={{
                  padding: "4px 12px",
                  borderRadius: 999,
                  background: hexToRgba(COLORS.green, 0.16),
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: 700,
                  color: COLORS.green,
                }}
              >
                KNOWN MEMBERS
              </span>
            </div>
            <h3
              style={{
                margin: "10px 0 8px 0",
                fontFamily: FONT_SANS,
                fontSize: 28,
                fontWeight: 800,
                color: COLORS.text,
              }}
            >
              Per-Member ACK / NACK Feedback
            </h3>
            <p
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 20,
                lineHeight: 1.45,
                color: COLORS.textSoft,
              }}
            >
              Each platoon member gets a dedicated PSFCH resource so <span style={{ fontFamily: FONT_MONO, color: COLORS.cyan }}>V1</span> tracks exact packet delivery and distinguishes lost ACKs from DTX.
            </p>
          </div>

          {/* Dedicated feedback strip + live reliability meter */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", gap: 12 }}>
              {[
                { id: "V2", state: "ACK ✓", color: COLORS.green },
                {
                  id: "V3",
                  state: v3Recovered ? "NACK → RV1 → ACK ✓" : frame >= 52 ? "NACK → RE-TX" : "NACK ✕",
                  color: v3Recovered ? COLORS.green : COLORS.coral,
                },
                { id: "V4", state: "ACK ✓", color: COLORS.green },
              ].map((m) => (
                <div
                  key={m.id}
                  style={{
                    flex: m.id === "V3" ? 1.7 : 1,
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: hexToRgba(m.color, 0.14),
                    border: `1.5px solid ${hexToRgba(m.color, 0.6)}`,
                    textAlign: "center",
                    fontFamily: FONT_MONO,
                    fontSize: 15,
                    fontWeight: 800,
                    color: m.color,
                  }}
                >
                  {m.id}: {m.state}
                </div>
              ))}
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  fontWeight: 700,
                  marginBottom: 6,
                }}
              >
                <span style={{ color: COLORS.muted }}>END-TO-END PACKET RELIABILITY</span>
                <span style={{ color: v3Recovered ? COLORS.green : COLORS.amber }}>
                  {relValue.toFixed(2)}%
                </span>
              </div>
              <div
                style={{
                  height: 12,
                  borderRadius: 6,
                  background: "rgba(30, 41, 59, 0.9)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${relValue}%`,
                    borderRadius: 6,
                    background: v3Recovered
                      ? `linear-gradient(90deg, ${COLORS.teal}, ${COLORS.green})`
                      : `linear-gradient(90deg, ${COLORS.amber}, ${COLORS.coral})`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
