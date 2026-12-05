import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { mirrorProjectionSource, RESTING_PITCH, TOP_Y, WATER_Y } from '../src/mirror-projection.js';

const dist = new URL('../dist/', import.meta.url);
const offline = new URL('冬夜星树.html', dist);
const site = 'http://preview.invalid/winter/';
let browser;

before(async () => {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
});
after(() => browser?.close());

async function checkMode(page, mode) {
  assert.equal(await page.locator('#stage').getAttribute('data-mode'), mode);
  assert.equal(await page.locator('#surface').getAttribute('aria-pressed'), String(mode === 'scattered'));
}

test('WebGL2 倒影保持接触点和深度，宽屏树轴向右下 45°', async (t) => {
  const page = await browser.newPage();
  t.after(() => page.close());
  const pitches = [RESTING_PITCH, .62, .68, .79];
  const points = [[0, TOP_Y, 0], [1, WATER_Y, 2], [-1, WATER_Y, -2],
    [1, WATER_Y + 2, 1], [1, WATER_Y + 2, -1]];
  const projections = await page.evaluate(({ source, pitches, points }) => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) throw new Error('WebGL2 unavailable');

    const program = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, `#version 300 es
        precision highp float;
        layout(location = 0) in vec3 point;
        uniform float pitch;
        uniform float mirrored;
        ${source}
        out vec4 projection;
        void main() {
          projection = projectLakeTree(point, vec2(1.0, 0.0), vec2(cos(pitch), sin(pitch)),
            vec4(1.0, 1.0, 0.0, 0.0), 0.5, mirrored);
          gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
          gl_PointSize = 1.0;
        }`],
      [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\nout vec4 pixel;\nvoid main() { pixel = vec4(0.0); }'],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.transformFeedbackVaryings(program, ['projection'], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points.flat()), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const output = new Float32Array(points.length * 4);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, gl.createBuffer());
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, output.byteLength, gl.STREAM_READ);
    gl.enable(gl.RASTERIZER_DISCARD);
    const pitchUniform = gl.getUniformLocation(program, 'pitch');
    const mirroredUniform = gl.getUniformLocation(program, 'mirrored');
    const leanUniform = gl.getUniformLocation(program, 'uReflectionLean');
    function sample(mirrored, lean) {
      gl.uniform1f(mirroredUniform, mirrored);
      gl.uniform1f(leanUniform, lean);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, points.length);
      gl.endTransformFeedback();
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, output);
      const error = gl.getError();
      if (error !== gl.NO_ERROR) throw new Error(`WebGL2 error ${error}`);
      return points.map((_, index) => Array.from(output.subarray(index * 4, (index + 1) * 4)));
    }
    return pitches.map(pitch => {
      gl.uniform1f(pitchUniform, pitch);
      return [sample(0, 1), sample(1, 1), sample(1, 0)];
    });
  }, { source: mirrorProjectionSource, pitches, points });

  for (const [index, [upright, wide, compact]] of projections.entries()) {
    const [topX, topY] = upright[0];
    const [mirrorX, mirrorY] = wide[0];
    const pitch = pitches[index];
    assert.ok(Math.abs(topX) < 1e-6 && topY > 0, `主树居中直立，俯仰 ${pitch}`);
    assert.ok(mirrorY < 0 && -mirrorY < topY, `倒影向下且短于主树，俯仰 ${pitch}`);
    assert.ok(mirrorX > 0 && Math.abs(mirrorX + mirrorY) < 1e-5, `宽屏树轴右下 45°，俯仰 ${pitch}`);
    assert.ok(Math.abs(compact[0][0]) < 1e-6, `窄屏树轴无横移，俯仰 ${pitch}`);
    assert.deepEqual(wide.slice(1, 3), upright.slice(1, 3), `宽屏倒影保留水面接触点，俯仰 ${pitch}`);
    assert.deepEqual(compact.slice(1, 3), upright.slice(1, 3), `窄屏倒影保留水面接触点，俯仰 ${pitch}`);
    assert.deepEqual(wide.map(point => point.slice(1)), compact.map(point => point.slice(1)),
      `横移保持纵向位置、放大率和深度，俯仰 ${pitch}`);
    assert.ok(wide[3][0] > wide[4][0] && wide[3][2] > wide[4][2] && wide[3][3] > wide[4][3],
      `同高近点保持更大的透视放大率和深度值，俯仰 ${pitch}`);
  }
});

test('静态站点能从子目录加载，Three.js 场景响应键盘、鼠标与重放', async (t) => {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  t.after(() => page.close());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = route.request().url();
    if (!url.startsWith(site)) return route.abort();
    const asset = url.slice(site.length);
    if (asset && !/^assets\/[\w.-]+$/.test(asset)) return route.abort();
    return route.fulfill({ path: fileURLToPath(new URL(asset || 'index.html', dist)) });
  });
  await page.goto(site);
  await page.locator('[data-renderer="three"]').waitFor();
  const surface = page.locator('#surface');
  const replay = page.getByRole('button', { name: '重放点亮' });
  await checkMode(page, 'tree');
  await surface.press('Enter');
  await checkMode(page, 'scattered');
  await replay.click();
  await checkMode(page, 'tree');
  await surface.click();
  await checkMode(page, 'scattered');
  await surface.press('Space');
  await checkMode(page, 'tree');
  assert.deepEqual(errors, []);
});

test('单文件在断网和无 WebGL2 时仍加载字体并响应触控', async (t) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
    offline: true,
  });
  t.after(() => page.close());
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return kind === 'webgl2' ? null : getContext.call(this, kind, ...options);
    };
  });
  const requests = [];
  const errors = [];
  page.on('request', request => requests.push(request.url()));
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(offline.href);
  await page.locator('[data-renderer="canvas"]').waitFor();
  assert.equal(await page.evaluate(async () => (await document.fonts.load('24px Pinyon')).length), 1);
  assert.equal(await page.locator('#replay').isVisible(), false);
  const surface = page.locator('#surface');
  await surface.tap();
  await checkMode(page, 'scattered');
  assert.equal(await page.locator('#gifts').isVisible(), true);
  await surface.tap();
  await checkMode(page, 'tree');
  assert.deepEqual(requests.filter(url => url !== offline.href && !url.startsWith('data:')), []);
  assert.deepEqual(errors, []);
});

test('在线和离线产物都包含两份第三方许可原文', async () => {
  const [font, three, onlineHTML, offlineHTML] = await Promise.all([
    new URL('../src/assets/pinyon-OFL.txt', import.meta.url),
    new URL('../node_modules/three/LICENSE', import.meta.url),
    new URL('index.html', dist),
    offline,
  ].map(path => readFile(path, 'utf8')));
  for (const html of [onlineHTML, offlineHTML]) {
    assert.ok(html.includes(font.trim()));
    assert.ok(html.includes(three.trim()));
  }
});
