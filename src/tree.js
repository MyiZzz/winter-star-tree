import * as THREE from 'three';

const TAU = Math.PI * 2;
const GOLD = [1, 0.62, 0.23];
const IVORY = [1, 0.91, 0.68];
const PINE = [0.10, 0.57, 0.43];
const MINT = [0.48, 1, 0.83];
const REPLAY_DURATION = 4.8;

function seededRandom() {
  let seed = 20261205;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function mixColor(start, end, amount) {
  return start.map((value, channel) => THREE.MathUtils.lerp(value, end[channel], amount));
}

function helixPoint(travel, band = 0) {
  const angle = travel * TAU * 5.7 + 1.3 + band * 3.3;
  const radius = 2.24 * (1 - travel) ** 0.88 + band * 0.52;
  return [
    Math.cos(angle) * radius,
    travel * 5.35 - 2.38 + band + 0.03 * Math.sin(angle * 2) * (1 - travel),
    Math.sin(angle) * radius,
  ];
}

function createParticles(random, needleCount) {
  const positions = [];
  const spreadPositions = [];
  const colors = [];
  const styles = [];

  function add(x, y, z, color, size, opacity, kind) {
    const radius = 3.38 * random() ** 0.81;
    const arm = Math.floor(3 * random());
    const shear = (random() - 0.5) * (0.54 + radius * 0.14);
    const twist = random() < 0.79 ? arm * TAU / 3 + radius * 1.55 + shear : TAU * random();
    const drift = (random() - 0.5) * (0.47 + radius * 0.065);
    const across = radius * Math.cos(twist);
    const along = radius * Math.sin(twist);
    positions.push(x, y, z);
    spreadPositions.push(
      across,
      along * 0.73 + across * 0.10 + drift,
      along * 0.48 + drift * 0.8,
    );
    colors.push(...color);
    styles.push(size, opacity, TAU * random(), kind);
  }

  for (let i = 0; i < needleCount; i++) {
    const height = random() ** 1.04;
    const angle = TAU * random();
    const tier = Math.floor(8.4 * height);
    const tierHeight = (8.4 * height) % 1;
    const fold = 0.88 + 0.075 * Math.sin(11 * angle + tier * 0.91)
      + 0.045 * Math.cos(23 * angle - tier * 1.33);
    const profile = 2.19 * (1 - height) ** 0.84 * (1.15 - 0.4 * tierHeight ** 0.76);
    const shell = random() < 0.84 ? 0.62 + 0.38 * random() ** 0.65 : Math.sqrt(random());
    const radius = profile * fold * shell;
    const y = height * 5.14 - 2.51 - 0.20 * shell * (1 - tierHeight) * Math.cos(8 * angle + tier);
    const sparkle = random();
    const lit = random() ** 1.52;
    const green = mixColor(PINE, MINT, lit * 0.72 + 0.18 * height);
    const color = sparkle > 0.79 ? mixColor([0.62, 0.84, 1], [0.91, 1, 0.96], random()) : green;
    const size = sparkle > 0.9985 ? 7 + 5 * random() : 1.25 + 3.1 * random() ** 2.65;
    add(Math.cos(angle) * radius, y, Math.sin(angle) * radius, color, size, 0.34 + 0.61 * lit, 0);
  }

  const ribbonCount = Math.round(needleCount * 0.165);
  for (let i = 0; i < ribbonCount; i++) {
    const center = i % 3 !== 0;
    const travel = (i + random()) / ribbonCount;
    const band = center ? 0 : (random() - 0.5) * (0.13 - travel * 0.07);
    const light = random();
    add(...helixPoint(travel, band),
      mixColor(GOLD, IVORY, 0.39 + 0.61 * light), 1.4 + 4.3 * light ** 4,
      (center ? 0.34 : 0.13) + 0.4 * light, 1);
  }

  for (let i = 0; i < needleCount * 0.0105; i++) {
    const travel = 0.03 + random() * 0.88;
    const angle = TAU * random();
    const radius = 2.04 * (1 - travel) ** 0.88 * (0.84 + 0.19 * random());
    const light = random();
    add(Math.cos(angle) * radius, travel * 5.13 - 2.52, Math.sin(angle) * radius,
      mixColor(light < 0.15 ? [1, 0.35, 0.29] : GOLD, IVORY, light ** 0.65),
      4.5 + 6.5 * light ** 2, 0.56 + 0.4 * light, 1.25);
  }

  for (let i = 0; i < needleCount * 0.032; i++) {
    const angle = TAU * random();
    const radius = 0.15 + Math.sqrt(random()) * 3.24;
    const light = random();
    add(Math.cos(angle) * radius, -2.80 + random() * 0.075, Math.sin(angle) * radius,
      mixColor([0.20, 0.5, 0.33], GOLD, light ** 2), 1.6 + 3 * light ** 3, 0.14 + 0.25 * light, 2);
  }

  for (let i = 0; i < 260; i++) {
    const light = random();
    add((random() - 0.5) * 9.5, random() * 8.1 - 4.0, (random() - 0.5) * 7,
      mixColor([0.31, 0.57, 0.51], IVORY, light ** 1.6),
      1 + 5.6 * light ** 4, 0.14 + 0.33 * light, 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aSpread', new THREE.Float32BufferAttribute(spreadPositions, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aStyle', new THREE.Float32BufferAttribute(styles, 4));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpread: { value: 0 },
      uSize: { value: 1 },
      uBurst: { value: 0 },
      uReveal: { value: 1 },
      uOrbit: { value: new THREE.Vector2() },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSpread;
      attribute vec3 aColor;
      attribute vec4 aStyle;
      uniform float uTime;
      uniform float uSpread;
      uniform float uSize;
      uniform float uBurst;
      uniform float uReveal;
      uniform vec2 uOrbit;
      varying vec3 vColor;
      varying float vLight;
      varying float vFlare;

      void main() {
        float kind = aStyle.w;
        vec3 p = position;
        float wave = sin(uTime * 1.4 + aStyle.z + position.y * 1.9);
        if (kind < 2.5) {
          float wiggle = kind > .75 && kind < 1.1 ? .005 : .025;
          p += normalize(p + vec3(.001)) * (wave * wiggle + uBurst * (.15 + .19 * sin(aStyle.z)));
        } else {
          p.x += sin(uTime * .55 + aStyle.z) * .22;
          p.y = mod(position.y + 4.0 - uTime * (.15 + .075 * (1.0 + sin(aStyle.z))), 8.1) - 4.0;
        }
        vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
        if (kind < 2.5 && uSpread > .0) {
          // Roll the spiral in the camera plane so an orbit cannot flatten it.
          vec3 nebula = aSpread;
          float roll = .12 + sin(uOrbit.x * .8) * .47 + uTime * .065;
          nebula.y += nebula.z * clamp(uOrbit.y * .34, -.16, .16);
          nebula.xy = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * nebula.xy;
          nebula *= 1.0 + uBurst * (.04 + .09 * abs(wave));
          viewPosition.xyz = mix(viewPosition.xyz, modelViewMatrix[3].xyz + nebula, uSpread);
        }
        gl_Position = projectionMatrix * viewPosition;
        float depth = clamp(1.0 + (viewPosition.z + 11.2) * .095, .68, 1.35);
        float shimmer = 0.5 + 0.5 * sin(uTime * 2.5 + aStyle.z);
        float light = aStyle.y * (.77 + .23 * shimmer);
        float size = aStyle.x * (1.0 + .32 * shimmer + uBurst * .38) * (1.0 - .14 * uSpread);
        if (kind > .75 && kind < 1.1) {
          float fire = pow(.5 + .5 * sin(position.y * 5.6 - uTime * 2.6), 8.0) * (1.0 - uSpread);
          light *= 1.0 + fire * .47;
          size *= 1.0 + fire * .33;
        }
        if (kind < 1.5 && uReveal < 1.0) {
          float revealHeight = uReveal * 5.66 - 2.42;
          light *= smoothstep(position.y - .15, position.y + .09, revealHeight);
        }
        if (kind > 1.5 && kind < 2.5) light *= 1.0 - .84 * uSpread;
        if (kind < .5) light *= .77 + .20 * uSpread + .13 * depth;
        gl_PointSize = max(1.0, size * depth * uSize);
        vFlare = smoothstep(6.0, 14.0, aStyle.x) * (kind < 1.5 ? 1.0 - .72 * uSpread : 0.0);
        vLight = min(1.0, light * (1.0 + uBurst * .45));
        vColor = aColor;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vLight;
      varying float vFlare;

      void main() {
        vec2 p = 2.0 * gl_PointCoord - 1.0;
        float distanceFromCenter = length(p);
        float aura = pow(max(1.0 - distanceFromCenter, 0.0), 2.25);
        float core = 1.0 - smoothstep(.04, .38, distanceFromCenter);
        float spikes = max(exp(-abs(p.x) * 28.0), exp(-abs(p.y) * 28.0))
          * pow(max(1.0 - distanceFromCenter, 0.0), 1.45) * vFlare;
        float alpha = (aura * .65 + core * .73 + spikes * .55) * vLight;
        gl_FragColor = vec4(mix(vColor, vec3(1.0, .94, .78), core * vFlare * .78), alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

function createRibbon(uniforms) {
  const points = Array.from({ length: 920 }, (_, index) =>
    new THREE.Vector3(...helixPoint(index / 919)));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      varying float vTravel;
      void main() {
        vTravel = (position.y + 2.38) / 5.35;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpread;
      uniform float uReveal;
      varying float vTravel;
      void main() {
        float reveal = 1.0 - smoothstep(uReveal, uReveal + .009, vTravel);
        float fire = pow(.5 + .5 * sin(vTravel * 30.0 - uTime * 2.6), 8.0);
        float light = (.56 + .36 * fire) * reveal * (1.0 - uSpread);
        gl_FragColor = vec4(1.0, .83, .59, light);
      }
    `,
  });
  return new THREE.Line(geometry, material);
}

function createStar() {
  const star = new THREE.Group();
  const facets = [];
  const colors = [];
  const gold = new THREE.Color('#e9a255');
  const ivory = new THREE.Color('#fff4d4');
  const bright = new THREE.Color('#ffd78b');

  // Paired facets keep each of the five points legible against the halo.
  const points = Array.from({ length: 10 }, (_, index) => {
    const angle = Math.PI / 2 - index * TAU / 10;
    const radius = index % 2 === 0 ? 0.36 : 0.154;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  });
  points.forEach((point, index) => {
    const color = index % 2 === 0 ? gold : ivory;
    facets.push(0, 0, 0.08, ...point, ...points[(index + 1) % points.length]);
    colors.push(...ivory.toArray(), ...color.toArray(), ...bright.toArray());
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(facets, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  star.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  })));

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.15),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          float d = length(vUv);
          float glow = pow(max(1.0 - d, 0.0), 4.0);
          float rays = (exp(-abs(vUv.x) * 68.0) + exp(-abs(vUv.y) * 68.0))
            * pow(max(1.0 - d, 0.0), 2.65);
          gl_FragColor = vec4(1.0, .64, .27, glow * .58 + rays * .48);
        }
      `,
    }),
  );
  halo.position.z = -0.025;
  star.add(halo);
  return star;
}

function createCircles() {
  const circles = new THREE.Group();
  for (const [radius, opacity] of [[1.91, 0.22], [2.07, 0.12], [2.75, 0.095], [3.07, 0.15]]) {
    const positions = Array.from({ length: 128 }, (_, index) => {
      const angle = TAU * index / 128;
      return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    });
    circles.add(new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(positions),
      new THREE.LineBasicMaterial({ color: '#e3b577', transparent: true, opacity, depthWrite: false }),
    ));
  }
  circles.position.y = -2.82;
  return circles;
}

export function createTree(canvas, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 3.6, -3.6, 0.1, 30);
  const random = seededRandom();
  const mobile = window.matchMedia('(max-width: 700px)').matches;
  const pixels = Math.min(window.devicePixelRatio || 1, mobile ? 1.55 : 1.8);
  const particles = createParticles(random, mobile ? 7600 : 14500);
  const { uniforms } = particles.material;
  const star = createStar();
  const circles = createCircles();
  const sculpture = new THREE.Group();
  sculpture.add(particles, createRibbon(uniforms), circles, star);
  scene.add(sculpture);

  let elapsed = 0;
  let burstStrength = 0;
  let spread = 0;
  let targetSpread = 0;
  let heading = 0.36;
  let targetHeading = heading;
  let elevation = 0.16;
  let targetElevation = elevation;
  let frame = 0;
  let previous = 0;
  let paused = reducedMotion;
  let replayElapsed = REPLAY_DURATION;

  function render() {
    const progress = replayElapsed / REPLAY_DURATION;
    const reveal = progress * progress * (3 - 2 * progress);
    const [x, y, z] = helixPoint(reveal);
    const scale = (0.58 + 0.42 * reveal) * (1 - spread * 0.74) * (1 + burstStrength * 0.23);
    star.position.set(x, THREE.MathUtils.lerp(y, 0.11, spread), z);
    star.scale.setScalar(scale);
    sculpture.rotation.y = heading;
    camera.position.set(0, Math.sin(elevation) * 11, Math.cos(elevation) * 11);
    camera.lookAt(0, 0.16 * (1 - spread), 0);
    star.quaternion.copy(sculpture.quaternion).invert().multiply(camera.quaternion);
    circles.scale.setScalar(1 + spread * 0.08);
    circles.visible = spread < 0.99;
    for (const line of circles.children) {
      line.material.opacity = line.userData.opacity * (1 - spread);
    }
    uniforms.uTime.value = elapsed;
    uniforms.uSpread.value = spread;
    uniforms.uBurst.value = burstStrength;
    uniforms.uReveal.value = reveal;
    uniforms.uOrbit.value.set(heading - 0.36, elevation - 0.16);
    renderer.render(scene, camera);
  }

  for (const line of circles.children) line.userData.opacity = line.material.opacity;
  renderer.setPixelRatio(pixels);

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(1, bounds.width);
    const height = Math.max(1, bounds.height);
    const aspect = width / height;
    const viewHeight = Math.max(6.86, 5.9 / aspect);
    camera.left = -viewHeight * aspect / 2;
    camera.right = viewHeight * aspect / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    uniforms.uSize.value = pixels * THREE.MathUtils.clamp(height / viewHeight / 95, 0.62, 1.28);
    render();
  }

  function tick(now) {
    const frameTime = previous ? (now - previous) / 1000 : 0;
    const delta = Math.min(0.05, frameTime);
    previous = now;
    elapsed += delta;
    replayElapsed = Math.min(REPLAY_DURATION, replayElapsed + frameTime);
    targetHeading += delta * 0.095;
    heading = THREE.MathUtils.damp(heading, targetHeading, 6, delta);
    elevation = THREE.MathUtils.damp(elevation, targetElevation, 7, delta);
    spread = THREE.MathUtils.damp(spread, targetSpread, 3.1, delta);
    burstStrength = Math.max(0, burstStrength - delta * 0.9);
    render();
    frame = requestAnimationFrame(tick);
  }

  resize();
  if (!paused) frame = requestAnimationFrame(tick);

  return {
    setBloom(bloom) {
      targetSpread = Number(bloom);
      replayElapsed = REPLAY_DURATION;
      if (paused) {
        spread = targetSpread;
        render();
      }
    },
    replay() {
      spread = 0;
      targetSpread = 0;
      previous = 0;
      replayElapsed = paused ? REPLAY_DURATION : 0;
      if (paused) burstStrength = 0.62;
      render();
      if (paused) burstStrength = 0;
    },
    rotate(horizontalDelta, verticalDelta) {
      targetHeading += horizontalDelta * 0.009;
      targetElevation = THREE.MathUtils.clamp(targetElevation + verticalDelta * 0.0055, -0.02, 0.62);
      if (paused) {
        heading = targetHeading;
        elevation = targetElevation;
        render();
      }
    },
    burst() {
      burstStrength = 1;
      if (paused) {
        render();
        burstStrength = 0;
      }
    },
    setPaused(nextPaused) {
      if (paused === nextPaused) return;
      paused = nextPaused;
      cancelAnimationFrame(frame);
      previous = 0;
      if (!paused) frame = requestAnimationFrame(tick);
    },
    resize,
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      renderer.dispose();
    },
  };
}
