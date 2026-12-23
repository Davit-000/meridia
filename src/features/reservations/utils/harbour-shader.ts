/**
 * A harbour at night, seen from a boat that comes in. Two lights stand on the
 * shore, one behind the other. Whoever sees them in one line is on the safe
 * course: sailors call them leading lights.
 *
 * Lengths are parts of the height of the picture, from its middle and its top.
 */
export const VERTEX = `#version 300 es
in vec2 a_corner;
void main() { gl_Position = vec4(a_corner, 0.0, 1.0); }`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_size;
uniform float u_time;
uniform float u_horizon;
uniform vec3 u_front;  // x, y, brightness
uniform vec3 u_rear;   // x, y, brightness
uniform float u_shift; // how far the boat is off the line
uniform float u_clear; // 0 waiting, 1 the way in is lit up to the boat
uniform float u_fog;
out vec4 color;

const vec3 DEEP = vec3(0.020, 0.062, 0.096);
const vec3 HAZE = vec3(0.075, 0.190, 0.262);
const vec3 LAND = vec3(0.026, 0.062, 0.082);
const vec3 CONTOUR = vec3(0.541, 0.471, 0.271);
const vec3 FRONT = vec3(1.000, 0.450, 0.735);
const vec3 REAR = vec3(1.000, 0.835, 0.520);
const vec3 DAWN = vec3(1.000, 0.480, 0.420);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15;
}

// Hills, low at the way in and higher to both sides.
float farHills(float x) {
  x += u_shift * 0.05;
  return 0.050 + 0.150 * fbm(vec2(x * 2.6 + 4.0, 1.0)) * smoothstep(-0.10, 0.75, abs(x - 0.03) + 0.12);
}
float nearHills(float x) {
  x += u_shift * 0.13;
  float side = smoothstep(0.10, 0.62, abs(x));
  return 0.004 + side * (0.035 + 0.13 * fbm(vec2(x * 3.4 + 11.0, 5.0)));
}

// Height lines as on the chart, lit where a lamp is near.
vec3 hill(vec3 base, float above, float top, float near, vec2 p) {
  float level = above / max(top, 0.001);
  float lines = abs(fract((above + 0.022 * fbm(p * 9.0)) * 46.0) - 0.5);
  float line = smoothstep(0.10, 0.02, lines) * smoothstep(1.0, 0.8, level);
  return base + CONTOUR * line * (0.10 + 0.75 * near);
}

vec3 lamp(vec2 p, vec3 at, vec3 tint) {
  vec2 d = p - at.xy;
  float r = length(d);
  float core = smoothstep(0.0095, 0.004, r);
  float halo = 0.00115 / (r * r + 0.0009) + 0.012 / (r + 0.03);
  float rays = 0.0014 / (abs(d.y) + 0.0035) * exp(-abs(d.x) * 11.0);
  return (tint * (halo * 0.42 + rays * 0.32) + vec3(1.0, 0.96, 0.90) * core * 1.4) * at.z;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x - 0.5 * u_size.x, u_size.y - gl_FragCoord.y) / u_size.y;
  float up = u_horizon - p.y;
  vec3 c;

  float pulse = u_front.z * exp(-distance(p, u_front.xy) * 9.0)
              + u_rear.z * exp(-distance(p, u_rear.xy) * 7.0);
  float dawn = u_clear * u_clear;

  if (up > 0.0) {
    c = mix(HAZE, DEEP, smoothstep(0.0, 0.55, up));
    c += DAWN * dawn * 0.85 * exp(-up * 7.5) * exp(-abs(p.x) * 1.0) + REAR * dawn * 0.10 * exp(-up * 3.0);
    vec2 cell = floor(p * 92.0);
    float star = step(0.985, hash(cell)) * smoothstep(0.10, 0.4, up);
    float dotted = smoothstep(0.35, 0.0, length(fract(p * 92.0) - 0.5));
    c += star * dotted * (0.35 + 0.35 * sin(u_time * 1.3 + hash(cell + 3.0) * 40.0)) * (1.0 - dawn * 0.7);
    float far = farHills(p.x);
    c = mix(c, hill(mix(LAND * 1.55, HAZE, 0.22), up, far, pulse, p + vec2(u_shift * 0.05, 0.0)), clamp((far - up) * u_size.y * 0.7, 0.0, 1.0));
    float near = nearHills(p.x);
    c = mix(c, hill(LAND, up, near, pulse, p + vec2(u_shift * 0.13 + 3.0, 0.0)), clamp((near - up) * u_size.y * 0.7, 0.0, 1.0));
    // What the lamps stand on.
    float mast = step(abs(p.x - u_rear.x), 0.0016) * step(u_rear.y, p.y);
    mast = max(mast, step(abs(p.x - u_front.x), 0.0022) * step(u_front.y, p.y));
    c = mix(c, LAND * 0.5, mast * 0.9);
  } else {
    float down = -up;
    float far = 0.055 / (down + 0.010);
    vec2 sea = vec2((p.x + u_shift * 0.16) * far * 30.0, far * 42.0);
    // Far waves are smaller than a pixel, so there they run into one tone.
    float blur = smoothstep(0.004, 0.05, down);
    float swell = noise(sea * vec2(0.45, 0.8) + vec2(0.0, u_time * 0.8));
    float chop = noise(sea * vec2(1.3, 2.1) + vec2(u_time * 0.5, u_time * 1.7));
    float ripple = noise(sea * vec2(3.1, 5.7) + vec2(-u_time * 0.7, u_time * 2.6));
    // Up close the waves would grow into blobs, so finer ones break them up.
    float fine = noise(vec2((p.x + u_shift * 0.16) * 13.0, p.y * 78.0 - u_time * 1.5));
    ripple = mix(ripple, fine, smoothstep(0.10, 0.36, down) * 0.85);
    float wave = mix(0.5, swell * 0.45 + chop * 0.35 + ripple * 0.20, 0.35 + 0.65 * blur);
    c = mix(HAZE * 0.82, DEEP * 0.92, smoothstep(0.0, 0.36, down));
    c += HAZE * (wave - 0.45) * 0.34 * smoothstep(0.0, 0.12, down);
    c += DAWN * dawn * 0.42 * exp(-down * 5.0) * exp(-abs(p.x) * 1.6) * (0.5 + wave);

    float sway = (wave - 0.5) * (0.030 + down * 0.34);
    float glint = smoothstep(0.42, 0.72, chop * 0.40 + swell * 0.20 + ripple * 0.45);
    float wide = 0.010 + down * 0.085;
    float a = (p.x - u_front.x + sway) / wide;
    float b = (p.x - u_rear.x + sway * 1.15) / (wide * 1.15);
    float reach = exp(-down * 2.1);
    c += FRONT * u_front.z * exp(-a * a) * (0.14 + glint * 1.25) * reach;
    c += REAR * u_rear.z * exp(-b * b) * (0.12 + glint * 1.10) * reach;

    // The lit way in runs from the lights to the boat.
    float open = smoothstep(0.0, 0.10, u_clear * 0.85 - down);
    float lane = (p.x - u_front.x + sway * 0.8) / (0.016 + down * 0.30);
    float edge = exp(-pow(abs(lane) * 1.35, 4.0));
    c += mix(REAR, vec3(1.0, 0.90, 0.80), 0.35) * open * edge * (0.10 + glint * 0.85) * (1.0 - down * 0.9);
  }

  c += lamp(p, u_front, FRONT) + lamp(p, u_rear, REAR);
  float joined = u_clear * u_rear.z;
  float between = step(u_rear.y, p.y) * step(p.y, u_front.y);
  c += REAR * joined * between * 0.0020 / (abs(p.x - u_front.x) + 0.0022);

  float bank = fbm(vec2(p.x * 1.9 - u_time * 0.035, p.y * 4.2 + u_time * 0.012));
  float fog = u_fog * smoothstep(0.52, 0.0, abs(up - 0.06)) * smoothstep(0.18, 0.72, bank + 0.16);
  c = mix(c, vec3(0.255, 0.360, 0.420), fog * 0.86);

  c += (hash(gl_FragCoord.xy) - 0.5) * 0.012;
  color = vec4(c, 1.0);
}`;
