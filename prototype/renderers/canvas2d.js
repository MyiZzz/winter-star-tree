const stride = 8;
const depthBands = 64;
const levels = 8;
const tile = 18;
const columns = 32;
const giftTile = 144;

function makeGlows(document) {
  const sheet = document.createElement('canvas');
  sheet.width = columns * tile;
  sheet.height = (levels ** 3 / columns) * tile;
  const ctx = sheet.getContext('2d');
  for (let color = 0; color < levels ** 3; color++) {
    const [red, green, blue] = [color >> 6, (color >> 3) & 7, color & 7].map((n) => Math.round(n * 255 / 7));
    const x = (color & (columns - 1)) * tile;
    const y = (color / columns | 0) * tile;
    const centerX = x + tile / 2;
    const centerY = y + tile / 2;
    const glow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, tile / 2);
    const rgb = `${red}, ${green}, ${blue}`;
    glow.addColorStop(0, `rgba(${rgb}, 1)`);
    glow.addColorStop(0.29, `rgba(${rgb}, .8)`);
    glow.addColorStop(0.56, `rgba(${rgb}, .19)`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, tile, tile);
  }
  return sheet;
}

export async function createRenderer(canvas, atlas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Canvas 2D unavailable');
  const glows = makeGlows(canvas.ownerDocument);
  const heads = new Int32Array(depthBands);
  let next = new Int32Array(0);
  let halfWidth = 0;
  let halfHeight = 0;

  function resize(width, height, dpr) {
    halfWidth = width / 2;
    halfHeight = height / 2;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  // ponytail: 64 fixed depth bands give bounded, linear sorting; use finer bins if layer precision becomes visible.
  function place(z, index) {
    const band = Math.min(depthBands - 1, Math.max(0, (z + 1) * (depthBands / 2) | 0));
    next[index] = heads[band];
    heads[band] = index;
  }

  function render({ particles, gifts }) {
    const particleCount = particles.length / stride;
    const total = particleCount + gifts.length / stride;
    if (total > next.length) next = new Int32Array(Math.max(total, next.length * 2));
    heads.fill(-1);
    for (let index = total - 1; index >= particleCount; index--) {
      const offset = (index - particleCount) * stride;
      if (gifts[offset + 6] > 0 && gifts[offset + 3] > 0) place(gifts[offset + 2], index);
    }
    for (let index = particleCount - 1; index >= 0; index--) {
      const offset = index * stride;
      if (particles[offset + 7] > 0 && particles[offset + 3] > 0) place(particles[offset + 2], index);
    }

    ctx.clearRect(0, 0, halfWidth * 2, halfHeight * 2);
    ctx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < depthBands; band++) {
      for (let index = heads[band]; index !== -1; index = next[index]) {
        if (index < particleCount) {
          const offset = index * stride;
          const size = particles[offset + 3];
          const x = halfWidth * (1 + particles[offset]) - size / 2;
          const y = halfHeight * (1 - particles[offset + 1]) - size / 2;
          const red = particles[offset + 4] * 7 + 0.5 | 0;
          const green = particles[offset + 5] * 7 + 0.5 | 0;
          const blue = particles[offset + 6] * 7 + 0.5 | 0;
          const color = (red << 6) | (green << 3) | blue;
          ctx.globalAlpha = particles[offset + 7];
          ctx.drawImage(glows, (color & (columns - 1)) * tile, (color / columns | 0) * tile, tile, tile, x, y, size, size);
        } else {
          const offset = (index - particleCount) * stride;
          const size = gifts[offset + 3];
          const type = gifts[offset + 4] | 0;
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = gifts[offset + 6];
          if (gifts[offset + 7] !== 1) ctx.filter = `brightness(${Math.max(0, gifts[offset + 7])})`;
          ctx.translate(halfWidth * (1 + gifts[offset]), halfHeight * (1 - gifts[offset + 1]));
          ctx.rotate(-gifts[offset + 5]);
          ctx.drawImage(atlas, (type % 6) * giftTile, Math.floor(type / 6) * giftTile, giftTile, giftTile,
            -size / 2, -size / 2, size, size);
          ctx.restore();
        }
      }
    }
  }

  return { resize, render, dispose() { glows.width = 0; next = new Int32Array(0); } };
}
