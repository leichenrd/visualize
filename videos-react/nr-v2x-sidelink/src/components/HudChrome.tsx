import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  COLORS,
  EASE_OUT,
  FONT_MONO,
  FONT_SANS,
  HEIGHT,
  TOTAL_FRAMES,
  WIDTH,
  hexToRgba,
} from "../theme";

export const Backdrop: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 1300px 760px at 50% 42%, #111C31 0%, ${COLORS.bg} 62%, ${COLORS.bgDeep} 100%)`,
      }}
    >
      <svg
        width={WIDTH}
        height={HEIGHT}
        style={{ position: "absolute", inset: 0, opacity: 0.28 }}
      >
        <defs>
          <pattern
            id="draft-grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#draft-grid)" />
      </svg>
    </AbsoluteFill>
  );
};

export const TopHud: React.FC<{
  chapterLabel: string;
  accentColor: string;
}> = ({ chapterLabel, accentColor }) => {
  return (
    <div
      style={{
        position: "absolute",
        top: 32,
        left: 64,
        right: 64,
        height: 48,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "8px 20px",
          borderRadius: 999,
          background: COLORS.surface,
          border: `1px solid ${hexToRgba(accentColor, 0.45)}`,
          boxShadow: `0 0 24px ${hexToRgba(accentColor, 0.18)}`,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: accentColor,
            boxShadow: `0 0 12px ${accentColor}`,
          }}
        />
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.1em",
            color: COLORS.text,
          }}
        >
          {chapterLabel}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "8px 22px",
          borderRadius: 999,
          background: COLORS.surface,
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 17,
            fontWeight: 600,
            letterSpacing: "0.06em",
            color: COLORS.textSoft,
          }}
        >
          3GPP Rel-16/17 NR V2X
        </span>
        <span style={{ color: COLORS.muted, fontSize: 16 }}>•</span>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 17,
            fontWeight: 600,
            color: COLORS.cyan,
          }}
        >
          PC5 Sidelink
        </span>
        <span style={{ color: COLORS.muted, fontSize: 16 }}>•</span>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 17,
            fontWeight: 600,
            color: COLORS.textSoft,
          }}
        >
          5.9 GHz ITS
        </span>
      </div>
    </div>
  );
};

export const CaptionBar: React.FC<{
  text: string;
  accentColor: string;
  durationInFrames: number;
}> = ({ text, accentColor, durationInFrames }) => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - 10, durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const y = interpolate(frame, [0, 12], [14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });

  return (
    <div
      style={{
        position: "absolute",
        bottom: 30,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: 1520,
          padding: "13px 30px",
          borderRadius: 14,
          background: "rgba(10, 16, 28, 0.9)",
          border: `1px solid ${hexToRgba(accentColor, 0.35)}`,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
          display: "flex",
          alignItems: "center",
          gap: 14,
          opacity: fadeIn * fadeOut,
          transform: `translateY(${y}px)`,
        }}
      >
        <div
          style={{
            width: 4,
            height: 28,
            borderRadius: 2,
            background: accentColor,
            flexShrink: 0,
          }}
        />
        <p
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 25,
            fontWeight: 600,
            lineHeight: 1.3,
            color: COLORS.text,
            letterSpacing: "0.01em",
          }}
        >
          {text}
        </p>
      </div>
    </div>
  );
};

export const ProgressBar: React.FC<{
  globalFrame: number;
  accentColor: string;
}> = ({ globalFrame, accentColor }) => {
  const pct = interpolate(globalFrame, [0, TOTAL_FRAMES - 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: 5,
        background: "rgba(30, 41, 59, 0.7)",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${COLORS.cyan}, ${accentColor})`,
          boxShadow: `0 0 12px ${accentColor}`,
        }}
      />
    </div>
  );
};

export const SceneFade: React.FC<{
  durationInFrames: number;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  children: React.ReactNode;
}> = ({ durationInFrames, fadeInFrames = 8, fadeOutFrames = 8, children }) => {
  const frame = useCurrentFrame();
  const inOpacity =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const outOpacity =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [durationInFrames - fadeOutFrames, durationInFrames],
          [1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        )
      : 1;

  return (
    <AbsoluteFill style={{ opacity: inOpacity * outOpacity }}>
      {children}
    </AbsoluteFill>
  );
};
