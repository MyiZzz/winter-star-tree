import * as THREE from 'three';
import { mirrorProjectionSource } from './mirror-projection.js';
import { orbitSource } from './orbit.js';

const branchOrnaments = new Map([
  [2, [0.65, 1.44]], [20, [0.48, 2.74]], [15, [0.35, 0.58]],
  [1, [0.23, 2.48]], [17, [0.53, 0.18]], [18, [0.29, 4.23]], [19, [0.42, 5.67]],
]);
const WAKE_POINTS = 6;
const ATLAS_COLUMNS = 6;
const TILE_SIZE = 144;
const ALPHA_EDGE = 112;
const CONTOUR_GRID = 32;
const crossings = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2],
  [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];

const VERTEX = `
precision highp float;
precision highp int;
in vec4 aOrbit; // seed X, seed Y, lane, sprite index
in vec4 aStyle; // size, roll, opacity, layer
in vec4 aBranch; // tree position and attached ornament flag
uniform vec2 uViewport;
uniform vec2 uAtlasSize;
uniform vec3 uClock; // scene time, orbit time, orbit yaw
uniform vec3 uPose; // camera yaw, scatter, motion
uniform vec3 uTreeView;
uniform vec4 uTreeAxes;
uniform vec2 uCameraRoll;
uniform float uTreeX;
uniform float uMirrored;
uniform float uReveal;
uniform int uWake;
uniform highp sampler2D uEdges;
out vec2 vUV;
out float vOpacity;
flat out float vDepthLight;
flat out vec3 vSceneLight;
flat out float vFace;
flat out float vType;

${orbitSource}
${mirrorProjectionSource}

const vec2 corners[6] = vec2[6](
  vec2(-.5, -.5), vec2(.5, -.5), vec2(-.5, .5),
  vec2(-.5, .5), vec2(.5, -.5), vec2(.5, .5)
);
// Relief follows the atlas order. Illustrated boxes already show their own sides.
const float thicknesses[21] = float[21](
  .093, .070, .103, .052, .047,
  .093, .093, .093, .093,
  .107, .084, .056, .045, .044, .069,
  .039, .062, .076, .041, .045, .092
);

vec4 giftView(vec3 world, float mirrored) {
  return projectLakeTree(world, vec2(1.0, 0.0), uTreeAxes.zw,
    vec4(uTreeView, 1.0), uTreeX, mirrored, uCameraRoll);
}

vec3 giftWorldPosition(vec3 orbit, float phase, float amount) {
  vec2 turn = uTreeAxes.xy;
  vec3 branch = vec3(aBranch.x * turn.x + aBranch.z * turn.y, aBranch.y,
    aBranch.z * turn.x - aBranch.x * turn.y);
  if (amount <= 0.0) return branch;

  vec2 pad = aStyle.x * .91 / uViewport;
  orbit.xy = clamp(orbit.xy, vec2(-1.0 + pad.x, -.64 + pad.y * .38),
    vec2(1.0 - pad.x, 1.0 - pad.y));
  vec2 curl = vec2(sin(phase * 6.2831), .8) * sin(amount * 3.14159) * .12;
  orbit.xy += curl;
  vec3 destination = lakeOrbitPosition(orbit, uTreeAxes.zw, vec4(uTreeView, 1.0), uTreeX, uCameraRoll);
  return mix(branch, destination, amount);
}

vec3 rotateGift(vec3 point, float yaw, float pitch, float roll) {
  float cy = cos(yaw);
  float sy = sin(yaw);
  float cp = cos(pitch);
  float sp = sin(pitch);
  float cr = cos(roll);
  float sr = sin(roll);
  point.xz = mat2(cy, -sy, sy, cy) * point.xz;
  point.yz = mat2(cp, sp, -sp, cp) * point.yz;
  point.xy = mat2(cr, sr, -sr, cr) * point.xy;
  return point;
}

void main() {
  int plane = gl_VertexID / 6;
  vec2 corner = corners[gl_VertexID % 6];
  float phase = float(gl_InstanceID) * 1.883 + aOrbit.w * .477;
  float seed = fract(phase * .159154943);
  float amount = winterScatter(seed, uPose.y);
  float layer = aStyle.w;
  float reveal = 1.0 - smoothstep(-.12, .18, aBranch.y - (uReveal * 5.67 - 2.47));
  float presence = mix(aBranch.w * reveal, 1.0, smoothstep(.10, .61, amount));
  vOpacity = .0;
  vUV = corner + .5;
  vFace = 1.0;
  vDepthLight = 1.0;
  vSceneLight = vec3(1.0);
  vType = aOrbit.w;
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);

  if (presence < .025) return;
  float unitsPerPixel = 2.0 / (uTreeView.y * uViewport.y);
  if (uWake == 1) {
    if (layer > 1.5 || (layer > .5 && gl_InstanceID % 4 != 0)) return;
    float step = float(plane) + 1.0;
    float offset = step * (.064 + .022 * fract(phase));
    vec3 orbit = starOrbit(aOrbit.xy, aOrbit.z, max(0.0, uClock.y - offset), uClock.z);
    vec3 world = giftWorldPosition(orbit, seed, amount);
    vec4 source = giftView(world, 0.0);
    float sparkle = .65 + .35 * sin(phase + step * 1.77 + uClock.y * 4.4);
    float embark = 1.0 - smoothstep(.62, .98, amount);
    float size = (2.9 + sparkle * 2.7 + embark * 2.2) * (1.0 - step * .072);
    vec2 drift = vec2(cos(phase + step * 5.2), sin(phase + step * 3.65))
      * step * (1.3 + embark * .58) * .5;
    float worldPerPixel = unitsPerPixel / source.z;
    vec4 projected = giftView(world + vec3((drift + corner * size) * worldPerPixel, 0.0), uMirrored);
    vOpacity = (embark * .42 + .40) * (1.0 - step * .12)
      * smoothstep(.06, .35, amount) * presence * (1.0 + orbit.z * .23) * sparkle;
    vSceneLight = winterLight(source.xy, source.w, uClock.x, amount);
    gl_Position = vec4(projected.xy, -.44 * projected.w + .011, 1.0);
    return;
  }

  bool wall = plane >= 2;
  vec2 surface = vec2(corner.x + .5, .5 - corner.y);
  vec2 textureUV = surface;
  vec2 inner = vec2(0.0);
  float face = 1.0 - float(plane);
  if (wall) {
    vec4 edge = texelFetch(uEdges, ivec2(plane - 2, int(aOrbit.w)), 0);
    if (edge.x < 0.0) return;
    surface = mix(edge.xy, edge.zw, corner.x + .5);
    vec2 direction = normalize(edge.zw - edge.xy);
    inner = vec2(-direction.y, direction.x);
    textureUV = clamp(surface + inner * .034, 0.0, 1.0);
    face = corner.y + .5;
  }
  vec3 orbit = starOrbit(aOrbit.xy, aOrbit.z, uClock.y, uClock.z);
  vec3 world = giftWorldPosition(orbit, seed, amount);
  vec4 source = giftView(world, 0.0);
  float treeSize = min(aStyle.x * .68, uTreeView.y * uViewport.y * .218);
  float sizeLimit = min(uViewport.x * .16, uViewport.y * .115);
  float orbitSize = min(sizeLimit, aStyle.x * (1.0 + orbit.z * .16));
  // The same solid is rendered in both passes. Size from the real object's camera.
  float size = unitsPerPixel * mix(treeSize, orbitSize / source.z, amount);
  // Keep the entire rotating contour above the surface, even for low orbital rays.
  world.y = max(world.y, lakeWaterY + .73 * size + .025);

  float relief = (face - .5) * thicknesses[int(aOrbit.w)];
  float freeYaw = .26 * sin(phase + uClock.y * .57) + .16 * sin(phase * .48 + uPose.x * .63);
  float localYaw = mix(sin(phase * .33 + atan(uTreeAxes.y, uTreeAxes.x)) * .33, freeYaw, amount);
  float localPitch = (.12 * sin(phase * 1.23 - uClock.y * .66) + orbit.z * .076)
    * mix(.73, 1.0, uPose.z);
  float roll = aStyle.y + (.058 * sin(phase + uClock.y * .79) + orbit.z * .045) * uPose.z;
  roll += sin(amount * 3.14159265) * aStyle.y * .50 * uPose.z;
  float taper = mix(.98, 1.0, face);
  vec2 planePoint = (surface - .5) * vec2(1.0, -1.0);
  vec3 local = rotateGift(vec3(planePoint * taper, relief), localYaw, localPitch, roll) * size;
  vec4 projected = giftView(world + local, uMirrored);

  float tile = aOrbit.w;
  vec2 tileOrigin = vec2(mod(tile, float(${ATLAS_COLUMNS})), floor(tile / float(${ATLAS_COLUMNS}))) * float(${TILE_SIZE});
  vUV = (tileOrigin + vec2(1.35) + textureUV * float(${TILE_SIZE - 3})) / uAtlasSize;
  vFace = wall ? 2.0 : face;
  vDepthLight = mix(.81, 1.05, clamp(source.w * .52 + .49, .0, 1.0))
    * (.94 + .06 * cos(localYaw - .29) * cos(localPitch + .41));
  if (wall) {
    vec3 normal = rotateGift(vec3(-inner.x, inner.y, 0.0), localYaw, localPitch, roll);
    vDepthLight *= .64 + max(0.0, dot(normal, vec3(-.61, .68, .36))) * .24;
  }
  vOpacity = mix(.97, aStyle.z, amount) * presence;
  vSceneLight = mix(winterLight(source.xy, source.w, uClock.x, amount), vec3(.88, .96, 1.02), .36);
  gl_Position = vec4(projected.xy, -.44 * projected.w, 1.0);
}
`;

const FRAGMENT = `
precision highp float;
precision highp int;
uniform sampler2D uAtlas;
uniform int uWake;
in vec2 vUV;
in float vOpacity;
flat in float vDepthLight;
flat in vec3 vSceneLight;
flat in float vFace;
flat in float vType;
out vec4 color;

void main() {
  if (vOpacity < .024) discard;
  if (uWake == 1) {
    vec2 d = vUV * 2.0 - 1.0;
    float dist = length(d);
    float ash = 1.0 - smoothstep(0.0, .96, dist);
    float rays = exp(-min(abs(d.x), abs(d.y)) * 27.0) * ash;
    float alpha = (.77 * ash * ash + rays * .24) * vOpacity;
    vec3 tint = mod(vType, 4.0) < 1.0 ? vec3(.72, .98, .91) : vec3(1.0, .85, .54);
    color = vec4(tint * vSceneLight, alpha);
    return;
  }

  vec4 art = texture(uAtlas, vUV);
  bool wall = vFace > 1.5;
  bool front = vFace > .99;
  if (!wall && art.a < .34) discard;
  float luminance = dot(art.rgb, vec3(.2126, .7152, .0722));
  vec3 surface = mix(art.rgb, vec3(luminance), wall ? .32 : .09);
  if (wall) surface = mix(vec3(.10, .14, .17), surface, smoothstep(.21, .67, art.a));
  else if (!front) surface *= .76;
  color = vec4(surface * vDepthLight * vSceneLight, (wall ? 1.0 : art.a) * vOpacity);
}
`;

function outlineTexture(atlas) {
  const pixels = atlas.getContext('2d').getImageData(0, 0, atlas.width, atlas.height).data;
  const tiles = ATLAS_COLUMNS * Math.floor(atlas.height / TILE_SIZE);
  const allEdges = [];
  let width = 1;
  for (let tile = 0; tile < tiles; tile++) {
    const left = tile % ATLAS_COLUMNS * TILE_SIZE;
    const top = Math.floor(tile / ATLAS_COLUMNS) * TILE_SIZE;
    function alpha(x, y) {
      if (x < 0 || x > 1 || y < 0 || y > 1) return 0;
      const px = left + Math.round(1.35 + x * (TILE_SIZE - 3));
      const py = top + Math.round(1.35 + y * (TILE_SIZE - 3));
      return pixels[(py * atlas.width + px) * 4 + 3];
    }

    const gridSize = CONTOUR_GRID + 1;
    const values = new Uint8Array(gridSize * gridSize);
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        values[y * gridSize + x] = alpha(x / CONTOUR_GRID, y / CONTOUR_GRID);
      }
    }

    const edges = [];
    for (let y = 0; y < CONTOUR_GRID; y++) {
      for (let x = 0; x < CONTOUR_GRID; x++) {
        const index = y * gridSize + x;
        const points = [values[index], values[index + 1], values[index + gridSize + 1], values[index + gridSize]];
        const mask = points.reduce((bits, sample, corner) => bits | (Number(sample > ALPHA_EDGE) << corner), 0);
        const sides = crossings[mask];
        if (!sides.length) continue;
        function crossing(side) {
          const next = (side + 1) % 4;
          const t = (ALPHA_EDGE - points[side]) / (points[next] - points[side]);
          const across = side === 0 ? t : side === 1 ? 1 : side === 2 ? 1 - t : 0;
          const down = side === 0 ? 0 : side === 1 ? t : side === 2 ? 1 : 1 - t;
          return [(x + across) / CONTOUR_GRID, (y + down) / CONTOUR_GRID];
        }
        for (let side = 0; side < sides.length; side += 2) {
          const start = crossing(sides[side]);
          const end = crossing(sides[side + 1]);
          const dx = end[0] - start[0];
          const dy = end[1] - start[1];
          const length = Math.hypot(dx, dy);
          if (!length) continue;
          const mx = (start[0] + end[0]) * .5;
          const my = (start[1] + end[1]) * .5;
          const nx = -.021 * dy / length;
          const ny = .021 * dx / length;
          if (alpha(mx + nx, my + ny) >= alpha(mx - nx, my - ny)) edges.push(...start, ...end);
          else edges.push(...end, ...start);
        }
      }
    }
    allEdges.push(edges);
    width = Math.max(width, edges.length / 4);
  }

  const data = new Float32Array(width * tiles * 4).fill(-1);
  allEdges.forEach((edges, tile) => data.set(edges, tile * width * 4));
  return { data, width, height: tiles };
}

function packItems(height, items) {
  const fixed = [];
  const interior = [];
  const attachedTypes = new Set();
  items.forEach((item) => {
    const anchor = branchOrnaments.get(item.type);
    if (anchor && !attachedTypes.has(item.type)) {
      fixed.push({ item, anchor });
      attachedTypes.add(item.type);
    } else {
      interior.push({ item });
    }
  });
  const ordered = [...fixed, ...interior];
  const data = new Float32Array(ordered.length * 12);
  ordered.forEach(({ item, anchor }, index) => {
    const screenY = 1 - item.endY * 2 / height;
    const [t, angle] = anchor ?? [Math.max(.12, Math.min(.75, .37 + screenY * .64)), index * 2.39996];
    const radius = 2.22 * (1 - t) ** .87 * (anchor ? .92 : .39 + .38 * ((index * .618) % 1));
    data.set([
      ...item.orbit, item.type,
      item.size, item.tilt, item.opacity, item.layer,
      Math.cos(angle) * radius, t * 5.34 - 2.50, Math.sin(angle) * radius, Number(Boolean(anchor)),
    ], index * 12);
  });
  return { data, ornamentCount: fixed.length };
}

function giftGeometry(buffer, vertexCount) {
  const geometry = new THREE.InstancedBufferGeometry();
  // Three uses the position count for the draw. The shader builds positions from gl_VertexID.
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3));
  geometry.setAttribute('aOrbit', new THREE.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute('aStyle', new THREE.InterleavedBufferAttribute(buffer, 4, 4));
  geometry.setAttribute('aBranch', new THREE.InterleavedBufferAttribute(buffer, 4, 8));
  geometry.instanceCount = 0;
  return geometry;
}

export function createOrbitGifts() {
  const uniforms = {
    uViewport: { value: new THREE.Vector2() },
    uAtlasSize: { value: new THREE.Vector2() },
    uClock: { value: new THREE.Vector3() },
    uPose: { value: new THREE.Vector3() },
    uTreeView: { value: new THREE.Vector3() },
    uTreeAxes: { value: new THREE.Vector4() },
    uCameraRoll: { value: new THREE.Vector2(1, 0) },
    uTreeX: { value: 0.5 },
    uMirrored: { value: 0 },
    uReveal: { value: 1 },
    uAtlas: { value: null },
    uEdges: { value: null },
  };
  const material = {
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    glslVersion: THREE.GLSL3,
    transparent: true,
    depthTest: true,
    depthFunc: THREE.LessEqualDepth,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    toneMapped: false,
  };
  const solid = new THREE.Mesh(undefined, new THREE.RawShaderMaterial({
    ...material,
    uniforms: { ...uniforms, uWake: { value: 0 } },
    depthWrite: true,
  }));
  const wakes = new THREE.Mesh(undefined, new THREE.RawShaderMaterial({
    ...material,
    uniforms: { ...uniforms, uWake: { value: 1 } },
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  }));
  solid.renderOrder = 1;
  wakes.renderOrder = 2;
  solid.frustumCulled = false;
  wakes.frustumCulled = false;
  const group = new THREE.Group();
  group.add(solid, wakes);
  group.visible = false;

  let atlasImage;
  let buffer;
  let vertexCount = 0;
  let count = 0;
  let ornamentCount = 0;
  let disposed = false;

  return {
    group,
    setLayout({ height, atlas, items }) {
      if (disposed || !items.length) return;
      const atlasChanged = atlasImage !== atlas;
      if (atlasChanged) {
        const outline = outlineTexture(atlas);
        const texture = new THREE.CanvasTexture(atlas);
        texture.flipY = false;
        const edges = new THREE.DataTexture(outline.data, outline.width, outline.height, THREE.RGBAFormat, THREE.FloatType);
        edges.needsUpdate = true;
        uniforms.uAtlas.value?.dispose();
        uniforms.uEdges.value?.dispose();
        uniforms.uAtlas.value = texture;
        uniforms.uEdges.value = edges;
        uniforms.uAtlasSize.value.set(atlas.width, atlas.height);
        atlasImage = atlas;
        vertexCount = (outline.width + 2) * 6;
      }
      const layout = packItems(height, items);
      count = items.length;
      ornamentCount = layout.ornamentCount;
      if (atlasChanged || buffer?.array.length !== layout.data.length) {
        solid.geometry.dispose();
        wakes.geometry.dispose();
        buffer = new THREE.InstancedInterleavedBuffer(layout.data, 12).setUsage(THREE.DynamicDrawUsage);
        solid.geometry = giftGeometry(buffer, vertexCount);
        wakes.geometry = giftGeometry(buffer, WAKE_POINTS * 6);
      } else {
        buffer.array = layout.data;
        buffer.needsUpdate = true;
      }
    },
    update({ time, width, height, scatter, reducedMotion, yaw, orbitTime, orbitYaw, scale, center, treeX, cos, sin, tiltCos, tiltSin, rollCos, rollSin, reveal, mirrored }) {
      const visibleCount = scatter < .08 ? ornamentCount : count;
      group.visible = Boolean(visibleCount && atlasImage && !disposed);
      if (!group.visible) return;
      uniforms.uViewport.value.set(width, height);
      uniforms.uClock.value.set(time, orbitTime, orbitYaw);
      uniforms.uPose.value.set(yaw, scatter, Number(!reducedMotion));
      uniforms.uTreeView.value.set(scale * 2 / width, scale * 2 / height, center);
      uniforms.uTreeAxes.value.set(cos, sin, tiltCos, tiltSin);
      uniforms.uCameraRoll.value.set(rollCos, rollSin);
      uniforms.uTreeX.value = treeX;
      uniforms.uMirrored.value = Number(mirrored);
      uniforms.uReveal.value = reveal;
      solid.geometry.instanceCount = visibleCount;
      wakes.visible = !reducedMotion && scatter > .10;
      wakes.geometry.instanceCount = count;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.visible = false;
      uniforms.uAtlas.value?.dispose();
      uniforms.uEdges.value?.dispose();
      for (const mesh of group.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
