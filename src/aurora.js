import { createProgram } from './gl-program.js';

const skyDepth = 0.45;
const sampleRate = 27;

const vertexSource = `#version 300 es
out vec2 vUv;
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const skySource = `#version 300 es
precision highp float;
in vec2 vUv;
uniform float uTime;
uniform float uAspect;
out vec4 color;

float fade(float x, float a, float b, float c, float d) {
  return smoothstep(a, b, x) * (1.0 - smoothstep(c, d, x));
}

float noise(float x) {
  float i = floor(x);
  float f = fract(x);
  vec2 seed = fract(vec2(i, i + 1.0) * 0.06711056);
  vec2 hash = fract(52.9829189 * seed);
  return mix(hash.x, hash.y, f * f * (3.0 - 2.0 * f));
}

vec3 curtain(vec2 uv, float hem, float width, float light, float seed, vec3 tint) {
  float rise = hem - uv.y;
  float distanceToHem = abs(rise);
  float weft = uv.x + rise * (0.20 * sin(uv.x * 10.0 + seed) + 0.13)
    + 0.014 * sin(uv.y * 15.0 + uv.x * 7.0 + seed + uTime * 0.075);
  float scale = mix(0.78, 1.0, smoothstep(0.53, 1.3, uAspect));
  float folds = noise(weft * 22.0 * scale + seed);
  float strands = noise(weft * 91.0 * scale + seed - uTime * 0.21);
  float silk = noise(weft * 188.0 * scale + seed * 2.0 + uTime * 0.09);
  float broad = exp2(-distanceToHem / (rise > 0.0 ? width * mix(0.69, 1.29, folds) : 0.014));
  float edge = exp2(-distanceToHem / (rise > 0.0 ? 0.029 : 0.007));
  float veil = exp2(-distanceToHem * 13.0) * 0.12;
  float fibers = 0.30 + folds * 0.24 + strands * 0.34 + silk * 0.12;
  return tint * light * (broad * fibers * 0.79 + edge * folds * 0.23 + veil);
}

void main() {
  vec2 uv = vec2(vUv.x, vUv.y * ${skyDepth});
  float x = uv.x;
  float t = uTime * 0.18;
  float leftDip = (x - 0.14) * 5.25;
  float left = 0.157 + 0.176 * exp(-leftDip * leftDip) - 0.133 * x
    + 0.025 * sin(x * 14.2 + t + 0.38) + 0.013 * sin(x * 28.0 - t * 0.61);
  float rightDip = (x - 0.68) * 5.4;
  float right = 0.072 + 0.091 * exp(-rightDip * rightDip)
    + 0.024 * sin(x * 14.0 + t * 0.71) + 0.011 * sin(x * 31.0 - t);
  float violet = 0.212 - 0.117 * smoothstep(0.75, 1.04, x)
    + 0.036 * sin(x * 17.0 - t * 0.42);

  vec3 radiance = curtain(uv, left, 0.129, fade(x, 0.015, 0.17, 0.28, 0.66) * 0.52,
    4.5, vec3(0.11, 0.87, 0.57));
  radiance += curtain(uv, right, 0.115, fade(x, 0.35, 0.63, 0.90, 1.08) * 0.38,
    16.7, vec3(0.10, 0.70, 0.56));
  radiance += curtain(uv, violet, 0.074, fade(x, 0.70, 0.86, 1.0, 1.12) * 0.38,
    42.1, vec3(0.50, 0.26, 0.81));
  radiance *= 1.0 - smoothstep(0.33, 0.445, uv.y);
  color = vec4(radiance, 1.0);
}`;

const compositeSource = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSky;
uniform float uTime;
out vec4 color;

vec3 sky(float x, float y) {
  return texture(uSky, vec2(x, 1.0 - y / ${skyDepth})).rgb;
}

float fadeReflection(float depth) {
  return smoothstep(0.01, 0.13, depth) * (1.0 - smoothstep(0.43, 0.83, depth)) * 0.47;
}

void main() {
  float x = vUv.x;
  float y = vUv.y;
  vec3 light;
  if (y < ${skyDepth}) {
    light = sky(x, y);
  } else if (y > 0.675) {
    float depth = (y - 0.675) / 0.325;
    float reflected = 0.440 - depth * 0.515;
    if (reflected < 0.0) discard;
    float ripple = sin(depth * 102.0 - uTime * 0.60 + x * 10.0)
      + 0.48 * sin(depth * 173.0 + uTime * 0.37 + x * 14.0);
    float spread = 0.007 + depth * 0.025;
    float waver = x + ripple * spread * 0.58;
    light = sky(waver, reflected) * 0.46
      + (sky(waver - spread, reflected) + sky(waver + spread, reflected)) * 0.27;
    light *= (0.89 + 0.11 * ripple) * fadeReflection(depth);
  } else {
    discard;
  }
  float opacity = max(light.r, max(light.g, light.b));
  if (opacity < 0.0039) discard;
  color = vec4(light, opacity);
}`;

export function createAurora(gl) {
  const skyProgram = createProgram(gl, vertexSource, skySource);
  let compositeProgram;
  try {
    compositeProgram = createProgram(gl, vertexSource, compositeSource);
  } catch (error) {
    gl.deleteProgram(skyProgram);
    throw error;
  }
  const vao = gl.createVertexArray();
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  const skyTime = gl.getUniformLocation(skyProgram, 'uTime');
  const skyAspect = gl.getUniformLocation(skyProgram, 'uAspect');
  const compositeTime = gl.getUniformLocation(compositeProgram, 'uTime');
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D, null);

  let sampleWidth = 0;
  let sampleHeight = 0;
  let sample = -1;
  let previousAspect = 0;

  function draw({ time, width, height, pixelWidth, pixelHeight, reducedMotion }) {
    const aspect = width / height;
    const scale = Math.min(1, 576 / pixelWidth, 310 / (pixelHeight * skyDepth));
    const nextWidth = Math.max(1, Math.round(pixelWidth * scale));
    const nextHeight = Math.max(1, Math.round(pixelHeight * skyDepth * scale));
    const resized = nextWidth !== sampleWidth || nextHeight !== sampleHeight;
    const seconds = reducedMotion ? 0 : time;
    const nextSample = Math.floor(seconds * sampleRate);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);

    if (resized || sample !== nextSample || previousAspect !== aspect) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      if (resized) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, nextWidth, nextHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.bindTexture(gl.TEXTURE_2D, null);
        sampleWidth = nextWidth;
        sampleHeight = nextHeight;
      }
      gl.viewport(0, 0, sampleWidth, sampleHeight);
      gl.disable(gl.BLEND);
      gl.useProgram(skyProgram);
      gl.uniform1f(skyTime, nextSample / sampleRate);
      gl.uniform1f(skyAspect, aspect);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, pixelWidth, pixelHeight);
      gl.enable(gl.BLEND);
      sample = nextSample;
      previousAspect = aspect;
    }

    // Radiance is already premultiplied. The tree pass restores its own program and VAO.
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(compositeProgram);
    gl.uniform1f(compositeTime, seconds);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  function dispose() {
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(skyProgram);
    gl.deleteProgram(compositeProgram);
  }

  return { draw, dispose };
}
