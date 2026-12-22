// Ray-traced Schwarzschild black hole (units: horizon radius = 1).
// Photons follow d²x/dλ² = -1.5 h² x / r^5, which reproduces the photon
// sphere at r = 1.5 and the shadow edge at impact parameter ≈ 2.6.

export const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `
precision highp float;
uniform vec2  uRes;
uniform float uTime;
uniform vec3  uCamPos, uCamFwd, uCamRight, uCamUp;
uniform float uFocal;
uniform float uGrav;      // 0..1 lensing strength
uniform float uDisk;      // accretion disk brightness
uniform float uExposure;
uniform float uPixAng;    // radians per pixel

float hash13(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
vec3  hash33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }

float noise3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
  return mix(mix(mix(hash13(i), hash13(i+vec3(1,0,0)), f.x),
                 mix(hash13(i+vec3(0,1,0)), hash13(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash13(i+vec3(0,0,1)), hash13(i+vec3(1,0,1)), f.x),
                 mix(hash13(i+vec3(0,1,1)), hash13(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++){ s += a*noise3(p); p = p*2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}

vec3 starLayer(vec3 d, float scale, float thresh, float gain){
  vec3 p = d*scale; vec3 id = floor(p); vec3 f = fract(p);
  float h = hash13(id);
  if (h < thresh) return vec3(0.0);
  vec3 o = 0.25 + 0.5*hash33(id);
  float dist = length(f - o);
  float sig = 0.85*uPixAng*scale;              // ~0.85px wide whatever the scale
  float core = exp(-dist*dist/(2.0*sig*sig));
  float b = pow((h - thresh)/(1.0 - thresh), 2.2);
  float t = hash13(id + 7.0);
  vec3 col = mix(vec3(1.0, 0.76, 0.56), vec3(0.62, 0.78, 1.0), t);
  float tw = 0.78 + 0.22*sin(uTime*(1.3 + 3.0*t) + h*40.0);
  return col*core*b*tw*gain;
}

vec3 sky(vec3 d){
  vec3 col = starLayer(d, 70.0, 0.985, 5.0)
           + starLayer(d, 150.0, 0.975, 3.0)
           + starLayer(d, 320.0, 0.965, 1.6);
  vec3 n = normalize(vec3(0.35, 1.0, 0.2));
  float band = exp(-pow(dot(d, n), 2.0)*14.0);
  float neb  = fbm(d*3.2 + vec3(0.0, 0.0, uTime*0.004));
  float neb2 = fbm(d*8.0 + 3.0);
  col += band*(vec3(0.16, 0.10, 0.26)*neb + vec3(0.32, 0.20, 0.13)*pow(neb2, 3.0)*1.6)*0.55;
  col += vec3(0.012, 0.018, 0.04)*neb;
  col += starLayer(d, 650.0, 0.93, 1.2)*band;
  return col;
}

vec3 ramp(float x){
  x = clamp(x, 0.0, 2.2);
  vec3 c = mix(vec3(0.45, 0.07, 0.01), vec3(1.0, 0.42, 0.08), smoothstep(0.0, 0.6, x));
  c = mix(c, vec3(1.0, 0.84, 0.58), smoothstep(0.6, 1.15, x));
  c = mix(c, vec3(0.86, 0.93, 1.0), smoothstep(1.15, 1.9, x));
  return c;
}

vec3 disk(vec3 hit, vec3 dir, out float a){
  a = 0.0;
  float r = length(hit.xz);
  if (r < 2.6 || r > 14.0) return vec3(0.0);
  float ang = atan(hit.z, hit.x);
  float rot = ang - uTime*2.4/pow(r, 1.5);       // Keplerian shear
  float n1 = fbm(vec3(r*2.0, cos(rot)*1.7, sin(rot)*1.7));
  float n2 = fbm(vec3(r*6.5, cos(rot)*4.0, sin(rot)*4.0) + 5.0);
  float dens = smoothstep(2.6, 3.3, r)*smoothstep(14.0, 5.5, r);
  float temp = pow(3.0/r, 1.05);
  float I = dens*(0.25 + 1.3*n1*n1 + 0.55*n2*n2)*temp;
  // Relativistic Doppler beaming + gravitational redshift
  vec3 vdir = normalize(vec3(-hit.z, 0.0, hit.x));   // matches the shear direction above
  float beta = clamp(sqrt(0.5/max(r - 1.0, 0.6)), 0.0, 0.62);
  float gam = inversesqrt(1.0 - beta*beta);
  float D = 1.0/(gam*(1.0 - beta*dot(vdir, -dir)));
  float g = D*sqrt(max(1.0 - 1.0/r, 0.0));
  I *= pow(g, 3.0);
  a = clamp(I*0.9, 0.0, 1.0);
  return ramp(temp*g*1.05)*I*1.6;
}

vec3 aces(vec3 x){ return clamp((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0.0, 1.0); }

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y;
  vec3 rd = normalize(uCamFwd*uFocal + uCamRight*uv.x + uCamUp*uv.y);
  vec3 pos = uCamPos, vel = rd;
  vec3 hv = cross(pos, vel); float h2 = dot(hv, hv);
  vec3 col = vec3(0.0); float alpha = 0.0; bool escaped = false;
  float capture = uGrav;

  for (int i = 0; i < 380; i++){
    float r = length(pos);
    if (r < capture) break;
    float dt = clamp(0.075*r - 0.05, 0.02, 2.4);
    vel += (-1.5*h2*pos/pow(r, 5.0))*uGrav*dt;
    vec3 prev = pos;
    pos += vel*dt;
    if (prev.y*pos.y < 0.0 && uDisk > 0.0){
      vec3 hit = mix(prev, pos, prev.y/(prev.y - pos.y));
      float a; vec3 c = disk(hit, normalize(vel), a);
      col += (1.0 - alpha)*c*uDisk;
      alpha += (1.0 - alpha)*a*min(uDisk, 1.0);
      if (alpha > 0.985) break;
    }
    if (r > 70.0 && dot(pos, vel) > 0.0){ escaped = true; break; }
  }
  if (escaped) col += (1.0 - alpha)*sky(normalize(vel));

  col = aces(col*uExposure);
  col = pow(col, vec3(1.0/2.2));
  gl_FragColor = vec4(col, 1.0);
}
`;
