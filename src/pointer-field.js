const strokeSlots = 5;
const sampleInterval = .078;
const wakeDuration = sampleInterval * (strokeSlots - 1);
const pointerSpeedLimit = 1650;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createPointerField() {
  const flow = new Float32Array(4);
  const drift = new Float32Array(2);
  const stroke = new Float32Array(strokeSlots * 4);
  const strokePower = new Float32Array(strokeSlots);
  const history = [];
  let targetX = 0;
  let targetY = 0;
  let targetPower = 0;
  let anchorX = 0;
  let anchorY = 0;
  let sampleAge = 0;
  let velocityX = 0;
  let velocityY = 0;

  function move(x, y, power = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !(power > 0)) {
      targetPower = 0;
      return;
    }
    if (!targetPower) {
      flow[0] = anchorX = x;
      flow[1] = anchorY = y;
      flow[2] = 0;
      velocityX = velocityY = sampleAge = 0;
    }
    targetX = x;
    targetY = y;
    targetPower = clamp(power, 0, 1);
  }

  function writeStroke(index, fromX, fromY, toX, toY, power) {
    const offset = 4 * index;
    stroke[offset] = fromX;
    stroke[offset + 1] = fromY;
    stroke[offset + 2] = toX;
    stroke[offset + 3] = toY;
    strokePower[index] = power;
    flow[3] = Math.max(flow[3], power);
  }

  function step(delta) {
    if (!Number.isFinite(delta) || delta <= 0) return;
    const seconds = Math.min(.10, delta);
    const follow = 1 - Math.exp(-28 * seconds);
    const powerEase = 1 - Math.exp(-(targetPower ? 24 : 11) * seconds);
    flow[2] += (targetPower - flow[2]) * powerEase;
    if (!targetPower && flow[2] < .002) flow[2] = 0;

    let dx = targetPower ? (targetX - flow[0]) * follow : 0;
    let dy = targetPower ? (targetY - flow[1]) * follow : 0;
    const limit = Math.min(1, pointerSpeedLimit * seconds / Math.max(.001, Math.hypot(dx, dy)));
    dx *= limit;
    dy *= limit;
    flow[0] += dx;
    flow[1] += dy;

    const velocityEase = 1 - Math.exp(-16 * seconds);
    velocityX += (dx / seconds - velocityX) * velocityEase;
    velocityY += (dy / seconds - velocityY) * velocityEase;
    const speed = Math.hypot(velocityX, velocityY);
    const divisor = Math.max(780, speed);
    drift[0] = velocityX / divisor;
    drift[1] = velocityY / divisor;
    const wakePower = flow[2] * clamp((speed - 35) / 490, 0, 1);

    for (const segment of history) segment.age += seconds;
    while (history.length && history.at(-1).age >= wakeDuration) history.pop();
    sampleAge += seconds;
    const distance = Math.hypot(flow[0] - anchorX, flow[1] - anchorY);
    const activePower = wakePower * clamp(distance / 16, 0, 1);
    const sample = targetPower && sampleAge >= sampleInterval && distance >= 9;
    if (sample) {
      if (activePower > .01) {
        history.unshift({ fromX: anchorX, fromY: anchorY, toX: flow[0], toY: flow[1], power: activePower, age: 0 });
        if (history.length >= strokeSlots) history.pop();
      }
      anchorX = flow[0];
      anchorY = flow[1];
      sampleAge = 0;
    }

    flow[3] = 0;
    strokePower.fill(0);
    if (!sample && activePower > .003) writeStroke(0, anchorX, anchorY, flow[0], flow[1], activePower);
    history.forEach(({ fromX, fromY, toX, toY, power, age }, index) => {
      const remaining = 1 - age / wakeDuration;
      const fade = remaining * remaining * (3 - 2 * remaining);
      writeStroke(index + 1, fromX, fromY, toX, toY, power * fade);
    });
  }

  function clear() {
    targetX = targetY = targetPower = anchorX = anchorY = sampleAge = velocityX = velocityY = 0;
    history.length = 0;
    flow.fill(0);
    drift.fill(0);
    stroke.fill(0);
    strokePower.fill(0);
  }

  return {
    move, step, clear,
    uniforms: {
      uPointerFlow: { value: flow },
      uPointerDrift: { value: drift },
      uPointerStroke: { value: stroke },
      uPointerStrokePower: { value: strokePower },
    },
  };
}

export const pointerFieldSource = `
  uniform vec4 uPointerFlow; // CSS centre, hover power, wake activity
  uniform vec2 uPointerDrift; // bounded CSS direction and speed
  uniform vec4 uPointerStroke[${strokeSlots}]; // CSS start and end of each segment
  uniform float uPointerStrokePower[${strokeSlots}];

  vec2 interact(vec2 clip, float phase, float strength, out float energy) {
    energy = 0.0;
    float age = uBurst.z;
    if (strength <= 0.0 || (uPointerFlow.z < .002 && uPointerFlow.w < .003 && age >= .36)) return clip;
    vec2 pixel = (clip * vec2(.5, -.5) + .5) * uViewport;
    float radius = clamp(uViewport.y * .108, 48.0, 105.0);
    float flutter = uTime * 2.4 + phase * 6.283185;
    vec2 movement = vec2(0.0);

    vec2 offset = pixel - uPointerFlow.xy;
    float hover = (1.0 - smoothstep(0.0, radius * radius, dot(offset, offset))) * uPointerFlow.z;
    if (hover > .002) {
      // Rotate on the original radius so the field doesn't push the centre outward.
      float twist = hover * (.66 + .16 * sin(flutter));
      float c = cos(twist);
      float s = sin(twist);
      vec2 tangent = vec2(c * offset.x - s * offset.y, s * offset.x + c * offset.y);
      movement = tangent - offset + uPointerDrift * hover * 5.0;
    }

    float wake = 0.0;
    if (uPointerFlow.w >= .003) {
      float total = 0.0;
      vec2 travel = vec2(0.0);
      for (int i = 0; i < ${strokeSlots}; i++) {
        float power = uPointerStrokePower[i];
        if (power < .003) continue;
        vec4 segment = uPointerStroke[i];
        vec2 start = segment.xy;
        vec2 end = segment.zw;
        float breadth = mix(12.0, radius * .43, power);
        vec2 bound = vec2(breadth);
        if (any(lessThan(pixel, min(start, end) - bound)) || any(greaterThan(pixel, max(start, end) + bound))) continue;
        vec2 direction = end - start;
        float lengthSquared = max(1.0, dot(direction, direction));
        float along = clamp(dot(pixel - start, direction) / lengthSquared, 0.0, 1.0);
        vec2 fromStroke = pixel - mix(start, end, along);
        float taper = breadth * mix(.65, 1.0, along);
        float feather = 1.0 - smoothstep(.04, 1.0, dot(fromStroke, fromStroke) / (taper * taper));
        float weight = feather * power * mix(.56, 1.0, along);
        vec2 forward = direction * inversesqrt(lengthSquared);
        vec2 side = vec2(-forward.y, forward.x);
        travel += weight * (forward * 7.0 + side * sin(flutter + along * 4.0) * 2.3);
        total += weight;
      }
      movement += travel / max(1.0, total);
      wake = total / (1.0 + total);
    }

    vec2 clickOffset = pixel - uBurst.xy;
    float clickLife = smoothstep(0.0, .044, age) * (1.0 - smoothstep(.058, .36, age));
    float click = (1.0 - smoothstep(0.0, radius * radius * 1.25, dot(clickOffset, clickOffset))) * clickLife;
    movement += clickOffset * click * .088;
    energy = min(.44, hover * .19 + wake * .47 + click * .21) * strength;
    return clip + movement * vec2(2.0, -2.0) / uViewport * strength;
  }
`;
