const spriteSize = 144;
const retreatSeconds = 0.42;
const placements = [
  [0.63, -0.58, 1.22, 0.15],
  [-0.86, -0.43, 0.94, -0.20],
  [0.96, 0.30, 0.87, 0.24],
  [-0.63, 0.59, 0.91, -0.21],
  [0.06, 0.71, 0.79, 0.06],
];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function gradient(ctx, colors, x0, y0, x1, y1) {
  const paint = ctx.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, index) => paint.addColorStop(index / (colors.length - 1), color));
  return paint;
}

function fill(ctx, outline, paint, edge, lineWidth = 1) {
  const path = new Path2D(outline);
  ctx.fillStyle = paint;
  ctx.fill(path);
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = lineWidth;
    ctx.stroke(path);
  }
}

function bow(ctx, x, y, width, color, shade) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 30, width / 30);
  const silk = gradient(ctx, [color, shade, color], -15, -12, 15, 4);
  fill(ctx, 'M0-2 Q-13-16-15-6 Q-16 0-2 1 L-9 11 L-4 10 L1 2 L7 11 L11 10 L3 1 Q18 0 15-6 Q12-15 0-2Z', silk, shade, 0.9);
  fill(ctx, 'M-3-2 Q0-5 3-2 L4 1 Q0 4-4 1Z', color, shade, 0.7);
  ctx.restore();
}

function parcel(ctx) {
  const paper = gradient(ctx, ['#ff9d91', '#cb3d53', '#65182d'], 19, 31, 74, 87);
  const shadow = gradient(ctx, ['#bb364d', '#531325'], 66, 38, 88, 81);
  const ribbon = gradient(ctx, ['#fff2cd', '#d1a46a', '#fdf3d2'], 37, 29, 65, 74);
  fill(ctx, 'M15 38L44 26L86 33L86 70L62 87L15 76Z', paper, '#ff9d8c', 1.4);
  fill(ctx, 'M62 47L86 36L86 70L62 87Z', shadow);
  fill(ctx, 'M13 34L44 21L88 29L88 44L62 56L13 48Z', '#ee6572', '#ff9d8c', 1.3);
  fill(ctx, 'M62 42L88 29L88 44L62 56Z', '#9e273d');
  fill(ctx, 'M13 34L44 21L88 29L62 42Z', '#f88286');
  fill(ctx, 'M34 29L43 25L74 36L67 40Z M36 38L46 40L46 83L36 81Z M70 36L77 33L77 77L70 82Z', ribbon);
  bow(ctx, 51, 30, 37, '#fff7d9', '#c3925c');
}

function bell(ctx) {
  const brass = gradient(ctx, ['#8a541b', '#ffedac', '#dca346', '#75420f'], 20, 32, 80, 59);
  fill(ctx, 'M46 25C36 13 64 13 54 25Z', '#46331a', '#f1bf64', 3);
  fill(ctx, 'M18 69C27 61 30 52 31 39C34 22 65 22 69 40C71 56 73 61 82 70L79 77Q51 87 21 77Z', brass, '#ffd994', 1.4);
  fill(ctx, 'M19 70Q48 61 81 70L80 77Q50 87 20 77Z', '#ffdc89', '#986220', 1.1);
  fill(ctx, 'M22 74C25 67 74 67 79 74C73 83 28 83 22 74Z', '#744316', '#ffd37a', 1.3);
  fill(ctx, 'M48 74Q55 72 57 78Q57 86 50 86Q43 85 44 81Z', '#f5c362');
  fill(ctx, 'M34 50Q36 33 44 29L42 40Q35 47 34 50Z', '#fff1ba');
  bow(ctx, 49, 27, 31, '#ff846e', '#a32638');
}

function bauble(ctx) {
  const enamel = ctx.createRadialGradient(37, 36, 0, 49, 56, 38);
  enamel.addColorStop(0, '#e8fff1');
  enamel.addColorStop(0.21, '#8ee6c2');
  enamel.addColorStop(0.58, '#3da88b');
  enamel.addColorStop(1, '#105043');
  fill(ctx, 'M46 19Q42 9 49 9Q57 9 54 18Z', '#234942', '#f6d089', 2.6);
  fill(ctx, 'M39 21Q49 17 61 21L60 34L40 33Z', gradient(ctx, ['#b58344', '#fff0b3', '#ae7841'], 40, 21, 61, 30));
  fill(ctx, 'M50 29C66 29 81 40 82 56C84 74 69 90 50 90C31 90 17 76 18 57C18 42 34 29 50 29Z', enamel, '#b0e7c7', 1.3);
  fill(ctx, 'M20 54Q50 67 80 51L80 57Q58 70 19 60Z M21 69Q49 83 79 66L77 71Q57 85 24 74Z', '#f9df9db8');
  fill(ctx, 'M50 43L53 51L61 54L53 57L50 65L47 57L39 54L47 51Z', '#ffefce');
  bow(ctx, 51, 28, 27, '#fff6d7', '#ce9d5f');
}

function candy(ctx) {
  const cane = new Path2D('M34 82L63 41C74 25 69 14 58 15C51 15 47 20 44 26');
  ctx.lineCap = 'round';
  ctx.lineWidth = 19;
  ctx.strokeStyle = '#792133';
  ctx.stroke(cane);
  ctx.strokeStyle = gradient(ctx, ['#fffbe3', '#fff2e0', '#c59e90'], 36, 20, 71, 56);
  ctx.lineWidth = 15;
  ctx.stroke(cane);
  ctx.strokeStyle = gradient(ctx, ['#ff9381', '#e94f58', '#992139'], 38, 19, 70, 67);
  ctx.setLineDash([6, 12]);
  ctx.lineDashOffset = 10;
  ctx.lineCap = 'butt';
  ctx.lineWidth = 15;
  ctx.stroke(cane);
  ctx.setLineDash([]);
  bow(ctx, 52, 56, 28, '#b3f2d0', '#378b72');
}

function gingerbread(ctx) {
  const star = 'M48 11Q51 5 54 12L64 34L88 36Q95 37 90 43L72 60L77 84Q78 91 71 89L50 77L28 88Q21 91 22 84L26 60L8 43Q3 38 10 36L36 33Z';
  fill(ctx, star, gradient(ctx, ['#f5bc71', '#bd7042', '#834026'], 28, 22, 73, 84), '#73351e', 3);
  ctx.save();
  ctx.translate(9, 9);
  ctx.scale(0.82, 0.82);
  ctx.strokeStyle = '#ffefd3';
  ctx.lineWidth = 3.1;
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(star));
  ctx.restore();
  fill(ctx, 'M50 36Q53 44 61 47Q53 50 50 59Q47 51 39 48Q47 45 50 36Z', '#ffedcd');
  fill(ctx, 'M33 56a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M66 56a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M50 65a2 2 0 1 0 0 4a2 2 0 1 0 0-4', '#ffedcd');
}

function sprite(paint) {
  const image = document.createElement('canvas');
  image.width = image.height = spriteSize;
  const ctx = image.getContext('2d');
  ctx.scale(spriteSize / 100, spriteSize / 100);
  ctx.lineJoin = 'round';
  const halo = ctx.createRadialGradient(50, 50, 12, 50, 50, 49);
  halo.addColorStop(0, '#f9c78036');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 100, 100);
  ctx.shadowColor = '#0728238c';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  paint(ctx);
  return image;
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

export function createGifts(canvas, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { resize() {}, launch() {}, dismiss() {}, setPaused() {}, setReducedMotion() {}, dispose() {} };
  let images;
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
  let retreat = 0;
  let closing = false;

  function draw() {
    if (paintedBounds) ctx.clearRect(...paintedBounds);
    let left = width;
    let top = height;
    let right = 0;
    let bottom = 0;
    for (const gift of gifts) {
      const arrival = gift.age / gift.duration;
      const fade = closing ? retreat / retreatSeconds : 0;
      const progress = arrival * (1 - fade * 0.60);
      const opacity = Math.min(1, 0.48 + gift.age * 5.5) * (1 - fade);
      const [x, y] = position(gift, progress);
      let pad = gift.size * 0.72;
      ctx.save();
      ctx.translate(x, y);
      if (arrival < 1 && !closing && !reducedMotion) {
        const [fromX, fromY] = position(gift, Math.max(0, progress - 0.17));
        const angle = Math.atan2(y - fromY, x - fromX);
        const length = Math.min(108, Math.hypot(x - fromX, y - fromY) * 1.45 + 18);
        pad = Math.max(pad, length + 23);
        ctx.rotate(angle);
        ctx.globalAlpha = opacity * Math.min(1, progress * 17) * 0.88;
        ctx.drawImage(trail, -length - 4, -18, length, 36);
        ctx.rotate(-angle);
      }
      ctx.globalAlpha = opacity;
      ctx.rotate(gift.tilt + Math.sin(gift.phase + progress * 4.4) * 0.21);
      const size = gift.size * (0.57 + 0.43 * Math.min(1, gift.age * 4)) * (1 - fade * 0.45);
      ctx.drawImage(gift.image, -size / 2, -size / 2, size, size);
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
      for (const gift of gifts) gift.age = Math.min(gift.duration, gift.age + elapsed);
    }
    draw();
    frame = 0;
    schedule();
  }

  function schedule() {
    const moving = closing || gifts.some((gift) => gift.age < gift.duration);
    if (!frame && moving && !paused && !reducedMotion && !disposed) frame = requestAnimationFrame(animate);
  }

  function layout() {
    const compact = width < 620;
    const baseSize = clamp(Math.min(width * 0.155, height * 0.109), 30, compact ? 68 : 83);
    const edge = baseSize * 0.54;
    const spreadX = Math.max(0, Math.min(width * 0.33, height * 0.29, 250, width / 2 - edge));
    const spreadY = Math.min(height * 0.205, compact ? width * 0.40 : 144);
    const x = width * origin.x;
    const y = height * origin.y;
    const centerX = clamp(x, edge + spreadX, width - edge - spreadX);
    const centerY = clamp(y - height * 0.036, height * 0.33, height * 0.58);
    gifts.forEach((gift, index) => {
      const [across, up, scale, tilt] = placements[index];
      gift.x = x;
      gift.y = y;
      gift.endX = centerX + across * spreadX * origin.side;
      gift.endY = centerY + up * spreadY;
      gift.arc = Math.min(y * 0.26, 18 + (index % 3) * 11);
      gift.size = baseSize * scale;
      gift.tilt = tilt * origin.side;
    });
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(1200000 / (bounds.width * bounds.height)));
    if (bounds.width === width && bounds.height === height && pixelScale === scale) return;
    width = bounds.width;
    height = bounds.height;
    pixelScale = scale;
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    paintedBounds = undefined;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (gifts.length) layout();
    draw();
  }

  function launch(x, y) {
    if (disposed || !width || !height || !Number.isFinite(x + y)) return;
    images ??= [parcel, bell, bauble, candy, gingerbread].map(sprite);
    if (!reducedMotion) trail ??= trailStamp();
    origin = { x: clamp(x / width, 0, 1), y: clamp(y / height, 0, 1), side: x < width / 2 ? -1 : 1 };
    closing = false;
    retreat = 0;
    gifts = images.map((image, index) => {
      const duration = 0.83 + index * 0.048;
      return {
        image, duration, age: reducedMotion ? duration : 0.06 + (4 - index) * 0.025, phase: index * 1.68,
      };
    });
    layout();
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
        for (const gift of gifts) gift.age = gift.duration;
      }
      draw();
    }
  }

  function dispose() {
    disposed = true;
    setPaused(true);
    gifts = [];
    draw();
  }

  return { resize, launch, dismiss, setPaused, setReducedMotion, dispose };
}
