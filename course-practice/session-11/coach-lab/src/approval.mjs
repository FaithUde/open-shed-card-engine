import { createHash } from 'node:crypto';
import { exactRecord, frozenCopy } from './contracts.mjs';
import { getFixture } from './fixtures.mjs';

function parseProposal(value) {
  if (!exactRecord(value, ['id', 'revision', 'rulesVersion', 'cardId'])
    || typeof value.id !== 'string' || !/^proposal-\d+$/.test(value.id)
    || !Number.isSafeInteger(value.revision) || value.revision < 0
    || typeof value.rulesVersion !== 'string' || typeof value.cardId !== 'string') return null;
  return frozenCopy(value);
}
const digest = (p) => createHash('sha256')
  .update(JSON.stringify(['open-shed-confirmation-v1', p.id, p.revision, p.rulesVersion, p.cardId])).digest('hex');

export function createApprovalFixture(fixtureId = 'red-turn') {
  let view = getFixture(fixtureId), now = 0, next = 1;
  if (!view) throw new TypeError('Unknown synthetic fixture');
  const human = Object.freeze({}), outsider = Object.freeze({});
  const proposals = new Map(), approvals = new WeakMap(), decisions = new Set(), receipts = new Map(), audit = [];
  const allowedNow = (p) => p.revision === view.revision && p.rulesVersion === view.rulesVersion
    && view.legalActions.playableCardIds.includes(p.cardId);
  const outcome = (status, reason) => {
    audit.push({ status, reason });
    return frozenCopy({ mode: 'offline_scripted_human_decision', status, reason, executedMoves: 0 });
  };
  return {
    human, outsider,
    propose(cardId) {
      const p = { id: `proposal-${next++}`, revision: view.revision, rulesVersion: view.rulesVersion, cardId };
      if (!parseProposal(p) || !allowedNow(p)) return null;
      proposals.set(p.id, digest(p));
      return frozenCopy(p);
    },
    review(handle, proposed, decision, ttlMs = 1000) {
      if (handle !== human) return null;
      const p = parseProposal(proposed);
      if (!p || decisions.has(p.id) || proposals.get(p.id) !== digest(p) || !allowedNow(p)
        || !['approve', 'reject'].includes(decision) || !Number.isFinite(ttlMs) || ttlMs <= 0 || ttlMs > 30000) return null;
      const token = Object.freeze({});
      decisions.add(p.id);
      approvals.set(token, { digest: digest(p), decision, expiresAt: now + ttlMs });
      return token;
    },
    confirm(handle, token, proposed) {
      if (handle !== human) return outcome('denied', 'human_handle_required');
      const p = parseProposal(proposed), review = token && typeof token === 'object' ? approvals.get(token) : null;
      if (!p || proposals.get(p.id) !== digest(p)) return outcome('denied', 'proposal_changed');
      if (!review || review.digest !== digest(p)) return outcome('denied', 'exact_approval_required');
      if (review.decision !== 'approve') return outcome('denied', 'human_rejected');
      if (now >= review.expiresAt) return outcome('denied', 'approval_expired');
      if (!allowedNow(p)) return outcome('denied', 'state_changed_or_card_invalid');
      if (receipts.has(digest(p))) return outcome('already_confirmed', 'existing_local_receipt');
      receipts.set(digest(p), frozenCopy({ proposalId: p.id, status: 'confirmed_suggestion_only' }));
      return outcome('confirmed', 'local_receipt_recorded_no_move');
    },
    // Trusted test controls. Never expose this fixture as a production service.
    control: {
      advance(ms) { if (!Number.isFinite(ms) || ms < 0) throw new TypeError('Time must be monotonic'); now += ms; },
      setFixture(id) { const nextView = getFixture(id); if (!nextView) throw new TypeError('Unknown fixture'); view = nextView; },
      snapshot() { return frozenCopy({ view, confirmations: receipts.size, executedMoves: 0, audit }); },
    },
  };
}
