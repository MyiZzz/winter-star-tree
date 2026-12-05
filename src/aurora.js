import {
  BufferGeometry, CanvasTexture, Float32BufferAttribute, GLSL3, Mesh,
  NoBlending, RawShaderMaterial, Scene, Vector3, WebGLRenderTarget,
} from 'three';
import { lakeSurfaceSource } from './lake-surface.js';
import { EYE_DISTANCE } from './mirror-projection.js';
import { horizonRatio as shore } from './landscape.js';

const skyDepth = 0.49;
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
uniform float uTreeX;
uniform float uScatter;
uniform float uAspect;
uniform float uReflectionLean; // lateral drift per viewport-height unit away from the tree foot
uniform vec3 uWaterCamera; // pitch cosine, sine, and focal length in viewport heights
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

const float eyeDistance = ${EYE_DISTANCE};

vec3 cameraToWorld(vec3 position, vec2 tilt) {
  return vec3(position.x, dot(position.yz, tilt), dot(position.yz, vec2(-tilt.y, tilt.x)));
}

vec3 worldToCamera(vec3 position, vec2 tilt) {
  return vec3(position.x, dot(position.yz, vec2(tilt.x, -tilt.y)), dot(position.yz, tilt.yx));
}

vec2 rayToUv(vec3 cameraRay, vec2 anchor, float focal) {
  return anchor + cameraRay.xy * vec2(1.0 / uAspect, -1.0) * focal / max(-cameraRay.z, .012);
}

void main() {
  vec2 uv = vUv;
  vec3 base = landscape(uv);
  float lakeMist = .17 * uReflectionLean * exp2(-24.0 * abs(uv.y - ${shore}));
  base = mix(base, vec3(.085, .147, .177), lakeMist);
  if (uv.y < ${shore}) {
    color = vec4(base + sky(uv), 1.0);
    return;
  }

  float depth = uv.y - ${shore};
  float focal = uWaterCamera.z;
  vec2 tilt = uWaterCamera.xy;
  vec2 anchor = vec2(uTreeX, uFoot);
  vec2 projected = (uv - anchor) * vec2(uAspect, -1.0) / focal;
  vec3 cameraRay = vec3(projected, -1.0);
  vec3 eye = vec3(0.0, eyeDistance * tilt.y, eyeDistance * tilt.x);
  vec3 viewRay = cameraToWorld(cameraRay, tilt);
  float hitDistance = eye.y / max(-viewRay.y, .025);
  vec3 waterPoint = eye + hitDistance * viewRay;
  vec4 flow = lakeSurface(waterPoint.xz * vec2(.21, -.21), depth, uTime);

  float nearWater = smoothstep(.03, .42, depth);
  float bank = smoothstep(0.0, .023, depth);
  vec2 contact = vec2((uv.x - uTreeX) * uAspect, uv.y - uFoot);
  vec2 footShape = contact * vec2(35.0, 160.0);
  float atFoot = exp2(-dot(footShape, footShape));
  float roughness = mix(.006, .0125, nearWater) * (1.0 - .67 * atFoot);
  vec3 incident = normalize(viewRay);
  vec3 meanNormal = vec3(0.0, 1.0, 0.0);
  if (uReflectionLean > 0.0 && contact.y > 0.0) {
    // Aim the mean reflected ray progressively left, so the image extends right
    // from its fixed contact. The ray's Y/Z ratio and the water hit point stay fixed.
    float side = abs(contact.x - contact.y * uReflectionLean);
    float current = smoothstep(.0, .048, contact.y) * (1.0 - smoothstep(.25, .98, side));
    vec3 guidedRay = vec3(viewRay.x + viewRay.y * tilt.x * current * uReflectionLean,
      -viewRay.y, viewRay.z);
    meanNormal = normalize(normalize(guidedRay) - incident);
  }
  vec3 normal = normalize(meanNormal + roughness * vec3(flow.x, 0.0, -flow.y));

  // A reflected viewing ray samples the virtual scene on the opposite side of the mean plane.
  vec3 reflectedRay = reflect(incident, normal);
  vec3 virtualRay = reflectedRay * vec3(1.0, -1.0, 1.0);
  float treeDistance = max(.55, waterPoint.z / max(-virtualRay.z, .04));
  // Reproject at the tree's depth so near reflections do not warp like distant sky.
  vec3 virtualTreePoint = waterPoint + virtualRay * treeDistance - eye;
  vec2 treeRay = rayToUv(worldToCamera(virtualTreePoint, tilt), anchor, focal);
  vec2 spread = vec2((.0009 + .0022 * nearWater) / uAspect, .0006 + .0008 * nearWater);
  vec3 tree = reflectedTree(treeRay) * .76
    + (reflectedTree(treeRay + spread) + reflectedTree(treeRay - spread)) * .12;
  float visibleRay = 1.0 - smoothstep(.95, 1.0, abs(treeRay.x * 2.0 - 1.0));
  visibleRay *= 1.0 - smoothstep(.97, 1.03, treeRay.y);

  // Model the painted distant range as a vertical plane through the far shore.
  float shoreRise = (uFoot - ${shore}) / focal;
  float shoreZ = eyeDistance * shoreRise / min(shoreRise * tilt.x - tilt.y, -.025);
  float ridgeDistance = (waterPoint.z - shoreZ) / max(-virtualRay.z, .025);
  vec3 virtualRidge = waterPoint + virtualRay * ridgeDistance;
  vec3 actualRidge = virtualRidge * vec3(1.0, -1.0, 1.0) - eye;
  vec2 ridgeUv = rayToUv(worldToCamera(actualRidge, tilt), anchor, focal);
  float shoreMask = 1.0 - smoothstep(${shore} - .010, ${shore} + .018, ridgeUv.y);
  float ridgeEdge = 1.0 - smoothstep(.90, 1.13, abs(ridgeUv.x * 2.0 - 1.0));
  float ridgeMask = smoothstep(${shore} - .164, ${shore} - .072, ridgeUv.y) * shoreMask * ridgeEdge;
  vec3 ridge = landscape(vec2(ridgeUv.x, min(ridgeUv.y, ${shore} - .001)));
  vec3 skyRay = worldToCamera(reflectedRay, tilt);
  vec2 skyUv = rayToUv(skyRay, anchor, focal);
  float skyMask = smoothstep(-.33, -.025, skyUv.y) * smoothstep(-.025, .16, -skyRay.z);
  vec3 light = sky(skyUv) * skyMask;

  float cosine = clamp(dot(-incident, normal), 0.0, 1.0);
  float fresnel = .0204 + .9796 * pow(1.0 - cosine, 5.0);
  vec3 water = base * (1.0 - .44 * fresnel);
  float shoreHaze = mix(.50, 1.0, smoothstep(0.0, .024, depth));
  water += (ridge * ridgeMask * vec3(.66, .88, 1.02) + light * vec3(.74, .96, 1.0))
    * (fresnel * 1.65) * shoreHaze;
  float warmLight = smoothstep(.05, .38, tree.r - tree.b);
  float reflectionExposure = mix(3.2, 7.25, nearWater) * (1.0 + .32 * warmLight);
  water += tree * vec3(.96, .98, 1.0) * min(.88, reflectionExposure * fresnel)
    * visibleRay * bank * (1.0 - .24 * flow.w);

  float waveLight = bank * mix(.31, .74, nearWater);
  water += vec3(.068, .174, .211) * waveLight * (flow.z * .43 + flow.w * .61);
  water += vec3(.031, .052, .057) * atFoot * (1.0 - smoothstep(.02, .45, uScatter));
  water *= 1.0 - .16 * nearWater;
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
    uTime: { value: 0 }, uFoot: { value: .555 }, uAspect: { value: 1 },
    uScatter: { value: 0 }, uTreeX: { value: .5 },
    uReflectionLean: { value: 0 },
    uWaterCamera: { value: new Vector3(.94, .343, .94) },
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

  return {
    backdrop,
    reflection,
    resize(width, height, reflectionLean) {
      landscape.needsUpdate = true;
      const aspect = width / height;
      uniforms.uAspect.value = skyUniforms.uAspect.value = aspect;
      uniforms.uReflectionLean.value = reflectionLean;
      const skyScale = Math.min(1, 720 / width, 310 / (height * skyDepth));
      sky.setSize(Math.ceil(width * skyScale), Math.ceil(height * skyScale * skyDepth));
      const reflectionScale = Math.min(.65, 760 / width, 470 / height);
      reflection.setSize(Math.ceil(width * reflectionScale), Math.ceil(height * reflectionScale));
      sampledFrame = -1;
    },
    update(time, foot, scatter, skyCamera, treeX, tiltCos, tiltSin, focal) {
      uniforms.uTime.value = time;
      uniforms.uFoot.value = foot;
      uniforms.uScatter.value = scatter;
      uniforms.uTreeX.value = treeX;
      uniforms.uWaterCamera.value.set(tiltCos, tiltSin, focal);
      const sample = Math.floor(time * sampleRate);
      if (sample === sampledFrame) return;
      sampledFrame = sample;
      skyUniforms.uTime.value = sample / sampleRate;
      renderer.setRenderTarget(sky);
      renderer.render(skyScene, skyCamera);
      renderer.setRenderTarget(null);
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
