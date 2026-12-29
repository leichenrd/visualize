import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { CAPTIONS, SCENES } from "./theme";
import {
  Backdrop,
  CaptionBar,
  ProgressBar,
  SceneFade,
  TopHud,
} from "./components/HudChrome";
import { Scene1Intro } from "./scenes/Scene1Intro";
import { Scene2Unicast } from "./scenes/Scene2Unicast";
import { Scene3Groupcast } from "./scenes/Scene3Groupcast";
import { Scene4HarqRecovery } from "./scenes/Scene4HarqRecovery";
import { Scene5Cooperative } from "./scenes/Scene5Cooperative";

const getActiveMeta = (frame: number) => {
  if (frame < SCENES.s2.from) return SCENES.s1;
  if (frame < SCENES.s3.from) return SCENES.s2;
  if (frame < SCENES.s4.from) return SCENES.s3;
  if (frame < SCENES.s5.from) return SCENES.s4;
  return SCENES.s5;
};

export const NRV2XSidelink: React.FC = () => {
  const globalFrame = useCurrentFrame();
  const activeMeta = getActiveMeta(globalFrame);

  return (
    <AbsoluteFill>
      <Backdrop />

      <Sequence from={SCENES.s1.from} durationInFrames={SCENES.s1.dur}>
        <SceneFade durationInFrames={SCENES.s1.dur} fadeInFrames={0} fadeOutFrames={10}>
          <Scene1Intro />
        </SceneFade>
        <CaptionBar
          text={CAPTIONS.s1}
          accentColor={SCENES.s1.color}
          durationInFrames={SCENES.s1.dur}
        />
      </Sequence>

      <Sequence from={SCENES.s2.from} durationInFrames={SCENES.s2.dur}>
        <SceneFade durationInFrames={SCENES.s2.dur} fadeInFrames={10} fadeOutFrames={10}>
          <Scene2Unicast />
        </SceneFade>
        <CaptionBar
          text={CAPTIONS.s2}
          accentColor={SCENES.s2.color}
          durationInFrames={SCENES.s2.dur}
        />
      </Sequence>

      <Sequence from={SCENES.s3.from} durationInFrames={SCENES.s3.dur}>
        <SceneFade durationInFrames={SCENES.s3.dur} fadeInFrames={10} fadeOutFrames={10}>
          <Scene3Groupcast />
        </SceneFade>
        <CaptionBar
          text={CAPTIONS.s3}
          accentColor={SCENES.s3.color}
          durationInFrames={SCENES.s3.dur}
        />
      </Sequence>

      <Sequence from={SCENES.s4.from} durationInFrames={SCENES.s4.dur}>
        <SceneFade durationInFrames={SCENES.s4.dur} fadeInFrames={10} fadeOutFrames={10}>
          <Scene4HarqRecovery />
        </SceneFade>
        <CaptionBar
          text={CAPTIONS.s4}
          accentColor={SCENES.s4.color}
          durationInFrames={SCENES.s4.dur}
        />
      </Sequence>

      <Sequence from={SCENES.s5.from} durationInFrames={SCENES.s5.dur}>
        <SceneFade durationInFrames={SCENES.s5.dur} fadeInFrames={10} fadeOutFrames={0}>
          <Scene5Cooperative />
        </SceneFade>
        <CaptionBar
          text={CAPTIONS.s5}
          accentColor={SCENES.s5.color}
          durationInFrames={SCENES.s5.dur}
        />
      </Sequence>

      <TopHud
        chapterLabel={activeMeta.label}
        accentColor={activeMeta.color}
      />
      <ProgressBar
        globalFrame={globalFrame}
        accentColor={activeMeta.color}
      />
    </AbsoluteFill>
  );
};
