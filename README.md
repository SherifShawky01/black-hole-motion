# Black Hole: a film rendered from code

A 20-second, 1920×1080 film of a ray-traced black hole. There is no 3D software, stock footage or
generated imagery in it: the picture is a GLSL shader and React components, rendered frame by frame
with [Remotion](https://www.remotion.dev/), and the score is synthesised by a Node script.

![Preview](media/preview.gif)

**[Watch the full film with sound (14 MB)](media/black-hole.mp4)**

| Title | Plunge |
|---|---|
| ![Title card](media/title.jpg) | ![Camera falling towards the horizon](media/plunge.jpg) |

## The physics

The shader treats the horizon radius as 1 and integrates the path of every light ray around a
Schwarzschild (non-rotating) black hole:

```
d²x/dλ² = −1.5 · h² · x / r⁵
```

That single equation gives the photon sphere at `r = 1.5` and a shadow edge at an impact parameter of
about 2.6. The bent far side of the disk, the Einstein ring and the smeared stars all come out of it;
none of them are painted on.

## The film

| Time | Scene | What happens |
|---|---|---|
| 0–4 s | Hook | Gravity ramps up and the starfield bends into a ring around an empty centre |
| 4–9 s | Reveal | The accretion disk ignites, the camera pushes in, the title tracks in letter by letter |
| 9–14 s | Anatomy | Slow orbit with callouts: event horizon, accretion disk, lensed light |
| 14–18 s | Plunge | Matter stretches and spirals in while an on-screen clock slows and stops |
| 18–20 s | Resolve | Hard cut to silence, then one wide shot |

[SPEC.md](SPEC.md) has the full motion spec: easing curves, durations, palette, type and audio cues.

## Run it

Needs Node 18+, a GPU, and `ffmpeg` for the final mix.

```bash
npm install
npm run studio          # preview and scrub in the browser

mkdir -p out
npm run score           # synthesise out/score.wav
npm run render          # render out/video_silent.mp4 (600 frames)
npm run mix             # add narration, duck the score, normalise loudness
```

The mix step expects ten narration lines at `out/vo/t1.wav` to `t10.wav`. They are not in the
repository: record them or use any text-to-speech voice. Their start times are at the top of
[mix.sh](mix.sh). To render without narration, combine `video_silent.mp4` and `score.wav` directly.

## Code map

| File | Role |
|---|---|
| `src/shader.ts` | GLSL ray tracer: geodesics, disk, star layers, nebula |
| `src/BlackHoleGL.tsx` | WebGL canvas driven by the current video frame |
| `src/timeline.ts` | Camera path, easing curves and every timing constant |
| `src/Overlays.tsx` | Narration text, callouts, clock, infalling matter, grading, letterbox |
| `synth.mjs` | Drone, risers, impact and bell, written sample by sample |
| `mix.sh` | Narration placement, sidechain ducking, loudness normalisation to −14 LUFS |
