import {
  BufferGeometry, CanvasTexture, Float32BufferAttribute, GLSL3, Mesh,
  NoBlending, RawShaderMaterial, Scene, Vector4, WebGLRenderTarget,
} from 'three';
import { lakeSurfaceSource } from './lake-surface.js';

const skyDepth = 0.49;
const shore = 0.655;
const sampleRate = 30;

const vertexShader = `
out vec2 vUv;
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const skySource = `
precision highp float;
in vec2 vUv;
uniform float uTime;
uniform float uAspect;
out vec4 color;

float noise(float x) {
  float i = floor(x);
  float f = fract(x);
  vec2 hash = fract(52.9829189 * fract(vec2(i, i + 1.0) * .06711056));
  return mix(hash.x, hash.y, f * f * (3.0 - 2.0 * f));
}

vec3 curtain(vec2 uv, float hem, float width, float light, float seed, vec3 tint) {
  float rise = hem - uv.y;
  float along = uv.x + rise * (.14 + .27 * sin(uv.x * 8.8 + seed))
    + .018 * sin(rise * 22.0 + uv.x * 11.0 + seed + uTime * .23);
  float scale = mix(.73, 1.0, smoothstep(.49, 1.45, uAspect));
  float pleat = noise(along * 27.0 * scale + seed);
  float ray = noise(along * 94.0 * scale + seed - uTime * .39);
  float thread = noise(along * 183.0 * scale + seed * 2.0 + uTime * .16);
  float height = width * mix(.51, 1.32, pleat) * (.86 + .28 * ray);
  float distanceToHem = abs(rise);
  float sheet = exp2(-distanceToHem / (rise > 0.0 ? height : .015));
  float hemLight = exp2(-distanceToHem / (rise > 0.0 ? .028 : .009));
  float fiber = .26 + .31 * pleat + .31 * ray + .14 * thread;
  vec3 spectrum = mix(tint, tint * vec3(1.36, .59, 1.44), smoothstep(.055, .24, rise));
  return light * (spectrum * sheet * fiber + tint * hemLight * (.08 + .14 * pleat));
}

void main() {
  vec2 uv = vec2(vUv.x, vUv.y * ${skyDepth});
  float x = uv.x;
  float t = uTime * .21;
  float wide = smoothstep(.55, 1.45, uAspect);
  float drift = .023 * sin(t * .38);
  float arch = .195 + .149 * sin(x * 5.7 + .73 + drift) * exp(-x * .52);
  float front = arch + .028 * sin(x * 13.0 + t) + .016 * sin(x * 29.0 - t * .68);
  float rear = .112 + .106 * sin(x * 5.6 + 2.75 - t * .12)
    + .024 * sin(x * 16.0 - t * .77) + .013 * sin(x * 28.0 + t * .66);
  float right = .105 + .132 * sin(x * 5.5 - 2.5 + t * .13)
    + .022 * sin(x * 17.3 - t * .76);
  float violet = .246 - .087 * smoothstep(.69, 1.13, x)
    + .035 * sin(x * 17.0 - t * .42);
  float leftLight = smoothstep(-.12, .13, x) * (1.0 - smoothstep(.42, .81, x));
  float rightLight = smoothstep(.37, .66, x);
  float lightPulse = .88 + .12 * sin(t + x * 4.4);
  vec3 radiance = curtain(uv, front, .115, leftLight * .52 * lightPulse, 4.5, vec3(.11, .86, .59));
  radiance += curtain(uv, front - .065 + .014 * sin(x * 22.0 - t), .083,
    leftLight * mix(.18, .24, wide), 9.6, vec3(.15, .70, .78));
  radiance += curtain(uv, rear, .145, .22 * (.77 + .23 * sin(7.0 * x - t * .44)),
    28.9, vec3(.21, .51, .73));
  radiance += curtain(uv, right, .120, rightLight * .37, 16.7, vec3(.12, .77, .63));
  radiance += curtain(uv, violet, .072, smoothstep(.55, .96, x) * .31,
    42.1, vec3(.49, .24, .78));
  radiance += vec3(.023, .076, .087) * exp(-11.0 * abs(uv.y - arch + .08));
  vec2 aroundTopper = (uv - vec2(.5, .145)) / vec2(.168, .104);
  radiance *= (1.0 - .29 * exp(-dot(aroundTopper, aroundTopper)))
    * (1.0 - smoothstep(.36, ${skyDepth}, uv.y));
  color = vec4(radiance, 1.0);
}`;

const compositeSource = `
precision highp float;
in vec2 vUv;
uniform sampler2D uSky;
uniform sampler2D uLand;
uniform sampler2D uReflection;
uniform float uTime;
uniform float uFoot;
uniform float uTreeSpan;
uniform float uTreeX;
uniform vec4 uReflectionProjection; // width, drop, rightward reach, perspective
uniform float uScatter;
uniform float uAspect;
out vec4 color;

vec3 sky(vec2 uv) {
  return texture(uSky, vec2(uv.x, 1.0 - uv.y / ${skyDepth})).rgb;
}

vec3 landscape(vec2 uv) {
  return texture(uLand, vec2(uv.x, 1.0 - uv.y)).rgb;
}

vec3 reflectedTree(vec2 uv) {
  return texture(uReflection, vec2(uv.x, 1.0 - uv.y)).rgb;
}

${lakeSurfaceSource}

void main() {
  vec2 uv = vUv;
  vec3 base = landscape(uv);
  if (uv.y < ${shore}) {
    color = vec4(base + sky(uv), 1.0);
    return;
  }

  float depth = uv.y - ${shore};
  vec2 lake = vec2((uv.x - .5) * uAspect, depth);
  vec4 flow = lakeSurface(lake, uTime);
  float nearWater = smoothstep(.012, .29, depth);
  float bank = smoothstep(0.0, .035, depth);
  vec2 warp = flow.xy * mix(vec2(.0025, .0014), vec2(.024, .0075), nearWater) * bank;
  float stride = (.0015 + depth * .045) / max(uAspect, .66);
  vec2 mirror = vec2(uv.x + warp.x / uAspect, ${shore} - depth * 1.68 + warp.y);
  vec2 blur = vec2(stride * 1.52, .0025 + stride * .64);
  vec3 reflected = landscape(mirror) * .54 + (landscape(mirror + blur) + landscape(mirror - blur)) * .23;
  vec3 glow = sky(mirror) * .50 + (sky(mirror + blur * 2.1) + sky(mirror - blur * 2.1)) * .25;
  float mirrorStrength = mix(.51, .21, nearWater);
  vec3 water = mix(base, reflected * vec3(.64, .91, 1.04), mirrorStrength);
  water += glow * (.65 + flow.y * .13) * vec3(.73, .96, 1.0);

  float shelf = exp(-depth * 112.0) * (.026 + .030 * sin(uv.x * 22.0 + uTime * .23));
  float waveLight = bank * mix(.44, 1.08, nearWater);
  water += vec3(.096, .235, .279) * (shelf + waveLight * (flow.z * .43 + flow.w * .86));

  vec2 offset = vec2((uv.x - uTreeX) * uAspect, uv.y - uFoot);
  float drop = uReflectionProjection.y;
  float slope = uReflectionProjection.z / drop;
  float along = offset.y / drop;
  float across = offset.x - offset.y * slope;
  if (along > 0.0 && along < 1.105 && abs(across) < .54 * uAspect * uReflectionProjection.x) {
    // Invert the perspective divide for the actual tree texture. Its base stays at the contact point.
    float perspective = uReflectionProjection.w;
    float distance = along / (1.0 + perspective * (1.0 - along));
    float narrowing = 1.0 + perspective * distance;
    float width = uReflectionProjection.x / narrowing;
    float depthScale = drop * (1.0 + perspective) / (uTreeSpan * narrowing * narrowing);
    vec2 treeMirror = vec2(uTreeX + across / (uAspect * width), uFoot - distance * uTreeSpan);
    float tip = (1.0 - smoothstep(.030, .10, abs(along - 1.0)))
      * (1.0 - smoothstep(.013, .047, abs(across)));
    float waveCut = mix(.30 + .43 * flow.z, .17, tip);
    vec2 bend = vec2((warp.x - slope * warp.y) / (uAspect * width), -warp.y / depthScale);
    treeMirror += bend * waveCut;
    vec2 treeBlur = vec2((.0009 + .007 * flow.z) / uAspect, .0012 + .0018 * along)
      * mix(1.0, .33, tip);
    vec3 tree = reflectedTree(treeMirror) * .72
      + (reflectedTree(treeMirror + treeBlur) + reflectedTree(treeMirror - treeBlur)) * .14;
    float fade = smoothstep(0.0, .21, along) * (1.0 - smoothstep(1.037, 1.105, along));
    float shimmer = .95 + .16 * flow.y + .13 * flow.z + .11 * tip;
    float strength = 1.0 - .45 * smoothstep(.12, 1.0, uScatter);
    water += tree * fade * exp2(-.29 * along) * shimmer * strength * vec3(.83, .97, 1.0);
  }
  float contact = exp2(-dot(offset * vec2(33.0, 225.0), offset * vec2(33.0, 225.0)));
  water += vec3(.042, .066, .069) * contact * (1.0 - smoothstep(.02, .35, uScatter));
  water *= 1.0 - .21 * smoothstep(.20, .351, depth);
  color = vec4(water, 1.0);
}`;

export function createEnvironment(renderer, landscapeCanvas) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(9), 3));
  const landscape = new CanvasTexture(landscapeCanvas);
  landscape.generateMipmaps = false;
  landscape.minFilter = landscape.magFilter;
  const sky = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const reflection = new WebGLRenderTarget(1, 1);
  const skyUniforms = { uTime: { value: 0 }, uAspect: { value: 1 } };
  const uniforms = {
    uTime: { value: 0 }, uFoot: { value: .77 }, uTreeSpan: { value: .62 }, uAspect: { value: 1 },
    uScatter: { value: 0 }, uTreeX: { value: .44 },
    uReflectionProjection: { value: new Vector4(.78, .18, .28, .35) },
    uSky: { value: sky.texture }, uLand: { value: landscape },
    uReflection: { value: reflection.texture },
  };

  function screen(fragmentShader, uniforms) {
    const material = new RawShaderMaterial({
      vertexShader, fragmentShader, uniforms, glslVersion: GLSL3,
      depthTest: false, depthWrite: false, blending: NoBlending,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
  }

  const skyMesh = screen(skySource, skyUniforms);
  const skyScene = new Scene();
  skyScene.add(skyMesh);
  const backdrop = screen(compositeSource, uniforms);
  let sampledFrame = -1;
  const reflectionTransform = { widthScale: .65, depthScale: .25, slope: 1 };

  return {
    backdrop,
    reflection,
    reflectionTransform,
    resize(width, height) {
      landscape.needsUpdate = true;
      const aspect = width / height;
      uniforms.uAspect.value = skyUniforms.uAspect.value = aspect;
      const skyScale = Math.min(1, 720 / width, 310 / (height * skyDepth));
      sky.setSize(Math.ceil(width * skyScale), Math.ceil(height * skyScale * skyDepth));
      const reflectionScale = Math.min(.65, 760 / width, 470 / height);
      reflection.setSize(Math.ceil(width * reflectionScale), Math.ceil(height * reflectionScale));
      sampledFrame = -1;
    },
    update(time, foot, treeSpan, scatter, skyCamera, treeX) {
      uniforms.uTime.value = time;
      uniforms.uFoot.value = foot;
      uniforms.uTreeSpan.value = treeSpan;
      uniforms.uScatter.value = scatter;
      uniforms.uTreeX.value = treeX;
      const aspect = uniforms.uAspect.value;
      const wide = Math.max(0, Math.min(1, (aspect - .55) / .66));
      const rightRoom = (.90 - treeX) * aspect;
      const drop = Math.min(Math.max(.075, .855 + .016 * wide - foot), .215, rightRoom);
      const side = Math.min(.425, aspect * .276, rightRoom);
      const right = drop + Math.max(0, side - drop) * wide;
      const perspective = .21 + .22 * wide;
      const width = .71 + .14 * wide;
      reflectionTransform.widthScale = width / (1 + perspective);
      reflectionTransform.depthScale = drop / (treeSpan * (1 + perspective));
      reflectionTransform.slope = right / drop;
      uniforms.uReflectionProjection.value.set(width, drop, right, perspective);
      const sample = Math.floor(time * sampleRate);
      if (sample === sampledFrame) return false;
      sampledFrame = sample;
      skyUniforms.uTime.value = sample / sampleRate;
      renderer.setRenderTarget(sky);
      renderer.render(skyScene, skyCamera);
      renderer.setRenderTarget(null);
      return true;
    },
    dispose() {
      geometry.dispose();
      skyMesh.material.dispose();
      backdrop.material.dispose();
      landscape.dispose();
      sky.dispose();
      reflection.dispose();
    },
  };
}
