/* The scene is drawn small and bright into a texture, blurred for its glow, then seen through glass. */

export const FULLSCREEN = /* glsl */ `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

/** Dusk: the colour of the sky at a height, shared by the backdrop and by what the glass reflects. */
const SKY = /* glsl */ `
uniform vec3 uTint;
uniform float uDusk;
vec3 sky(float h) {
  vec3 night = vec3(0.016, 0.026, 0.115);
  vec3 blue = vec3(0.035, 0.115, 0.46);
  vec3 last = mix(vec3(0.20, 0.42, 0.80), uTint * 0.7, 0.4);
  vec3 ember = vec3(1.0, 0.46, 0.25);
  float lift = 1.0 + uDusk * 0.9;
  vec3 c = mix(blue, night, smoothstep(0.0, 0.85 * lift, h));
  c = mix(c, last, exp(-h * 8.5 / lift) * 0.66);
  return mix(c, ember, exp(-h * 44.0 / lift) * 0.92);
}`

export const BACKDROP = /* glsl */ `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 uSize;
uniform float uTime, uHorizon, uTravel, uDim;
${SKY}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float line(float d, float w, float aa) { return 1.0 - smoothstep(w, w + aa, abs(d)); }

void main() {
  float h = uv.y - uHorizon;
  float aspect = uSize.x / uSize.y;
  vec3 c;
  if (h >= 0.0) {
    c = sky(h);
    // A few fixed stars, kept clear of the glow.
    vec2 cell = floor(uv * vec2(aspect, 1.0) * 70.0);
    vec2 at = fract(uv * vec2(aspect, 1.0) * 70.0) - 0.5;
    float seed = hash(cell);
    float star = step(0.985, seed) * (1.0 - smoothstep(0.0, 0.12, length(at + (hash(cell + 7.0) - 0.5) * 0.6)));
    c += star * smoothstep(0.1, 0.5, h) * (0.25 + 0.2 * sin(uTime * 0.7 + seed * 900.0));
  } else {
    // The board: a dark, polished plane with fine circuit traces let into it.
    float depth = 0.34 / max(-h, 0.012);
    vec2 p = vec2((uv.x - 0.5) * aspect * depth * 5.5, depth * 5.0 + uTravel);
    float haze = exp(-depth * 0.3) * smoothstep(0.012, 0.07, -h);
    vec3 ground = mix(vec3(0.008, 0.016, 0.075), sky(-h * 1.6) * 0.62, exp(h * 13.0) * 0.9);
    // Traces come in blocks, each with its own direction, like the routing under a processor.
    vec2 block = floor(p / 6.0);
    vec2 at = fract(p / 6.0) * 6.0;
    float kind = hash(block);
    float rows = kind < 0.42 ? at.x : kind < 0.72 ? at.y : at.x + (at.y < 3.0 ? at.y : 6.0 - at.y);
    float across = kind < 0.42 ? at.y : at.x;
    float aa = min(fwidth(p.x) + fwidth(p.y) * (kind < 0.42 ? 0.0 : 1.0), 3.0);
    float lane = floor(rows);
    float seed = hash(block * 7.0 + lane);
    float reach = 1.5 + seed * 4.5;
    float on = step(0.3, seed) * step(across, reach) * step(0.2, across);
    float trace = line(fract(rows) - 0.5, 0.02, aa) * on / (1.0 + aa * 3.0);
    vec2 end = vec2(fract(rows) - 0.5, across - reach);
    float pad = (1.0 - smoothstep(0.11, 0.11 + aa, length(end))) * step(0.3, seed) / (1.0 + aa * 3.0);
    float run = fract(across / 6.0 - uTime * (0.12 + seed * 0.2) + seed * 9.0);
    float signal = smoothstep(0.82, 1.0, run) * trace * step(0.62, seed);
    ground += vec3(0.16, 0.36, 1.0) * (trace * 0.55 + pad * 0.7) * haze;
    ground += mix(vec3(1.0, 0.5, 0.28), uTint, 0.3) * (signal * 3.2 + pad * step(0.86, seed) * 1.6) * haze;
    c = mix(ground, sky(0.0), smoothstep(-0.007, 0.0, h));
  }
  color = vec4(c * uDim, 1.0);
}`

export const POINTS_VERTEX = /* glsl */ `#version 300 es
layout(location = 0) in vec4 from;
layout(location = 1) in vec4 to;
layout(location = 2) in vec4 seed;
uniform mat3 uTurn;
uniform vec3 uCenter;
uniform vec2 uLens, uPointer;
uniform vec3 uShock;
uniform float uMorph, uTime, uPixel, uPush, uDim, uMirror;
out float heat;
out float glow;
void main() {
  float t = clamp(uMorph * 1.6 - seed.x * 0.6, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 p = mix(from.xyz, to.xyz, t);
  float loose = sin(t * 3.14159);
  float swirl = loose * (0.6 + seed.y);
  p.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * p.xz;
  p += (seed.yzw - 0.5) * loose * 1.5;
  p += sin(uTime * 0.8 + seed.yzw * 40.0) * 0.006;
  p = uTurn * p + uCenter;
  float depth = uCenter.z - p.z;
  float away = -p.z;
  vec2 screen = p.xy * uLens / away;
  // The pointer parts the points like a finger in water.
  vec2 gap = screen - uPointer;
  gap.x *= uLens.y / uLens.x;
  float reach = exp(-dot(gap, gap) * 26.0) * uPush;
  screen += normalize(gap + 1e-4) * reach * 0.09;
  // A click sends a wave out through them.
  vec2 from2 = screen - uShock.xy;
  from2.x *= uLens.y / uLens.x;
  float crest = (length(from2) - uShock.z * 1.7) * 7.0;
  float shock = exp(-crest * crest - uShock.z * 1.7);
  screen += normalize(from2 + 1e-4) * shock * 0.2;
  // The same points again, upside down in the polished board.
  float below = uMirror - screen.y;
  if (uMirror > -5.0) screen = vec2(screen.x + sin(below * 90.0 + uTime * 1.3) * 0.004, uMirror + below * 0.86);
  gl_Position = vec4(screen, 0.0, 1.0);
  heat = mix(from.w, to.w, t);
  float wave = pow(0.5 + 0.5 * sin(p.x * 2.2 + p.y * 1.4 - uTime * 1.5), 10.0);
  glow = (0.34 + heat * 0.5 + wave * 0.75 + reach + shock * 2.0 + loose * 0.3) * (1.0 - smoothstep(-1.3, 1.7, depth)) * uDim;
  if (uMirror > -5.0) glow *= 0.34 * exp(below * 1.1) * step(below, 0.0);
  gl_PointSize = uPixel * (0.6 + seed.w * 0.8 + heat * 0.5) / away;
}`

export const POINTS_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in float heat;
in float glow;
out vec4 color;
uniform vec3 uTint;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float disc = 1.0 - smoothstep(0.12, 0.5, d);
  vec3 cool = mix(vec3(0.42, 0.60, 1.0), uTint, 0.42);
  vec3 hot = vec3(1.0, 0.47, 0.24);
  color = vec4(mix(cool, hot, smoothstep(0.3, 0.8, heat)) * glow * disc, 1.0);
}`

export const BLUR = /* glsl */ `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D uImage;
uniform vec2 uStep;
uniform float uFloor;
vec3 take(vec2 at) { return max(texture(uImage, at).rgb - uFloor, 0.0); }
void main() {
  vec3 c = take(uv) * 0.227;
  c += (take(uv + uStep * 1.385) + take(uv - uStep * 1.385)) * 0.316;
  c += (take(uv + uStep * 3.231) + take(uv - uStep * 3.231)) * 0.0703;
  color = vec4(c, 1.0);
}`

/** Two rings of glass around the core. They bend and split what is behind them, as a lens does. */
export const GLASS = /* glsl */ `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D uScene, uGlow;
uniform mat3 uRingA, uRingB;
uniform vec3 uCenter;
uniform vec2 uLens, uSize, uPointer;
uniform vec3 uShock;
uniform float uRings, uTime, uDim, uTouch;
${SKY}
float ring(vec3 p, float radius, vec2 half2, float r) {
  vec2 q = abs(vec2(length(p.xz) - radius, p.y)) - half2;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float map(vec3 p) {
  return min(ring(uRingA * p, 1.46, vec2(0.035, 0.13), 0.035), ring(uRingB * p, 1.72, vec2(0.012, 0.05), 0.022));
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0015, -0.0015);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
vec3 behind(vec2 at) { return texture(uScene, at).rgb + texture(uGlow, at).rgb * 0.9; }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main() {
  // The wave of a click bends the whole picture as it passes.
  vec2 wide = vec2(uSize.x / uSize.y, 1.0);
  vec2 out2 = (uv - uShock.xy * 0.5 - 0.5) * wide;
  float crest = (length(out2) - uShock.z * 0.85) * 12.0;
  vec2 at = uv - normalize(out2 + 1e-5) / wide * exp(-crest * crest - uShock.z * 1.7) * 0.05;
  vec3 c = behind(at);
  // A drop of glass rides under the pointer.
  vec2 drop = (uv - uPointer * 0.5 - 0.5) * wide;
  float size = 0.115 * uTouch;
  float r = length(drop) / max(size, 1e-4);
  if (r < 1.0) {
    float curve = r * r * r;
    vec2 pull = drop / wide * (0.34 - curve * 0.75);
    vec3 through = vec3(behind(at - pull * 0.9).r, behind(at - pull).g, behind(at - pull * 1.12).b);
    float lit = smoothstep(0.74, 1.0, r);
    float side = 0.5 + 0.5 * dot(normalize(drop + 1e-5), normalize(vec2(-0.5, 0.85)));
    vec3 film = 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + side * 0.8 + r));
    c = mix(c, through * 1.1 + vec3(0.01, 0.02, 0.06) + lit * (film * 0.16 + side * side * vec3(0.5, 0.6, 0.85)), 1.0 - smoothstep(0.975, 1.0, r));
  }
  if (uRings > 0.01) {
    vec3 ray = normalize(vec3((uv * 2.0 - 1.0) / uLens, -1.0));
    // Only pixels near the rings pay for them.
    float b = dot(-uCenter, ray);
    float inner = b * b - (dot(uCenter, uCenter) - 1.86 * 1.86);
    if (inner > 0.0) {
      float t = -b - sqrt(inner);
      float end = -b + sqrt(inner);
      float edge = 1.0;
      float hit = 0.0;
      vec3 p = vec3(0.0);
      float pixel = 1.6 / (uSize.y * uLens.y);
      float best = 1e3;
      for (int i = 0; i < 56; i++) {
        vec3 q = ray * t - uCenter;
        float d = map(q);
        if (d / t < best) { best = d / t; p = q; }
        if (d < 0.0012) { hit = 1.0; break; }
        t += d * 0.92;
        if (t > end) break;
      }
      edge = max(hit, 1.0 - smoothstep(0.0, pixel, best));
      if (edge > 0.0) {
        vec3 n = normalAt(p);
        float facing = clamp(dot(n, -ray), 0.0, 1.0);
        float rim = pow(1.0 - facing, 2.6);
        vec2 bend = -n.xy * (0.05 + 0.10 * (1.0 - facing)) * vec2(uSize.y / uSize.x, 1.0);
        vec3 through = vec3(behind(uv + bend * 0.86).r, behind(uv + bend).g, behind(uv + bend * 1.18).b);
        vec3 bounce = reflect(ray, n);
        vec3 light = sky(abs(bounce.y) * 0.75) * (bounce.y < 0.0 ? 1.25 : 1.0);
        // Thin film: the colours that slide over oil, from the angle of the surface.
        vec3 film = 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + facing * 1.7 + p.y * 0.35 + uTime * 0.02));
        float spark = pow(max(dot(bounce, normalize(vec3(0.45, 0.8, 0.5))), 0.0), 60.0);
        float ember = pow(max(dot(bounce, normalize(vec3(-0.5, -0.35, 0.75))), 0.0), 22.0);
        vec3 glass = through * 1.12 + vec3(0.02, 0.035, 0.11);
        glass = mix(glass, light * 1.5 + film * 0.34, 0.16 + rim * 0.62);
        glass += spark * vec3(1.0, 0.97, 0.92) * 1.3 + ember * vec3(1.0, 0.45, 0.22) * 0.8;
        c = mix(c, glass, edge * uRings * mix(0.55, 1.0, uDim));
      }
    }
  }
  c = c / (1.0 + max(max(c.r, c.g), c.b) * 0.18);
  vec2 off = uv - 0.5;
  c *= 1.0 - dot(off, off) * 0.55;
  color = vec4(c + (hash(uv * uSize) - 0.5) / 200.0, 1.0);
}`
