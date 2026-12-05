import assert from 'node:assert/strict';
import test from 'node:test';
import { EYE_DISTANCE, RESTING_PITCH, TOP_Y, WATER_Y } from '../src/mirror-projection.js';

test('水平水面的镜像共用消失点和树脚，倒影与树顶沿同一竖轴', () => {
  const scale = .062;
  const foot = .535;
  const treeX = .59;
  const focal = EYE_DISTANCE * scale;

  function project(x, y, z, pitch) {
    const h = y - WATER_Y;
    const c = Math.cos(pitch);
    const s = Math.sin(pitch);
    const depth = EYE_DISTANCE - h * s - z * c;
    return [treeX + focal * x / depth, foot - focal * (h * c - z * s) / depth];
  }

  for (const pitch of [.23, RESTING_PITCH, .59]) {
    assert.deepEqual(project(0, WATER_Y, 0, pitch), [treeX, foot]);
    const upright = project(0, TOP_Y, 0, pitch);
    const reflected = project(0, 2 * WATER_Y - TOP_Y, 0, pitch);
    assert.equal(upright[0], reflected[0]);
    assert.ok(upright[1] < foot && reflected[1] > foot);
    assert.ok(reflected[1] - foot < foot - upright[1]);
    assert.ok(reflected[1] < .86);
  }
});
