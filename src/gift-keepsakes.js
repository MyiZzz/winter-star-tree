import { fill, gradient } from './gift-art.js';

function stroke(ctx, outline, paint, width = 1) {
  ctx.strokeStyle = paint;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(outline));
}

function dot(ctx, x, y, radius, paint) {
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function pine(ctx, x, y, size, edge, shade) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  fill(ctx, 'M0-11L5-4H3L8 2H5L11 9H-11L-5 2H-8L-3-4H-5Z', shade);
  fill(ctx, 'M0-11L0-4H-3L0 2H-5L0 7L-9 8L-5 2H-8L-3-4H-5Z', edge);
  ctx.restore();
}

function snowGlobe(ctx) {
  const glass = ctx.createRadialGradient(38, 27, 1, 52, 46, 37);
  glass.addColorStop(0, '#5b8f9b');
  glass.addColorStop(0.5, '#254e63');
  glass.addColorStop(0.84, '#162e44');
  glass.addColorStop(1, '#326173');
  fill(ctx, 'M27 72C7 54 15 16 43 12C76 5 94 44 77 68L72 75H29Z', glass, '#b9dbe1', 1.5);
  dot(ctx, 65, 30, 6, '#ffe9b6');
  dot(ctx, 67, 28, 4.9, '#375d70');
  fill(ctx, 'M19 57L32 43L43 57L49 51L59 59L70 46L83 58L77 67L72 75H29Z', '#4d7887');
  fill(ctx, 'M20 60L36 54L44 59L56 54L74 54L81 62L72 75H29Z', '#d1e4df');
  pine(ctx, 31, 59, 22, '#739e9a', '#253f41');
  pine(ctx, 73, 60, 18, '#729b98', '#294649');
  fill(ctx, 'M43 54L59 53L59 67L43 66Z', '#9b5946');
  fill(ctx, 'M59 53L66 56L66 65L59 67Z', '#613b36');
  fill(ctx, 'M50 42L57 43L66 54L59 55L50 46L41 55L38 55Z', '#f3f5df', '#9fb3b3', 0.7);
  fill(ctx, 'M47 57H51V61H47Z M54 58H57V63H54Z', '#ffe0a0');
  stroke(ctx, 'M26 42Q26 29 41 21 M23 47L23 50 M70 22Q78 29 79 39', '#e6f6ebaa', 1.2);
  for (const [x, y, radius] of [[34,31,.9],[48,23,.65],[53,36,1.1],[42,42,.65],[71,39,.75],[76,48,.8],[30,48,.8],[37,58,.75],[68,59,.8],[54,68,1.1],[64,67,.6],[31,66,.9],[76,55,.6]]) {
    dot(ctx, x, y, radius, '#eff1cedb');
  }
  const brass = gradient(ctx, ['#f8dfa0', '#b17b41', '#53341f'], 28, 72, 72, 90);
  fill(ctx, 'M26 71Q50 67 74 71L78 87Q51 94 21 87Z', brass, '#785532', 1.25);
  stroke(ctx, 'M24 78Q49 81 77 77 M23 85Q50 90 77 84', '#edc786a8', 1.2);
  fill(ctx, 'M40 79Q50 81 60 79L60 85Q50 87 40 85Z', '#e7c184', '#8c5c39', 0.75);
  stroke(ctx, 'M45 83H55 M49 81L51 85 M51 81L49 85', '#956839', 0.65);
}

function lantern(ctx) {
  const brass = gradient(ctx, ['#fff0bd', '#c29350', '#784820', '#d7aa64'], 22, 24, 77, 83);
  const glow = ctx.createRadialGradient(47, 60, 1, 48, 54, 31);
  glow.addColorStop(0, '#ffe7a6');
  glow.addColorStop(0.31, '#bb813f');
  glow.addColorStop(1, '#283335');
  stroke(ctx, 'M42 26C33 7 67 5 59 25', '#633c23', 4.5);
  stroke(ctx, 'M42 23C37 7 65 10 58 23', '#efd28c', 1.5);
  fill(ctx, 'M44 24L57 23L60 29L72 34L73 69L82 83L75 89H24L19 82L25 70L27 37L34 31L43 28Z', brass, '#7d593d', 1.4);
  fill(ctx, 'M32 43L51 39L51 75H32Z M54 39L66 42L67 75H54Z', glow, '#633e24', 1.8);
  fill(ctx, 'M34 46L49 42L41 60L34 62Z M56 44L64 45L57 57Z', '#fff3c644');
  fill(ctx, 'M44 66H54L56 72H43Z', '#924f2d');
  fill(ctx, 'M49 67C43 61 49 57 50 54C52 58 57 65 49 67Z', '#fff2bb');
  stroke(ctx, 'M34 35L44 31L57 31L66 35 M23 80H76 M29 84H73 M40 38V77 M61 41V77', '#f3d59bb4', 1.15);
  for (const x of [30, 49, 69]) dot(ctx, x, 85, 1.05, '#7a4e2e');
}

function hollyWreath(ctx) {
  const pinePaint = gradient(ctx, ['#aace9a', '#3b7154', '#153a35'], 24, 21, 79, 80);
  fill(ctx, 'M49 14C72 11 89 31 87 51C85 73 67 88 47 87C23 86 11 67 12 48C13 26 30 12 49 14ZM50 34C39 34 33 42 33 51C32 61 40 67 50 68C61 69 68 61 68 50C68 40 61 34 50 34Z', pinePaint, '#224d3d', 1.25);
  for (let index = 0; index < 11; index += 1) {
    ctx.save();
    ctx.translate(50, 50);
    ctx.rotate(index * Math.PI * 2 / 11);
    const leaf = gradient(ctx, ['#8aab77', '#397552', '#18453f'], -16, -34, 14, -17);
    fill(ctx, 'M-17-28Q-9-30-6-37Q-2-35 3-38Q5-35 13-35Q12-30 17-28Q10-23 9-18Q2-21-2-18Q-5-22-11-21Z', leaf, '#27654c', 0.7);
    stroke(ctx, 'M-12-27Q-1-29 13-29 M-2-28L5-34 M1-28L6-23', '#b4ca83a3', 0.6);
    if (index % 3 !== 1) {
      dot(ctx, -2, -25, 3.3, '#9c3143');
      dot(ctx, 2, -22, 2.8, '#b6454d');
      dot(ctx, -3, -26, 0.9, '#f7aa83');
    }
    ctx.restore();
  }
  const silk = gradient(ctx, ['#ea8d80', '#b74351', '#5d2537', '#c75b64'], 29, 63, 70, 90);
  fill(ctx, 'M47 70C42 64 31 63 28 71C26 79 37 77 44 74L36 92L42 88L49 77L60 92L59 85L54 75C63 79 75 75 70 68C66 63 57 66 52 70Z', silk, '#802c40', 1.45);
  fill(ctx, 'M46 68Q50 65 55 70L54 76Q48 79 44 74Z', '#db776d', '#9b3c4a', 0.9);
  stroke(ctx, 'M31 72Q37 69 44 72 M55 73Q61 68 67 71', '#f6a3949c', 0.9);
}

function stocking(ctx) {
  const velvet = gradient(ctx, ['#e67672', '#ad4357', '#5f223c'], 25, 22, 75, 83);
  fill(ctx, 'M40 23L74 27Q71 50 73 69Q65 84 43 89Q20 94 15 83Q10 70 28 64Q39 60 41 46Z', velvet, '#66283d', 1.55);
  fill(ctx, 'M15 77Q18 69 28 66Q32 77 41 88Q20 93 15 83Z', '#742b44');
  fill(ctx, 'M57 74Q63 65 73 65L73 70Q69 80 59 84Z', '#792d45');
  stroke(ctx, 'M13 80Q22 78 27 67 M26 90Q23 81 16 76 M62 82Q60 71 70 66 M30 65Q46 62 46 35 M72 37L69 59', '#e2787794', 1.1);
  stroke(ctx, 'M44 23Q36 5 29 15Q27 19 37 26', '#b77761', 3.7);
  const wool = gradient(ctx, ['#ffefce', '#e6c99d', '#a78871'], 37, 20, 69, 42);
  fill(ctx, 'M36 23Q54 23 78 27L76 40Q56 42 35 36Z', wool, '#c49d78', 1.4);
  for (let x = 39; x <= 74; x += 4) {
    stroke(ctx, `M${x} ${25 + (x - 39) * 0.09}l-1.2 10`, '#fff2d8a8', 0.75);
  }
  stroke(ctx, 'M47 58L64 63 M57 51L54 69 M50 52L61 68 M62 54L48 66 M50 73L56 72 M53 76L54 70', '#ffe2b2', 1.45);
  for (const [x, y] of [[44,57],[63,52],[65,68],[42,75],[41,69],[65,47]]) dot(ctx, x, y, 0.8, '#ffce98');
}

function framedForest(ctx) {
  const brass = gradient(ctx, ['#f6d79b', '#ac7549', '#5c412d', '#d5a870'], 15, 22, 86, 78);
  fill(ctx, 'M44 16L52 8L58 15Z', '#272b30', '#d2a367', 1.7);
  fill(ctx, 'M12 21L84 17L91 77L87 82L17 85L9 78Z', '#634936', '#463129', 1.2);
  fill(ctx, 'M12 20L84 15L89 76L14 81Z', brass, '#eed1a0', 1.2);
  fill(ctx, 'M19 27L78 23L83 68L21 73Z', '#e8debe');
  ctx.save();
  ctx.clip(new Path2D('M21 29L76 25L80 66L23 70Z'));
  ctx.fillStyle = gradient(ctx, ['#172e47', '#426f86', '#a0b3ad'], 38, 28, 50, 65);
  ctx.fillRect(18, 23, 66, 50);
  dot(ctx, 65, 37, 5.4, '#f4e7ad');
  fill(ctx, 'M18 57L30 46L39 54L49 42L62 54L68 49L85 59V73H18Z', '#789ba8');
  fill(ctx, 'M18 62L31 54L45 62L59 55L72 58L83 64V73H18Z', '#557e87');
  pine(ctx, 28, 57, 21, '#658c87', '#224a54');
  pine(ctx, 37, 64, 16, '#5b817d', '#234854');
  pine(ctx, 71, 62, 18, '#628782', '#254a51');
  fill(ctx, 'M21 68Q50 68 57 61Q62 60 69 63Q62 64 57 69Q49 73 31 74Z', '#c9d9d7');
  ctx.restore();
  stroke(ctx, 'M15 22L82 18L86 73 M15 78L85 74 M17 26L20 75', '#fee4af8c', 1.05);
}

function toyTrain(ctx) {
  const wood = gradient(ctx, ['#efbb78', '#b87944', '#71482f'], 20, 46, 76, 77);
  const red = gradient(ctx, ['#ed8974', '#b7434c', '#652a42'], 39, 45, 71, 68);
  const metal = gradient(ctx, ['#d6ae68', '#735333', '#d9b679'], 23, 68, 76, 84);
  fill(ctx, 'M15 63L73 63L86 73L85 79L18 80L11 74Z', wood, '#755035', 1.25);
  fill(ctx, 'M17 40L33 32L47 39V68L17 70Z', '#693248', '#d18968', 1.4);
  fill(ctx, 'M18 36L34 28L48 34L49 40L15 41Z', '#326053', '#7fa482', 1.5);
  fill(ctx, 'M22 44L29 43L29 54L22 55Z M33 43L41 42V53L33 54Z', '#e8c18e', '#8f5d47', 1.1);
  fill(ctx, 'M44 49Q60 43 75 49L75 68Q60 74 44 68Z', red, '#d08662', 1.1);
  fill(ctx, 'M75 48Q84 49 84 59Q84 67 75 69Z', '#552e3c', '#c28860', 1.25);
  fill(ctx, 'M64 50L64 35L62 35L62 30L75 30L75 36L72 37L72 48Z', '#284f48', '#bd9c65', 1.25);
  fill(ctx, 'M43 55L77 53L77 56L43 59Z M44 65L76 63L76 66L44 69Z', '#f4ad688c');
  stroke(ctx, 'M17 74L79 72 M20 77L76 76 M19 64L38 63 M78 70L83 74', '#ffe1a37d', 1.15);
  for (const [x, y, radius] of [[24, 78, 10], [48, 78, 10], [72, 76, 8]]) {
    dot(ctx, x, y, radius, '#392f31');
    dot(ctx, x, y, radius - 2, metal);
    dot(ctx, x, y, radius - 4.4, '#68434a');
    stroke(ctx, `M${x - 3.8} ${y}h7.6 M${x} ${y - 3.8}v7.6`, '#d4a766', 1);
    dot(ctx, x, y, 1.75, '#f5cd89');
  }
}

export const keepsakePainters = [snowGlobe, lantern, hollyWreath, stocking, framedForest, toyTrain];
