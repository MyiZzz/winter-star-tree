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
`;
