import { study } from './mirror-study.js';

export const WATER_Y = -2.68;
export const TOP_Y = 3.06;
const TREE_HEIGHT = TOP_Y - WATER_Y;
const RADIANS = Math.PI / 180;

// Width and height spans are fractions of the viewport height. Bank is in radians.
export function solveMirrorProjection({
  elevation = .35,
  treeX = .48,
  foot = .55,
  sourceTip = .15,
  reflectedTip = .855,
  sourceTilt = 45,
  reflectedTilt = 45,
} = {}) {
  const rise = foot - sourceTip;
  const drop = reflectedTip - foot;
  const cosine = Math.cos(elevation);
  const sine = Math.sin(elevation);
  const bank = (sourceTilt + reflectedTilt) * RADIANS * .5;
  const lean = cosine * Math.tan((reflectedTilt - sourceTilt) * RADIANS * .5);
  const sourceRise = TREE_HEIGHT * (cosine * Math.cos(bank) + lean * Math.sin(bank));
  const mirrorDrop = TREE_HEIGHT * (cosine * Math.cos(bank) - lean * Math.sin(bank));
  const ratio = drop * sourceRise / (rise * mirrorDrop);
  if (!(rise > 0 && drop > 0 && elevation > 0 && elevation < Math.PI / 2
      && sourceRise > 0 && mirrorDrop > 0 && ratio > 0 && ratio < 1)) {
    throw new RangeError('The selected reflection span requires a shorter drop for an above-water camera.');
  }

  // The topper is closer to the camera than the foot. Its virtual image is farther away.
  const depthFraction = (1 - ratio) / (1 + ratio);
  const eyeDistance = TREE_HEIGHT * sine / depthFraction;
  const scale = rise * (1 - depthFraction) / sourceRise;
  const source = `
vec4 projectLakeTree(vec3 position, vec2 turn, vec2 tilt, vec4 view, float treeX,
    float mirrored, float bank) {
  // Anchor the camera at the lake contact. A flat mirror reverses only world height.
  float height = position.y - (${WATER_Y.toFixed(2)});
  float vertical = height * (1.0 - 2.0 * mirrored);
  float x = position.x * turn.x + position.z * turn.y + height * (${lean.toFixed(9)});
  float z = position.z * turn.x - position.x * turn.y;
  float y = vertical * tilt.x - z * tilt.y;
  float depth = vertical * tilt.y + z * tilt.x;
  const float eyeDistance = ${eyeDistance.toFixed(9)};
  float magnification = eyeDistance / (eyeDistance - depth);

  // Bank in equal CSS-space units before applying the aspect-dependent clip scale.
  float c = cos(bank);
  float s = sin(bank);
  vec2 banked = vec2(x * c - y * s, x * s + y * c);
  return vec4(banked * view.xy * magnification + vec2(treeX * 2.0 - 1.0, view.z),
    magnification, clamp(depth / (eyeDistance * .42), -.94, .94));
}
`;

  return { source, scale, foot, treeX, elevation, bank, lean, eyeDistance };
}

export const mirrorProjectionDefaults = Object.freeze(solveMirrorProjection(
  study.key === 'level' ? { sourceTilt: 0, reflectedTilt: 0, reflectedTip: .835 } :
    study.key === 'oblique' ? { sourceTilt: 7, reflectedTilt: 45, reflectedTip: .815 } : {},
));
export const mirrorProjectionSource = mirrorProjectionDefaults.source;
