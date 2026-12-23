import type {HarbourScene} from '#/features/reservations/utils/harbour-scene';

import {flashAt, placesOf} from '#/features/reservations/utils/harbour-scene';
import {FRAGMENT, VERTEX} from '#/features/reservations/utils/harbour-shader';

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

/** Draws the harbour on a canvas, or null in a browser without WebGL 2. */
export const createHarbourRenderer = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('The harbour was not drawn:', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'a_corner');
  gl.vertexAttribPointer(
    gl.getAttribLocation(program, 'a_corner'),
    2,
    gl.FLOAT,
    false,
    0,
    0,
  );
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    size: at('u_size'),
    time: at('u_time'),
    horizon: at('u_horizon'),
    front: at('u_front'),
    rear: at('u_rear'),
    shift: at('u_shift'),
    clear: at('u_clear'),
    fog: at('u_fog'),
  };

  return {
    draw: (scene: HarbourScene, horizon: number, now: number) => {
      const {width, height} = canvas;
      const {first, second} = placesOf(scene.shift, horizon, width / height);
      const flash = flashAt(now);
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.size, width, height);
      // Small enough for the numbers of a phone's graphics chip.
      gl.uniform1f(uniforms.time, (now / 1000) % 1000);
      gl.uniform1f(uniforms.horizon, horizon);
      gl.uniform3f(uniforms.front, first.x, first.y, flash);
      gl.uniform3f(uniforms.rear, second.x, second.y, flash * scene.second);
      gl.uniform1f(uniforms.shift, scene.shift);
      gl.uniform1f(uniforms.clear, scene.clear);
      gl.uniform1f(uniforms.fog, scene.fog);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    release: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
};
