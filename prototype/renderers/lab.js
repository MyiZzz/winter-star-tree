import { createGiftAtlas } from '../../src/gifts.js';
import { createLandscape } from '../../src/landscape.js';

const names = { webgl2: 'WebGL 2', three: 'Three.js', canvas2d: 'Canvas 2D', webgpu: 'WebGPU' };
const requested = new URLSearchParams(location.search).get('variant');
const variant = Object.hasOwn(names, requested) ? requested : 'webgl2';
const stage = document.querySelector('#stage');
const toggle = document.querySelector('#toggle');
const benchmark = document.querySelector('#benchmark');
const status = document.querySelector('#status');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const count = 2400;
const giftCount = 42;
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const mix = (a, b, t) => a + (b - a) * t;

for (const link of document.querySelectorAll('[data-variant]')) {
  if (link.dataset.variant === variant) link.setAttribute('aria-current', 'page');
}

function makeScene(atlas) {
  let seed = 2231086421;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const points = [];
  for (let index = 0; index < count; index += 1) {
    let x, y, z, size, color, opacity;
    if (index < 1880) {
      const level = random() ** 1.18;
      const angle = random() * tau;
      const branch = 0.67 + 0.33 * Math.cos(angle * (4 + (level * 7 | 0)) + level * 26) ** 2;
      const tier = 1 - (level * 7 % 1) * 0.30;
      const radius = (0.011 + (1 - level) * 0.43) * tier * branch * (0.28 + 0.72 * Math.sqrt(random()));
      x = Math.cos(angle) * radius;
      y = -0.60 + level * 1.21 + (random() - 0.5) * 0.032;
      z = Math.sin(angle) * radius;
      size = 2.05 + random() ** 5 * 4.2;
      color = random() > 0.83 ? [0.99, 0.91, 0.72] : [0.52 + random() * 0.23, 0.87 + random() * 0.13, 0.91 + random() * 0.09];
      opacity = 0.53 + random() * 0.46;
    } else if (index < 2224) {
      const level = (index - 1880) / 343;
      const angle = level * tau * 6.1;
      const radius = 0.019 + (1 - level) * 0.47;
      x = Math.cos(angle) * radius;
      y = -0.59 + level * 1.24;
      z = Math.sin(angle) * radius;
      size = 2.35 + random() ** 5 * 5.8;
      color = [1, 0.83 + random() * 0.14, 0.47 + random() * 0.28];
      opacity = 0.55 + random() * 0.44;
    } else if (index < 2288) {
      const angle = (index - 2224) / 63 * tau;
      const tip = 1 - Math.abs((angle / tau * 5) % 1 - 0.5) * 2;
      const radius = 0.024 + tip * 0.047;
      x = Math.sin(angle) * radius;
      y = 0.713 + Math.cos(angle) * radius;
      z = 0.2;
      size = 2.5 + tip * 2.1;
      color = [1, 0.91, 0.62];
      opacity = 0.98;
    } else {
      const angle = random() * tau;
      const radius = 0.45 + random() ** 3 * 0.16;
      x = Math.cos(angle) * radius;
      y = -0.618 + Math.sin(angle) * 0.065;
      z = 0.12 * Math.sin(angle);
      size = 1.75 + random() * 1.5;
      color = [0.99, 0.84, 0.58];
      opacity = 0.14 + random() * 0.39;
    }
    const spiral = random() * tau;
    const radius = 0.14 + Math.sqrt(random()) * 0.70;
    const awayX = Math.cos(spiral + radius * 8) * radius;
    const awayY = Math.sin(spiral + radius * 8) * radius * 0.62 + 0.04;
    const awayZ = (random() - 0.5) * 1.9;
    points.push({ x, y, z, size, color, opacity, awayX, awayY, awayZ, phase: random() * tau });
  }

  const tiles = Math.min(21, atlas.height / 144 * 6);
  const keepsakes = Array.from({ length: giftCount }, (_, index) => ({
    phase: index * goldenAngle,
    radius: 0.29 + Math.sqrt((index + 0.5) / giftCount) * 0.55,
    size: 34 + random() ** 3 * 28,
    tilt: (random() - 0.5) * 0.8,
    type: index * 11 % tiles,
    elevation: (random() - 0.5) * 0.11,
  }));
  const frame = { particles: new Float32Array(count * 8), gifts: new Float32Array(giftCount * 8), time: 0, scatter: 0 };

  return (time, scatter, width, height) => {
    const scaleX = Math.min(1, height / width);
    const scaleY = Math.min(1, width * 1.62 / height);
    const sizeScale = clamp(Math.min(width, height) / 690, 0.52, 1.28);
    const cosine = Math.cos(time * 0.20 + 0.3);
    const sine = Math.sin(time * 0.20 + 0.3);
    const swirlX = Math.cos(time * 0.077);
    const swirlY = Math.sin(time * 0.077);

    for (let index = 0; index < points.length; index += 1) {
      const p = points[index];
      const i = index * 8;
      const treeX = p.x * cosine - p.z * sine;
      const treeZ = p.x * sine + p.z * cosine;
      const starMotion = index >= 2224 && index < 2288 ? scatter * 0.16 : scatter;
      const nebulaX = p.awayX * swirlX - p.awayY * swirlY;
      const nebulaY = p.awayX * swirlY * 0.66 + p.awayY * swirlX;
      const depth = mix(treeZ, p.awayZ, starMotion);
      frame.particles[i] = mix(treeX, nebulaX, starMotion) * scaleX;
      frame.particles[i + 1] = mix(p.y, nebulaY, starMotion) * scaleY;
      frame.particles[i + 2] = depth;
      frame.particles[i + 3] = p.size * (0.8 + depth * 0.23) * sizeScale;
      frame.particles[i + 4] = p.color[0];
      frame.particles[i + 5] = p.color[1];
      frame.particles[i + 6] = p.color[2];
      frame.particles[i + 7] = p.opacity * (0.76 + depth * 0.18 + Math.sin(time * 2.2 + p.phase) * 0.06);
    }

    const giftVisibility = clamp((scatter - 0.12) * 1.14, 0, 1);
    for (let index = 0; index < keepsakes.length; index += 1) {
      const gift = keepsakes[index];
      const i = index * 8;
      const angle = gift.phase + time * (0.20 + index % 4 * 0.035);
      const spread = scatter * (0.63 + 0.37 * scatter);
      const depth = Math.cos(angle + gift.phase * 0.2) * 0.86;
      frame.gifts[i] = Math.cos(angle) * gift.radius * spread * scaleX;
      frame.gifts[i + 1] = (Math.sin(angle) * gift.radius * 0.57 + gift.elevation) * spread * scaleY + 0.055;
      frame.gifts[i + 2] = depth;
      frame.gifts[i + 3] = gift.size * (0.53 + giftVisibility * 0.47) * (0.76 + depth * 0.23) * sizeScale;
      frame.gifts[i + 4] = gift.type;
      frame.gifts[i + 5] = gift.tilt + Math.sin(angle * 0.8) * 0.16;
      frame.gifts[i + 6] = giftVisibility * (0.76 + depth * 0.24);
      frame.gifts[i + 7] = 0.88 + depth * 0.16 + Math.sin(angle) * 0.12;
    }
    frame.time = time;
    frame.scatter = scatter;
    return frame;
  };
}

async function start() {
  const canvas = document.querySelector('#target');
  const { createRenderer } = await import(`./${variant}.js`);
  const atlasBuilder = createGiftAtlas();
  const atlas = atlasBuilder.get();
  const scene = makeScene(atlas);
  const renderer = await createRenderer(canvas, atlas);
  const landscape = createLandscape(document.querySelector('#landscape'));
  let width = 1;
  let height = 1;
  let dpr = 1;
  let frameCount = 0;
  let lastTime = 0;
  let scatter = 0;
  let target = 0;
  let transitionStart = 0;
  let transitionFrom = 0;
  let animation = 0;
  let clockStart = performance.now();
  let pendingMeasure;

  function draw(time, amount) {
    lastTime = time;
    scatter = amount;
    const frame = scene(time, amount, width, height);
    const startTime = performance.now();
    renderer.render(frame);
    frameCount += 1;
    return performance.now() - startTime;
  }

  function tick(now) {
    const progress = clamp((now - transitionStart) / 940, 0, 1);
    const amount = motion.matches ? target : mix(transitionFrom, target, progress ** 2 * (3 - 2 * progress));
    draw(motion.matches ? lastTime : (now - clockStart) / 1000, amount);
    animation = motion.matches ? 0 : requestAnimationFrame(tick);
  }

  function resume() {
    if (animation || pendingMeasure) return;
    clockStart = performance.now() - lastTime * 1000;
    animation = requestAnimationFrame(tick);
  }

  function resize() {
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth || !clientHeight) return;
    width = clientWidth;
    height = clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.65, Math.sqrt(1800000 / (width * height)));
    landscape.resize();
    renderer.resize(width, height, dpr);
    draw(lastTime, scatter);
  }

  function setMode(mode) {
    target = mode;
    transitionFrom = scatter;
    transitionStart = performance.now();
    const pressed = String(Boolean(mode));
    toggle.setAttribute('aria-pressed', pressed);
    stage.setAttribute('aria-pressed', pressed);
    toggle.textContent = mode ? '聚回星树' : '散成星海';
    resume();
  }

  function renderAt(time, amount = 0) {
    if (pendingMeasure) throw new Error('请等待当前测量结束');
    cancelAnimationFrame(animation);
    animation = 0;
    target = clamp(amount, 0, 1);
    transitionFrom = target;
    return draw(time, target);
  }

  function measure(duration = 2200) {
    if (pendingMeasure) return pendingMeasure;
    const milliseconds = clamp(duration, 250, 20000);
    const running = Boolean(animation);
    cancelAnimationFrame(animation);
    animation = 0;
    const startTime = lastTime;
    const amount = scatter;
    const intervals = [];
    const renderTimes = [];
    let from;
    let previous;
    pendingMeasure = new Promise((resolve) => {
      function sample(now) {
        from ??= now;
        const elapsed = now - from;
        renderTimes.push(draw(startTime + elapsed / 1000, amount));
        if (previous !== undefined) intervals.push(now - previous);
        previous = now;
        if (elapsed < milliseconds) {
          requestAnimationFrame(sample);
          return;
        }
        const p95 = (values) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * 0.95) - 1)] ?? 0;
        resolve({ variant, width, height, dpr, frames: renderTimes.length, duration: elapsed,
          fps: intervals.length / elapsed * 1000, frameP95: p95(intervals),
          renderMean: renderTimes.reduce((sum, value) => sum + value, 0) / renderTimes.length,
          renderP95: p95(renderTimes), particles: count, gifts: giftCount, scatter: amount });
      }
      requestAnimationFrame(sample);
    }).finally(() => {
      pendingMeasure = undefined;
      if (running) resume();
    });
    return pendingMeasure;
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  stage.addEventListener('click', () => setMode(Number(!target)));
  stage.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) setMode(Number(!target));
  });
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || event.defaultPrevented || event.target !== document.body) return;
    event.preventDefault();
    if (!event.repeat) setMode(Number(!target));
  });
  toggle.addEventListener('click', () => setMode(Number(!target)));
  motion.addEventListener('change', resume);
  benchmark.addEventListener('click', async () => {
    benchmark.disabled = true;
    status.textContent = '正在测量当前场景…';
    try {
      const result = await measure();
      status.textContent = `${result.fps.toFixed(1)} FPS · 帧间隔 P95 ${result.frameP95.toFixed(1)} ms`;
    } finally {
      benchmark.disabled = false;
    }
  });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    observer.disconnect();
    cancelAnimationFrame(animation);
    renderer.dispose();
    atlasBuilder.dispose();
  });
  toggle.disabled = benchmark.disabled = false;
  status.textContent = `${names[variant]} · 2,400 粒子 · 42 件礼物`;
  window.rendererLab = { ready: true, variant, renderAt, measure, resume, get frames() { return frameCount; } };
  resume();
}

start().catch((error) => {
  console.error(error);
  status.textContent = `${names[variant]} 在此环境未能启动 · ${error.message}`;
  window.rendererLab = { ready: false, variant, error: error.message };
});
