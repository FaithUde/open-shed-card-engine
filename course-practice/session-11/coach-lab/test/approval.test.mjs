import assert from 'node:assert/strict';
import test from 'node:test';
import { createApprovalFixture } from '../src/approval.mjs';

test('approval confirms a synthetic suggestion without executing a move', () => {
  const f = createApprovalFixture(), before = f.control.snapshot().view;
  const p = f.propose('practice-red-3'), token = f.review(f.human, p, 'approve');
  assert.equal(f.confirm(f.human, token, p).status, 'confirmed');
  assert.equal(f.control.snapshot().confirmations, 1);
  assert.equal(f.control.snapshot().executedMoves, 0);
  assert.deepEqual(f.control.snapshot().view, before);
  assert.equal('execute' in f, false);
});
test('missing or forged approval produces no confirmation', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3');
  for (const token of [null, {}, { approved: true }]) assert.equal(f.confirm(f.human, token, p).reason, 'exact_approval_required');
  assert.equal(f.control.snapshot().confirmations, 0);
});
test('scripted human rejection blocks confirmation', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3');
  const token = f.review(f.human, p, 'reject');
  assert.equal(f.confirm(f.human, token, p).reason, 'human_rejected');
  assert.equal(f.control.snapshot().confirmations, 0);
});
test('one proposal has one review decision; changing that decision requires a new proposal', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3');
  f.review(f.human, p, 'reject');
  assert.equal(f.review(f.human, p, 'approve'), null);
});
test('outsider or provider-like handles cannot approve or confirm', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3');
  assert.equal(f.review(f.outsider, p, 'approve'), null);
  const token = f.review(f.human, p, 'approve');
  assert.equal(f.confirm(f.outsider, token, p).reason, 'human_handle_required');
});
test('changed card and changed revision are not the reviewed proposal', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3'), token = f.review(f.human, p, 'approve');
  for (const patch of [{ cardId: 'practice-blue-9' }, { revision: 99 }]) {
    assert.equal(f.confirm(f.human, token, { ...p, ...patch }).reason, 'proposal_changed');
  }
  assert.equal(f.control.snapshot().confirmations, 0);
});
test('stale state blocks a previously approved suggestion', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3'), token = f.review(f.human, p, 'approve');
  f.control.setFixture('blue-turn');
  assert.equal(f.confirm(f.human, token, p).reason, 'state_changed_or_card_invalid');
  assert.equal(f.control.snapshot().confirmations, 0);
});
test('approval expiry is invalid at equality', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3'), token = f.review(f.human, p, 'approve', 10);
  f.control.advance(10);
  assert.equal(f.confirm(f.human, token, p).reason, 'approval_expired');
});
test('repeat confirmation returns one existing local receipt', () => {
  const f = createApprovalFixture(), p = f.propose('practice-red-3'), token = f.review(f.human, p, 'approve');
  assert.equal(f.confirm(f.human, token, p).status, 'confirmed');
  assert.equal(f.confirm(f.human, token, p).status, 'already_confirmed');
  assert.equal(f.control.snapshot().confirmations, 1); assert.equal(f.control.snapshot().executedMoves, 0);
});
test('invalid card cannot become a registered proposal', () => {
  const f = createApprovalFixture();
  assert.equal(f.propose('practice-blue-9'), null);
  assert.equal(createApprovalFixture('no-card').propose('practice-red-3'), null);
});
