import type {Terrain} from '#/features/trips/drawings/terrain';
import type {MapView} from '#/features/trips/drawings/relief-camera';

import {NUMBERS_PER_CORNER} from '#/features/trips/drawings/terrain';
import {EYE_DISTANCE, MIDDLE} from '#/features/trips/drawings/relief-camera';
import {startProgram} from '#/utils/webgl';

/** The most lights the shader takes: one for each stop, and the AI's own. */
const MAX_LIGHTS = 8;

const VERTEX = `#version 300 es
layout(location=0) in vec4 place;   // x, y, z, distance to the shore
layout(location=1) in vec4 ground;  // metres, slope, kind
uniform vec4 look;    // x, y, zoom, yaw
uniform vec2 pose;    // tilt, relief
uniform vec4 window;  // left, top, width, height, in the units of the drawing
out vec2 spot;
out float height;
out float coast;
out vec4 land;
const float EYE = ${EYE_DISTANCE.toFixed(1)};
void main() {
  vec2 away = place.xy - look.xy;
  float c = cos(look.w), s = sin(look.w);
  vec2 turned = vec2(away.x * c - away.y * s, away.x * s + away.y * c);
  float up = place.z * pose.y;
  float depth = EYE - (turned.y * sin(pose.x) + up * cos(pose.x));
  vec2 drawn = vec2(turned.x, turned.y * cos(pose.x) - up * sin(pose.x));
  vec2 middle = (vec2(${MIDDLE.x.toFixed(1)}, ${MIDDLE.y.toFixed(1)}) - window.xy) / window.zw;
  vec2 screen = middle * depth + drawn * look.z * EYE / window.zw;
  gl_Position = vec4(
    2.0 * screen.x - depth,
    depth - 2.0 * screen.y,
    (depth * 3200.0 - 2.0 * 3000.0 * 200.0) / 2800.0,
    depth
  );
  spot = place.xy;
  height = place.z;
  coast = place.w;
  land = ground;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 spot;
in float height;
in float coast;
in vec4 land;
uniform vec2 pose;
uniform float time;
uniform float fog;
uniform vec3 lights[${MAX_LIGHTS}];  // x, y, strength
uniform vec4 ping;                   // x, y, radius, strength
uniform vec2 size;
uniform float every;   // metres between two contour lines
uniform float ai;      // 1 while the light stands for the AI
uniform float walked;  // metres of the path behind the light
uniform float frost;   // the height in metres above which it freezes
uniform vec3 paper, ink, shallow, shoal, ground, contour, wood, accent, lamp, ice;
out vec4 color;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { return 0.6 * noise(p) + 0.3 * noise(p * 2.1) + 0.1 * noise(p * 4.3); }
/** 1 on a line where the value is 0, about this many pixels wide. */
float line(float value, float wide) {
  return 1.0 - smoothstep(wide - 0.6, wide + 0.6, abs(value) / fwidth(value));
}
/** The same on every whole number that the value passes. */
float rings(float value, float wide) {
  float away = abs(fract(value + 0.5) - 0.5) / fwidth(value);
  return 1.0 - smoothstep(wide - 0.6, wide + 0.6, away);
}

void main() {
  float relief = pose.y;
  vec3 tone;
  float solid = 1.0;

  bool isPath = land.w > 1.5;
  bool isTree = land.w > 0.7 && !isPath;
  bool isGround = !isPath && !isTree;

  if (isPath) {
    vec3 trail = mix(ink, accent, ai);
    color = vec4(coast <= walked ? trail : mix(ink, paper, mix(0.4, 0.25, ai)), 1.0);
    return;
  }
  if (coast < 0.0 && isGround) {
    float out_ = -coast;
    float swell = 3.0 * relief * (noise(spot * 0.03 + time * 0.12) - 0.5);
    float edge = fwidth(out_);
    float first = 1.0 - smoothstep(17.0 - edge, 17.0 + edge, out_ + swell);
    tone = mix(shoal, shallow, first);
    float wave = out_ * 0.085 + time * 0.16 + 0.5 * noise(spot * 0.022);
    float crest = rings(wave, 0.9) * relief;
    crest *= smoothstep(0.42, 0.62, noise(spot * 0.04 + vec2(time * 0.05, 0.0)));
    // The file knows the distance to a shore up to here.
    crest *= 1.0 - smoothstep(24.0, 30.0, out_);
    tone = mix(tone, mix(paper, shallow, 0.2), crest * 0.7);
  } else {
    vec3 normal = normalize(vec3(-land.yz * relief, 1.0));
    float sun = 1.0 + 0.95 * (dot(normal, normalize(vec3(-0.6, -0.55, 0.62))) - 0.605);
    float steep = length(land.yz);
    tone = mix(ground, contour, smoothstep(0.35, 1.3, steep) * 0.55);
    tone = mix(tone, wood, smoothstep(0.1, 0.3, land.w) * 0.45);
    float level = land.x / every;
    float dense = 1.0 - smoothstep(0.3, 0.8, fwidth(level));
    float index_ = step(abs(fract(level / 5.0 + 0.5) - 0.5), 0.09);
    float drawn = rings(level, 0.55 + 0.45 * index_);
    tone = mix(tone, contour * mix(0.9, 0.68, index_), drawn * dense * 0.75);
    if (isTree) tone = mix(ground, wood * (0.82 + 0.02 * mod(spot.x, 9.0)), relief);
    // White from the height on at which it freezes, with a ragged edge.
    float frozen = smoothstep(-14.0, 14.0, land.x + 40.0 * (cloud(spot * 0.05) - 0.5) - frost);
    tone = mix(tone, ice, frozen * (isTree ? 0.45 : 0.8));
    // Shade is a little blue, as under an open sky.
    float lit = clamp(sun, 0.5, 1.3);
    tone *= mix(vec3(0.74, 0.8, 0.92), vec3(1.0), smoothstep(0.55, 1.0, lit)) * mix(0.84, 1.0, lit) * max(1.0, lit);
  }
  if (isGround) tone = mix(tone, ink, line(coast, 0.6) * 0.45);

  float clear = 0.0, glow = 0.0;
  float ragged = 26.0 * (cloud(spot * 0.045 + time * 0.03) - 0.5);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    float near = distance(spot, lights[i].xy);
    clear = max(clear, lights[i].z * (1.0 - smoothstep(46.0, 105.0, near + ragged)));
    glow = max(glow, lights[i].z * (1.0 - smoothstep(0.0, 40.0, near)));
  }
  float mist = fog * (1.0 - clear);
  float thick = 0.46 + 0.36 * cloud(spot * 0.02 - time * 0.02);
  tone = mix(tone, paper, mist * thick);
  tone = mix(tone, mix(lamp, accent, ai), glow * mix(0.5, 0.22, ai));

  float ring = abs(distance(spot, ping.xy) - ping.z);
  float echo = (1.0 - smoothstep(0.0, 2.2, ring)) + 0.28 * (1.0 - smoothstep(0.0, 26.0, ping.z - distance(spot, ping.xy))) * step(distance(spot, ping.xy), ping.z);
  echo *= ping.w;
  tone = mix(tone, accent, clamp(echo, 0.0, 1.0) * 0.75);
  solid = max(solid, echo * 0.5);
  // The map is a piece of the world. It ends softly, and before the canvas does.
  vec2 off = abs(spot - vec2(360.0, 262.0)) / vec2(385.0, 330.0);
  solid *= 1.0 - smoothstep(0.78, 1.0, length(pow(off, vec2(3.0))));
  vec2 rim = min(gl_FragCoord.xy, size - gl_FragCoord.xy) / size;
  solid *= smoothstep(0.0, 0.05, min(rim.x, rim.y));
  color = vec4(clamp(tone, 0.0, 1.0) * solid, solid);
}`;

/** The colours of the theme, by the name the shader has for them. */
const COLORS = {
  paper: '--background',
  ink: '--foreground',
  shallow: '--secondary',
  shoal: '--muted',
  ground: '--land',
  contour: '--contour',
  wood: '--wood',
  accent: '--primary',
  lamp: '--lamp',
  ice: '--ice',
};

const readColor = (style: CSSStyleDeclaration, name: string) => {
  const hex = style.getPropertyValue(name).trim().replace('#', '');
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16) / 255);
};

type Light = Readonly<{x: number; y: number; strength: number}>;

type ReliefFrame = Readonly<{
  view: MapView;
  /** The part of the drawing that the canvas covers. */
  window: Readonly<{left: number; top: number; width: number; height: number}>;
  time: number;
  /** 1 hides what no light is on. */
  fog: number;
  /** 1 gives the light and its way the colour of the AI. */
  ai: number;
  walked: number;
  lights: ReadonlyArray<Light>;
  ping: Light & Readonly<{radius: number}>;
  frost: number;
}>;

/** Draws the terrain on a canvas, or null in a browser without WebGL 2. */
export const createReliefRenderer = (
  canvas: HTMLCanvasElement,
  {corners, triangles, contour}: Terrain,
) => {
  const gl = canvas.getContext('webgl2', {antialias: true});
  if (!gl) return null;
  const program = startProgram(gl, VERTEX, FRAGMENT);
  if (!program) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
  for (const [index, offset] of [0, 16].entries()) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(
      index,
      4,
      gl.FLOAT,
      false,
      NUMBERS_PER_CORNER * 4,
      offset,
    );
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const places = {
    look: at('look'),
    pose: at('pose'),
    window: at('window'),
    time: at('time'),
    fog: at('fog'),
    ai: at('ai'),
    lights: at('lights'),
    ping: at('ping'),
    size: at('size'),
    walked: at('walked'),
    frost: at('frost'),
  };

  gl.uniform1f(at('every'), contour);

  return {
    readTheme: () => {
      const style = getComputedStyle(canvas);
      for (const [name, variable] of Object.entries(COLORS)) {
        gl.uniform3fv(at(name), readColor(style, variable));
      }
    },
    draw: ({
      view,
      window,
      time,
      fog,
      ai,
      walked,
      lights,
      ping,
      frost,
    }: ReliefFrame) => {
      gl.uniform2f(places.size, canvas.width, canvas.height);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(places.look, view.x, view.y, view.zoom, view.yaw);
      gl.uniform2f(places.pose, view.tilt, view.relief);
      gl.uniform4f(
        places.window,
        window.left,
        window.top,
        window.width,
        window.height,
      );
      gl.uniform1f(places.time, time);
      gl.uniform1f(places.fog, fog);
      gl.uniform1f(places.ai, ai);
      gl.uniform1f(places.walked, walked);
      gl.uniform1f(places.frost, frost);
      const flat = new Float32Array(MAX_LIGHTS * 3);
      lights
        .slice(0, MAX_LIGHTS)
        .forEach(({x, y, strength}, index) =>
          flat.set([x, y, strength], index * 3),
        );
      gl.uniform3fv(places.lights, flat);
      gl.uniform4f(places.ping, ping.x, ping.y, ping.radius, ping.strength);
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_INT, 0);
    },
    /** Waits until everything is drawn, and until the shaders are ready. */
    finish: () =>
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)),
    release: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
};
