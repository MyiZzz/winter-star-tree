import assert from 'node:assert/strict';
import test from 'node:test';
import { EYE_DISTANCE, RESTING_PITCH, TOP_Y, WATER_Y } from '../src/mirror-projection.js';

test('水平水面的镜像与主树共用树脚及相机，桌面倒影指向右下 45°', () => {
  for (const [width, height, roll] of [[1440, 900, Math.PI / 4], [390, 844, 0]]) {
    const banked = roll !== 0;
    const focal = EYE_DISTANCE * height * (banked ? .101 : .062);
    const foot = height * (banked ? .555 : .528);
    const treeX = width * (banked ? .495 : .5);
    const cosRoll = Math.cos(roll);
    const sinRoll = Math.sin(roll);

    for (const pitch of [.23, RESTING_PITCH, .59]) {
      const projectAxis = y => {
        const h = y - WATER_Y;
        const cameraY = focal * h * Math.cos(pitch) / (EYE_DISTANCE - h * Math.sin(pitch));
        return [treeX - cameraY * sinRoll, foot - cameraY * cosRoll];
      };
      assert.deepEqual(projectAxis(WATER_Y), [treeX, foot]);
      const upright = projectAxis(TOP_Y);
      const reflected = projectAxis(2 * WATER_Y - TOP_Y);
      const angle = point => Math.atan2(point[1] - foot, point[0] - treeX);
      assert.ok(Math.abs(angle(reflected) - (Math.PI / 2 - roll)) < 1e-10);
      assert.ok(Math.abs(angle(reflected) - angle(upright) - Math.PI) < 1e-10);
      assert.ok(reflected[1] - foot < foot - upright[1]);
      assert.ok(upright[0] > 0 && upright[1] > 0);
      assert.ok(reflected[0] < width && reflected[1] < height);
    }
  }
});
