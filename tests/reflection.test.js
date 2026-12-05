import assert from 'node:assert/strict';
import test from 'node:test';
import { mirrorProjectionDefaults, TOP_Y, WATER_Y } from '../src/mirror-projection.js';

test('共用焦距的镜像从树脚向右下投射四十五度', () => {
  const { foot, treeX, elevation, eyeDistance, bank } = mirrorProjectionDefaults;
  const treeHeight = TOP_Y - WATER_Y;
  const focalScale = .071;

  function project(height, mirror, roll, aspect) {
    const vertical = mirror ? -height : height;
    const depth = vertical * Math.sin(elevation);
    const up = vertical * Math.cos(elevation) * eyeDistance / (eyeDistance - depth);
    return {
      x: treeX - up * Math.sin(roll) * focalScale / aspect,
      y: foot - up * Math.cos(roll) * focalScale,
    };
  }

  for (const aspect of [1440 / 900, 390 / 844, 320 / 1000]) {
    assert.deepEqual(project(0, false, 0, aspect), project(0, true, bank, aspect));
    const star = project(treeHeight, false, 0, aspect);
    const mirror = project(treeHeight, true, bank, aspect);
    const right = (mirror.x - treeX) * aspect;
    const down = mirror.y - foot;
    assert.ok(right > 0 && Math.abs(right - down) < 1e-12);
    assert.ok(down < foot - star.y);
  }
});
