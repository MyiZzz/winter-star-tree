import assert from 'node:assert/strict';
import test from 'node:test';
import { createPointerField } from '../src/pointer-field.js';

test('指针位移有上限，离开后尾迹衰减，重新进入时不连接旧轨迹', () => {
  const field = createPointerField();
  const flow = field.uniforms.uPointerFlow.value;
  const wake = field.uniforms.uPointerStrokePower.value;
  const frame = 1 / 60;

  field.move(300, 200, 1);
  for (let index = 0; index < 30; index++) field.step(frame);
  assert.equal(flow[3], 0);
  field.move(840, 350, 1);
  field.step(.02);
  const distance = Math.hypot(flow[0] - 300, flow[1] - 200);
  assert.ok(distance > 0 && distance < 40);

  for (let index = 1; index <= 15; index++) {
    field.move(310 + index * 14, 205 + index * 5, 1);
    field.step(frame);
  }
  assert.ok(wake.filter((power) => power > 0).length >= 2);

  const lastPosition = flow.slice(0, 2);
  field.move(NaN, 220, 1);
  for (let index = 0; index < 48; index++) field.step(frame);
  assert.deepEqual(flow.slice(0, 2), lastPosition);
  assert.equal(flow[2], 0);
  assert.equal(flow[3], 0);
  assert.ok(wake.every((power) => power === 0));

  field.move(726, 430, 1);
  field.step(frame);
  assert.deepEqual([...flow.slice(0, 2)], [726, 430]);
  assert.equal(flow[3], 0);
});
