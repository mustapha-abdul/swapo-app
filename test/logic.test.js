import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findMatches, sameGoods, isLive, toggle, ago, escapeHtml, DAY } from '../public/logic.js';
import { SAMPLES } from '../public/data.js';

test('goods match despite plurals and case', () => {
  assert.ok(sameGoods('Phone Cases', 'phone case'));
  assert.ok(!sameGoods('Rice', 'Lace'));
});
test('a match must work both ways', () => {
  assert.equal(findMatches([{ have: 'lace', want: 'ankara' }], SAMPLES)[0].business.id, 'bola');
  assert.equal(findMatches([{ have: 'shoes', want: 'ankara' }], SAMPLES).length, 0);
});
test('status lasts 24 hours', () => {
  assert.ok(isLive({ at: 1000 }, 1000 + DAY - 1));
  assert.ok(!isLive({ at: 1000 }, 1000 + DAY));
});
test('follow toggles', () => {
  assert.deepEqual(toggle(['a'], 'b'), ['a', 'b']);
  assert.deepEqual(toggle(['a', 'b'], 'a'), ['b']);
});
test('times and text are safe to show', () => {
  assert.equal(ago(0, 120000), '2 min ago');
  assert.equal(escapeHtml('<img src=x onerror="a()">'), '&lt;img src=x onerror=&quot;a()&quot;&gt;');
});
