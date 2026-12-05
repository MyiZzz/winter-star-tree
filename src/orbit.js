// Projection shared by the scattered star field and the gifts that orbit inside it.
export const orbitSource = `
vec3 starOrbit(vec2 seed, float lane, float clock, float yaw) {
  float radius = length(seed);
  float theta = clock * (.305 - .085 * radius + .021 * lane) + yaw * .56;
  float c = cos(theta);
  float s = sin(theta);
  vec2 track = vec2(seed.x * c - seed.y * s, seed.x * s + seed.y * c);
  float depth = track.y * .92 + lane * .078;
  float perspective = 1.0 + .13 * depth;
  vec2 position = vec2(track.x * .952, -track.y * .628 + lane * .292 + track.x * .093);
  return vec3(position * perspective + vec2(0.0, .061), depth);
}

vec4 winterTree(vec3 position, vec2 turn, vec2 tilt, vec3 view, float treeX) {
  float x = position.x * turn.x + position.z * turn.y;
  float z = position.z * turn.x - position.x * turn.y;
  float y = position.y * tilt.x - z * tilt.y;
  float perspective = 11.0 / (11.0 - z * .39);
  return vec4(vec2(x, y) * view.xy * perspective + vec2(treeX * 2.0 - 1.0, view.z),
    perspective, clamp(z / 2.70, -.94, .94));
}

float winterScatter(float phase, float scatter) {
  return smoothstep(phase * .16, .8 + phase * .2, scatter);
}

vec3 winterLight(vec2 clip, float depth, float time, float scatter) {
  float aurora = smoothstep(-.3, .72, clip.y)
    * (.61 + .39 * sin(clip.x * 4.3 + time * .17));
  float gold = (.48 + .52 * exp(-abs(clip.x) * 3.9 - abs(clip.y + .18) * .82))
    * (1.0 - scatter * .37);
  return vec3(.85, .86, .89) + aurora * vec3(.11, .24, .19)
    + gold * vec3(.23, .16, .06) + vec3(.057) * depth;
}
`;
