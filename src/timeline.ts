import { Easing, interpolate } from "remotion";

export const FPS = 30;
export const W = 1920;
export const H = 1080;

// Motion identity (Premium): one signature curve, directional enter/exit.
export const SIG = Easing.bezier(0.4, 0, 0.2, 1);
export const ENTER = Easing.bezier(0.22, 1, 0.36, 1);
export const EXIT = Easing.bezier(0.55, 0, 1, 0.45);
export const DUR = { quick: 12, standard: 18, slow: 36 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Piecewise keyframes, each segment with its own easing.
export function keys(f: number, frames: number[], values: number[], easings: ((t: number) => number)[]) {
  if (f <= frames[0]) return values[0];
  for (let i = 0; i < frames.length - 1; i++) {
    if (f <= frames[i + 1]) {
      return interpolate(f, [frames[i], frames[i + 1]], [values[i], values[i + 1]], {
        ...clamp,
        easing: easings[i] ?? SIG,
      });
    }
  }
  return values[values.length - 1];
}

export const ramp = (f: number, a: number, b: number, e = SIG) =>
  interpolate(f, [a, b], [0, 1], { ...clamp, easing: e });

const deg = Math.PI / 180;
const easeInCubic = Easing.in(Easing.cubic);

export type Cam = {
  pos: number[]; fwd: number[]; right: number[]; up: number[];
  focal: number; dist: number;
};

export function camera(f: number): Cam {
  // Scene 5 cuts (behind black) to a distant wide shot.
  const dist = f < 543
    ? keys(f, [0, 120, 270, 420, 452, 536], [52, 38, 30, 27, 26, 1.12],
        [SIG, SIG, SIG, SIG, Easing.in(Easing.quad)])
    : keys(f, [543, 600], [64, 56], [SIG]);
  const elev = (f < 543
    ? keys(f, [0, 120, 270, 420, 540], [2, 2.5, 9, 15, 7], [SIG, SIG, SIG, SIG])
    : 6) * deg;
  const yaw = 0.25 + f * 0.0011 + keys(f, [270, 420], [0, 0.32], [SIG]);
  const roll = (f < 543 ? keys(f, [0, 270, 540], [-5, 3, -2], [SIG, SIG]) : -3) * deg;
  const focal = f < 543
    ? keys(f, [0, 270, 296, 420, 540], [1.35, 1.35, 1.46, 1.45, 1.15], [SIG, ENTER, SIG, easeInCubic])
    : 1.45;

  // Ignition shake: 3px-ish, decaying.
  const shakeT = f - 120;
  const shake = shakeT >= 0 && shakeT < 20 ? (1 - shakeT / 20) ** 2 * 0.004 : 0;
  const jx = shake * Math.sin(f * 2.7), jy = shake * Math.cos(f * 3.9);

  const pos = [dist * Math.cos(elev) * Math.sin(yaw), dist * Math.sin(elev), dist * Math.cos(elev) * Math.cos(yaw)];
  let fwd = norm([-pos[0], -pos[1], -pos[2]]);
  let right = norm(cross(fwd, [0, 1, 0]));
  let up = cross(right, fwd);
  const c = Math.cos(roll), s = Math.sin(roll);
  [right, up] = [add(scale(right, c), scale(up, s)), add(scale(up, c), scale(right, -s))];
  fwd = norm(add(fwd, add(scale(right, jx), scale(up, jy))));
  return { pos, fwd, right, up, focal, dist };
}

// Screen position (CSS px) of a world point, ignoring lensing.
export function project(cam: Cam, p: number[]) {
  const v = [p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]];
  const z = dot(v, cam.fwd);
  return { x: W / 2 + (dot(v, cam.right) / z) * cam.focal * H, y: H / 2 - (dot(v, cam.up) / z) * cam.focal * H };
}

// Apparent shadow radius in px (critical impact parameter 3√3/2).
export function shadowRadius(cam: Cam) {
  const a = Math.asin(Math.min(1, 2.598 / cam.dist));
  return Math.tan(Math.min(a, 1.5)) * cam.focal * H;
}

export function shaderParams(f: number) {
  const grav = f < 543 ? ramp(f, 30, 116) : 1;
  const ignite = f - 118;
  const disk = f < 118 ? 0 : f < 543
    ? interpolate(ignite, [0, 8, 60], [0, 1.9, 1], { ...clamp, easing: ENTER })
    : 1;
  const exposure = 1.15 + (f >= 120 && f < 150 ? 1.4 * (1 - (f - 120) / 30) ** 2 : 0);
  return { grav, disk, exposure };
}

// Clock in scene 4: proper time slows to a stop as we fall in.
export function clockRate(f: number) {
  if (f < 452) return 1;
  return Math.max(0, 1 - ramp(f, 452, 532, Easing.out(Easing.quad)));
}
export function clockValue(f: number) {
  let t = 14;
  for (let i = 420; i < f; i++) t += clockRate(i) / FPS;
  return t;
}

function cross(a: number[], b: number[]) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a: number[], b: number[]) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norm(a: number[]) { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
function add(a: number[], b: number[]) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function scale(a: number[], s: number) { return [a[0] * s, a[1] * s, a[2] * s]; }
