import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { BlackHoleGL } from "./BlackHoleGL";
import { Bars, Callouts, Clock, Grade, Infall, Narration } from "./Overlays";
import { FPS, H, W } from "./timeline";

const BlackHole: React.FC = () => (
  <AbsoluteFill style={{ background: "#05060A" }}>
    <BlackHoleGL />
    <Infall />
    <Grade />
    <Callouts />
    <Clock />
    <Narration />
    <Bars />
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => (
  <Composition id="BlackHole" component={BlackHole} durationInFrames={600} fps={FPS} width={W} height={H} />
);
