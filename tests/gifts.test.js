import assert from 'node:assert/strict';
import test from 'node:test';
import { createGifts, placeGifts } from '../src/gifts.js';

test('分层礼物按屏幕尺寸排布，停稳后保留画面，收起才清空', (t) => {
  const frames = new Map();
  let nextFrame = 0;
  let painted = 0;
  const tiles = new Set();
  let viewport = { width: 760, height: 660 };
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

  function clear() {
    painted = 0;
    tiles.clear();
  }

  const gifts = createGifts({
    getContext: () => context((...args) => {
      painted++;
      if (args.length === 9) tiles.add(`${args[1]}:${args[2]}`);
    }, clear),
    getBoundingClientRect: () => viewport,
    set width(value) { clear(); },
    set height(value) { clear(); },
  });
  gifts.resize();
  assert.equal(frames.size, 0);
  gifts.launch(350, 180);
  assert.equal(frames.size, 1);
  assert.ok(tiles.size >= 6);
  gifts.setPaused(true);
  assert.equal(frames.size, 0);
  gifts.setPaused(false);
  assert.equal(frames.size, 1);
  advance(20);
  advance(1250);
  assert.equal(frames.size, 0);
  assert.equal(painted, 42);
  assert.equal(tiles.size, 21);
  gifts.dismiss();
  advance(1300);
  advance(1750);
  assert.equal(frames.size, 0);
  assert.equal(painted, 0);
  gifts.setReducedMotion(true);
  viewport = { width: 390, height: 844 };
  gifts.resize();
  gifts.launch(12, 360);
  assert.equal(frames.size, 0);
  assert.equal(painted, 28);
  assert.equal(tiles.size, 21);
  viewport = { width: 320, height: 760 };
  gifts.resize();
  assert.equal(painted, 24);
  gifts.dismiss();
  assert.equal(frames.size, 0);
  assert.equal(painted, 0);
  gifts.dispose();
});

test('前景礼物留出间距，各尺寸保留礼物种类和数量', () => {
  for (const [width, height, count, maxSize] of [[1440, 900, 42, 90], [390, 844, 28, 58], [320, 740, 24, 48]]) {
    const gifts = placeGifts(width, height, { x: .5, y: .47, side: 1 });
    assert.equal(gifts.length, count);
    assert.equal(new Set(gifts.map(gift => gift.type)).size, 21);
    const front = gifts.filter(gift => gift.layer === 0);
    for (const [index, gift] of front.entries()) {
      assert.ok(gift.size <= maxSize);
      for (const other of front.slice(index + 1)) {
        const distance = Math.hypot(gift.endX - other.endX, gift.endY - other.endY);
        assert.ok(distance > (gift.size + other.size) * .5);
      }
    }
  }
});
