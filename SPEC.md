# Black Hole — 20s motion spec

Built with the LottieFiles `motion-design` skill's 8-step checklist.

| Checklist | Decision |
|---|---|
| Emotional target | Awe → dread → stillness |
| Personality | **Premium** (no overshoot; slow, controlled) |
| Signature easing | `cubic-bezier(0.4, 0, 0.2, 1)` for camera and on-screen moves |
| Entrance / exit | Enter `cubic-bezier(0.22, 1, 0.36, 1)` (decelerate) · Exit `cubic-bezier(0.55, 0, 1, 0.45)` (accelerate), exits ~35% shorter |
| Duration palette | quick 12f (0.4s) · standard 18f (0.6s) · slow 36f (1.2s, reveals) |
| Entrance pattern | Rise 24px + blur 12→0 + fade, word stagger 4f (≤ 500ms total) |
| Hero | The black hole (always centre frame); text sits in the lower third |
| Layers | Primary: ray-traced black hole + camera · Secondary: type, callouts, infall streaks, clock · Ambient: twinkling stars, drifting nebula, grain, vignette, letterbox |

Format: 1920×1080, 30 fps, 600 frames, letterboxed 2.39:1.
Palette: void `#05060A` · disk orange `#FF8A3D` · hot white `#FFF3E0` · callout cyan `#9CC8FF` · text `#E8E4DC`.
Type: Cormorant Garamond (italic narration, title) + JetBrains Mono (labels, data).

## Scenes

| # | Time | Frames | What happens | Transition out | Audio |
|---|---|---|---|---|---|
| 1 Hook | 0–4s | 0–120 | Fade up on a starfield, letterbox slides in. "Somewhere in the dark," / "something is bending the light." Gravity ramps up, so the stars visibly smear into an Einstein ring around an empty centre. | **Ignition**: the accretion disk flashes alight (exposure spike, orange light-leak, 3px camera shake) | Drone fades in · riser 2.0→4.0s · **impact at 4.0s** |
| 2 Reveal | 4–9s | 120–270 | Disk settles, camera pushes in from 34 to 21 units and rises 2°→9°. Title **BLACK HOLE** tracks in letter by letter; "WHERE GRAVITY WINS". | Lens-breath zoom punch + whoosh | Pad enters at 4s |
| 3 Anatomy | 9–14s | 270–420 | Slow orbit. Three callouts, one at a time (1/3 rule): EVENT HORIZON (dashed ring draws on), ACCRETION DISK, LENSED LIGHT. | Callouts exit in a 3f stagger; the camera keeps moving (continuous move = invisible cut) | Whoosh 9.0s · blips at each callout |
| 4 Plunge | 14–18s | 420–540 | "Get too close, and even time slows down." Matter streaks spiral in and stretch (spaghettification). A clock ticks slower and slower, then freezes. Camera accelerates (ease-in) into the shadow. | **Match cut**: the shadow fills the frame → pure black | Clock ticks slow with the clock · riser 16→18s · **hard silence at 18.0s** |
| 5 Resolve | 18–20s | 540–600 | Boom. Fade up on a wide shot: the black hole small and distant. "Nothing escapes." / "NOT EVEN LIGHT". Fade to black. | Fade out 588–600 | Boom 18.3s · bell 18.6s · tail |
