const horizonRatio = 0.72;
const tau = Math.PI * 2;

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function createLandscape(canvas, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { resize() {}, setPaused() {}, dispose() {} };

  const sky = document.createElement('canvas');
  const terrain = document.createElement('canvas');
  const light = document.createElement('canvas');
  const skyCtx = sky.getContext('2d');
  const terrainCtx = terrain.getContext('2d');
  const lightCtx = light.getContext('2d');
  let width = 0;
  let height = 0;
  let scale = 1;
  let horizon = 0;
  let compact = false;
  let frame = 0;
  let previous = 0;
  let lastRender = -100;
  let clock = 0;
  let paused = reducedMotion;

  function ellipse(context, x, y, rx, ry, hue) {
    context.save();
    context.translate(x, y);
    context.scale(rx, ry);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, hue);
    light.addColorStop(1, 'transparent');
    context.fillStyle = light;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  function paintSky() {
    const shade = skyCtx.createLinearGradient(0, 0, 0, horizon);
    shade.addColorStop(0, '#040c11');
    shade.addColorStop(0.68, '#07171b');
    shade.addColorStop(1, '#173331');
    skyCtx.fillStyle = shade;
    skyCtx.fillRect(0, 0, width, horizon + 1);
    ellipse(skyCtx, width * 0.73, horizon * 0.79, width * 0.64, height * 0.52, '#143c36');
    ellipse(skyCtx, width * 0.8, height * 0.16, width * 0.46, height * 0.28, '#1926358c');

    const random = seededRandom(7941);
    const count = Math.round(Math.min(360, (width * height) / 2700));
    for (let index = 0; index < count; index += 1) {
      const x = random() * width;
      const y = random() * horizon * 0.91;
      const large = random() > 0.975;
      const alpha = (random() * 0.31 + 0.08) * (compact || x > width * 0.42 ? 1 : 0.28);
      skyCtx.fillStyle = `rgba(198, 233, 230, ${alpha})`;
      skyCtx.beginPath();
      skyCtx.arc(x, y, large ? 1.35 : 0.32 + random() * 0.5, 0, tau);
      skyCtx.fill();
      if (large) {
        skyCtx.fillRect(x - 3, y - 0.28, 6, 0.56);
        skyCtx.fillRect(x - 0.28, y - 3.3, 0.56, 6.6);
      }
    }
  }

  function paintRidge(random, rise, baseline, color, snow) {
    const ridge = [];
    const subdivisions = compact ? 13 : 25;
    // Seeded valleys and summits keep the facets stable as the stage resizes.
    for (let index = 0; index <= subdivisions + 2; index += 1) {
      const x = (index - 1 + random() * 0.72) * width / subdivisions;
      const prominence = compact ? 0.67 : 0.46 + index / 55;
      const mass = 0.56 + 0.25 * Math.sin(index * 0.59 + rise) + 0.13 * Math.sin(index * 1.37);
      const summit = 0.32 + random() * 0.68;
      ridge.push([x, baseline - rise * prominence * mass * summit]);
    }

    terrainCtx.fillStyle = color;
    terrainCtx.beginPath();
    terrainCtx.moveTo(0, horizon + 1);
    ridge.forEach(([x, y]) => terrainCtx.lineTo(x, y));
    terrainCtx.lineTo(width, horizon + 1);
    terrainCtx.fill();

    terrainCtx.fillStyle = snow;
    for (let index = 1; index < ridge.length - 1; index += 1) {
      const [x, y] = ridge[index];
      const [beforeX, beforeY] = ridge[index - 1];
      const [afterX, afterY] = ridge[index + 1];
      if (y >= beforeY || y >= afterY) continue;
      terrainCtx.globalAlpha = 0.32 + random() * 0.68;
      terrainCtx.beginPath();
      terrainCtx.moveTo(x, y);
      terrainCtx.lineTo(afterX, afterY);
      terrainCtx.lineTo(x + (afterX - beforeX) * 0.12, y + (horizon - y) * 0.57);
      terrainCtx.lineTo(x + (beforeX - x) * 0.32, y + (beforeY - y) * 0.32);
      terrainCtx.closePath();
      terrainCtx.fill();
    }
    terrainCtx.globalAlpha = 1;
  }

  function paintTerrain() {
    const lake = terrainCtx.createLinearGradient(0, horizon, 0, height);
    lake.addColorStop(0, '#122c2b');
    lake.addColorStop(0.36, '#102524');
    lake.addColorStop(1, '#040d10');
    terrainCtx.fillStyle = lake;
    terrainCtx.fillRect(0, horizon, width, height - horizon);
    ellipse(terrainCtx, width * 0.76, horizon + height * 0.029, width * 0.38, height * 0.12, '#36635960');

    const random = seededRandom(16026);
    paintRidge(random, height * 0.15, horizon - height * 0.014, '#234043', '#3d5b5b');
    paintRidge(random, height * 0.106, horizon - height * 0.006, '#1b3436', '#2b4648');
    paintRidge(random, height * 0.064, horizon, '#122a2c', '#284345');

    const haze = terrainCtx.createLinearGradient(0, horizon - height * 0.035, 0, horizon + height * 0.027);
    haze.addColorStop(0, 'transparent');
    haze.addColorStop(0.55, '#8accbc28');
    haze.addColorStop(1, 'transparent');
    terrainCtx.fillStyle = haze;
    terrainCtx.fillRect(0, horizon - height * 0.035, width, height * 0.062);

    for (let index = 0; index < 340; index += 1) {
      const x = random() * width;
      const depth = random() ** 1.8;
      const y = horizon + depth * (height - horizon);
      const length = (random() ** 2.7 * 0.068 + 0.001) * width * (0.26 + depth);
      const opacity = (0.023 + random() * 0.075) * (compact || x > width * 0.46 ? 1 : 0.29);
      terrainCtx.fillStyle = `rgba(115, 185, 173, ${opacity})`;
      terrainCtx.fillRect(x, y, length, 0.35 + depth * 0.4);
    }
  }

  const curtains = [
    { start: 0.62, end: 1.26, y: 0.116, amplitude: 0.055, phase: 2.92, color: '174, 117, 255', power: 0.63 },
    { start: 0.29, end: 1.18, y: 0.195, amplitude: 0.071, phase: 0.74, color: '63, 239, 177', power: 0.61 },
    { start: 0.45, end: 1.17, y: 0.257, amplitude: 0.062, phase: 2.37, color: '113, 244, 190', power: 0.40 },
    { start: 0.14, end: 0.95, y: 0.149, amplitude: 0.046, phase: 3.8, color: '43, 175, 155', power: 0.16 },
  ];

  function paintAurora(time) {
    lightCtx.clearRect(0, 0, width, horizon + 1);
    for (const curtain of curtains) {
      const start = (compact ? curtain.start - 0.25 : curtain.start) * width;
      const end = (compact ? curtain.end + 0.04 : curtain.end) * width;
      const color = (opacity) => `rgba(${curtain.color}, ${opacity})`;
      const light = lightCtx.createLinearGradient(start, 0, end, 0);
      light.addColorStop(0, color(0));
      light.addColorStop(0.28, color(curtain.power * 0.47));
      light.addColorStop(0.58, color(curtain.power));
      light.addColorStop(0.83, color(curtain.power * 0.61));
      light.addColorStop(1, color(0));
      lightCtx.fillStyle = light;

      const contour = [];
      for (let index = 0; index <= 48; index += 1) {
        const fraction = index / 48;
        const wave = Math.sin(fraction * 7.4 + curtain.phase + time * 0.068)
          + Math.sin(fraction * 15.8 - curtain.phase + time * 0.042) * 0.26;
        contour.push({
          x: start + fraction * (end - start),
          y: height * (curtain.y + wave * curtain.amplitude),
          lift: height * (0.13 + 0.044 * Math.sin(fraction * 12.8 + curtain.phase)),
        });
      }

      // Continuous translucent bands create a soft curtain without column seams.
      for (let layer = 0; layer < 24; layer += 1) {
        const reach = (24 - layer) / 24;
        lightCtx.globalAlpha = Math.sin((layer + 1) * Math.PI / 25) * 0.052;
        lightCtx.beginPath();
        for (const point of contour) lightCtx.lineTo(point.x, point.y - point.lift * reach);
        for (let index = contour.length - 1; index >= 0; index -= 1) {
          const point = contour[index];
          lightCtx.lineTo(point.x, point.y + height * reach * 0.044);
        }
        lightCtx.closePath();
        lightCtx.fill();
      }
    }
    lightCtx.globalAlpha = 1;
  }

  function render() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.drawImage(sky, 0, 0, width, height);
    paintAurora(clock);
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(light, 0, 0, width, horizon);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(terrain, 0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon, width, height - horizon);
    ctx.clip();
    ctx.translate(0, horizon + (height - horizon) * 0.82);
    ctx.scale(1, -0.4);
    ctx.globalAlpha = 0.46;
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(light, 0, 0, width, horizon);
    ctx.restore();

    const leftShade = ctx.createLinearGradient(0, 0, width, 0);
    leftShade.addColorStop(0, compact ? '#06111045' : '#061110f4');
    leftShade.addColorStop(0.35, compact ? '#06111008' : '#061110bb');
    leftShade.addColorStop(0.65, '#06111008');
    leftShade.addColorStop(1, '#06111028');
    ctx.fillStyle = leftShade;
    ctx.fillRect(0, 0, width, height);

    const floorShade = ctx.createLinearGradient(0, height * 0.91, 0, height);
    floorShade.addColorStop(0, '#06111000');
    floorShade.addColorStop(1, '#061110d9');
    ctx.fillStyle = floorShade;
    ctx.fillRect(0, height * 0.91, width, height * 0.09);
  }

  function animate(now) {
    if (now - lastRender > 39) {
      clock += previous ? Math.min(80, now - previous) / 1000 : 0;
      previous = now;
      lastRender = now;
      render();
    }
    frame = requestAnimationFrame(animate);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width < 1 || bounds.height < 1) return;
    const pixelScale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1100000 / (bounds.width * bounds.height)));
    if (width === bounds.width && height === bounds.height && scale === pixelScale) return;
    width = bounds.width;
    height = bounds.height;
    scale = pixelScale;
    compact = width < 680;
    horizon = height * horizonRatio;

    for (const layer of [canvas, sky, terrain]) {
      layer.width = Math.ceil(width * scale);
      layer.height = Math.ceil(height * scale);
    }
    light.width = Math.ceil(width * 0.74);
    light.height = Math.ceil(horizon * 0.74);
    skyCtx.setTransform(scale, 0, 0, scale, 0, 0);
    terrainCtx.setTransform(scale, 0, 0, scale, 0, 0);
    lightCtx.setTransform(light.width / width, 0, 0, light.height / horizon, 0, 0);
    lightCtx.globalCompositeOperation = 'screen';
    paintSky();
    paintTerrain();
    render();
    if (!paused && !frame) frame = requestAnimationFrame(animate);
  }

  function setPaused(nextPaused) {
    if (paused === nextPaused) return;
    paused = nextPaused;
    previous = 0;
    cancelAnimationFrame(frame);
    frame = width && !paused ? requestAnimationFrame(animate) : 0;
  }

  return { resize, setPaused, dispose: () => setPaused(true) };
}
