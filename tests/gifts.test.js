import assert from 'node:assert/strict';
import test from 'node:test';
import { createGifts } from '../src/gifts.js';

test('五种礼物点击即出现，停稳后保留画面，收起才清空', (t) => {
  const frames = new Map();
  let nextFrame = 0;
  let painted = 0;
  const gradient = { addColorStop() {} };
  const context = (drawImage = () => {}, clearRect = () => {}) => new Proxy({
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    drawImage,
    clearRect,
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

  function advance(now) {
    const [id, render] = frames.entries().next().value;
    frames.delete(id);
    render(now);
  }

  const gifts = createGifts({
    getContext: () => context(() => { painted++; }, () => { painted = 0; }),
    getBoundingClientRect: () => ({ width: 700, height: 480 }),
  });
  gifts.resize();
  assert.equal(frames.size, 0);
  gifts.launch(350, 180);
  assert.equal(frames.size, 1);
  assert.equal(painted, 10);
  gifts.setPaused(true);
  assert.equal(frames.size, 0);
  gifts.setPaused(false);
  assert.equal(frames.size, 1);
  advance(20);
  advance(1250);
  assert.equal(frames.size, 0);
  assert.equal(painted, 5);
  gifts.dismiss();
  advance(1300);
  advance(1750);
  assert.equal(frames.size, 0);
  assert.equal(painted, 0);
  gifts.setReducedMotion(true);
  gifts.launch(350, 180);
  assert.equal(frames.size, 0);
  assert.equal(painted, 5);
  gifts.dismiss();
  assert.equal(frames.size, 0);
  assert.equal(painted, 0);
  gifts.dispose();
});
