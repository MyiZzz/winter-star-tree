export function gradient(ctx, colors, x0, y0, x1, y1) {
  const paint = ctx.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, index) => paint.addColorStop(index / (colors.length - 1), color));
  return paint;
}

export function fill(ctx, outline, paint, edge, lineWidth = 1) {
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

const paperColors = {
  cranberry: ['#f69b97', '#c33a55', '#601629', '#90233d', '#e56e7c', '#ffc0ac'],
  pine: ['#91d6b6', '#26775f', '#123f35', '#235346', '#4f9d7f', '#d9f3c7'],
  midnight: ['#a1bacb', '#4e719c', '#192743', '#304767', '#7194b1', '#cedde3'],
  pearl: ['#fff2d7', '#d0a88e', '#835d53', '#ac7965', '#dfba98', '#fff0c9'],
  violet: ['#d3adc9', '#895a92', '#49244f', '#64406b', '#a97fa7', '#e9cdd8'],
};

function parcel(ctx, color = 'cranberry') {
  const [light, middle, dark, side, lid, edge] = paperColors[color];
  const front = 'M15 38L44 26L86 33L86 70L62 87L15 76Z';
  const paper = gradient(ctx, [light, middle, dark], 12, 28, 75, 87);
  const ribbon = gradient(ctx, ['#ffffe9', '#e4c794', '#957044', '#fff0c8'], 34, 25, 69, 81);
  fill(ctx, front, paper, edge, 0.85);
  fill(ctx, 'M62 47L86 36L86 70L62 87Z', gradient(ctx, [side, dark], 65, 43, 86, 81));
  ctx.save();
  ctx.clip(new Path2D(front));
  ctx.lineWidth = 0.42;
  ctx.strokeStyle = '#fff2d531';
  ctx.beginPath();
  for (let i = -17; i < 96; i += 3) {
    ctx.moveTo(i, 35);
    ctx.lineTo(i + 37, 90);
  }
  ctx.stroke();
  ctx.restore();
  for (const [x, y] of [[24, 61], [54, 67], [29, 70], [47, 56], [81, 63]]) {
    ctx.fillStyle = '#ffedbe78';
    ctx.fillRect(x - 2, y - 0.35, 4, 0.7);
    ctx.fillRect(x - 0.35, y - 2, 0.7, 4);
  }
  fill(ctx, 'M13 34L44 21L88 29L88 44L62 56L13 48Z', gradient(ctx, [light, lid, side], 17, 29, 82, 50), edge, 0.95);
  fill(ctx, 'M62 42L88 29L88 44L62 56Z', side);
  fill(ctx, 'M13 34L44 21L88 29L62 42Z', gradient(ctx, [light, lid], 25, 27, 79, 42));
  fill(ctx, 'M34 29L43 25L74 36L67 40Z M36 38L46 40L46 83L36 81Z M70 36L77 33L77 77L70 82Z', ribbon);
  fill(ctx, 'M38 42L39 42L39 81L38 81Z M73 42L74 41L74 79L73 80Z', '#fff7cf77');
  bow(ctx, 51, 30, 37, '#fff8dc', '#ab784b');
  fill(ctx, 'M48 35L57 37L57 44L52 47L48 42Z', '#f8e8bf', '#b78a52', 0.6);
  fill(ctx, 'M52 38a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0Z', '#a17047');
}

function bell(ctx) {
  const brass = gradient(ctx, ['#8a541b', '#ffedac', '#dca346', '#75420f'], 20, 32, 80, 59);
  fill(ctx, 'M46 25C36 13 64 13 54 25Z', '#46331a', '#f1bf64', 3);
  fill(ctx, 'M18 69C27 61 30 52 31 39C34 22 65 22 69 40C71 56 73 61 82 70L79 77Q51 87 21 77Z', brass, '#ffd994', 1.4);
  fill(ctx, 'M19 70Q48 61 81 70L80 77Q50 87 20 77Z', '#ffdc89', '#986220', 1.1);
  fill(ctx, 'M22 74C25 67 74 67 79 74C73 83 28 83 22 74Z', '#744316', '#ffd37a', 1.3);
  fill(ctx, 'M48 74Q55 72 57 78Q57 86 50 86Q43 85 44 81Z', '#f5c362');
  fill(ctx, 'M34 50Q36 33 44 29L42 40Q35 47 34 50Z', '#fff1ba');
  ctx.strokeStyle = '#905a286f';
  ctx.lineWidth = 0.7;
  ctx.stroke(new Path2D('M30 59Q50 53 72 59 M26 64Q51 58 76 65 M37 47Q51 43 64 46'));
  fill(ctx, 'M52 45L54 49L59 50L54 52L52 56L51 52L46 50L51 49Z', '#fff1b0ac');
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

export const classicPainters = [
  parcel, bell, bauble, candy, gingerbread,
  ...['pine', 'midnight', 'pearl', 'violet'].map((color) => (ctx) => parcel(ctx, color)),
];
