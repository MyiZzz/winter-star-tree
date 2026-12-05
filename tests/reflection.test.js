import assert from 'node:assert/strict';
import test from 'node:test';
import { createEnvironment } from '../src/aurora.js';

test('宽屏倒影向右展开，窄屏保持斜向并留在画面内', () => {
  const environment = createEnvironment({ setRenderTarget() {}, render() {} }, {});
  const uniforms = environment.backdrop.material.uniforms;

  function layout(width, height, treeX, foot, treeSpan) {
    environment.resize(width, height);
    environment.update(0, foot, treeSpan, 0, {}, treeX);
    assert.equal(uniforms.uTreeX.value, treeX);
    assert.equal(uniforms.uFoot.value, foot);
    const { x: widthScale, y: drop, z: right, w: perspective } = uniforms.uReflectionProjection.value;
    assert.equal(environment.reflectionTransform.widthScale, widthScale / (1 + perspective));
    assert.equal(environment.reflectionTransform.slope, right / drop);
    return { right, drop, x: treeX + right * height / width, y: foot + drop };
  }

  try {
    const desktop = layout(1440, 900, .44, .702, .575);
    assert.ok(desktop.x > .69 && desktop.x < .74);
    assert.ok(desktop.y < .88);
    for (const [width, height] of [[390, 844], [320, 1000]]) {
      const phone = layout(width, height, .445, .665, .47);
      assert.equal(phone.right, phone.drop);
      assert.ok(phone.x <= .90 && phone.y < .87);
    }
  } finally {
    environment.dispose();
  }
});
