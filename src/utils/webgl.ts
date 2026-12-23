const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

/** Puts two shaders to use, or returns null where the graphics chip refuses. */
export const startProgram = (
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
) => {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('The picture was not drawn:', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  return program;
};
