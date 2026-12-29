import React from "react";
import { COLORS, FONT_MONO, FONT_SANS, hexToRgba } from "../theme";

export const PacketPill: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number; // 0..1
  label: string;
  color: string;
  arcHeight?: number;
  opacity?: number;
  showTrace?: boolean;
  dashed?: boolean;
}> = ({
  x1,
  y1,
  x2,
  y2,
  progress,
  label,
  color,
  arcHeight = -60,
  opacity = 1,
  showTrace = true,
  dashed = false,
}) => {
  const t = Math.max(0, Math.min(1, progress));
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + arcHeight;

  const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
  const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;

  const pillW = Math.max(82, label.length * 10.6 + 26);

  return (
    <g opacity={opacity}>
      {showTrace && (
        <path
          d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
          fill="none"
          stroke={hexToRgba(color, 0.45)}
          strokeWidth={2.5}
          strokeDasharray={dashed ? "8 8" : "6 6"}
        />
      )}
      {t > 0 && t < 1 && (
        <g transform={`translate(${px}, ${py})`}>
          <rect
            x={-pillW / 2 - 4}
            y={-20}
            width={pillW + 8}
            height={40}
            rx={20}
            fill={hexToRgba(color, 0.25)}
          />
          <rect
            x={-pillW / 2}
            y={-16}
            width={pillW}
            height={32}
            rx={16}
            fill="#0A1220"
            stroke={color}
            strokeWidth={2.2}
          />
          <text
            x={0}
            y={6}
            textAnchor="middle"
            fill={COLORS.text}
            fontFamily={FONT_MONO}
            fontSize={15}
            fontWeight={800}
            letterSpacing="0.04em"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

export const ExpandingWave: React.FC<{
  cx: number;
  cy: number;
  progress: number; // 0..1
  maxRadius: number;
  color: string;
  strokeWidth?: number;
}> = ({ cx, cy, progress, maxRadius, color, strokeWidth = 2.5 }) => {
  if (progress <= 0 || progress >= 1) return null;
  const r = progress * maxRadius;
  const op = (1 - progress) * 0.72;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      opacity={op}
    />
  );
};

export const SidelinkSlotGrid: React.FC<{
  playheadProgress: number; // 0..1 across Sym 0..13
  ackMode?: "ack" | "nack";
  highlightStage?: "idle" | "pscch" | "pssch" | "gap" | "psfch";
}> = ({ playheadProgress, ackMode = "ack", highlightStage = "idle" }) => {
  const symbols = 14;
  const subchannels = 3;
  const gridLeft = 186;
  const gridTop = 104;
  const gridW = 1468;
  const gridH = 192;
  const symW = gridW / symbols;
  const rowH = gridH / subchannels;

  const p = Math.max(0, Math.min(1, playheadProgress));
  const playX = gridLeft + p * gridW;

  const psfchColor = ackMode === "ack" ? COLORS.green : COLORS.coral;
  const psfchLabel = ackMode === "ack" ? "ACK" : "NACK";

  const isHighlighted = (stage: "pscch" | "pssch" | "gap" | "psfch") =>
    highlightStage === stage;

  return (
    <div
      style={{
        width: 1792,
        height: 360,
        borderRadius: 20,
        background: COLORS.surface,
        border: `1px solid ${COLORS.borderStrong}`,
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.45)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Header row */}
      <div
        style={{
          position: "absolute",
          top: 18,
          left: 28,
          right: 28,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 19,
              fontWeight: 800,
              color: COLORS.text,
              letterSpacing: "0.06em",
            }}
          >
            NR SIDELINK SLOT (14 OFDM SYMBOLS × 3 SUBCHANNELS)
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 15,
              color: COLORS.muted,
              padding: "3px 12px",
              borderRadius: 999,
              border: `1px solid ${COLORS.border}`,
            }}
          >
            SCS 30 kHz • 0.5 ms Slot
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {[
            { label: "PSCCH (SCI 1-A)", color: COLORS.cyan },
            { label: "PSSCH (SCI 2-A + TB)", color: COLORS.indigo },
            { label: `PSFCH (HARQ ${psfchLabel})`, color: psfchColor },
            { label: "AGC / GAP", color: COLORS.muted },
          ].map((item) => (
            <div
              key={item.label}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: item.color,
                }}
              />
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 16,
                  fontWeight: 600,
                  color: COLORS.textSoft,
                }}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SVG Grid */}
      <svg width={1792} height={360} style={{ position: "absolute", inset: 0 }}>
        {/* Row labels */}
        {[0, 1, 2].map((r) => (
          <text
            key={`sub-${r}`}
            x={gridLeft - 20}
            y={gridTop + r * rowH + rowH / 2 + 6}
            textAnchor="end"
            fill={COLORS.textSoft}
            fontFamily={FONT_MONO}
            fontSize={16}
            fontWeight={700}
          >
            Subch {r}
          </text>
        ))}

        {/* Symbol index headers */}
        {Array.from({ length: symbols }).map((_, s) => (
          <text
            key={`symh-${s}`}
            x={gridLeft + s * symW + symW / 2}
            y={gridTop - 16}
            textAnchor="middle"
            fill={COLORS.muted}
            fontFamily={FONT_MONO}
            fontSize={14}
            fontWeight={600}
          >
            S{s}
          </text>
        ))}

        {/* Cells */}
        {Array.from({ length: symbols }).map((_, s) =>
          Array.from({ length: subchannels }).map((__, r) => {
            const cx = gridLeft + s * symW + 3;
            const cy = gridTop + r * rowH + 3;
            const cw = symW - 6;
            const ch = rowH - 6;

            let fill = "rgba(30, 41, 59, 0.55)";
            let stroke = "rgba(148, 163, 184, 0.2)";
            let text = "";
            let textColor: string = COLORS.muted;

            if (s === 0) {
              fill = "rgba(51, 65, 85, 0.65)";
              text = "AGC";
            } else if (s >= 1 && s <= 3 && r === 0) {
              const hi = isHighlighted("pscch");
              fill = hexToRgba(COLORS.cyan, hi ? 0.55 : 0.28);
              stroke = COLORS.cyan;
              textColor = COLORS.text;
              text = s === 2 ? "PSCCH" : "";
            } else if (s >= 1 && s <= 9) {
              const hi = isHighlighted("pssch");
              fill = hexToRgba(COLORS.indigo, hi ? 0.52 : 0.25);
              stroke = hexToRgba(COLORS.indigo, hi ? 1 : 0.65);
              textColor = COLORS.text;
            } else if (s === 10 || s === 13) {
              fill = "rgba(15, 23, 42, 0.72)";
              stroke = "rgba(100, 116, 139, 0.3)";
              text = "GAP";
            } else if (s === 11 || s === 12) {
              const hi = isHighlighted("psfch");
              fill = hexToRgba(psfchColor, hi ? 0.58 : 0.28);
              stroke = psfchColor;
              textColor = COLORS.text;
            }

            return (
              <g key={`c-${s}-${r}`}>
                <rect
                  x={cx}
                  y={cy}
                  width={cw}
                  height={ch}
                  rx={6}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={1.6}
                />
                {text && (
                  <text
                    x={cx + cw / 2}
                    y={cy + ch / 2 + 5}
                    textAnchor="middle"
                    fill={textColor}
                    fontFamily={FONT_MONO}
                    fontSize={14}
                    fontWeight={700}
                  >
                    {text}
                  </text>
                )}
              </g>
            );
          })
        )}

        {/* Merged clear region labels with dark pill backing for crisp legibility */}
        <g transform={`translate(${gridLeft + 5.5 * symW}, ${gridTop + 1.5 * rowH})`}>
          <rect
            x={-228}
            y={-22}
            width={456}
            height={44}
            rx={22}
            fill="rgba(8, 13, 22, 0.88)"
            stroke={hexToRgba(COLORS.indigo, 0.85)}
            strokeWidth={2}
          />
          <text
            x={0}
            y={7}
            textAnchor="middle"
            fill={COLORS.text}
            fontFamily={FONT_MONO}
            fontSize={21}
            fontWeight={800}
            letterSpacing="0.05em"
          >
            PSSCH  (SCI 2-A + Maneuver TB)
          </text>
        </g>
        <g transform={`translate(${gridLeft + 12 * symW}, ${gridTop + 1.5 * rowH})`}>
          <rect
            x={-68}
            y={-26}
            width={136}
            height={52}
            rx={14}
            fill="rgba(8, 13, 22, 0.9)"
            stroke={hexToRgba(psfchColor, 0.9)}
            strokeWidth={2}
          />
          <text
            x={0}
            y={-3}
            textAnchor="middle"
            fill={COLORS.text}
            fontFamily={FONT_MONO}
            fontSize={16}
            fontWeight={800}
            letterSpacing="0.05em"
          >
            PSFCH
          </text>
          <text
            x={0}
            y={18}
            textAnchor="middle"
            fill={psfchColor}
            fontFamily={FONT_MONO}
            fontSize={15}
            fontWeight={800}
          >
            {psfchLabel}
          </text>
        </g>

        {/* Bottom bracket annotations */}
        <line
          x1={gridLeft + symW + 4}
          y1={gridTop + gridH + 18}
          x2={gridLeft + 10 * symW - 4}
          y2={gridTop + gridH + 18}
          stroke={COLORS.indigo}
          strokeWidth={2}
        />
        <text
          x={gridLeft + 5.5 * symW}
          y={gridTop + gridH + 40}
          textAnchor="middle"
          fill={COLORS.cyan}
          fontFamily={FONT_MONO}
          fontSize={15}
          fontWeight={700}
        >
          Control + Shared Data Channel (Tx: V1)
        </text>

        <line
          x1={gridLeft + 11 * symW + 4}
          y1={gridTop + gridH + 18}
          x2={gridLeft + 13 * symW - 4}
          y2={gridTop + gridH + 18}
          stroke={psfchColor}
          strokeWidth={2}
        />
        <text
          x={gridLeft + 12 * symW}
          y={gridTop + gridH + 40}
          textAnchor="middle"
          fill={psfchColor}
          fontFamily={FONT_MONO}
          fontSize={15}
          fontWeight={700}
        >
          HARQ Feedback (Rx: V2)
        </text>

        {/* Synchronized vertical playhead */}
        {playheadProgress > 0 && playheadProgress < 1 && (
          <g>
            <line
              x1={playX}
              y1={gridTop - 10}
              x2={playX}
              y2={gridTop + gridH + 8}
              stroke={COLORS.text}
              strokeWidth={3}
            />
            <polygon
              points={`${playX - 8},${gridTop - 14} ${playX + 8},${gridTop - 14} ${playX},${gridTop - 2}`}
              fill={COLORS.cyan}
            />
          </g>
        )}
      </svg>
    </div>
  );
};
