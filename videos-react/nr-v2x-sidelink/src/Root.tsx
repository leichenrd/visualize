import React from "react";
import { Composition } from "remotion";
import { NRV2XSidelink } from "./NRV2XSidelink";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="NRV2XSidelink"
        component={NRV2XSidelink}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
