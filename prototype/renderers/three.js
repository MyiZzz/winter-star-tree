import * as THREE from 'three';

const STRIDE = 8;
const TILE_SIZE = 144;
const COLUMNS = 6;
const CORNERS = [-.5, -.5, .5, -.5, -.5, .5, -.5, .5, .5, -.5, .5, .5];
const POINT_VERTEX = `
precision highp float;
uniform float pixelRatio;
uniform float maxPoint;
in vec3 position;
in float diameter;
in vec4 pigment;
out vec4 vPigment;
out float vFlare;

void main() {
  gl_Position = vec4(position.xy, -.78 * position.z, 1.0);
  gl_PointSize = clamp(diameter * pixelRatio, 1.0, maxPoint);
  vPigment = pigment;
  vFlare = smoothstep(4.5, 13.0, diameter);
}
`;

const POINT_FRAGMENT = `
precision highp float;
in vec4 vPigment;
in float vFlare;
out vec4 outputColor;

void main() {
  vec2 point = gl_PointCoord * 2.0 - 1.0;
  float distanceFromCenter = length(point);
  float edge = max(1.0 - distanceFromCenter, 0.0);
  float brightCenter = 1.0 - smoothstep(.03, .44, distanceFromCenter);
  float halo = edge * edge;
  float rays = exp(-min(abs(point.x), abs(point.y)) * 29.0) * halo * vFlare;
  float light = (.79 * brightCenter + .55 * halo + .47 * rays) * vPigment.a;
  outputColor = vec4(mix(vPigment.rgb, vec3(1.0, .97, .84), brightCenter * vFlare * .24), light);
}
`;

const GIFT_VERTEX = `
precision highp float;
in vec3 position;
in vec4 giftPose;  // x, y, signed depth, display size
in vec4 giftStyle; // tile, roll, opacity, light
uniform vec2 viewport;
uniform vec2 atlasDimensions;
uniform float elapsed;
out vec2 vUV;
out float vOpacity;
out float vLight;
out float vRelief;

const float tileSize = ${TILE_SIZE}.0;
const float tileColumns = ${COLUMNS}.0;

void main() {
  float tile = giftStyle.x;
  float phase = tile * 1.73 + float(gl_InstanceID) * .38;
  float yaw = sin(elapsed * .72 + phase) * .40;
  float pitch = cos(elapsed * .51 + phase) * .19;
  float roll = giftStyle.y;
  float parcel = float(tile == 0.0 || (tile >= 5.0 && tile <= 8.0));
  vec3 local = vec3(position.xy * (1.0 + .035 * position.z),
    position.z * mix(.07, .13, parcel));
  local.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * local.xz;
  local.yz = mat2(cos(pitch), sin(pitch), -sin(pitch), cos(pitch)) * local.yz;
  local.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * local.xy;
  local *= giftPose.w;
  gl_Position = vec4(giftPose.xy + local.xy * 2.0 / viewport,
    -.78 * giftPose.z - local.z / viewport.y, 1.0);
  vec2 tileOrigin = vec2(mod(tile, tileColumns), floor(tile / tileColumns)) * tileSize;
  vec2 uv = vec2(position.x + .5, .5 - position.y);
  vUV = (tileOrigin + 1.5 + uv * (tileSize - 3.0)) / atlasDimensions;
  vOpacity = giftStyle.z;
  vLight = giftStyle.w;
  vRelief = position.z;
}
`;

const GIFT_FRAGMENT = `
precision highp float;
uniform sampler2D sprites;
in vec2 vUV;
in float vOpacity;
in float vLight;
in float vRelief;
out vec4 outputColor;

void main() {
  vec4 art = texture(sprites, vUV);
  if (art.a < .36 || vOpacity < .025) discard;
  float shade = vRelief == 0.0 ? 1.0 : .61 + .18 * (1.0 + vRelief);
  vec3 lit = art.rgb * clamp(vLight, .29, 1.32) * shade;
  outputColor = vec4(lit, art.a * vOpacity);
}
`;

function pointGeometry(data) {
  const geometry = new THREE.BufferGeometry();
  const buffer = new THREE.InterleavedBuffer(data, STRIDE).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 3, 0));
  geometry.setAttribute('diameter', new THREE.InterleavedBufferAttribute(buffer, 1, 3));
  geometry.setAttribute('pigment', new THREE.InterleavedBufferAttribute(buffer, 4, 4));
  return { geometry, buffer };
}

function giftGeometry(data) {
  const geometry = new THREE.InstancedBufferGeometry();
  const planes = [];
  for (const depth of [0, -.5, -1]) {
    for (let i = 0; i < CORNERS.length; i += 2) planes.push(CORNERS[i], CORNERS[i + 1], depth);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(planes, 3));
  const buffer = new THREE.InstancedInterleavedBuffer(data, STRIDE).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('giftPose', new THREE.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute('giftStyle', new THREE.InterleavedBufferAttribute(buffer, 4, 4));
  geometry.instanceCount = data.length / STRIDE;
  return { geometry, buffer };
}

function updateGeometry(object, state, data, create) {
  object.visible = data.length >= STRIDE;
  if (object.visible) {
    if (state.buffer.array.length !== data.length) {
      state.geometry.dispose();
      state = create(data);
      object.geometry = state.geometry;
    } else {
      state.buffer.array = data;
      state.buffer.needsUpdate = true;
    }
  }
  return state;
}

export async function createRenderer(canvas, atlas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: false, depth: true, stencil: false,
    premultipliedAlpha: true,
  });
  renderer.setClearColor(0, 0);
  const gl = renderer.getContext();
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const texture = new THREE.CanvasTexture(atlas);
  texture.flipY = false;

  const pointsMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: POINT_VERTEX,
    fragmentShader: POINT_FRAGMENT,
    uniforms: {
      pixelRatio: { value: 1 },
      maxPoint: { value: gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const giftsMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: GIFT_VERTEX,
    fragmentShader: GIFT_FRAGMENT,
    uniforms: {
      sprites: { value: texture },
      atlasDimensions: { value: new THREE.Vector2(atlas.width, atlas.height) },
      viewport: { value: new THREE.Vector2(1, 1) },
      elapsed: { value: 0 },
    },
    transparent: true,
    depthTest: true,
    depthWrite: true,
  });

  const empty = new Float32Array(0);
  let pointState = pointGeometry(empty);
  let giftState = giftGeometry(empty);
  const points = new THREE.Points(pointState.geometry, pointsMaterial);
  const gifts = new THREE.Mesh(giftState.geometry, giftsMaterial);
  points.frustumCulled = false;
  gifts.frustumCulled = false;
  gifts.renderOrder = 0;
  points.renderOrder = 1;
  scene.add(gifts, points);

  return {
    resize(width, height, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      pointsMaterial.uniforms.pixelRatio.value = dpr;
      giftsMaterial.uniforms.viewport.value.set(width, height);
    },
    render(frame) {
      pointState = updateGeometry(points, pointState, frame.particles, pointGeometry);
      giftState = updateGeometry(gifts, giftState, frame.gifts, giftGeometry);
      giftsMaterial.uniforms.elapsed.value = frame.time;
      renderer.render(scene, camera);
    },
    dispose() {
      pointState.geometry.dispose();
      giftState.geometry.dispose();
      pointsMaterial.dispose();
      giftsMaterial.dispose();
      texture.dispose();
      renderer.dispose();
    },
  };
}
