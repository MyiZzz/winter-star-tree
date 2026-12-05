import assert from 'node:assert/strict';
import test from 'node:test';
import { createGifts } from '../src/gifts.js';

test('礼物静止时无需动画帧，减少动态效果时仍显示五种礼物', (t) => {
  const frames = new Map();
  let nextFrame = 0;
  let painted = 0;
  const gradient = { addColorStop() {} };
  const context = (drawImage = () => {}) => new Proxy({
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    drawImage,
  }, { get: (target, key) => target[key] ?? (() => {}) });

  const globals = {
    document: { createElement: () => ({ getContext: () => context() }) },
    window: { devicePixelRatio: 1 },
    Path2D: class {},
    requestAnimationFrame(callback) { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); },
  };
  for (const [name, value] of Object.entries(globals)) {
    globalThis[name] = value;
    t.after(() => { delete globalThis[name]; });
  }

  const gifts = createGifts({
    getContext: () => context(() => { painted++; }),
    getBoundingClientRect: () => ({ width: 700, height: 480 }),
  });
  gifts.resize();
  assert.equal(frames.size, 0);
  gifts.launch(350, 180);
  assert.equal(frames.size, 1);
  gifts.setPaused(true);
  assert.equal(frames.size, 0);
  gifts.setPaused(false);
  assert.equal(frames.size, 1);
  gifts.setReducedMotion(true);
  gifts.launch(350, 180);
  assert.equal(frames.size, 0);
  assert.equal(painted, 5);
  gifts.dispose();
});
