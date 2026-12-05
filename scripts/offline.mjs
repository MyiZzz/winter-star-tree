import { readFile, writeFile } from 'node:fs/promises';

const output = new URL('../dist/', import.meta.url);
let html = await readFile(new URL('index.html', output), 'utf8');
const scriptTag = /<script type="module" crossorigin src="(\.\/assets\/[^"/]+\.js)"><\/script>/;
const styleTag = /<link rel="stylesheet" crossorigin href="(\.\/assets\/[^"/]+\.css)">/;
const script = html.match(scriptTag);
const style = html.match(styleTag);
if (!script || !style) throw new Error('找不到用于离线预览的脚本或样式');

const [javascript, css, fontLicense, threeLicense] = await Promise.all([
  readFile(new URL(script[1], output), 'utf8'),
  readFile(new URL(style[1], output), 'utf8'),
  readFile(new URL('../src/assets/pinyon-OFL.txt', import.meta.url), 'utf8'),
  readFile(new URL('../node_modules/three/LICENSE', import.meta.url), 'utf8'),
]);
html = html.replace('<!doctype html>', () => `<!doctype html>\n<!--\n${fontLicense.trim()}\n\n${threeLicense.trim()}\n-->`);
await writeFile(new URL('index.html', output), html);
html = html.replace(scriptTag, () => `<script type="module">${javascript.replace(/<\/script/gi, '<\\/script')}</script>`);
html = html.replace(styleTag, () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`);
await writeFile(new URL('冬夜星树.html', output), html);
