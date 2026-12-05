import {
  BufferGeometry, Camera, CustomBlending, DoubleSide, GLSL3,
  Float32BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, Mesh, OneFactor,
  OneMinusSrcAlphaFactor, Points, RawShaderMaterial, Scene, SrcAlphaFactor,
  Uint16BufferAttribute, Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { createEnvironment } from './aurora.js';
import { createOrbitGifts } from './gift-orbits.js';
import { placeGifts } from './gifts.js';
import {
  EYE_DISTANCE, RESTING_PITCH, mirrorProjectionSource, TOP_Y as TREE_TOP, WATER_Y as TREE_WATERLINE,
} from './mirror-projection.js';
import { orbitSource } from './orbit.js';
import { createPointerField, pointerFieldSource } from './pointer-field.js';

const TAU = 2 * Math.PI;
const GOLD = [1, 0.65, 0.28];
const CHAMPAGNE = [1, 0.94, 0.73];
const PINE = [0.07, 0.56, 0.37];
const JADE = [0.45, 1, 0.74];
const ICE = [0.65, 0.88, 1];
const SILVER = [0.94, 1, 0.98];
const BURST_SECONDS = 0.36;
const REPLAY_SECONDS = 4.8;
const MIN_PITCH = .23;
const TREE_HEIGHT = TREE_TOP - TREE_WATERLINE;
const LONGEST_MIRROR = TREE_HEIGHT * Math.cos(MIN_PITCH) * EYE_DISTANCE /
  (EYE_DISTANCE + TREE_HEIGHT * Math.sin(MIN_PITCH));
const LONGEST_TREE = TREE_HEIGHT / Math.sqrt(1 - (TREE_HEIGHT / EYE_DISTANCE) ** 2);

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

  for (let index = 0; index < 155; index++) {
    const height = random();
    const angle = random() * TAU;
    const radius = .036 + .058 * random();
    const light = random();
    push([Math.cos(angle) * radius, TREE_WATERLINE + .44 * height, Math.sin(angle) * radius],
      mixColor(GOLD, CHAMPAGNE, .35 + light * .65), 1.35 + light * 1.55,
      (.25 + .52 * light) * (1 - .46 * height), 2);
  }

  for (let index = 0; index < (compact ? 215 : 380); index++) {
    const light = random();
    push([random() * 2 - 1, random() * 2 - 1, 0], mixColor(ICE, CHAMPAGNE, light),
      1.1 + 4.2 * light ** 5, 0.12 + light * 0.37, 3);
  }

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
  uniform vec4 uView; // scale X/Y, lake contact clip Y, device pixel ratio
  uniform float uTreeX; // normalized horizontal anchor
  uniform float uMirrored;
  uniform vec2 uTurn;
  uniform vec2 uTilt;
  uniform vec2 uCameraRoll;
  uniform vec2 uViewport;
  uniform float uTime;
  uniform float uOrbitClock;
  uniform float uOrbitYaw;
  uniform float uScatter;
  uniform float uMotion;
  uniform vec3 uBurst;   // CSS-local X/Y, seconds since click
  uniform float uReveal;

  ${orbitSource}
  ${mirrorProjectionSource}
  vec3 alignWithCamera(vec3 point) {
    return vec3(dot(point.xz, uTurn), point.y, dot(point.xz, vec2(-uTurn.y, uTurn.x)));
  }

  vec4 projectWorld(vec3 point, float mirrored) {
    return projectLakeTree(point, vec2(1.0, 0.0), uTilt, uView, uTreeX, mirrored, uCameraRoll);
  }

  ${pointerFieldSource}

  vec4 projectResponsive(vec3 point, float phase, float strength, out float energy) {
    vec4 view = projectWorld(point, 0.0);
    vec2 moved = interact(view.xy, phase, strength * uMotion, energy);
    vec2 offset = unrollLakeCamera((moved - view.xy) / (uView.xy * view.z), uCameraRoll);
    // Transfer the pointer movement into world space so the reflection moves with it.
    point += vec3(offset.x, offset.y * uTilt.x, -offset.y * uTilt.y);
    point.y = max(point.y, lakeWaterY);
    return projectWorld(point, uMirrored);
  }

`;

const POINT_VERTEX = `
precision highp float;
precision highp int;
in vec3 position;
in vec3 aOrbit;
in vec3 aStyle;
in vec3 aColor;
uniform float uScale;
uniform float uMaxPoint;
${PROJECTION}
out vec3 vColor;
out float vAlpha;
out float vFlare;
flat out int vKind;

void main() {
  float phase = aOrbit.z;
  float kind = aStyle.z;
  if (uMirrored > .5 && kind >= 3.0) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    return;
  }

  float wave = sin(uTime * 1.55 + phase * 6.2831 + position.y * 2.0);
  float amount = winterScatter(phase, uScatter);
  vec3 world = alignWithCamera(position);
  world.xz *= 1.0 + wave * .012 * float(kind < 3.0);
  if (kind < 3.0 && amount > 0.0) {
    vec3 orbit = starOrbit(aOrbit.xy, phase * 2.0 - 1.0, uOrbitClock, uOrbitYaw);
    orbit.xy += vec2(sin(phase * 6.2831), .8) * sin(amount * 3.14159) * .12;
    world = mix(world, lakeOrbitPosition(orbit, uTilt, uView, uTreeX, uCameraRoll), amount);
  }
  if (kind < 3.0 && world.y < lakeWaterY) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    return;
  }

  float energy;
  vec4 view = projectResponsive(world, phase, float(kind < 3.0), energy);
  float size = aStyle.x * uScale * mix(view.z, 1.0, amount);
  float alpha = aStyle.y * (.955 + .045 * wave);
  if (kind < 3.0) {
    alpha *= 1.0 - smoothstep(-.16, .13, position.y - (uReveal * 5.67 - 2.47));
    if (kind == 1.0) {
      float hot = pow(.5 + .5 * sin(position.y * 6.0 - uTime * 3.05), 7.0);
      alpha *= 1.0 + hot * .72 * (1.0 - amount);
      size *= 1.0 + hot * .33 * (1.0 - amount);
    }
    size *= mix(1.0, phase * .43 + .68, amount);
  } else {
    vec2 aspect = vec2(uViewport.x / uViewport.y, 1.0);
    vec2 drift = vec2(.042 * sin(uTime * .38 + phase * 7.0) * aspect.x,
      -uTime * (.074 + phase * .085));
    view.xy = mod(position.xy + rollLakeCamera(drift, uCameraRoll) / aspect + 1.0, 2.0) - 1.0;
    view.w = .52 + phase * .36;
  }

  if (uMirrored > .5 && kind == 0.0) size *= 1.31;
  gl_Position = vec4(view.xy, -.44 * view.w, 1.0);
  gl_PointSize = clamp(size * (1.0 + energy * .24) * uView.w, 1.0, uMaxPoint);
  vColor = mix(aColor, vec3(1.0, .97, .81), energy * .42) * winterLight(view.xy, view.w, uTime, amount);
  vAlpha = min(1.0, alpha * (1.0 + energy * .65));
  vFlare = smoothstep(5.5, 10.1, aStyle.x) * (1.0 - .62 * amount);
  vKind = int(kind);
}
`;

const POINT_FRAGMENT = `
precision highp float;
precision highp int;
uniform float uMirrored;
in vec3 vColor;
in float vAlpha;
in float vFlare;
flat in int vKind;
out vec4 color;

void main() {
  vec2 p = gl_PointCoord * vec2(2.0, -2.0) + vec2(-1.0, 1.0);
  float radius = length(p);
  float aura = pow(max(1.0 - radius, 0.0), 2.48);
  float reflectedCanopy = uMirrored * float(vKind == 0);
  float core = 1.0 - smoothstep(.03, mix(.46, .54, reflectedCanopy), radius);
  float rays = max(exp(-abs(p.x) * 25.0), exp(-abs(p.y) * 25.0)) * aura * vFlare;
  color = vec4(vColor, (aura * .53 + core * .78 + rays * .62) * vAlpha);
}
`;

const STAR_VERTEX = `
precision highp float;
in vec3 position;
${PROJECTION}
out vec2 vStar;
out float vAlpha;
out float vHeight;

void main() {
  vec3 topper = vec3(0.0, ${TREE_TOP.toFixed(2)}, 0.0);
  if (uReveal < 1.0) {
    float angle = 2.22 + uReveal * 36.442475;
    float radius = 2.16 * pow(1.0 - uReveal, .87) + .035;
    vec3 moving = vec3(cos(angle) * radius, -2.41 + uReveal * 5.35, sin(angle) * radius);
    topper = mix(moving, topper, smoothstep(.9, 1.0, uReveal));
  }
  float amount = winterScatter(.53, uScatter);
  vec3 aim = lakeOrbitPosition(vec3(-.06, .08, .28), uTilt, uView, uTreeX, uCameraRoll);
  vec3 world = mix(alignWithCamera(topper), aim, amount);
  vec3 vertex = world + position * mix(.53, .21, amount);
  vec4 view = projectWorld(vertex, uMirrored);
  float clipW = 1.0 / view.z;
  gl_Position = vec4(vec3(view.xy, -.44 * view.w) * clipW, clipW);
  vStar = position.xy;
  vHeight = vertex.y - lakeWaterY;
  vAlpha = 1.0 - .63 * amount;
}
`;

const STAR_FRAGMENT = `
precision highp float;
in vec2 vStar;
in float vAlpha;
in float vHeight;
out vec4 color;

void main() {
  if (vHeight < 0.0) discard;
  float radius = length(vStar);
  float aura = pow(max(1.0 - radius, 0.0), 2.48);
  const float wedge = .6283185;
  float angle = abs(mod(atan(vStar.x, vStar.y) + wedge, 2.0 * wedge) - wedge);
  float boundary = (.61 * .248 * sin(wedge))
    / (.61 * sin(angle) + .248 * sin(wedge - angle));
  float star = 1.0 - smoothstep(boundary - .025, boundary + .016, radius);
  float rays = max(exp(-abs(vStar.x) * 65.0), exp(-abs(vStar.y) * 65.0))
    * pow(max(1.0 - radius, 0.0), 2.12);
  float facet = .56 + .30 * sin(atan(vStar.x, vStar.y) * 4.7 + radius * 3.4);
  vec3 tint = mix(vec3(1.0, .63, .23), vec3(1.0, .95, .67), facet);
  color = vec4(tint, (star * .99 + aura * .40 + rays * .30) * vAlpha);
}
`;

const RIBBON_VERTEX = `
precision highp float;
in vec3 position;
in vec3 aDirection;
in vec2 aPath;
${PROJECTION}
out float vSide;
out float vTravel;
out float vEnergy;

void main() {
  vec3 world = alignWithCamera(position);
  vec4 base = projectWorld(world, uMirrored);
  vec2 tangent = (projectWorld(alignWithCamera(position + aDirection), uMirrored).xy - base.xy) * uViewport;
  vec2 normal = normalize(vec2(-tangent.y, tangent.x));
  vec4 center = projectResponsive(world, aPath.x, .14, vEnergy);
  gl_Position = vec4(center.xy + normal * aPath.y * 3.25 / uViewport, -.44 * center.w, 1.0);
  vSide = aPath.y;
  vTravel = aPath.x;
}
`;

const RIBBON_FRAGMENT = `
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

function sceneGeometry(data, attributes) {
  const geometry = new BufferGeometry();
  const stride = Object.values(attributes).reduce((sum, size) => sum + size, 0);
  const buffer = new InterleavedBuffer(data, stride);
  let offset = 0;
  for (const [name, size] of Object.entries(attributes)) {
    geometry.setAttribute(name, new InterleavedBufferAttribute(buffer, size, offset));
    offset += size;
  }
  return geometry;
}

export function createSpectacle(canvas, { reducedMotion = false, atlas, landscapeCanvas } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, stencil: false });
  if (!gl) throw new Error('WebGL2 unavailable');
  const renderer = new WebGLRenderer({ canvas, context: gl });
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const camera = new Camera();
  camera.layers.enable(1);
  const stage = canvas.closest('#stage');
  const compact = canvas.getBoundingClientRect().width < 704 || matchMedia('(pointer: coarse)').matches;
  const pointer = createPointerField();
  const uniforms = {
    ...pointer.uniforms,
    uView: { value: new Vector4() }, uTurn: { value: new Vector2() },
    uTreeX: { value: .48 },
    uMirrored: { value: 0 },
    uTilt: { value: new Vector2() }, uViewport: { value: new Vector2() },
    uCameraRoll: { value: new Vector2(1, 0) },
    uBurst: { value: new Vector3() }, uTime: { value: 0 },
    uOrbitClock: { value: 0 }, uOrbitYaw: { value: 0 }, uScatter: { value: 0 },
    uMotion: { value: 1 }, uScale: { value: 1 }, uReveal: { value: 1 },
    uMaxPoint: { value: gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] },
  };
  const material = (vertexShader, fragmentShader) => new RawShaderMaterial({
    uniforms, vertexShader, fragmentShader, glslVersion: GLSL3,
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor,
    blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
  });
  const points = new Points(sceneGeometry(particleData(compact), {
    position: 3, aOrbit: 3, aStyle: 3, aColor: 3,
  }), material(POINT_VERTEX, POINT_FRAGMENT));
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute('position', new Float32BufferAttribute([
    -1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0,
  ], 3));
  starGeometry.setIndex([0, 1, 2, 2, 1, 3]);
  const star = new Mesh(starGeometry, material(STAR_VERTEX, STAR_FRAGMENT));
  const ribbonGeometry = sceneGeometry(ribbonData(), { position: 3, aDirection: 3, aPath: 2 });
  const indices = [];
  for (let i = 0; i < ribbonGeometry.attributes.position.count - 2; i += 2) {
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  ribbonGeometry.setIndex(new Uint16BufferAttribute(indices, 1));
  const ribbon = new Mesh(ribbonGeometry, material(RIBBON_VERTEX, RIBBON_FRAGMENT));
  const orbitGifts = createOrbitGifts();
  const environment = createEnvironment(renderer, landscapeCanvas);
  ribbon.renderOrder = 3;
  points.renderOrder = 4;
  star.renderOrder = 5;
  for (const object of [points, ribbon, star]) object.frustumCulled = false;
  for (const object of [points, ribbon, star, orbitGifts.group]) {
    object.traverse((part) => part.layers.set(1));
  }
  scene.add(environment.backdrop, orbitGifts.group, ribbon, points, star);

  let width = 1;
  let height = 1;
  let scale = 1;
  let dpr = 1;
  let foot = .555;
  let treeX = .48;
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
  let giftLayoutReady = false;
  let giftWarmup = 0;
  let yaw = 0.43;
  let targetYaw = yaw;
  let pitch = RESTING_PITCH;
  let targetPitch = pitch;
  let replayAge = REPLAY_SECONDS;
  let burstX = 0;
  let burstY = 0;
  let burstAge = BURST_SECONDS;
  const canAnimate = () => !paused && !reducedMotion && !disposed && !contextLost;

  function projectPass(frame, mirrored, density) {
    const { scale, center } = frame;
    uniforms.uView.value.set(scale * 2 / width, scale * 2 / height, center, density);
    uniforms.uScale.value = Math.max(.55, Math.min(1.25, scale / 98));
    uniforms.uMirrored.value = Number(mirrored);
    orbitGifts.update({ ...frame, mirrored });
  }

  function draw() {
    if (disposed || contextLost) return;
    const angle = yaw + elapsed * .11;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tiltCos = Math.cos(pitch);
    const tiltSin = Math.sin(pitch);
    const { x: rollCos, y: rollSin } = uniforms.uCameraRoll.value;
    const center = 1 - 2 * foot;
    const progress = replayAge / REPLAY_SECONDS;
    const reveal = progress * progress * (3 - 2 * progress);
    const orbitTime = Math.max(0, elapsed - orbitEpoch);
    const orbitYaw = yaw - orbitStartYaw;
    uniforms.uTreeX.value = treeX;
    uniforms.uTurn.value.set(cos, sin);
    uniforms.uTilt.value.set(tiltCos, tiltSin);
    uniforms.uViewport.value.set(width, height);
    uniforms.uTime.value = elapsed;
    uniforms.uOrbitClock.value = orbitTime;
    uniforms.uOrbitYaw.value = orbitYaw;
    uniforms.uScatter.value = scatter;
    uniforms.uMotion.value = Number(!reducedMotion);
    uniforms.uBurst.value.set(burstX, burstY, burstAge);
    uniforms.uReveal.value = reveal;
    const frame = {
      time: elapsed, width, height, scatter, reducedMotion, yaw,
      orbitTime, orbitYaw, center, treeX, cos, sin, tiltCos, tiltSin, rollCos, rollSin, reveal, scale,
    };

    environment.update(elapsed, foot, scatter, camera, treeX, tiltCos, tiltSin,
      scale * EYE_DISTANCE / height, rollCos, rollSin);
    camera.layers.disable(0);
    const reflection = environment.reflection;
    projectPass(frame, true, reflection.width / width);
    renderer.setRenderTarget(reflection);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    camera.layers.enable(0);
    projectPass(frame, false, dpr);
    renderer.render(scene, camera);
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
    scatter += (targetScatter - scatter) * scatterStep;
    pointer.step(delta);
    const aim = 1 - Math.exp(-delta * 7);
    yaw += (targetYaw - yaw) * aim;
    pitch += (targetPitch - pitch) * aim;
    if (Math.abs(scatter - targetScatter) < .001) scatter = targetScatter;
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
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    environment.resize(width, height);
    const aspect = width / height;
    const banked = width >= 700 && aspect >= .86;
    uniforms.uCameraRoll.value.set(banked ? Math.SQRT1_2 : 1, banked ? Math.SQRT1_2 : 0);
    stage?.classList.toggle('banked-camera', banked);
    if (banked) {
      foot = .555;
      treeX = .495;
      const rise = LONGEST_TREE * Math.SQRT1_2;
      const fall = LONGEST_MIRROR * Math.SQRT1_2;
      scale = Math.min(
        height * .101, height * (foot - .082) / rise, height * (.925 - foot) / fall,
        width * (treeX - .077) / rise, width * (.923 - treeX) / fall,
      );
    } else {
      const portrait = Math.min(1, Math.max(0, (.89 - aspect) / .35));
      foot = .535 - .007 * portrait;
      treeX = .59 - .09 * portrait;
      scale = Math.min(height * .067, width * .163, height * (.853 - foot) / LONGEST_MIRROR);
    }
    if (giftLayoutReady) stageGifts();
    draw();
  }

  function stageGifts() {
    if (disposed || contextLost || !atlas) return;
    if (giftWarmup) window.cancelIdleCallback(giftWarmup);
    giftWarmup = 0;
    const origin = { x: .5, y: .47, side: 1 };
    orbitGifts.setLayout({ width, height, atlas: atlas.get(), items: placeGifts(width, height, origin) });
    giftLayoutReady = true;
  }

  function stopOnContextLoss() {
    contextLost = true;
    updateAnimation();
  }

  canvas.addEventListener('webglcontextlost', stopOnContextLoss);
  resize();
  if (window.requestIdleCallback) {
    giftWarmup = window.requestIdleCallback(() => {
      giftWarmup = 0;
      stageGifts();
      draw();
    }, { timeout: 540 });
  } else {
    stageGifts();
    draw();
  }
  updateAnimation();

  return {
    resize,
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      if (paused) pointer.clear();
      updateAnimation();
    },
    setReducedMotion(value) {
      if (reducedMotion === value) return;
      reducedMotion = value;
      if (reducedMotion) {
        scatter = targetScatter;
        pointer.clear();
        burstAge = BURST_SECONDS;
        replayAge = REPLAY_SECONDS;
      }
      updateAnimation();
      draw();
    },
    setScatter(value) {
      if (value && !giftLayoutReady) stageGifts();
      if (value && !targetScatter && scatter < .05) {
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
    replay() {
      targetScatter = 0;
      scatter = 0;
      replayAge = canAnimate() ? 0 : REPLAY_SECONDS;
      lastFrame = performance.now();
      draw();
    },
    rotate(dx, dy) {
      targetYaw += dx * .0085;
      targetPitch = Math.max(MIN_PITCH, Math.min(.59, targetPitch + dy * .0038));
      if (!canAnimate()) {
        yaw = targetYaw;
        pitch = targetPitch;
        draw();
      }
    },
    setPointer(x, y) {
      const active = Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= width && y >= 0 && y <= height;
      if (canAnimate()) pointer.move(x, y, Number(active));
    },
    burst(x, y) {
      if (!canAnimate() || !Number.isFinite(x) || !Number.isFinite(y)) return;
      burstX = x;
      burstY = y;
      burstAge = 0;
    },
    dispose() {
      disposed = true;
      updateAnimation();
      canvas.removeEventListener('webglcontextlost', stopOnContextLoss);
      if (giftWarmup) window.cancelIdleCallback(giftWarmup);
      environment.dispose();
      orbitGifts.dispose();
      for (const object of [ribbon, points, star]) {
        object.geometry.dispose();
        object.material.dispose();
      }
      renderer.dispose();
    },
  };
}
