import { createProgram } from './gl-program.js';
import { orbitSource } from './orbit.js';

const RETURN_SECONDS = 0.52;
const WAKE_POINTS = 6;
const ATLAS_COLUMNS = 6;
const TILE_SIZE = 144;
const ALPHA_EDGE = 112;
const CONTOUR_GRID = 32;
const crossings = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2],
  [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];

const VERTEX = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 aOrbit; // seed X, seed Y, lane, sprite index
layout(location=1) in vec4 aStyle; // size, roll, delay, duration
layout(location=2) in vec4 aFlight; // launch X/Y in clip space, arc, opacity
layout(location=3) in float aLayer;
uniform vec2 uViewport;
uniform vec2 uAtlasSize;
uniform vec3 uClock; // launch age, orbit time, orbit yaw
uniform vec3 uPose; // camera yaw, return, motion
uniform int uWake;
uniform highp sampler2D uEdges;
out vec2 vUV;
out float vOpacity;
flat out float vDepthLight;
flat out float vFace;
flat out float vType;

${orbitSource}

const vec2 corners[6] = vec2[6](
  vec2(-.5, -.5), vec2(.5, -.5), vec2(-.5, .5),
  vec2(-.5, .5), vec2(.5, -.5), vec2(.5, .5)
);

vec3 opening(vec3 orbit, float time) {
  float progress = clamp((time - aStyle.z) / aStyle.w, 0.0, 1.0);
  float arrive = 1.0 - pow(1.0 - progress, 3.2);
  float retreat = uPose.y * uPose.y * (3.0 - 2.0 * uPose.y);
  vec2 pad = aStyle.x * .91 / uViewport;
  orbit.xy = clamp(orbit.xy, vec2(-1.0 + pad.x, -.64 + pad.y * .38),
    vec2(1.0 - pad.x, 1.0 - pad.y));
  vec3 position = mix(vec3(aFlight.xy, .35), orbit, arrive * (1.0 - retreat));
  position.y += sin(progress * 3.14159265) * aFlight.z * (1.0 - retreat);
  return position;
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
  float age = uClock.x;
  float progress = clamp((age - aStyle.z) / aStyle.w, 0.0, 1.0);
  float retreat = uPose.y;
  float phase = float(gl_InstanceID) * 1.883 + aOrbit.w * .477;
  vOpacity = .0;
  vUV = corner + .5;
  vFace = 1.0;
  vDepthLight = 1.0;
  vType = aOrbit.w;
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);

  if (uWake == 1) {
    if (aLayer > 1.5 || (aLayer > .5 && gl_InstanceID % 4 != 0)) return;
    float step = float(plane) + 1.0;
    float offset = step * (.064 + .022 * fract(phase));
    if (age - offset < aStyle.z) return;
    vec3 orbit = starOrbit(aOrbit.xy, aOrbit.z, max(0.0, uClock.y - offset), uClock.z);
    vec3 center = opening(orbit, age - offset);
    float sparkle = .65 + .35 * sin(phase + step * 1.77 + uClock.y * 4.4);
    float embark = 1.0 - smoothstep(.62, .98, progress);
    float size = (2.9 + sparkle * 2.7 + embark * 2.2) * (1.0 - step * .072);
    center.xy += vec2(cos(phase + step * 5.2), sin(phase + step * 3.65))
      * step * (1.3 + embark * .58) / uViewport;
    vOpacity = (embark * .56 + .31) * (1.0 - step * .12) * (1.0 - retreat)
      * (1.0 + orbit.z * .23) * sparkle;
    gl_Position = vec4(center.xy + corner * size * 2.0 / uViewport,
      -center.z * .44 + .011, 1.0);
    return;
  }

  if (age < aStyle.z) return;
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
    textureUV = clamp(surface + inner * .022, 0.0, 1.0);
    face = corner.y + .5;
  }
  vec3 orbit = starOrbit(aOrbit.xy, aOrbit.z, uClock.y, uClock.z);
  vec3 center = opening(orbit, age);
  float arrive = smoothstep(0.0, .32, progress);
  float perspective = 1.0 + center.z * .27;
  float size = aStyle.x * perspective * mix(.43, 1.0, arrive) * (1.0 - retreat * .51);

  bool parcel = aOrbit.w == 0.0 || (aOrbit.w >= 5.0 && aOrbit.w <= 8.0);
  float thickness = parcel ? .32 : (aLayer < .5 ? .195 : .155);
  float relief = (face - .5) * thickness;
  float localYaw = (.57 * sin(phase + uClock.y * .78) +
    .38 * sin(phase * .48 + uPose.x * .8)) * mix(.63, 1.0, uPose.z);
  float localPitch = (.29 * sin(phase * 1.23 - uClock.y * .83) + orbit.z * .16)
    * mix(.73, 1.0, uPose.z);
  float roll = aStyle.y + (.12 * sin(phase + uClock.y * 1.07) + orbit.z * .13) * uPose.z;
  roll += sin(progress * 3.14159265) * aStyle.y * .8 * uPose.z;
  float taper = mix(.92, 1.0, face);
  vec2 planePoint = (surface - .5) * vec2(1.0, -1.0);
  vec3 local = rotateGift(vec3(planePoint * taper, relief), localYaw, localPitch, roll) * size;

  float tile = aOrbit.w;
  vec2 tileOrigin = vec2(mod(tile, float(${ATLAS_COLUMNS})), floor(tile / float(${ATLAS_COLUMNS}))) * float(${TILE_SIZE});
  vUV = (tileOrigin + vec2(1.35) + textureUV * float(${TILE_SIZE - 3})) / uAtlasSize;
  vFace = wall ? 2.0 : face;
  vDepthLight = mix(.69, 1.13, clamp(center.z * .52 + .49, .0, 1.0))
    * (.89 + .11 * cos(localYaw - .29) * cos(localPitch + .41));
  if (wall) {
    vec3 normal = rotateGift(vec3(-inner.x, inner.y, 0.0), localYaw, localPitch, roll);
    vDepthLight *= .57 + max(0.0, dot(normal, vec3(-.61, .68, .36))) * .31;
  }
  vOpacity = aFlight.w * smoothstep(0.0, .20, progress) * (1.0 - retreat);
  gl_Position = vec4(center.xy + local.xy * 2.0 / uViewport,
    -center.z * .44 - local.z * 1.5 / uViewport.y, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uAtlas;
uniform int uWake;
in vec2 vUV;
in float vOpacity;
flat in float vDepthLight;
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
    color = vec4(tint, alpha);
    return;
  }

  vec4 art = texture(uAtlas, vUV);
  bool wall = vFace > 1.5;
  bool front = vFace > .99;
  if (!wall && art.a < .34) discard;
  vec3 surface = art.rgb;
  if (wall) surface = mix(vec3(.41, .27, .16), surface, smoothstep(.11, .45, art.a));
  else if (!front) surface *= .64;
  color = vec4(surface * vDepthLight, (wall ? 1.0 : art.a) * vOpacity);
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

function packItems(width, height, x, y, items) {
  const data = new Float32Array(items.length * 13);
  items.forEach((item, index) => {
    const screenX = item.endX * 2 / width - 1;
    const screenY = 1 - item.endY * 2 / height;
    const lane = Math.max(-.9, Math.min(.9, (screenY - .061) * .98 + (.9 - item.layer) * .07));
    let seedX = screenX / .952;
    let seedY = -(screenY - .061 - lane * .292 - seedX * .093) / .628;
    // Account for the same perspective term as the shader when deriving the launch composition.
    for (let iteration = 0; iteration < 3; iteration++) {
      const perspective = 1 + .13 * (seedY * .92 + lane * .078);
      seedX = screenX / (.952 * perspective);
      seedY = -((screenY - .061) / perspective - lane * .292 - seedX * .093) / .628;
    }
    const edge = Math.max(1, Math.hypot(seedX, seedY) / .96);
    const angle = index * 2.39996;
    const startX = item.x ?? x + Math.cos(angle) * item.size * .1;
    const startY = item.y ?? y + Math.sin(angle) * item.size * .1;
    data.set([
      seedX / edge, seedY / edge, lane, item.type,
      item.size, item.tilt, item.start, item.duration,
      startX * 2 / width - 1, 1 - startY * 2 / height,
      (item.arc ?? 12) * 2 / height, item.opacity, item.layer,
    ], index * 13);
  });
  return data;
}

export function createOrbitGifts(gl) {
  const program = createProgram(gl, VERTEX, FRAGMENT);
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  const edgeTexture = gl.createTexture();
  const uniforms = Object.fromEntries(['uViewport', 'uAtlasSize', 'uClock', 'uPose', 'uWake', 'uAtlas', 'uEdges']
    .map(name => [name, gl.getUniformLocation(program, name)]));
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (let location = 0; location < 4; location++) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, location === 3 ? 1 : 4, gl.FLOAT, false, 52, location * 16);
    gl.vertexAttribDivisor(location, 1);
  }
  gl.bindVertexArray(null);
  gl.useProgram(program);
  gl.uniform1i(uniforms.uAtlas, 0);
  gl.uniform1i(uniforms.uEdges, 1);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, edgeTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.activeTexture(gl.TEXTURE0);

  let lastAtlas;
  let vertexCount = 0;
  let count = 0;
  let launchedAt = 0;
  let dismissedAt = null;
  let disposed = false;

  function setLayout({ width, height, x, y, items }) {
    if (disposed || width <= 0 || height <= 0) return;
    count = items.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, packItems(width, height, x, y, items), gl.DYNAMIC_DRAW);
  }

  return {
    launch({ width, height, x, y, time, atlas, items }) {
      if (disposed || !items.length) return;
      if (atlas !== lastAtlas) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
        gl.generateMipmap(gl.TEXTURE_2D);
        const outline = outlineTexture(atlas);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, edgeTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, outline.width, outline.height, 0, gl.RGBA, gl.FLOAT, outline.data);
        gl.activeTexture(gl.TEXTURE0);
        vertexCount = (outline.width + 2) * 6;
        gl.useProgram(program);
        gl.uniform2f(uniforms.uAtlasSize, atlas.width, atlas.height);
        lastAtlas = atlas;
      }
      launchedAt = time;
      dismissedAt = null;
      setLayout({ width, height, x, y, items });
    },
    dismiss(time) {
      if (count && dismissedAt === null) dismissedAt = time;
    },
    resize(layout) {
      if (count) setLayout(layout);
    },
    draw({ time, width, height, scatter, reducedMotion, yaw, orbitTime, orbitYaw }) {
      if (!count || !lastAtlas || disposed) return false;
      const retreat = dismissedAt === null ? 0 : reducedMotion ? 1 : (time - dismissedAt) / RETURN_SECONDS;
      if (retreat >= 1) {
        count = 0;
        return false;
      }
      const age = reducedMotion ? 2 : Math.max(0, time - launchedAt);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, edgeTexture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform2f(uniforms.uViewport, width, height);
      gl.uniform3f(uniforms.uClock, age, orbitTime, orbitYaw);
      gl.uniform3f(uniforms.uPose, yaw, Math.max(0, retreat), Number(!reducedMotion));
      gl.uniform1i(uniforms.uWake, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, vertexCount, count);

      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (!reducedMotion && retreat < .88 && (scatter > .08 || age < 1.1)) {
        gl.uniform1i(uniforms.uWake, 1);
        gl.depthMask(false);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, WAKE_POINTS * 6, count);
      }
      gl.depthMask(true);
      gl.disable(gl.DEPTH_TEST);
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteTexture(texture);
      gl.deleteTexture(edgeTexture);
      gl.deleteProgram(program);
    },
  };
}
