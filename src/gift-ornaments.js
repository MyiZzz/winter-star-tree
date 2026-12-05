import { fill, gradient } from './gift-art.js';

function stroke(ctx, outline, paint, width) {
  ctx.strokeStyle = paint;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(outline));
}

function radial(ctx, colors, x, y, radius) {
  const paint = ctx.createRadialGradient(x, y, 0, x + radius * 0.28, y + radius * 0.32, radius);
  colors.forEach((color, index) => paint.addColorStop(index / (colors.length - 1), color));
  return paint;
}

function snowflake(ctx) {
  const branch = 'M-4 5L-5-13L-17-24L-14-30L-6-24L-5-39L0-46L5-39L6-24L14-30L17-24L5-13L4 5Z';
  const crystal = gradient(ctx, ['#ddfff9', '#8bd6e2', '#3a7898', '#dbf8f7'], -13, -34, 12, -7);
  ctx.save();
  ctx.translate(50, 50);
  for (let arm = 0; arm < 6; arm++) {
    fill(ctx, branch, crystal, '#c3f5f4', 1.5);
    fill(ctx, 'M0-44L3-38L2-14L0-2L-3-15Z M-16-25L-13-27L-4-17L-3-13Z', '#e9fffc99');
    fill(ctx, 'M15-27L16-24L5-13L4-17Z M0-44L-3-38L-3-26L0-23Z', '#2d698aa6');
    stroke(ctx, 'M0-39L0-16L5-21L12-25', '#fffdf0', 1);
    ctx.rotate(Math.PI / 3);
  }
  ctx.restore();
  fill(ctx, 'M50 37L61 43L61 56L50 63L39 56L39 43Z', radial(ctx,
    ['#fffff4', '#a8e2de', '#438bb4'], 46, 44, 18), '#e6ffff', 1.4);
  fill(ctx, 'M50 41L56 46L53 51L46 54L43 48Z', '#f1fffc');
  stroke(ctx, 'M50 42L53 51L59 54M53 51L50 61', '#6795ae', 1.1);
}

function musicBox(ctx) {
  const navy = gradient(ctx, ['#527789', '#234559', '#101f32'], 19, 25, 74, 89);
  const brass = gradient(ctx, ['#f1dfa8', '#b38a51', '#6d5439', '#c69d63'], 24, 27, 76, 83);
  fill(ctx, 'M18 25L50 9Q54 7 59 8L86 15L89 42L49 59L16 46Z', navy, '#bba476', 1.25);
  fill(ctx, 'M21 28L54 13L81 19L83 39L49 53L22 43Z',
    gradient(ctx, ['#44657a', '#1b3549', '#315567'], 27, 16, 75, 46), '#a99067', 0.85);
  stroke(ctx, 'M27 33L54 19L76 24M27 40L49 47L76 35', '#b9a47795', 0.8);
  fill(ctx, 'M51 24L54 30L62 31L56 35L55 41L50 37L44 39L46 33L42 29L49 29Z', '#d8bd84');
  fill(ctx, 'M12 53L48 38L90 49L88 76L55 91L11 77Z', navy, '#a78a61', 1.35);
  fill(ctx, 'M55 65L90 49L88 76L55 91Z', gradient(ctx, ['#274862', '#071829'], 63, 47, 83, 85), '#906336', 1.1);
  fill(ctx, 'M12 53L48 38L90 49L55 66Z', brass, '#e1c995', 1.1);
  fill(ctx, 'M21 53L48 42L80 50L55 62Z', '#25384a', '#78592e', 1.3);
  fill(ctx, 'M31 51L53 45Q59 43 62 49L60 54L39 59Q31 59 31 51Z', brass, '#f4db9a', 1.3);
  stroke(ctx, 'M37 49L41 58M43 47L47 56M50 46L53 55M56 45L59 53M66 51L72 49', '#674925', 1.45);
  stroke(ctx, 'M15 70L54 83L85 70M15 60L54 72L85 57', '#b6a082', 1.05);
  fill(ctx, 'M34 72A5 4 0 1 0 44 72A5 4 0 1 0 34 72Z', brass, '#f1d088', 1);
  stroke(ctx, 'M39 71L39 80L45 82L45 77', '#f9d68d', 2.5);
}

function teardrop(ctx) {
  const glass = radial(ctx, ['#f3fffc', '#97dfdd', '#367d97', '#112d42'], 41, 51, 50);
  const drop = 'M50 19C54 34 75 44 79 62C85 77 71 91 50 94C29 91 15 77 21 62C25 44 46 34 50 19Z';
  stroke(ctx, 'M46 17C34 3 64 2 54 18', '#f6dc9b', 2.6);
  fill(ctx, drop, glass, '#cff8f3', 2);
  fill(ctx, 'M50 24L36 51L48 58L60 41Z M23 66L36 51L40 76L28 82Z M48 58L57 79L50 91L40 76Z',
    '#d5fffb90');
  fill(ctx, 'M50 24L60 41L72 53L61 63L48 58Z M72 53L78 69L66 84L57 79L61 63Z',
    '#2247698c');
  fill(ctx, 'M29 82L40 76L50 91Z M57 79L66 84L50 91Z M61 63L72 53L72 65Z', '#8ae3e9');
  stroke(ctx, 'M26 62Q30 49 42 39M22 72Q28 84 43 88M59 88Q73 82 76 73', '#effffece', 1.7);
  fill(ctx, 'M45 42L49 53L60 56L49 60L45 71L41 60L31 56L41 53Z', '#fffbea');
  fill(ctx, 'M61 65L63 71L69 73L63 75L61 81L59 75L53 73L59 71Z', '#effff9b5');
  fill(ctx, 'M44 13Q50 11 56 14L55 22L45 22Z',
    gradient(ctx, ['#fff1ad', '#b8823d', '#f0bd67'], 44, 14, 56, 21), '#e5c08a', 1.1);
}

function cardinal(ctx) {
  const bezel = gradient(ctx, ['#ffebad', '#c28c4e', '#713419', '#f8c47b'], 21, 25, 81, 81);
  const enamel = gradient(ctx, ['#ffab8a', '#d9404e', '#a21d37', '#4f0c28'], 28, 33, 64, 81);
  const body = 'M16 54Q17 42 31 37L31 29L27 20Q37 20 43 29L47 18Q55 22 55 34Q68 39 70 52L92 45L97 49L83 62L92 69L90 75L65 70Q57 80 46 83Q28 89 19 77Q12 68 16 54Z';
  stroke(ctx, 'M48 19C39 7 57 5 57 12Q58 18 52 20', '#efcd82', 2.3);
  fill(ctx, body, bezel, '#65321e', 1.6);
  ctx.save();
  ctx.translate(2.2, 2.2);
  ctx.scale(.956, .956);
  fill(ctx, body, enamel, '#ffd59a', 1.35);
  ctx.restore();
  fill(ctx, 'M22 46Q26 38 37 41L46 51Q41 62 32 61Q22 58 17 55Z', '#3d1630');
  fill(ctx, 'M8 54L21 48L24 54L22 59Z', '#eead59', '#ffe5a6', 1.5);
  fill(ctx, 'M29 46A3 3 0 1 0 35 46A3 3 0 1 0 29 46Z', '#fff0c6');
  fill(ctx, 'M30 46A1.7 1.7 0 1 0 33.4 46A1.7 1.7 0 1 0 30 46Z', '#241b28');
  fill(ctx, 'M41 56Q51 45 63 52Q75 57 84 56L65 67Q55 75 43 76Q38 67 41 56Z',
    gradient(ctx, ['#ff8580', '#d04356', '#72142c'], 45, 49, 67, 74), '#ec8b6c', 1.2);
  stroke(ctx, 'M47 57Q57 52 69 57M47 62Q58 58 72 60M47 68Q62 64 66 63',
    '#ffc0a080', 1.25);
  stroke(ctx, 'M33 28Q38 31 41 36M54 37Q59 40 61 43', '#ffd0a0ad', 1.15);
}

function compass(ctx) {
  const brass = gradient(ctx, ['#fff7cf', '#e5b96e', '#6d4527', '#ffdc97'], 27, 18, 70, 81);
  const dial = radial(ctx, ['#425f62', '#213840', '#111f30'], 44, 44, 41);
  const star = 'M50 5L57 36L76 22L66 41L95 49L66 57L77 77L57 65L50 95L43 65L22 77L35 57L5 50L35 42L22 22L43 35Z';
  fill(ctx, 'M50 13A37 37 0 1 0 50 87A37 37 0 1 0 50 13Z', dial, '#c89557', 1.7);
  stroke(ctx, 'M50 18A32 32 0 1 0 50 82A32 32 0 1 0 50 18Z', '#dbb4789e', 1);
  ctx.save();
  ctx.translate(50, 50);
  for (let index = 0; index < 24; index++) {
    stroke(ctx, 'M0-31L0-34', index % 3 ? '#cfaa7b9b' : '#ffe8a4', 1);
    ctx.rotate(Math.PI / 12);
  }
  ctx.restore();
  fill(ctx, star, brass, '#ffe9b9', 1.15);
  fill(ctx, 'M50 6L50 49L43 35Z M95 49L50 49L66 41Z M50 94L50 49L57 65Z M6 50L50 49L35 57Z',
    '#fff2bd');
  fill(ctx, 'M50 6L57 36L50 49Z M95 49L66 57L50 49Z M50 94L43 65L50 49Z M6 50L35 42L50 49Z',
    '#926435');
  stroke(ctx, 'M50 9L50 46M92 49L54 49M50 91L50 54M9 50L46 50', '#f0cf8e', 0.9);
  fill(ctx, 'M50 41A9 9 0 1 0 50 59A9 9 0 1 0 50 41Z', brass, '#f7df9f', 1.4);
  fill(ctx, 'M50 44A6 6 0 1 0 50 56A6 6 0 1 0 50 44Z',
    radial(ctx, ['#f3fff1', '#84c1bd', '#1e5861'], 47, 46, 7), '#785633', 1);
}

function filigree(ctx) {
  const platinum = radial(ctx, ['#eef6ef', '#90aeb3', '#3b596a', '#1a2a43'], 37, 43, 50);
  const wire = gradient(ctx, ['#fff4d7', '#cde9e4', '#91a9bc', '#ebfff2'], 30, 33, 72, 87);
  const globe = 'M50 24C72 24 86 38 85 58C84 79 68 92 50 92C30 92 15 77 15 57C15 39 30 24 50 24Z';
  stroke(ctx, 'M47 16C37 6 61 4 54 16', '#e3cc9d', 2.6);
  fill(ctx, 'M38 19Q50 13 62 19L61 29L39 29Z',
    gradient(ctx, ['#977a4c', '#fef4cf', '#b89768', '#e9ce92'], 38, 19, 62, 26), '#ead5ad', 1.2);
  stroke(ctx, 'M43 19L43 26M49 17L49 26M55 17L55 26', '#725a40', 0.9);
  fill(ctx, globe, platinum, '#e3f7ec', 1.7);
  ctx.save();
  ctx.clip(new Path2D(globe));
  stroke(ctx, 'M14 46Q50 26 86 46M13 53Q50 34 86 53M14 72Q50 88 86 72M17 79Q50 93 84 79', wire, 1.7);
  stroke(ctx, 'M27 42C31 54 40 47 38 44C33 42 30 51 33 55Q38 63 45 56M73 42C69 54 60 47 62 44C67 42 70 51 67 55Q62 63 55 56M28 75C31 66 38 73 37 78M72 75C69 66 62 73 63 78', wire, 1.8);
  stroke(ctx, 'M17 52Q33 65 17 72M83 52Q67 65 83 72M37 34Q50 40 63 34M37 86Q50 81 63 86', '#f1e8c7af', 1.3);
  fill(ctx, 'M50 45Q57 51 52 57Q62 48 66 55Q65 63 55 61Q66 64 61 72Q56 78 51 65Q54 79 47 77Q42 76 48 65Q38 75 35 68Q33 62 45 61Q34 61 34 54Q39 50 47 57Q43 51 50 45Z', '#cedfdcb9', '#f1f6df', 1.3);
  fill(ctx, 'M50 56L53 60L58 62L53 64L50 69L47 64L42 62L47 60Z', '#f8edc6');
  stroke(ctx, 'M22 49Q27 36 39 32M23 70Q29 83 41 87', '#ffffff97', 1.65);
  ctx.restore();
}

export const ornamentPainters = [snowflake, musicBox, teardrop, cardinal, compass, filigree];
