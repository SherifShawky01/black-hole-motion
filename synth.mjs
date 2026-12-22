// Synthesizes the 20s score + SFX to out/score.wav (48 kHz stereo, 16-bit).
// Cues are locked to the video's frame timeline (30 fps).
import { writeFileSync } from "node:fs";

const SR = 48000, DUR = 20, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);       // dry
const SL = new Float32Array(N), SR_ = new Float32Array(N);    // reverb send
const TAU = Math.PI * 2;
const fr = (f) => f / 30;

let seed = 1234567;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const lpA = (fc) => 1 - Math.exp(-TAU * fc / SR);
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const seg = (t, a, b) => smooth((t - a) / (b - a));

function put(i, l, r, send = 0) {
  if (i < 0 || i >= N) return;
  L[i] += l; R[i] += r; SL[i] += l * send; SR_[i] += r * send;
}

// 1. Drone: low fifths with slow beating. Swells at ignition, drops out at the black.
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const env = 0.12 * seg(t, 0, 3) + 0.06 * seg(t, 4, 5)
    - 0.18 * seg(t, 17.4, 18.0) + 0.1 * seg(t, 18.3, 19.2) - 0.1 * seg(t, 19.0, 20);
  if (env <= 0) continue;
  const wob = 1 + 0.003 * Math.sin(TAU * 0.13 * t);
  const s = Math.sin(TAU * 41.2 * t) + 0.6 * Math.sin(TAU * 61.74 * t * wob) + 0.3 * Math.sin(TAU * 82.4 * t * (2 - wob));
  put(i, s * env, s * env * 0.97, 0.15);
}

// 2. Pad (A minor add9), soft and wide, from the ignition on.
const chord = [110, 164.8, 220, 261.6, 329.6, 493.9];
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const env = 0.03 * seg(t, 4.0, 6.5) - 0.03 * seg(t, 17.2, 18.0) + 0.022 * seg(t, 18.5, 19.3) - 0.022 * seg(t, 19.3, 20);
  if (env <= 0) continue;
  let l = 0, r = 0;
  chord.forEach((f, k) => {
    const trem = 0.7 + 0.3 * Math.sin(TAU * (0.11 + k * 0.03) * t + k);
    l += Math.sin(TAU * f * 0.998 * t + k) * trem / (1 + k * 0.3);
    r += Math.sin(TAU * f * 1.002 * t + 2 * k) * trem / (1 + k * 0.3);
  });
  put(i, l * env, r * env, 0.6);
}

// 3. Risers: filtered noise opening up + gliding sine; hard cut at the end.
function riser(t0, t1, gain) {
  let yl = 0, yr = 0;
  for (let i = Math.floor(t0 * SR); i < t1 * SR; i++) {
    const p = (i / SR - t0) / (t1 - t0);
    const a = lpA(250 * Math.pow(40, p));
    yl += a * (rnd() - yl); yr += a * (rnd() - yr);
    const amp = gain * Math.pow(p, 2.2);
    const tone = Math.sin(TAU * (90 * (t1 - t0) * (Math.pow(5, p) - 1) / Math.log(5)) ) * 0.35;
    put(i, (yl * 1.6 + tone) * amp, (yr * 1.6 + tone) * amp, 0.35);
  }
}
riser(2.0, fr(120), 0.55);
riser(16.0, fr(540), 0.6);

// 4. Impacts: pitch-dropping sub + noise crack + thump.
function boom(t0, f0, f1, decay, gain) {
  let ph = 0, yl = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + decay * 4) * SR); i++) {
    const t = i / SR - t0;
    ph += TAU * (f1 + (f0 - f1) * Math.exp(-t * 6)) / SR;
    yl += lpA(1800) * (rnd() - yl);
    const s = Math.sin(ph) * Math.exp(-t / decay) * gain
      + yl * Math.exp(-t * 14) * gain * 1.4
      + Math.sin(TAU * 110 * t) * Math.exp(-t * 18) * gain * 0.5;
    put(i, s, s, 0.12);
  }
}
boom(fr(120), 82.4, 41.2, 0.9, 0.9); // ignition, tuned to the drone root
boom(fr(549), 55, 30, 1.3, 0.85);  // after the black

// 5. Whooshes: band-limited noise, bell envelope, panned left → right.
function whoosh(tc, width, gain) {
  let lo = 0, hi = 0;
  for (let i = Math.floor((tc - width * 2.5) * SR); i < (tc + width * 2.5) * SR; i++) {
    const t = i / SR, x = (t - tc) / width;
    const env = Math.exp(-x * x) * gain;
    const fc = 600 + 2200 * Math.exp(-x * x);
    const n = rnd();
    hi += lpA(fc) * (n - hi); lo += lpA(fc * 0.25) * (n - lo);
    const s = (hi - lo) * env * 2.2;
    const pan = smooth((x + 2.5) / 5);
    put(i, s * (1 - pan * 0.7), s * (0.3 + pan * 0.7), 0.5);
  }
}
whoosh(fr(272), 0.22, 0.6);
whoosh(fr(422), 0.3, 0.5);

// 6. UI blips for each callout.
function blip(t0, f, gain) {
  for (let i = Math.floor(t0 * SR); i < (t0 + 0.4) * SR; i++) {
    const t = i / SR - t0;
    const s = (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * 22) * gain;
    put(i, s, s, 0.7);
  }
}
[284, 320, 356].forEach((f, k) => blip(fr(f + 2), 1568 + k * 196, 0.07));

// 7. Clock ticks that slow down with the on-screen clock (rate → 0 by frame 532).
const outQuad = (p) => 1 - (1 - p) * (1 - p);
const rate = (f) => f < 452 ? 1 : Math.max(0, 1 - outQuad(Math.min(1, (f - 452) / 80)));
{
  let clock = 0, next = 0.25, odd = false;
  for (let f = 440; f < 528; f += 0.05) {
    clock += rate(f) * 0.05 / 30;
    if (clock >= next) {
      const t0 = fr(f);
      for (let i = Math.floor(t0 * SR); i < (t0 + 0.05) * SR; i++) {
        const t = i / SR - t0;
        const s = Math.sin(TAU * (odd ? 2900 : 2400) * t) * Math.exp(-t * 160) * 0.16;
        put(i, s * (odd ? 0.7 : 1), s * (odd ? 1 : 0.7), 0.5);
      }
      next += 0.25; odd = !odd;
    }
  }
}

// 8. End bell on "Nothing escapes."
for (const [f, g] of [[880, 0.06], [1318.5, 0.035], [1760, 0.02]]) {
  const t0 = fr(572); // with "Not even light."
  for (let i = Math.floor(t0 * SR); i < N; i++) {
    const t = i / SR - t0;
    const s = Math.sin(TAU * f * t) * Math.exp(-t * 1.4) * g * Math.min(1, t * 200);
    put(i, s, s, 0.8);
  }
}

// Reverb: Schroeder (4 damped combs + 2 allpasses) per channel.
function reverb(src, offs) {
  // High-pass the send at ~250 Hz so low booms don't make the combs ring.
  const x = new Float32Array(N); let lp0 = 0;
  for (let i = 0; i < N; i++) { lp0 += lpA(250) * (src[i] - lp0); x[i] = src[i] - lp0; }
  const out = new Float32Array(N);
  for (const ms of [29.7, 37.1, 41.1, 43.7]) {
    const d = Math.floor((ms + offs) * SR / 1000), buf = new Float32Array(d);
    let idx = 0, lp = 0;
    for (let i = 0; i < N; i++) {
      const y = buf[idx];
      lp += 0.35 * (y - lp);
      buf[idx] = x[i] + lp * 0.86;
      out[i] += y * 0.25;
      idx = (idx + 1) % d;
    }
  }
  for (const ms of [5.0, 1.7]) {
    const d = Math.floor(ms * SR / 1000), buf = new Float32Array(d);
    let idx = 0;
    for (let i = 0; i < N; i++) {
      const b = buf[idx], v = out[i] + b * 0.7;
      buf[idx] = v; out[i] = b - v * 0.7;
      idx = (idx + 1) % d;
    }
  }
  return out;
}
const wl = reverb(SL, 0), wr = reverb(SR_, 1.3);

// Mix, soft-clip, normalize to -1 dBFS, write WAV.
const pcm = Buffer.alloc(N * 4);
let peak = 0;
const mixL = new Float32Array(N), mixR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const fade = 1 - seg(i / SR, 19.3, 20);
  mixL[i] = Math.tanh((L[i] + wl[i] * 0.9) * 1.2) * fade;
  mixR[i] = Math.tanh((R[i] + wr[i] * 0.9) * 1.2) * fade;
  peak = Math.max(peak, Math.abs(mixL[i]), Math.abs(mixR[i]));
}
const g = 0.89 / peak;
for (let i = 0; i < N; i++) {
  pcm.writeInt16LE(Math.round(mixL[i] * g * 32767), i * 4);
  pcm.writeInt16LE(Math.round(mixR[i] * g * 32767), i * 4 + 2);
}
const hdr = Buffer.alloc(44);
hdr.write("RIFF", 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write("WAVE", 8);
hdr.write("fmt ", 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34);
hdr.write("data", 36); hdr.writeUInt32LE(pcm.length, 40);
writeFileSync(new URL("./out/score.wav", import.meta.url), Buffer.concat([hdr, pcm]));
console.log("score.wav written, peak before gain", peak.toFixed(3));
