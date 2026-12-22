import React, { useLayoutEffect, useRef } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { Cam, camera, clockRate, clockValue, DUR, ENTER, EXIT, H, project, ramp, shadowRadius, W } from "./timeline";

const serif = loadSerif("italic", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily;
const serifUp = loadSerif("normal", { weights: ["500"], subsets: ["latin"] }).fontFamily;
const mono = loadMono("normal", { weights: ["300", "400"], subsets: ["latin"] }).fontFamily;

const TEXT = "#E8E4DC";
const CYAN = "#9CC8FF";
const WARM = "#FFB27A";
const BAR = 138; // 2.39:1 letterbox

// Shared entrance/exit for type: rise 24px + blur + fade. Exit is ~35% shorter.
function enterExit(f: number, inAt: number, outAt: number, rise = 24) {
  const i = ramp(f, inAt, inAt + DUR.slow, ENTER);
  const o = ramp(f, outAt, outAt + DUR.quick + 1, EXIT);
  return {
    opacity: i * (1 - o),
    transform: `translateY(${(1 - i) * rise - o * 14}px)`,
    filter: `blur(${(1 - i) * 12 + o * 8}px)`,
  };
}

const Words: React.FC<{ text: string; at: number; out: number; style: React.CSSProperties }> = ({ text, at, out, style }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, textAlign: "center", ...style }}>
      {text.split(" ").map((w, i) => (
        <span key={i} style={{ display: "inline-block", marginRight: "0.28em", ...enterExit(f, at + i * 4, out + i * 2) }}>{w}</span>
      ))}
    </div>
  );
};

export const Narration: React.FC = () => {
  const f = useCurrentFrame();
  const line: React.CSSProperties = { fontFamily: serif, fontStyle: "italic", fontSize: 58, color: TEXT, letterSpacing: "0.01em", textShadow: "0 0 30px rgba(0,0,0,0.8)" };
  const label: React.CSSProperties = { fontFamily: mono, fontWeight: 300, fontSize: 20, letterSpacing: "0.42em", color: TEXT };

  // Title: letters track in (1.5f stagger ≈ 500ms total), tracking tightens on the signature curve.
  const title = "BLACK HOLE";
  const track = interpolate(ramp(f, 138, 138 + 70), [0, 1], [0.6, 0.32]);
  return (
    <>
      <Words text="Somewhere in the dark," at={14} out={98} style={{ ...line, top: 700 }} />
      <Words text="something is bending the light." at={50} out={100} style={{ ...line, top: 776 }} />

      <div style={{ position: "absolute", left: 0, right: 0, top: 690, textAlign: "center", fontFamily: serifUp, fontWeight: 500, fontSize: 116, color: "#FFF3E0", letterSpacing: `${track}em`, paddingLeft: `${track}em`, textShadow: "0 0 40px rgba(255,140,60,0.35)" }}>
        {title.split("").map((ch, i) => (
          <span key={i} style={{ display: "inline-block", ...enterExit(f, 138 + i * 1.5, 244 + i, 30) }}>{ch === " " ? " " : ch}</span>
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 838, textAlign: "center", ...label, ...enterExit(f, 172, 240) }}>WHERE GRAVITY WINS</div>

      <Words text="Get too close, and even time slows down." at={430} out={506} style={{ ...line, fontSize: 54, top: 770 }} />

      <Words text="Nothing escapes." at={541} out={700} style={{ ...line, fontSize: 76, top: 700 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 812, textAlign: "center", ...label, ...enterExit(f, 568, 700) }}>NOT EVEN LIGHT</div>
    </>
  );
};

// Scene 3 callouts — one enters at a time (1/3 rule), all leave in a short stagger.
const Callout: React.FC<{ anchor: { x: number; y: number }; dx: number; dy: number; at: number; out: number; title: string; sub: string }> = ({ anchor, dx, dy, at, out, title, sub }) => {
  const f = useCurrentFrame();
  const draw = ramp(f, at, at + DUR.standard, ENTER);
  const o = ramp(f, out, out + DUR.quick, EXIT);
  if (draw <= 0 || o >= 1) return null;
  const ex = anchor.x + dx, ey = anchor.y + dy;
  const len = Math.hypot(dx, dy);
  const right = dx > 0;
  const text = enterExit(f, at + 8, out, 12);
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 1 - o }}>
        <circle cx={anchor.x} cy={anchor.y} r={5 * draw} fill="none" stroke={CYAN} strokeWidth={1.5} />
        <line x1={anchor.x} y1={anchor.y} x2={ex} y2={ey} stroke={CYAN} strokeWidth={1.2} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
        <line x1={ex} y1={ey} x2={ex + (right ? 1 : -1) * 260 * ramp(f, at + 10, at + 10 + DUR.standard, ENTER)} y2={ey} stroke={CYAN} strokeWidth={1.2} />
      </svg>
      <div style={{ position: "absolute", left: right ? ex + 4 : ex - 604, width: 600, top: ey - 40, textAlign: right ? "left" : "right", ...text }}>
        <div style={{ fontFamily: mono, fontSize: 22, letterSpacing: "0.3em", color: CYAN }}>{title}</div>
        <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 30, color: TEXT, marginTop: 52 }}>{sub}</div>
      </div>
    </>
  );
};

export const Callouts: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 276 || f > 420) return null;
  const cam: Cam = camera(f);
  const R = shadowRadius(cam);
  const c = { x: W / 2, y: H / 2 };
  const ringDraw = ramp(f, 280, 280 + DUR.slow, ENTER);
  const ringOut = ramp(f, 396, 396 + DUR.quick, EXIT);
  const circ = 2 * Math.PI * R * 1.02;
  // A point on the near-right part of the disk at r = 7.5.
  const right = cam.right, fwd = cam.fwd;
  const dir = [right[0] - fwd[0] * 0.6, 0, right[2] - fwd[2] * 0.6];
  const dl = Math.hypot(dir[0], dir[2]);
  const disk = project(cam, [dir[0] / dl * 7.5, 0, dir[2] / dl * 7.5]);
  const lensed = { x: c.x - R * 0.55, y: c.y - R * 1.42 };
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 1 - ringOut }}>
        <circle cx={c.x} cy={c.y} r={R * 1.02} fill="none" stroke={CYAN} strokeWidth={1.4}
          strokeDasharray={`${circ * ringDraw} ${circ}`} transform={`rotate(${-90 + f * 0.4} ${c.x} ${c.y})`} />
        <circle cx={c.x} cy={c.y} r={R * 1.02 + 10} fill="none" stroke={CYAN} strokeOpacity={0.35} strokeWidth={1}
          strokeDasharray="3 9" strokeDashoffset={-f * 0.8} style={{ opacity: ringDraw }} />
      </svg>
      <Callout anchor={{ x: c.x + R * 0.72, y: c.y - R * 0.72 }} dx={170} dy={-110} at={284} out={398} title="EVENT HORIZON" sub="the point of no return" />
      <Callout anchor={disk} dx={120} dy={110} at={320} out={401} title="ACCRETION DISK" sub="gas heated to millions of degrees" />
      <Callout anchor={lensed} dx={-170} dy={-70} at={356} out={404} title="LENSED LIGHT" sub="the far side of the disk, bent into view" />
    </>
  );
};

// Scene 4: matter spiralling in, stretched as it falls (spaghettification).
export const Infall: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, W, H);
    const vis = ramp(f, 420, 446) * (1 - ramp(f, 518, 536));
    if (vis <= 0) return;
    const cam = camera(f);
    const R = shadowRadius(cam);
    const squash = 0.3 + Math.sin(Math.max(0.05, Math.asin(cam.pos[1] / cam.dist))) * 0.6;
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (let i = 0; i < 190; i++) {
      const life = 70 + random(`l${i}`) * 60;
      const t0 = 420 - random(`t${i}`) * life;
      const age = ((f - t0) % life) / life; // 0..1 along the fall
      const r0 = 1.6 + random(`r${i}`) * 1.6;
      const rr = (r0 * (1 - age ** 1.6) + 1.0 * age ** 1.6); // in shadow radii
      const a0 = random(`a${i}`) * Math.PI * 2;
      const ang = a0 + age * (2.5 + 3 / rr);
      const pr = rr * R;
      const x = W / 2 + Math.cos(ang) * pr;
      const y = H / 2 + Math.sin(ang) * pr * squash;
      const stretch = 6 + (1 / rr) ** 3 * 90;
      const tx = -Math.sin(ang), ty = Math.cos(ang) * squash;
      const alpha = Math.min(1, 1.5 * vis * Math.min(1, age * 6) * (1 - age) * (0.35 + random(`b${i}`) * 0.65));
      if (Math.hypot(x - W / 2, y - H / 2) < R * 1.04) continue; // never draw over the shadow
      ctx.strokeStyle = `rgba(255, ${190 + random(`c${i}`) * 50}, ${140 + random(`d${i}`) * 80}, ${alpha})`;
      ctx.lineWidth = 1 + random(`w${i}`) * 1.6;
      ctx.beginPath();
      ctx.moveTo(x - tx * stretch, y - ty * stretch);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0 }} />;
};

export const Clock: React.FC = () => {
  const f = useCurrentFrame();
  const style = enterExit(f, 440, 528, 10);
  if (f < 440 || f > 545) return null;
  const t = clockValue(f);
  const rate = clockRate(f);
  return (
    <div style={{ position: "absolute", right: 120, top: BAR + 46, textAlign: "right", fontFamily: mono, color: WARM, ...style }}>
      <div style={{ fontSize: 16, letterSpacing: "0.4em", opacity: 0.7 }}>PROPER TIME</div>
      <div style={{ fontSize: 44, fontWeight: 300, letterSpacing: "0.06em", marginTop: 6 }}>T+{t.toFixed(2).padStart(5, "0")}s</div>
      <div style={{ fontSize: 16, letterSpacing: "0.3em", opacity: 0.7, marginTop: 6 }}>RATE ×{rate.toFixed(2)}</div>
    </div>
  );
};

// Ambient + transitions: flash, letterbox, vignette, grain, black dips.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1.2 0'/%3E%3C/filter%3E%3Crect width='256' height='256' filter='url(%23n)'/%3E%3C/svg%3E")`;

export const Grade: React.FC = () => {
  const f = useCurrentFrame();
  const flash = f >= 118 && f < 150 ? interpolate(f, [118, 121, 150], [0, 0.85, 0], { extrapolateRight: "clamp" }) : 0;
  const black = Math.max(
    1 - ramp(f, 0, 24),                                  // fade up
    ramp(f, 529, 541, EXIT) * (1 - ramp(f, 549, 574)),   // into the shadow, then up on the wide
    ramp(f, 586, 600),                                   // fade out
  );
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.72) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 50%, rgba(255,236,210,${flash}) 0%, rgba(255,140,60,${flash * 0.6}) 30%, transparent 70%)`, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: black }} />
    </>
  );
};

export const Bars: React.FC = () => {
  const f = useCurrentFrame();
  const bars = BAR * ramp(f, 0, 30, ENTER);
  const jx = Math.floor(random(`gx${f}`) * 256), jy = Math.floor(random(`gy${f}`) * 256);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, backgroundImage: GRAIN, backgroundPosition: `${jx}px ${jy}px`, opacity: 0.09, mixBlendMode: "overlay" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: bars, background: "#000" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: bars, background: "#000" }} />
    </>
  );
};
