import React, { useLayoutEffect, useRef } from "react";
import { useCurrentFrame } from "remotion";
import { FRAG, VERT } from "./shader";
import { camera, FPS, H, shaderParams, W } from "./timeline";

// Internal render scale; bloom and grain hide the upscale.
const RS = 1;

type GLState = { gl: WebGLRenderingContext; loc: Record<string, WebGLUniformLocation | null> };

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("Shader: " + gl.getShaderInfoLog(s));
  return s;
}

function init(canvas: HTMLCanvasElement): GLState {
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false })!;
  if (!gl) throw new Error("WebGL unavailable");
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("Link: " + gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const names = ["uRes", "uTime", "uCamPos", "uCamFwd", "uCamRight", "uCamUp", "uFocal", "uGrav", "uDisk", "uExposure", "uPixAng"];
  const loc: GLState["loc"] = {};
  for (const n of names) loc[n] = gl.getUniformLocation(prog, n);
  return { gl, loc };
}

export const BlackHoleGL: React.FC = () => {
  const frame = useCurrentFrame();
  const glRef = useRef<HTMLCanvasElement>(null);
  const bloomA = useRef<HTMLCanvasElement>(null);
  const bloomB = useRef<HTMLCanvasElement>(null);
  const state = useRef<GLState | null>(null);

  useLayoutEffect(() => {
    const canvas = glRef.current!;
    if (!state.current) state.current = init(canvas);
    const { gl, loc } = state.current;
    const cam = camera(frame);
    const p = shaderParams(frame);
    const w = canvas.width, h = canvas.height;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(loc.uRes, w, h);
    gl.uniform1f(loc.uTime, frame / FPS);
    gl.uniform3fv(loc.uCamPos, cam.pos);
    gl.uniform3fv(loc.uCamFwd, cam.fwd);
    gl.uniform3fv(loc.uCamRight, cam.right);
    gl.uniform3fv(loc.uCamUp, cam.up);
    gl.uniform1f(loc.uFocal, cam.focal);
    gl.uniform1f(loc.uGrav, p.grav);
    gl.uniform1f(loc.uDisk, p.disk);
    gl.uniform1f(loc.uExposure, p.exposure);
    gl.uniform1f(loc.uPixAng, 1 / (cam.focal * h));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();

    // Two-radius bloom: blur a thresholded copy at low res.
    for (const [ref, blur] of [[bloomA, 5], [bloomB, 9]] as const) {
      const c = ref.current!;
      const ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.filter = `brightness(0.9) contrast(2.2) blur(${blur}px)`;
      ctx.drawImage(canvas, 0, 0, c.width, c.height);
    }
  }, [frame]);

  const fill: React.CSSProperties = { position: "absolute", inset: 0, width: W, height: H };
  return (
    <>
      <canvas ref={glRef} width={W * RS} height={H * RS} style={fill} />
      <canvas ref={bloomA} width={480} height={270} style={{ ...fill, mixBlendMode: "screen", opacity: 0.55 }} />
      <canvas ref={bloomB} width={240} height={135} style={{ ...fill, mixBlendMode: "screen", opacity: 0.5 }} />
    </>
  );
};
