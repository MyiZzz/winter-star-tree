const layers = [
  {
    seed: 125, rise: 0.77, shadow: [43, 73, 86], rock: [64, 96, 107], ice: [126, 149, 159],
    profile: [0.44, 0.58, 0.41, 0.67, 0.56, 0.39, 0.29, 0.33, 0.37, 0.22, 0.35, 0.44, 0.39, 0.54, 0.72, 0.59, 0.66],
  },
  {
    seed: 359, rise: 1, shadow: [23, 44, 57], rock: [43, 71, 83], ice: [124, 158, 166],
    profile: [0.67, 0.79, 0.99, 0.73, 0.56, 0.50, 0.31, 0.26, 0.17, 0.14, 0.16, 0.27, 0.34, 0.49, 0.62, 0.81, 0.68, 0.75, 0.57],
  },
  {
    seed: 792, rise: 0.55, shadow: [12, 29, 41], rock: [27, 50, 65], ice: [80, 120, 137],
    profile: [0.87, 0.82, 0.69, 0.64, 0.47, 0.34, 0.32, 0.20, 0.13, 0.06, 0.055, 0.08, 0.19, 0.32, 0.46, 0.43, 0.60, 0.77, 0.84],
  },
  {
    seed: 1022, rise: 0.26, shadow: [9, 23, 34], rock: [19, 44, 55], ice: [50, 86, 100],
    profile: [0.98, 0.77, 0.82, 0.61, 0.41, 0.34, 0.19, 0.07, 0, 0, 0, 0.02, 0.12, 0.28, 0.47, 0.66, 0.52, 0.66, 0.87],
  },
];

const clamp = (value) => Math.min(1, Math.max(0, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const fade = (value) => value * value * (3 - 2 * value);

function hash(index, seed) {
  const value = Math.imul(index ^ seed, 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function noise(position, seed) {
  const index = Math.floor(position);
  return mix(hash(index, seed), hash(index + 1, seed), fade(position - index));
}

function ridgeHeight(layer, x, height) {
  const { profile, rise, seed } = layer;
  const t = x * (profile.length - 1);
  const index = Math.min(profile.length - 2, Math.floor(t));
  const envelope = mix(profile[index], profile[index + 1], fade(t - index));
  const jagged = (noise(x * 67.5, seed) - 0.5) * 0.19
    + (noise(x * 197.3, seed + 9) - 0.5) * 0.07
    + (noise(x * 433.0, seed + 13) - 0.5) * 0.021;
  return height * rise * Math.max(0, envelope + jagged * Math.min(1, envelope * 3.1));
}

export function drawMountains(context, width, height, horizon) {
  if (width < 1 || height < 1 || horizon < 1) return;
  const image = (context.canvas.ownerDocument ?? document).createElement('canvas');
  const relief = Math.min(horizon, height * 0.156, width * 0.235);
  image.width = Math.min(1100, Math.ceil(width));
  image.height = Math.max(1, Math.ceil(relief * image.width / width));
  const brush = image.getContext('2d');
  const pixels = brush.createImageData(image.width, image.height);
  const { data } = pixels;
  const { width: columns, height: rows } = image;
  const ridge = new Float32Array(columns);

  for (const layer of layers) {
    for (let column = 0; column < columns; column++) {
      ridge[column] = Math.min(rows, ridgeHeight(layer, column / (columns - 1 || 1), rows));
    }
    for (let column = 0; column < columns; column++) {
      const x = column / (columns - 1 || 1);
      const peak = ridge[column];
      const top = rows - peak;
      const flank = clamp(0.54 + (ridge[Math.max(0, column - 3)] - ridge[Math.min(columns - 1, column + 3)]) * 0.073);
      const flankSoft = clamp(0.51 + (ridge[Math.max(0, column - 13)] - ridge[Math.min(columns - 1, column + 13)]) * 0.039);
      const drift = noise(x * 7.8, layer.seed + 291);
      const lavender = x * x * 0.063;

      for (let row = Math.floor(top); row < rows; row++) {
        const overlap = clamp(row + 1 - top);
        const depth = Math.max(0, row - top) / rows;
        const altitude = 1 - (row + 0.5) / rows;
        // Fold the vertical runnels lightly to imitate snow channels curving down the ridge.
        const flow = x + depth * (drift * 0.083 - 0.034) + depth * depth * (drift - 0.35) * 0.051;
        const slope = noise(flow * 61.7 + depth * 2.9, layer.seed + 47);
        const fluting = noise(flow * 183.0 - depth * 7.4, layer.seed + 84);
        const silt = noise(x * 384.0 + row * 0.609, layer.seed + 96);
        const gorge = fade(clamp((0.38 - fluting) * 3.3));
        const powder = altitude * 0.88 + flankSoft * 0.18 + slope * 0.34 - gorge * 0.21 + (silt - 0.5) * 0.10;
        const cornice = Math.max(0, 1 - depth * 125) * (0.32 + silt * 0.40);
        const snow = clamp(fade(clamp((powder - 0.39) * 1.5)) * 0.79 + cornice * 0.38);
        const exposed = clamp(altitude * 0.56 + flank * 0.22 + slope * 0.23 - gorge * 0.16);
        const defrost = mix(0.45, 1, clamp(altitude * 5.5));
        const offset = (row * columns + column) * 4;
        const alpha = mix(data[offset + 3], 255, overlap);
        const coverage = alpha ? overlap * 255 / alpha : 0;

        for (let channel = 0; channel < 3; channel++) {
          const stone = mix(layer.shadow[channel], layer.rock[channel], exposed);
          const tint = channel === 0 ? 1 + lavender : channel === 1 ? 1 - lavender * 0.64 : 1 + lavender * 0.48;
          const value = mix(stone, layer.ice[channel], snow * defrost) * tint;
          data[offset + channel] = mix(data[offset + channel], value, coverage);
        }
        data[offset + 3] = alpha;
      }
    }
  }

  brush.putImageData(pixels, 0, 0);
  context.drawImage(image, 0, horizon - relief, width, relief);
}
