export const WATER_Y = -2.68;
export const TOP_Y = 3.06;
export const EYE_DISTANCE = 14.606363762;
export const RESTING_PITCH = .35;

export const mirrorProjectionSource = `
uniform float uReflectionLean;
const float lakeEyeDistance = ${EYE_DISTANCE};
const float lakeWaterY = ${WATER_Y.toFixed(2)};

vec4 projectLakeTree(vec3 position, vec2 turn, vec2 tilt, vec4 view, float treeX,
    float mirrored) {
  float height = position.y - lakeWaterY;
  float vertical = mix(height, -height, mirrored);
  float x = position.x * turn.x + position.z * turn.y;
  float z = position.z * turn.x - position.x * turn.y;
  // Lean the virtual geometry by height above the water before perspective division.
  // Points on the water keep their original position at every depth.
  x += mirrored * uReflectionLean * height * tilt.x;
  float y = vertical * tilt.x - z * tilt.y;
  float depth = vertical * tilt.y + z * tilt.x;
  float magnification = lakeEyeDistance / (lakeEyeDistance - depth);
  return vec4(vec2(x, y) * view.xy * magnification + vec2(treeX * 2.0 - 1.0, view.z),
    magnification, clamp(depth / (lakeEyeDistance * .90), -.98, .98));
}

vec3 lakeOrbitPosition(vec3 orbit, vec2 tilt, vec4 view, float treeX) {
  // Recover a world position on the viewing ray for the existing orbital layout.
  vec2 projected = (orbit.xy - vec2(treeX * 2.0 - 1.0, view.z)) / view.xy;
  float depth = orbit.z * lakeEyeDistance * .20;
  float vertical = projected.y * tilt.x;
  float rise = tilt.y - vertical / lakeEyeDistance;
  if (vertical + depth * rise < .20) {
    depth = min(lakeEyeDistance * .90, (.20 - vertical) / max(.02, rise));
  }
  vec2 cameraPlane = projected * (1.0 - depth / lakeEyeDistance);
  float height = cameraPlane.y * tilt.x + depth * tilt.y;
  return vec3(cameraPlane.x, lakeWaterY + height, depth * tilt.x - cameraPlane.y * tilt.y);
}
`;
