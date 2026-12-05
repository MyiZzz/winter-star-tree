const tau = Math.PI * 2;
const horizonRatio = 0.655;

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function haze(ctx, x, y, rx, ry, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function falloff(offset, width) {
  return Math.exp(-((offset / width) ** 2));
}

function paintAurora(ctx, width, height) {
  const texture = document.createElement('canvas');
  texture.width = Math.min(570, Math.ceil(width * 0.8));
  texture.height = 210;
  const light = texture.getContext('2d');
  const { width: w, height: h } = texture;
  const pixels = light.createImageData(w, h);
  const compact = width < 650;

  // Smooth veils taper upward, with fine vertical fibers in the brighter edge.
  for (let i = 0; i < w; i++) {
    const x = i / (w - 1);
    const phase = (x + (compact ? 0.12 : 0)) * tau;
    const lower = 0.31 + 0.13 * Math.sin(phase + 0.25) + 0.068 * Math.sin(phase * 2.15 + 2.1);
    const upper = lower - 0.12 + 0.072 * Math.sin(phase * 1.4 + 2.5);
    const violet = 0.35 + 0.09 * Math.sin(phase + 2.4);
    const fade = Math.sin(Math.PI * (0.09 + x * 0.73)) ** 1.6;
    const fiberPhase = i * 0.72 + 3.7 * Math.sin(i * 0.12);
    for (let j = 0; j < h; j++) {
      const y = j / h;
      const fibers = 0.88 + 0.078 * Math.sin(fiberPhase + 11 * y + 2 * Math.sin(y * 6 + phase)) + 0.042 * Math.sin(i * 1.73 + y * 13);
      const green = (falloff(y - lower, 0.054) * 0.72 + falloff(y - lower + 0.053, 0.155) * 0.38) * fade * fibers;
      const ice = falloff(y - upper, 0.123) * fade * 0.38;
      const purple = falloff(y - violet, 0.095) * Math.max(0, x - 0.53) ** 1.5;
      const offset = 4 * (j * w + i);
      pixels.data[offset] = Math.min(255, green * 25 + ice * 65 + purple * 270);
      pixels.data[offset + 1] = Math.min(255, green * 123 + ice * 105 + purple * 120);
      pixels.data[offset + 2] = Math.min(255, green * 79 + ice * 138 + purple * 300);
      pixels.data[offset + 3] = Math.round(Math.min(1, (green + ice + purple) * 0.83) * 255);
    }
  }
  light.putImageData(pixels, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(texture, 0, 0, width, height * 0.65);
  ctx.save();
  ctx.translate(0, height * 0.89);
  ctx.scale(1, -0.24);
  ctx.globalAlpha = 0.36;
  ctx.drawImage(texture, 0, 0, width, height * 0.65);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

function paintRidge(ctx, width, height, shore, seed, rise, base, snow) {
  const random = seededRandom(seed);
  const ridge = [];
  const steps = width < 620 ? 32 : 67;
  for (let i = -1; i <= steps + 1; i++) {
    const x = i / steps;
    const profile = 0.28 + 0.73 * (2 * Math.abs(x - 0.51)) ** 1.35;
    const peaks = 0.34 + 0.39 * (0.5 + 0.5 * Math.sin(x * 21 + seed)) + random() * 0.37;
    ridge.push([width * x, shore - height * rise * profile * peaks]);
  }
  const fill = ctx.createLinearGradient(0, shore - height * rise, 0, shore);
  fill.addColorStop(0, snow);
  fill.addColorStop(1, base);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, shore);
  for (const [x, y] of ridge) ctx.lineTo(x, y);
  ctx.lineTo(width, shore + 1);
  ctx.fill();

  ctx.fillStyle = '#b9ced8';
  for (let i = 1; i < ridge.length - 1; i++) {
    const [x, y] = ridge[i];
    const [beforeX, beforeY] = ridge[i - 1];
    const [afterX, afterY] = ridge[i + 1];
    if (y > beforeY || y > afterY) continue;
    ctx.globalAlpha = 0.019 + random() * 0.065;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(afterX, afterY);
    ctx.lineTo(x + width * 0.017, shore - (shore - y) * 0.23);
    ctx.lineTo((x + beforeX) / 2, (y * 2 + beforeY) / 3);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintFallback(ctx, width, height, scattered) {
  const random = seededRandom(485);
  const radius = Math.min(width * 0.32, height * 0.255);
  const tall = Math.min(height * 0.61, width * 1.2);
  const floor = height * 0.79;
  for (let i = 0; i < 1500; i++) {
    const t = random();
    const angle = random() * tau;
    const extent = scattered ? radius * (0.2 + random() * 1.4) : radius * (1 - t) * random();
    const x = width * 0.5 + Math.cos(angle) * extent;
    const y = scattered ? height * 0.5 + Math.sin(angle) * extent * 0.82 : floor - t * tall;
    ctx.fillStyle = i % 5 === 0 ? '#ffe3aa' : '#7ccfc8';
    ctx.globalAlpha = 0.1 + random() * 0.65;
    ctx.fillRect(x, y, 0.5 + random() * 1.2, 0.5 + random() * 1.2);
  }
  ctx.globalAlpha = 1;
  if (scattered) return;

  ctx.strokeStyle = '#e6bf7499';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 360; i++) {
    const t = i / 360;
    const angle = t * tau * 5.7;
    const x = width * 0.5 + Math.sin(angle) * radius * (1 - t);
    const y = floor - t * tall + Math.cos(angle) * 0.15 * radius * (1 - t);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#fff0c8';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5 - Math.PI / 2;
    const size = i % 2 ? 5 : 12;
    ctx.lineTo(width * 0.5 + Math.cos(angle) * size, floor - tall - 3 + Math.sin(angle) * size);
  }
  ctx.fill();
}

export function createLandscape(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let ratio = 0;
  let fallback = false;
  let scattered = false;
  let animatedAurora = false;

  function paint() {
    if (!ctx || !width || !height) return;
    const shore = height * horizonRatio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const night = ctx.createLinearGradient(0, 0, 0, height);
    night.addColorStop(0, '#030b15');
    night.addColorStop(0.46, '#0a202a');
    night.addColorStop(horizonRatio, '#31525d');
    night.addColorStop(horizonRatio + 0.005, '#172f3b');
    night.addColorStop(0.87, '#0b1c27');
    night.addColorStop(1, '#040b14');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, width, height);

    const random = seededRandom(19365);
    for (let i = 0; i < 430; i++) {
      const x = random() * width;
      const y = random() * shore;
      const size = 0.24 + random() ** 4 * 1.35;
      ctx.fillStyle = `rgba(187, 219, 232, ${0.12 + random() ** 2 * 0.51})`;
      ctx.fillRect(x, y, size, size);
    }
    if (!animatedAurora) paintAurora(ctx, width, height);
    haze(ctx, width * 0.49, shore * 0.91, width * 0.49, height * 0.19, '#517c8a52');
    paintRidge(ctx, width, height, shore, 12, 0.151, '#162933', '#546b7c');
    paintRidge(ctx, width, height, shore + height * 0.009, 125, 0.092, '#11232e', '#395669');
    paintRidge(ctx, width, height, shore + height * 0.014, 91, 0.055, '#0e1f29', '#213c48');

    haze(ctx, width * 0.5, height * 0.814, Math.min(width * 0.34, height * 0.27), height * 0.085, '#d5ac742c');
    haze(ctx, width * 0.505, height * 0.801, Math.min(width * 0.28, height * 0.21), height * 0.029, '#fff0c32e');
    for (let i = 0; i < 265; i++) {
      const x = width * (0.5 + (random() - 0.5) * 0.96);
      const y = shore + height * (0.033 + 0.248 * random() ** 1.85);
      const warm = Math.abs(x / width - 0.5) < 0.18 && y > height * 0.779;
      ctx.fillStyle = warm ? `rgba(229, 189, 120, ${0.035 + random() * 0.17})`
        : `rgba(105, 174, 184, ${0.016 + random() * 0.075})`;
      ctx.fillRect(x, y, (0.65 + random() ** 4 * 0.052 * width), 0.5);
    }
    const shimmerWidth = Math.min(width * 0.43, height * 0.31);
    for (let i = 0; i < 410; i++) {
      const depth = random() ** 1.62;
      const side = (random() + random() - 1) * (1 - depth * 0.63);
      const x = width * 0.5 + side * shimmerWidth;
      const y = height * (0.777 + 0.143 * depth);
      const alpha = (1 - depth) ** 2 * (0.06 + random() ** 3 * 0.37);
      ctx.fillStyle = i % 3 ? `rgba(236, 190, 117, ${alpha})` : `rgba(115, 239, 206, ${alpha * 0.78})`;
      ctx.fillRect(x, y, 0.45 + random() * 1.8, 0.6 + random() ** 3 * height * 0.016 * (1 - depth));
    }
    if (fallback) paintFallback(ctx, width, height, scattered);
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!ctx || !clientWidth || !clientHeight) return;
    const scale = Math.min(devicePixelRatio || 1, 1.4, Math.sqrt(980000 / (clientWidth * clientHeight)));
    if (width === clientWidth && height === clientHeight && ratio === scale) return;
    width = clientWidth;
    height = clientHeight;
    ratio = scale;
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    paint();
  }

  return {
    resize,
    setAnimatedAurora(next) {
      if (animatedAurora === next) return;
      animatedAurora = next;
      paint();
    },
    setFallback(needed, nextScattered) {
      if (fallback === needed && (!needed || scattered === nextScattered)) return;
      fallback = needed;
      scattered = nextScattered;
      paint();
    },
  };
}
