import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryFixture } from '../src/memory.mjs';

test('synthetic memory starts empty and accepts a bounded preference', () => {
  const m = createMemoryFixture();
  assert.deepEqual(m.context(m.learnerA), { preference: null });
  assert.equal(m.save(m.learnerA, 'short').status, 'saved');
  assert.deepEqual(m.context(m.learnerA), { preference: 'short' });
});
test('learner B does not inherit learner A synthetic memory', () => {
  const m = createMemoryFixture(); m.save(m.learnerA, 'detailed');
  assert.equal(m.context(m.learnerB).preference, null);
});
test('untrusted object handles cannot read write or reset memory', () => {
  const m = createMemoryFixture(), fake = {};
  assert.equal(m.context(fake), null); assert.equal(m.inspect(fake), null);
  assert.equal(m.save(fake, 'short').status, 'denied'); assert.equal(m.clear(fake).status, 'denied');
});
test('free text and real-data-like preferences are rejected', () => {
  const m = createMemoryFixture();
  assert.equal(m.save(m.learnerA, 'My private table is ABCDEF').status, 'invalid_preference');
  assert.equal(m.context(m.learnerA).preference, null);
});
test('memory clear removes saved value and cache before a fresh context', () => {
  const m = createMemoryFixture(); m.save(m.learnerA, 'short'); m.context(m.learnerA);
  assert.equal(m.clear(m.learnerA).status, 'cleared');
  assert.deepEqual(m.inspect(m.learnerA), { saved: null, cached: null });
  assert.deepEqual(m.context(m.learnerA), { preference: null });
});
test('changing a returned memory snapshot cannot alter internal state', () => {
  const m = createMemoryFixture(); m.save(m.learnerA, 'short');
  assert.throws(() => { m.context(m.learnerA).preference = 'detailed'; }, TypeError);
  assert.equal(m.context(m.learnerA).preference, 'short');
});
