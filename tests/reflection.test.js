import assert from 'node:assert/strict';
import test from 'node:test';
import { EYE_DISTANCE, RESTING_PITCH, TOP_Y, WATER_Y } from '../src/mirror-projection.js';

const normalize = vector => {
  const length = Math.hypot(...vector);
  return vector.map(value => value / length);
};

test('水平机位的倒影由水面法线向右偏折，树脚仍在原处', () => {
  const focal = EYE_DISTANCE * .074;
  const top = TOP_Y - WATER_Y;
  for (const pitch of [.23, RESTING_PITCH, .59]) {
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    const eye = [0, EYE_DISTANCE * sin, EYE_DISTANCE * cos];
    const down = focal * top * cos / (EYE_DISTANCE + top * sin);
    for (const lean of [0, 1]) {
      const ray = [down * lean / focal, -cos * down / focal - sin, sin * down / focal - cos];
      const incident = normalize(ray);
      const guided = normalize([ray[0] + ray[1] * cos * lean, -ray[1], ray[2]]);
      const normal = normalize(guided.map((value, index) => value - incident[index]));
      const dot = incident.reduce((sum, value, index) => sum + value * normal[index], 0);
      const outgoing = incident.map((value, index) => value - 2 * dot * normal[index]);
      const hit = eye.map((value, index) => value - eye[1] / ray[1] * ray[index]);
      const distance = -hit[2] / outgoing[2];
      assert.ok(Math.abs(hit[1]) < 1e-10);
      assert.ok(Math.abs(hit[0] + distance * outgoing[0]) < 1e-10);
      assert.ok(Math.abs(hit[1] + distance * outgoing[1] - top) < 1e-10);
    }
  }
});
