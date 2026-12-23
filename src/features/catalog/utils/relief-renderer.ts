import type {ChartView} from '#/features/catalog/utils/relief-camera';

import {CORNER, reliefMesh} from '#/features/catalog/utils/relief';
import {EYE_DISTANCE, MIDDLE} from '#/features/catalog/utils/relief-camera';

/** The most lights the shader takes: one for each instrument, and the AI's own. */
export const MAX_LIGHTS = 16;

const VERTEX = `#version 300 es
layout(location=0) in vec4 place;   // x, y, z, distance to the coast
layout(location=1) in vec4 ground;  // distance to the river, slope, tree
uniform vec4 look;    // x, y, zoom, yaw
uniform vec2 pose;    // tilt, relief
uniform vec4 window;  // left, top, width, height, in the units of the chart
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
uniform vec3 paper, ink, shallow, shoal, ground, contour, river, wood, accent;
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

  if (coast < 0.0 && land.w < 0.5) {
    float out_ = -coast;
    float swell = 3.0 * relief * (noise(spot * 0.03 + time * 0.12) - 0.5);
    float edge = fwidth(out_);
    float first = 1.0 - smoothstep(17.0 - edge, 17.0 + edge, out_ + swell);
    float second = 1.0 - smoothstep(44.0 - edge, 44.0 + edge, out_ + swell * 2.0);
    tone = mix(shoal, shallow, first);
    // Waves run towards the shore and die out at sea.
    float wave = out_ * 0.085 + time * 0.16 + 0.5 * noise(spot * 0.022);
    float crest = rings(wave, 0.9) * relief;
    crest *= smoothstep(0.42, 0.62, noise(spot * 0.04 + vec2(time * 0.05, 0.0)));
    float far = 1.0 - smoothstep(50.0, 125.0, out_);
    tone = mix(tone, mix(shallow, paper, second), crest * 0.85);
    solid = max(second, crest * far * 0.8);
  } else {
    vec3 normal = normalize(vec3(-land.yz * relief * (land.w > 0.5 ? 1.0 : 1.9), 1.0));
    float sun = 1.0 + 0.8 * (dot(normal, normalize(vec3(-0.6, -0.55, 0.62))) - 0.605);
    float high = smoothstep(12.0, 52.0, height) * relief;
    tone = mix(ground, contour, high * 0.42);
    float forest = 1.0 - smoothstep(40.0, 95.0, length((spot - vec2(590.0, 340.0)) / vec2(1.1, 1.0)));
    tone = mix(tone, wood, forest * 0.38 * relief);
    float snow = smoothstep(50.0, 57.0, height + 9.0 * (noise(spot * 0.12) - 0.5));
    tone = mix(tone, mix(paper, vec3(1.0), 0.6), snow * relief * 0.9);

    float level = height / 6.0;
    float dense = 1.0 - smoothstep(0.25, 0.7, fwidth(level));
    float index_ = step(abs(fract(level / 5.0 + 0.5) - 0.5), 0.09);
    float drawn = rings(level, 0.6 + 0.4 * index_);
    tone = mix(tone, contour * mix(0.92, 0.7, index_), drawn * dense * relief * 0.8);
    float water = 1.0 - smoothstep(1.9, 3.8, land.x);
    tone = mix(tone, river, water);
    if (land.w > 0.5) tone = mix(ground, wood * (0.82 + 0.02 * mod(spot.x, 9.0)), relief);
    // Shade is a little blue, as under an open sky.
    float lit = clamp(sun, 0.55, 1.25);
    tone *= mix(vec3(0.74, 0.8, 0.92), vec3(1.0), smoothstep(0.55, 1.0, lit)) * mix(0.86, 1.0, lit) * max(1.0, lit);
  }
  if (land.w < 0.5) tone = mix(tone, ink, line(coast, 0.9));

  float clear = 0.0, glow = 0.0;
  float ragged = 26.0 * (cloud(spot * 0.045 + time * 0.03) - 0.5);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    float near = distance(spot, lights[i].xy);
    clear = max(clear, lights[i].z * (1.0 - smoothstep(34.0, 78.0, near + ragged)));
    glow = max(glow, lights[i].z * (1.0 - smoothstep(0.0, 40.0, near)));
  }
  float mist = fog * (1.0 - clear);
  float thick = 0.46 + 0.36 * cloud(spot * 0.02 - time * 0.02);
  tone = mix(tone, paper, mist * thick);
  tone = mix(tone, accent, glow * 0.22);

  float ring = abs(distance(spot, ping.xy) - ping.z);
  float echo = (1.0 - smoothstep(0.0, 2.2, ring)) + 0.28 * (1.0 - smoothstep(0.0, 26.0, ping.z - distance(spot, ping.xy))) * step(distance(spot, ping.xy), ping.z);
  echo *= ping.w;
  tone = mix(tone, accent, clamp(echo, 0.0, 1.0) * 0.75);
  solid = max(solid, echo * 0.5);
  // The sea ends softly where the canvas does.
  vec2 rim = min(gl_FragCoord.xy, size - gl_FragCoord.xy) / size;
  solid *= smoothstep(0.0, 0.07, min(rim.x, rim.y));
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
  river: '--river',
  wood: '--wood',
  accent: '--primary',
};

const readColor = (style: CSSStyleDeclaration, name: string) => {
  const hex = style.getPropertyValue(name).trim().replace('#', '');
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16) / 255);
};

export type Light = Readonly<{x: number; y: number; strength: number}>;

export type ReliefFrame = Readonly<{
  view: ChartView;
  /** The part of the chart that the canvas covers. */
  window: Readonly<{left: number; top: number; width: number; height: number}>;
  time: number;
  /** 1 hides what no light is on. */
  fog: number;
  lights: ReadonlyArray<Light>;
  ping: Light & Readonly<{radius: number}>;
}>;

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

/** Draws the island on a canvas, or null in a browser without WebGL 2. */
export const createReliefRenderer = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext('webgl2', {antialias: true});
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(
      'The relief could not be drawn:',
      gl.getProgramInfoLog(program),
    );
    return null;
  }
  gl.useProgram(program);

  const {corners, triangles} = reliefMesh();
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
      CORNER.length * 4,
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
    lights: at('lights'),
    ping: at('ping'),
    size: at('size'),
  };

  return {
    readTheme: () => {
      const style = getComputedStyle(document.documentElement);
      for (const [name, variable] of Object.entries(COLORS)) {
        gl.uniform3fv(at(name), readColor(style, variable));
      }
    },
    draw: ({view, window, time, fog, lights, ping}: ReliefFrame) => {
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
