import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCardLink, readCard } from '../src/card.js';

test('贺卡链接保留部署路径和中文祝福，并限制来信长度', () => {
  const page = 'https://example.com/winter/?a=1#old';
  const message = '愿你冬夜有星光。\nMerry Christmas 🎄 & 再见！';
  const link = new URL(makeCardLink(page, ' 星星 ', message));
  assert.equal(link.pathname + link.search, '/winter/?a=1');
  assert.deepEqual(readCard(link.hash), { to: '星星', message });
  assert.equal(readCard(new URL(makeCardLink(page, '雪'.repeat(36), '松'.repeat(180))).hash).message.length, 180);
  assert.equal(makeCardLink(page, '', '  '), null);
  assert.equal(readCard(`#message=${'x'.repeat(181)}`), null);
});
