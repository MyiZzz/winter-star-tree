import { createAurora } from './aurora.js';
import { createOrbitGifts } from './gift-orbits.js';
import { placeGifts } from './gifts.js';
import { orbitSource } from './orbit.js';
import { createProgram } from './gl-program.js';

const TAU = 2 * Math.PI;
const GOLD = [1, 0.65, 0.28];
const CHAMPAGNE = [1, 0.94, 0.73];
const PINE = [0.07, 0.56, 0.37];
const JADE = [0.45, 1, 0.74];
const ICE = [0.65, 0.88, 1];
const SILVER = [0.94, 1, 0.98];
const BURST_SECONDS = 0.82;
const REPLAY_SECONDS = 4.8;

function mixColor(start, end, amount) {
  return start.map((channel, index) => channel + (end[index] - channel) * amount);
}

function seededRandom() {
  let seed = 12961205;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed * (1 / 4294967296);
  };
}

function helix(t, offset = 0) {
  const angle = 2.22 + t * TAU * 5.8 + offset * 2.9;
  const radius = 2.16 * (1 - t) ** 0.87 + 0.035 + offset * 0.68;
  return [
    Math.cos(angle) * radius,
    -2.41 + t * 5.35 + offset + 0.022 * Math.sin(angle * 2) * (1 - t),
    Math.sin(angle) * radius,
  ];
}

function particleData(compact) {
  const random = seededRandom();
  const needleCount = compact ? 13200 : 22400;
  const particles = [];
  const push = (position, color, size, alpha, kind) => {
    const radial = random();
    const band = (radial - 0.74) / 0.26 * 3;
    const radius = radial < 0.74 ? 0.08 + Math.sqrt(radial / 0.74) * 0.90
      : [0.42, 0.66, 0.88][Math.floor(band)] + (band % 1 - 0.5) * 0.058;
    const phase = random();
    const arm = Math.floor(random() * 3);
    const angle = random() < 0.42
      ? arm * TAU / 3 + radius * 5.4 + (random() - 0.5) * 0.95
      : random() * TAU;
    particles.push(...position, Math.cos(angle) * radius, Math.sin(angle) * radius,
      phase, size, alpha, kind, ...color);
  };

  for (let index = 0; index < needleCount; index++) {
    const tierSample = random() ** 1.15 * 8;
    const tier = Math.floor(tierSample);
    const rim = index % 3 === 0;
    const tierPosition = rim ? random() ** 1.7 * 0.16 : tierSample % 1;
    const level = (tier + tierPosition) / 8;
    const angle = TAU * random();
    const tips = Math.cos(angle * 7 + tier * 1.29);
    const boughs = 0.89 + 0.12 * tips + 0.046 * Math.cos(angle * 17 + tier * 2.13);
    const shell = rim ? 0.90 + 0.11 * random()
      : 0.38 + 0.62 * random() ** 0.64;
    const sweep = 0.66 + 0.45 * (1 - tierPosition) ** 0.85;
    const radius = 2.29 * (1 - level) ** 0.87 * sweep * boughs * shell;
    const droop = 0.25 * shell ** 2 * (1 - tierPosition) * (1 - level * 0.52);
    const height = -2.42 + level * 5.31 - droop * (0.88 + 0.49 * tips)
      + 0.044 * Math.sin(angle * 11 + tier * 2.18);
    const light = random() ** 1.4;
    const ice = random();
    const frost = rim ? 0.66 + 0.33 * Math.max(0, tips) ** 1.4 : 0.18;
    const color = ice < frost ? mixColor([0.58, 0.93, 0.94], SILVER, light)
      : mixColor(PINE, JADE, light * 0.67 + (rim ? 0.23 : 0.08));
    const size = ice > (rim ? 0.972 : 0.9985) ? 4.3 + random() * 5.0
      : (rim ? 2.57 : 1.24) + 2.4 * random() ** 2.9;
    const opacity = rim ? 0.68 + 0.32 * light : 0.19 + 0.67 * light;
    push([Math.cos(angle) * radius, height, Math.sin(angle) * radius], color, size, opacity, 0);
  }

  const ribbonCount = compact ? 1950 : 3200;
  for (let index = 0; index < ribbonCount; index++) {
    const t = (index + random()) / ribbonCount;
    const offset = (random() - 0.5) * (0.16 - t * 0.08);
    const light = random();
    push(helix(t, offset), mixColor(GOLD, CHAMPAGNE, 0.42 + light * 0.58),
      1.35 + light ** 4 * 4.2, 0.26 + light * 0.52, 1);
  }

  for (let index = 0; index < 150; index++) {
    const t = 0.03 + random() * 0.88;
    const angle = random() * TAU;
    const radius = 2.08 * (1 - t) ** 0.88 * (0.78 + 0.26 * random());
    const light = random();
    const color = index % 5 === 0 ? mixColor([1, 0.51, 0.41], CHAMPAGNE, light * 0.4)
      : mixColor(GOLD, CHAMPAGNE, light);
    push([radius * Math.cos(angle), t * 5.38 - 2.48, radius * Math.sin(angle)],
      color, 3.8 + 5.5 * light ** 2, 0.62 + 0.38 * light, 2);
  }

  for (let index = 0; index < 1500; index++) {
    const dust = index >= 1200;
    const ring = [1.99, 2.60, 3.14][index % 3];
    const angle = (dust ? random() : (Math.floor(index / 3) + random() * 0.32) / 400) * TAU;
    const radius = dust ? Math.sqrt(random()) * 3.55 : ring + (random() - 0.5) * 0.018;
    const light = random();
    push([Math.cos(angle) * radius, -2.71 + (random() - 0.5) * (dust ? 0.085 : 0.024),
      Math.sin(angle) * radius],
      mixColor(JADE, CHAMPAGNE, 0.29 + light * 0.68), 1.9 + 1.7 * light ** 3,
      (dust ? 0.14 : 0.31) + 0.41 * light, 3);
  }

  for (let index = 0; index < (compact ? 215 : 380); index++) {
    const light = random();
    push([random() * 2 - 1, random() * 2 - 1, 0], mixColor(ICE, CHAMPAGNE, light),
      1.1 + 4.2 * light ** 5, 0.12 + light * 0.37, 4);
  }

  push([0, 3.06, 0], CHAMPAGNE, 1, 1, 5);
  return new Float32Array(particles);
}

function ribbonData() {
  const vertices = [];
  const divisions = 760;
  for (let index = 0; index <= divisions; index++) {
    const t = index / divisions;
    const at = helix(t);
    const before = helix(Math.max(0, (index - 1) / divisions));
    const after = helix(Math.min(1, (index + 1) / divisions));
    const direction = after.map((channel, axis) => channel - before[axis]);
    vertices.push(...at, ...direction, t, -1, ...at, ...direction, t, 1);
  }
  return new Float32Array(vertices);
}

const PROJECTION = `
  uniform vec4 uView; // scale X/Y in clip units, vertical offset, device pixel ratio
  uniform vec2 uTurn;
  uniform vec2 uTilt;
  uniform vec2 uViewport;
  uniform float uTime;
  uniform float uOrbitClock;
  uniform float uOrbitYaw;
  uniform float uScatter;
  uniform float uMotion;
  uniform vec3 uPointer; // CSS-local X/Y, influence
  uniform vec3 uBurst;   // CSS-local X/Y, seconds since click
  uniform float uReveal;

  vec3 projectTree(vec3 position) {
    float x = position.x * uTurn.x + position.z * uTurn.y;
    float z = position.z * uTurn.x - position.x * uTurn.y;
    float y = position.y * uTilt.x - z * uTilt.y;
    float perspective = 11.0 / (11.0 - z * .39);
    return vec3(vec2(x, y) * uView.xy * perspective + vec2(0.0, uView.z), perspective);
  }

  vec2 interact(vec2 clip, float phase, float strength, out float energy) {
    if (strength <= .0 || (uPointer.z < .001 && uBurst.z > .819)) {
      energy = .0;
      return clip;
    }
    vec2 pixel = (clip * vec2(.5, -.5) + .5) * uViewport;
    vec2 hoverOffset = pixel - uPointer.xy;
    float hoverDistance = length(hoverOffset);
    float radius = clamp(uViewport.y * .105, 48.0, 103.0);
    float hover = (1.0 - smoothstep(0.0, radius, hoverDistance)) * uPointer.z;
    vec2 hoverDirection = (hoverOffset + vec2(.0001)) / max(hoverDistance, .1);
    float jitter = sin(uTime * 4.8 + phase * 6.2831) * 3.6;
    vec2 movement = hoverDirection * hover * hover * (27.0 + jitter);

    vec2 clickOffset = pixel - uBurst.xy;
    float clickDistance = length(clickOffset);
    float age = uBurst.z;
    float click = (1.0 - smoothstep(0.0, radius * 1.52, clickDistance))
      * (1.0 - smoothstep(.05, .82, age));
    movement += (clickOffset + vec2(.0001)) / max(clickDistance, .1)
      * click * sin(age * 14.0) * 56.0;
    energy = (hover * .78 + click * .77) * strength;
    return clip + movement * vec2(2.0, -2.0) / uViewport * strength * uMotion;
  }
`;

const POINT_VERTEX = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aOrbit;
layout(location=2) in vec3 aStyle;
layout(location=3) in vec3 aColor;
uniform float uScale;
uniform float uMaxPoint;
${PROJECTION}
${orbitSource}
out vec3 vColor;
out float vAlpha;
out float vFlare;
flat out int vKind;

void main() {
  float phase = aOrbit.z;
  float kind = aStyle.z;
  float wave = sin(uTime * 1.55 + phase * 6.2831 + aPosition.y * 2.0);
  vec3 position = aPosition;
  position.xz *= 1.0 + wave * .012 * float(kind < 3.0);
  if (kind == 5.0 && uReveal < 1.0) {
    float angle = 2.22 + uReveal * 36.442475;
    float radius = 2.16 * pow(1.0 - uReveal, .87) + .035;
    position = vec3(cos(angle) * radius, -2.41 + uReveal * 5.35, sin(angle) * radius);
    position = mix(position, aPosition, smoothstep(.9, 1.0, uReveal));
  }
  vec3 view = projectTree(position);
  float amount = smoothstep(phase * .16, .8 + phase * .2, uScatter);
  float influence = float(kind < 3.0);
  float size = aStyle.x * uScale * mix(view.z, 1.0, amount);
  float shimmer = .77 + .23 * wave;
  float alpha = aStyle.y * (.79 + .21 * shimmer);
  float orbitDepth = 0.0;

  if (kind < 3.0) {
    if (amount > .0) {
      vec3 orbit = starOrbit(aOrbit.xy, phase * 2.0 - 1.0, uOrbitClock, uOrbitYaw);
      vec2 ribbonCurl = vec2(sin(phase * 6.2831), 0.8) * sin(amount * 3.14159) * .12;
      view.xy = mix(view.xy, orbit.xy + ribbonCurl, amount);
      orbitDepth = orbit.z * amount;
      alpha *= 1.0 + orbitDepth * .20;
    }
    alpha *= 1.0 - smoothstep(-.16, .13, aPosition.y - (uReveal * 5.67 - 2.47));
    if (kind == 1.0) {
      float hot = pow(.5 + .5 * sin(aPosition.y * 6.0 - uTime * 3.05), 7.0);
      alpha *= 1.0 + hot * .8 * (1.0 - amount);
      size *= 1.0 + hot * .33 * (1.0 - amount);
    }
    size *= mix(1.0, phase * .43 + .68, amount);
  } else if (kind == 3.0) {
    alpha *= 1.0 - .68 * amount;
  } else if (kind == 4.0) {
    view.xy = vec2(aPosition.x + .042 * sin(uTime * .38 + phase * 7.0),
      mod(aPosition.y + 1.0 - uTime * (.074 + phase * .085), 2.0) - 1.0);
    orbitDepth = .52 + phase * .36;
  } else {
    view.xy = mix(view.xy, vec2(-.06, .08), amount);
    size = mix(uScale * (60.0 + uReveal * 26.0), uScale * 26.0, amount);
    alpha *= 1.0 - .63 * amount;
    influence = .18;
  }

  float energy;
  view.xy = interact(view.xy, phase, influence, energy);
  gl_Position = vec4(view.xy, -.44 * orbitDepth, 1.0);
  gl_PointSize = clamp(size * (1.0 + energy * .32) * uView.w, 1.0, uMaxPoint);
  vColor = mix(aColor, vec3(1.0, .97, .81), energy * .57);
  vAlpha = min(1.0, alpha * (1.0 + energy * 1.06));
  vFlare = smoothstep(5.5, 10.1, aStyle.x) * (1.0 - .62 * amount);
  vKind = int(kind);
}
`;

const POINT_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec3 vColor;
in float vAlpha;
in float vFlare;
flat in int vKind;
out vec4 color;

void main() {
  vec2 p = gl_PointCoord * vec2(2.0, -2.0) + vec2(-1.0, 1.0);
  float radius = length(p);
  float aura = pow(max(1.0 - radius, 0.0), 2.48);
  if (vKind == 5) {
    const float wedge = .6283185;
    float angle = abs(mod(atan(p.x, p.y) + wedge, 2.0 * wedge) - wedge);
    float boundary = (.61 * .248 * sin(wedge))
      / (.61 * sin(angle) + .248 * sin(wedge - angle));
    float star = 1.0 - smoothstep(boundary - .026, boundary + .011, radius);
    float rays = max(exp(-abs(p.x) * 86.0), exp(-abs(p.y) * 86.0))
      * pow(max(1.0 - radius, 0.0), 2.12);
    float facet = .56 + .30 * sin(atan(p.x, p.y) * 4.7 + radius * 3.4);
    vec3 tint = mix(vec3(1.0, .64, .25), vec3(1.0, .98, .81), facet);
    color = vec4(tint, (star * .99 + aura * .42 + rays * .40) * vAlpha);
  } else {
    float core = 1.0 - smoothstep(.03, .46, radius);
    float rays = max(exp(-abs(p.x) * 25.0), exp(-abs(p.y) * 25.0)) * aura * vFlare;
    color = vec4(vColor, (aura * .53 + core * .78 + rays * .62) * vAlpha);
  }
}
`;

const RIBBON_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aDirection;
layout(location=2) in vec2 aPath;
${PROJECTION}
out float vSide;
out float vTravel;
out float vEnergy;

void main() {
  vec2 center = projectTree(aPosition).xy;
  vec2 tangent = (projectTree(aPosition + aDirection).xy - center) * uViewport;
  vec2 normal = normalize(vec2(-tangent.y, tangent.x));
  center = interact(center, aPath.x, .38, vEnergy);
  gl_Position = vec4(center + normal * aPath.y * 3.25 / uViewport, 0.0, 1.0);
  vSide = aPath.y;
  vTravel = aPath.x;
}
`;

const RIBBON_FRAGMENT = `#version 300 es
precision highp float;
in float vSide;
in float vTravel;
in float vEnergy;
uniform float uTime;
uniform float uScatter;
uniform float uReveal;
out vec4 color;

void main() {
  float core = 1.0 - smoothstep(.17, .96, abs(vSide));
  float fire = pow(.5 + .5 * sin(vTravel * 33.0 - uTime * 3.05), 8.0);
  float fade = (1.0 - smoothstep(0.01, .6, uScatter))
    * (1.0 - smoothstep(uReveal, uReveal + .012, vTravel));
  color = vec4(1.0, .83 + fire * .09, .58 + fire * .13,
    core * (.39 + .39 * fire + .36 * vEnergy) * fade);
}
`;

function createDraw(gl, program, data, attributeSizes, mode) {
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

  const stride = attributeSizes.reduce((sum, size) => sum + size, 0) * Float32Array.BYTES_PER_ELEMENT;
  let offset = 0;
  attributeSizes.forEach((size, index) => {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride, offset);
    offset += size * Float32Array.BYTES_PER_ELEMENT;
  });

  const uniforms = {};
  for (const name of ['uView', 'uTurn', 'uTilt', 'uViewport', 'uTime', 'uScatter', 'uMotion',
    'uPointer', 'uBurst', 'uScale', 'uMaxPoint', 'uReveal', 'uOrbitClock', 'uOrbitYaw']) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  return { program, vao, buffer, uniforms, mode, count: data.byteLength / stride };
}

export function createSpectacle(canvas, { reducedMotion = false, atlas } = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: true,
    stencil: false,
    powerPreference: 'default',
    premultipliedAlpha: true,
  });
  if (!gl) throw new Error('WebGL2 unavailable');

  const compact = canvas.getBoundingClientRect().width < 704 || window.matchMedia('(pointer: coarse)').matches;
  const points = createProgram(gl, POINT_VERTEX, POINT_FRAGMENT);
  let ribbonProgram;
  let aurora;
  let orbitGifts;
  try {
    ribbonProgram = createProgram(gl, RIBBON_VERTEX, RIBBON_FRAGMENT);
    aurora = createAurora(gl);
    orbitGifts = createOrbitGifts(gl);
  } catch (error) {
    gl.deleteProgram(points);
    if (ribbonProgram) gl.deleteProgram(ribbonProgram);
    aurora?.dispose();
    throw error;
  }
  const sprites = createDraw(gl, points, particleData(compact), [3, 3, 3, 3], gl.POINTS);
  const ribbon = createDraw(gl, ribbonProgram, ribbonData(), [3, 3, 2], gl.TRIANGLE_STRIP);
  const maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
  gl.clearColor(0, 0, 0, 0);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.BLEND);
  gl.useProgram(sprites.program);
  gl.uniform1f(sprites.uniforms.uMaxPoint, maxPoint);

  let width = 1;
  let height = 1;
  let scale = 1;
  let dpr = 1;
  let center = 0;
  let elapsed = 0;
  let lastFrame = 0;
  let frame = 0;
  let paused = false;
  let disposed = false;
  let contextLost = false;
  let scatter = 0;
  let targetScatter = 0;
  let orbitEpoch = 0;
  let orbitStartYaw = 0.43;
  let giftOrigin;
  let yaw = 0.43;
  let targetYaw = yaw;
  let pitch = 0.128;
  let targetPitch = pitch;
  let replayAge = REPLAY_SECONDS;
  let pointerX = 0;
  let pointerY = 0;
  let pointerPower = 0;
  let targetPointerPower = 0;
  let burstX = 0;
  let burstY = 0;
  let burstAge = BURST_SECONDS;
  let clearBurst = 0;
  const canAnimate = () => !paused && !reducedMotion && !disposed && !contextLost;

  function draw() {
    if (disposed || contextLost) return;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    aurora.draw({
      time: elapsed, width, height, pixelWidth: canvas.width, pixelHeight: canvas.height, reducedMotion,
    });
    const angle = yaw + elapsed * .11;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tiltCos = Math.cos(pitch);
    const tiltSin = Math.sin(pitch);
    const progress = replayAge / REPLAY_SECONDS;
    const reveal = progress * progress * (3 - 2 * progress);
    render(ribbon, cos, sin, tiltCos, tiltSin, reveal);
    const giftsVisible = orbitGifts.draw({
      time: elapsed, width, height, scatter, reducedMotion, yaw,
      orbitTime: Math.max(0, elapsed - orbitEpoch), orbitYaw: yaw - orbitStartYaw,
    });
    if (giftsVisible) {
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(false);
    }
    render(sprites, cos, sin, tiltCos, tiltSin, reveal);
    if (giftsVisible) {
      gl.depthMask(true);
      gl.disable(gl.DEPTH_TEST);
    }
  }

  function render(drawCall, cos, sin, tiltCos, tiltSin, reveal) {
    const u = drawCall.uniforms;
    gl.useProgram(drawCall.program);
    gl.bindVertexArray(drawCall.vao);
    gl.uniform4f(u.uView, scale * 2 / width, scale * 2 / height, center, dpr);
    gl.uniform2f(u.uTurn, cos, sin);
    gl.uniform2f(u.uTilt, tiltCos, tiltSin);
    gl.uniform2f(u.uViewport, width, height);
    gl.uniform1f(u.uTime, elapsed);
    gl.uniform1f(u.uOrbitClock, Math.max(0, elapsed - orbitEpoch));
    gl.uniform1f(u.uOrbitYaw, yaw - orbitStartYaw);
    gl.uniform1f(u.uScatter, scatter);
    gl.uniform1f(u.uMotion, Number(!reducedMotion));
    gl.uniform3f(u.uPointer, pointerX, pointerY, pointerPower);
    gl.uniform3f(u.uBurst, burstX, burstY, burstAge);
    gl.uniform1f(u.uReveal, reveal);
    gl.uniform1f(u.uScale, Math.max(.55, Math.min(1.25, scale / 98)));
    gl.drawArrays(drawCall.mode, 0, drawCall.count);
  }

  function tick(now) {
    if (!canAnimate()) {
      frame = 0;
      return;
    }
    const interval = lastFrame ? Math.max(0, (now - lastFrame) / 1000) : 0;
    const delta = Math.min(.053, interval);
    lastFrame = now;
    elapsed += delta;
    replayAge = Math.min(REPLAY_SECONDS, replayAge + interval);
    const scatterStep = 1 - Math.exp(-delta * (targetScatter ? 3.2 : 3.75));
    const pointerStep = 1 - Math.exp(-delta * (targetPointerPower ? 22 : 9));
    scatter += (targetScatter - scatter) * scatterStep;
    pointerPower += (targetPointerPower - pointerPower) * pointerStep;
    const aim = 1 - Math.exp(-delta * 7);
    yaw += (targetYaw - yaw) * aim;
    pitch += (targetPitch - pitch) * aim;
    if (Math.abs(scatter - targetScatter) < .001) scatter = targetScatter;
    if (Math.abs(pointerPower - targetPointerPower) < .004) pointerPower = targetPointerPower;
    burstAge = Math.min(BURST_SECONDS, burstAge + delta);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function updateAnimation() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    if (canAnimate()) frame = requestAnimationFrame(tick);
  }

  function resize() {
    if (disposed || contextLost) return;
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    // Cap work on large/retina canvases while keeping the projection in CSS pixels.
    dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.65 : 1.6, Math.sqrt(2_350_000 / (width * height)));
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    gl.viewport(0, 0, pixelWidth, pixelHeight);
    const narrow = width / height < .77;
    scale = Math.min(height * .109, width * (narrow ? .177 : .165));
    center = narrow ? .081 : .027;
    if (giftOrigin) {
      orbitGifts.resize({
        width, height, x: giftOrigin.x * width, y: giftOrigin.y * height,
        items: placeGifts(width, height, giftOrigin),
      });
    }
    draw();
  }

  function stopOnContextLoss() {
    contextLost = true;
    updateAnimation();
  }

  canvas.addEventListener('webglcontextlost', stopOnContextLoss);
  resize();
  updateAnimation();

  return {
    resize,
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      updateAnimation();
    },
    setReducedMotion(value) {
      if (reducedMotion === value) return;
      reducedMotion = value;
      if (reducedMotion) {
        scatter = targetScatter;
        pointerPower = targetPointerPower;
        burstAge = BURST_SECONDS;
        replayAge = REPLAY_SECONDS;
      }
      updateAnimation();
      draw();
    },
    setScatter(value) {
      if (value && !targetScatter) {
        orbitEpoch = elapsed;
        orbitStartYaw = yaw;
      }
      targetScatter = Number(Boolean(value));
      replayAge = REPLAY_SECONDS;
      if (!canAnimate()) {
        scatter = targetScatter;
        draw();
      }
    },
    launchGifts(x, y) {
      giftOrigin = {
        x: Math.max(0, Math.min(1, x / width)), y: Math.max(0, Math.min(1, y / height)),
        side: x < width / 2 ? -1 : 1,
      };
      orbitGifts.launch({
        width, height, x, y, time: elapsed, atlas: atlas.get(), items: placeGifts(width, height, giftOrigin),
      });
      if (!canAnimate()) draw();
    },
    dismissGifts() {
      giftOrigin = undefined;
      orbitGifts.dismiss(elapsed);
      if (!canAnimate()) draw();
    },
    replay() {
      targetScatter = 0;
      scatter = 0;
      replayAge = canAnimate() ? 0 : REPLAY_SECONDS;
      lastFrame = performance.now();
      draw();
    },
    rotate(dx, dy) {
      targetYaw += dx * .0085;
      targetPitch = Math.max(-.04, Math.min(.52, targetPitch + dy * .0038));
      if (!canAnimate()) {
        yaw = targetYaw;
        pitch = targetPitch;
        draw();
      }
    },
    setPointer(x, y) {
      const active = Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= width && y >= 0 && y <= height;
      if (active) {
        pointerX = x;
        pointerY = y;
      }
      targetPointerPower = Number(active);
      if (!canAnimate()) {
        pointerPower = targetPointerPower;
        draw();
      }
    },
    burst(x, y) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      burstX = x;
      burstY = y;
      burstAge = 0;
      clearTimeout(clearBurst);
      if (!canAnimate()) {
        draw();
        clearBurst = setTimeout(() => {
          burstAge = BURST_SECONDS;
          draw();
        }, 110);
      }
    },
    dispose() {
      disposed = true;
      updateAnimation();
      clearTimeout(clearBurst);
      canvas.removeEventListener('webglcontextlost', stopOnContextLoss);
      aurora.dispose();
      orbitGifts.dispose();
      for (const drawCall of [ribbon, sprites]) {
        gl.deleteBuffer(drawCall.buffer);
        gl.deleteVertexArray(drawCall.vao);
        gl.deleteProgram(drawCall.program);
      }
    },
  };
}
