export const lakeSurfaceSource = `
// lake is measured in viewport heights, with y = 0 at the shoreline.
// Rays meet a level plane at a distance inversely proportional to their drop.
vec4 lakeSurface(vec2 lake, float time) {
  float rayDrop = max(.065, lake.y + .115);
  float distance = .23 / rayDrop;
  vec2 surface = vec2(lake.x * distance, distance);

  const vec2 bendDirection = vec2(6.1, 4.7);
  const vec2 swellDirection = vec2(5.2, 23.0);
  const vec2 rippleDirection = vec2(-14.0, 65.0);
  float bendPhase = dot(surface - time * vec2(.021, -.032), bendDirection);
  float bend = sin(bendPhase);
  vec2 bendSlope = bendDirection * cos(bendPhase);

  float swellPhase = dot(surface - time * vec2(.046, -.054), swellDirection) + .93 * bend;
  float ripplePhase = dot(surface - time * vec2(-.054, .027), rippleDirection) - .81 * bend;
  float swell = sin(swellPhase);
  float ripple = sin(ripplePhase);
  // Fade fine ripples when perspective compresses them below a few pixels.
  float fine = 1.0 - smoothstep(.65, 2.65, fwidth(ripplePhase));
  vec2 slope = .027 * cos(swellPhase) * (swellDirection + .93 * bendSlope)
    + .0048 * fine * cos(ripplePhase) * (rippleDirection - .81 * bendSlope);
  vec2 normal = -slope * inversesqrt(1.0 + dot(slope, slope));

  float foreground = smoothstep(.015, .29, lake.y);
  float breaks = sin(dot(surface, vec2(33.0, 13.0)) + 1.1 * bend - time * .81 + .33 * ripple);
  float patches = smoothstep(-.18, .72, breaks);
  float broad = smoothstep(.55, .96, swell + .12 * ripple * fine);
  broad *= mix(.18, .76, patches) * mix(.62, 1.0, foreground);

  float aliasWidth = min(.18, .15 * fwidth(swellPhase));
  float edge = smoothstep(.963 - aliasWidth, 1.02, swell + .031 * ripple * fine);
  float crosses = smoothstep(.91, 1.0, ripple) * smoothstep(.32, .94, -swell);
  float fringe = patches * (edge * mix(.30, .82, foreground) + crosses * fine * .20);
  return vec4(normal, broad, clamp(fringe, 0.0, 1.0));
}
`;
