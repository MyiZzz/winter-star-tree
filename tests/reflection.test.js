import assert from 'node:assert/strict';
import test from 'node:test';
import { EYE_DISTANCE, RESTING_PITCH, TOP_Y, WATER_Y } from '../src/mirror-projection.js';

test('三维斜影保留水面接触点、前后深度和右下 45° 树轴', () => {
  const top = TOP_Y - WATER_Y;
  for (const pitch of [RESTING_PITCH, .62, .68, .79]) {
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    const project = (x, height, depth, mirrored) => {
      const y = mirrored ? -height : height;
      const perspective = EYE_DISTANCE / (EYE_DISTANCE - y * sin - depth * cos);
      const virtualX = x + (mirrored ? height * cos : 0);
      return [virtualX * perspective, (depth * sin - y * cos) * perspective];
    };

    const upright = project(0, top, 0, false);
    const reflected = project(0, top, 0, true);
    assert.equal(upright[0], 0);
    assert.ok(upright[1] < 0 && reflected[0] > 0);
    assert.equal(reflected[0], reflected[1]);
    assert.ok(reflected[1] < -upright[1]);
    assert.deepEqual(project(1, 0, 2, true), project(1, 0, 2, false));
    assert.deepEqual(project(-1, 0, -2, true), project(-1, 0, -2, false));
    assert.ok(project(1, 2, 1, true)[0] > project(1, 2, -1, true)[0]);
  }
});
