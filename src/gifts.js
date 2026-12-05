import { classicPainters } from './gift-art.js';
import { keepsakePainters } from './gift-keepsakes.js';
import { ornamentPainters } from './gift-ornaments.js';

const tileSize = 144;
const atlasColumns = 6;
const painters = [...classicPainters, ...keepsakePainters, ...ornamentPainters];
const arrivalSeconds = 1.23;
const retreatSeconds = 0.43;
const tau = Math.PI * 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// The six larger gifts anchor the composition before the two smaller layers fill it in.
const anchors = [
  [0, 0.49, -0.40, 1.12, 0.13],   // cranberry parcel
  [9, -0.55, 0.30, 1.05, -0.13],  // snow globe
  [16, 0.48, 0.49, 0.99, -0.09],  // music box
  [10, -0.50, -0.51, 0.89, -0.10], // brass lantern
  [2, 0.05, -0.70, 0.86, 0.13],   // mint bauble
  [12, 0.71, 0.07, 0.82, 0.16],   // stocking
];
const middleTypes = [11, 13, 14, 15, 17, 18, 19, 20, 1, 3, 7, 4, 5, 6];
const distantTypes = [4, 5, 6, 7, 8, 15, 20, 13, 1, 3, 19, 2, 7, 18, 15, 17, 5, 11, 8, 19, 0, 14];

function randomFrom(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function fillTile(ctx, index) {
  ctx.save();
  ctx.translate((index % atlasColumns) * tileSize, Math.floor(index / atlasColumns) * tileSize);
  ctx.beginPath();
  ctx.rect(0, 0, tileSize, tileSize);
  ctx.clip();
  ctx.scale(tileSize / 100, tileSize / 100);
  ctx.lineJoin = 'round';
  const halo = ctx.createRadialGradient(50, 50, 21, 50, 50, 49);
  halo.addColorStop(0, '#eac7901e');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 100, 100);
  ctx.shadowColor = '#020b13a0';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  painters[index](ctx);
  ctx.restore();
}

export function placeGifts(width, height, origin) {
  const compact = width < 700 || height < 525;
  const small = width < 350 || height < 415;
  const scale = clamp(Math.min(width * 0.184, height * 0.142), 27, compact ? 70 : 109);
  const centerX = width * (0.5 + (origin.x - 0.5) * 0.073);
  const centerY = height * (0.457 + (origin.y - 0.5) * 0.102);
  const radiusX = Math.min(width * 0.441, height * 0.88);
  const radiusY = height * (height < 415 ? 0.315 : 0.337);
  const random = randomFrom(Math.round(origin.x * 911 + origin.y * 787) + 5219);
  const placed = [];

  function add(type, layer, size, tilt, x, y) {
    const n = placed.length;
    const angle = n * 2.39996;
    const launchOffset = scale * (layer === 0 ? 0.14 : 0.09);
    placed.push({
      type, size, tilt, endX: x, endY: y, layer,
      x: origin.x * width + Math.cos(angle) * launchOffset,
      y: origin.y * height + Math.sin(angle) * launchOffset,
      arc: (7 + random() * 19) * (1 - layer * 0.24),
      start: layer * 0.060 + (n % 5) * 0.017,
      duration: 0.66 + layer * 0.086 + random() * 0.19,
      opacity: layer === 0 ? 1 : layer === 1 ? 0.88 + random() * 0.12 : 0.62 + random() * 0.19,
    });
  }

  for (const [type, across, down, size, tilt] of anchors) {
    add(type, 0, scale * size, tilt * origin.side, centerX + radiusX * across * origin.side, centerY + radiusY * down);
  }

  function fillLayer(types, count, layer) {
    for (let i = 0; i < count; i++) {
      const size = scale * (layer === 1 ? 0.55 + random() * 0.19 : 0.23 + random() * 0.19);
      const tilt = (random() - 0.5) * (layer === 1 ? 0.64 : 0.94);
      const padding = size * 0.58 + 6;
      let bestX = centerX;
      let bestY = centerY;
      let bestGap = -1;
      for (let attempt = 0; attempt < 94; attempt++) {
        const angle = random() * tau;
        const ring = layer === 1 ? 0.36 + random() * 0.56 : 0.42 + random() * 0.57;
        const x = centerX + radiusX * Math.cos(angle) * ring;
        const y = centerY + radiusY * Math.sin(angle) * ring;
        if (x < padding || x > width - padding || y < padding || y > height * 0.78 - padding) continue;
        let gap = Infinity;
        for (const existing of placed) {
          const minimum = (size + existing.size) * 0.49 + 6;
          const dx = x - existing.endX;
          const dy = y - existing.endY;
          gap = Math.min(gap, (dx * dx + dy * dy) / (minimum * minimum));
        }
        if (gap > bestGap) {
          bestGap = gap;
          bestX = x;
          bestY = y;
          if (bestGap >= 1.05) break;
        }
      }
      add(types[i], layer, size, tilt, bestX, bestY);
    }
  }
  fillLayer(middleTypes, compact ? 10 : 14, 1);
  fillLayer(distantTypes, small ? 8 : compact ? 12 : 22, 2);
  return placed.reverse();
}

function position(gift, progress) {
  const drift = 1 - (1 - progress) ** 3.6;
  return [gift.x + (gift.endX - gift.x) * drift,
    gift.y + (gift.endY - gift.y) * drift - Math.sin(progress * Math.PI) * gift.arc];
}

function trailStamp() {
  const image = document.createElement('canvas');
  image.width = 140;
  image.height = 46;
  const ctx = image.getContext('2d');
  for (let i = 0; i < 22; i++) {
    const x = 10 + i * 5.4;
    const y = 23 + Math.sin(i * 2.39) * (10 - i * 0.29);
    const radius = 0.65 + i % 5 * 0.5;
    const color = i % 4 ? '#ffdf9c' : '#a8f5e0';
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.2);
    light.addColorStop(0, color);
    light.addColorStop(0.3, color);
    light.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.22 + (i / 22) * 0.73;
    ctx.fillStyle = light;
    ctx.fillRect(x - radius * 3.2, y - radius * 3.2, radius * 6.4, radius * 6.4);
    if (i % 6 === 3) {
      ctx.fillStyle = color;
      ctx.fillRect(x - 4, y - 0.65, 8, 1.3);
      ctx.fillRect(x - 0.65, y - 4, 1.3, 8);
    }
  }
  return image;
}

export function createGiftAtlas() {
  let canvas;
  let prepared = 0;
  let warmup = 0;

  function prepare(remaining) {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = atlasColumns * tileSize;
      canvas.height = Math.ceil(painters.length / atlasColumns) * tileSize;
    }
    const brush = canvas.getContext('2d');
    while (prepared < painters.length && remaining() > 2) fillTile(brush, prepared++);
  }

  function warm(deadline) {
    warmup = 0;
    prepare(() => deadline.didTimeout ? Infinity : deadline.timeRemaining());
    if (prepared < painters.length) warmup = window.requestIdleCallback(warm, { timeout: 450 });
  }

  function stopWarmup() {
    if (!warmup) return;
    window.cancelIdleCallback(warmup);
    warmup = 0;
  }

  if (window.requestIdleCallback) warmup = window.requestIdleCallback(warm, { timeout: 450 });
  return {
    get() {
      stopWarmup();
      if (prepared < painters.length) prepare(() => Infinity);
      return canvas;
    },
    dispose: stopWarmup,
  };
}

export function createGifts(canvas, { reducedMotion = false, atlas = createGiftAtlas() } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { resize() {}, launch() {}, dismiss() {}, setPaused() {}, setReducedMotion() {}, dispose: atlas.dispose };
  let tiles;
  let trail;
  let gifts = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let paused = false;
  let disposed = false;
  let paintedBounds;
  let pixelScale = 0;
  let origin;
  let age = 0;
  let retreat = 0;
  let closing = false;

  function draw() {
    if (paintedBounds) ctx.clearRect(...paintedBounds);
    let left = width;
    let top = height;
    let right = 0;
    let bottom = 0;
    const fade = closing ? retreat / retreatSeconds : 0;
    for (const gift of gifts) {
      if (age < gift.start) continue;
      const arrival = clamp((age - gift.start) / gift.duration, 0, 1);
      const progress = arrival;
      const opacity = gift.opacity * Math.min(1, 0.4 + arrival * 3.4) * (1 - fade);
      const [placeX, placeY] = position(gift, progress);
      const x = placeX + (gift.x - placeX) * fade * 0.69;
      const y = placeY + (gift.y - placeY) * fade * 0.69;
      let pad = gift.size * 0.73;
      ctx.save();
      ctx.translate(x, y);
      if (gift.layer === 0 && arrival < 1 && !closing && !reducedMotion) {
        const [fromX, fromY] = position(gift, Math.max(0, progress - 0.22));
        const angle = Math.atan2(y - fromY, x - fromX);
        const length = Math.min(140, Math.hypot(x - fromX, y - fromY) * 1.20 + 22);
        pad = Math.max(pad, length + 23);
        ctx.rotate(angle);
        ctx.globalAlpha = opacity * Math.min(1, progress * 12) * 0.84;
        ctx.drawImage(trail, -length - 4, -18, length, 36);
        ctx.rotate(-angle);
      }
      ctx.globalAlpha = opacity;
      ctx.rotate(gift.tilt + (1 - arrival) * gift.tilt * 1.4);
      const size = gift.size * (0.53 + 0.47 * Math.min(1, arrival * 2.5)) * (1 - fade * 0.44);
      const tx = (gift.type % atlasColumns) * tileSize;
      const ty = Math.floor(gift.type / atlasColumns) * tileSize;
      ctx.drawImage(tiles, tx, ty, tileSize, tileSize, -size / 2, -size / 2, size, size);
      ctx.restore();
      left = Math.min(left, Math.floor(x - pad));
      top = Math.min(top, Math.floor(y - pad));
      right = Math.max(right, Math.ceil(x + pad));
      bottom = Math.max(bottom, Math.ceil(y + pad));
    }
    paintedBounds = right > left ? [left, top, right - left, bottom - top] : undefined;
  }

  function animate(now) {
    const elapsed = previous ? (now - previous) / 1000 : 0;
    previous = now;
    if (closing) {
      retreat += elapsed;
      if (retreat >= retreatSeconds) {
        gifts = [];
        closing = false;
      }
    } else {
      age = Math.min(arrivalSeconds, age + elapsed);
    }
    draw();
    frame = 0;
    schedule();
  }

  function schedule() {
    const moving = closing || (gifts.length && age < arrivalSeconds);
    if (!frame && moving && !paused && !reducedMotion && !disposed) frame = requestAnimationFrame(animate);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.7, Math.sqrt(1200000 / (bounds.width * bounds.height)));
    if (bounds.width === width && bounds.height === height && pixelScale === scale) return;
    width = bounds.width;
    height = bounds.height;
    pixelScale = scale;
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    paintedBounds = undefined;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (gifts.length) gifts = placeGifts(width, height, origin);
    draw();
  }

  function launch(x, y) {
    if (disposed || !width || !height || !Number.isFinite(x + y)) return;
    tiles ??= atlas.get();
    if (!reducedMotion) trail ??= trailStamp();
    origin = { x: clamp(x / width, 0, 1), y: clamp(y / height, 0, 1), side: x < width / 2 ? -1 : 1 };
    gifts = placeGifts(width, height, origin);
    age = reducedMotion ? arrivalSeconds : 0.1;
    closing = false;
    retreat = 0;
    draw();
    previous = 0;
    schedule();
  }

  function dismiss() {
    if (!gifts.length || closing) return;
    if (reducedMotion) {
      gifts = [];
      draw();
      return;
    }
    closing = true;
    retreat = 0;
    previous = 0;
    schedule();
  }

  function setPaused(next) {
    if (paused === next) return;
    paused = next;
    previous = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    schedule();
  }

  function setReducedMotion(reduced) {
    if (reducedMotion === reduced) return;
    reducedMotion = reduced;
    if (reduced) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (closing) {
        gifts = [];
        closing = false;
      } else {
        age = arrivalSeconds;
      }
      draw();
    }
  }

  function dispose() {
    disposed = true;
    atlas.dispose();
    setPaused(true);
    gifts = [];
    draw();
  }

  return { resize, launch, dismiss, setPaused, setReducedMotion, dispose };
}
