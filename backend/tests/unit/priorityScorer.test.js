import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { computePriorityScore } from '../../src/modules/orders/priorityScorer.js';

describe('AI Priority Scorer (Unit)', () => {
  const refNow = new Date(2026, 11, 9); // Local Dec 9, 2026

  it('assigns score 0 and Low priority to Completed orders regardless of quantity or due date', () => {
    const result = computePriorityScore(
      { quantity: 5000, dueDate: '2026-12-01', status: 'Completed' },
      refNow,
    );
    assert.deepEqual(result, {
      score: 0,
      label: 'Low',
      reason: 'Order completed',
    });
  });

  it('assigns Critical priority to overdue high-quantity active orders', () => {
    const result = computePriorityScore(
      { quantity: 1200, dueDate: '2026-12-06', status: 'Pending' },
      refNow,
    );
    assert.ok(result.score >= 75, `expected Critical score >= 75, got ${result.score}`);
    assert.equal(result.label, 'Critical');
    assert.match(result.reason, /Overdue by 3d/);
  });

  it('scores closer due dates higher than distant due dates for equal quantities', () => {
    const urgent = computePriorityScore(
      { quantity: 200, dueDate: '2026-12-10', status: 'Pending' },
      refNow,
    );
    const distant = computePriorityScore(
      { quantity: 200, dueDate: '2027-01-15', status: 'Pending' },
      refNow,
    );
    assert.ok(urgent.score > distant.score);
  });

  it('scores larger quantities higher than smaller quantities for equal due dates', () => {
    const largeBatch = computePriorityScore(
      { quantity: 2500, dueDate: '2026-12-16', status: 'In Progress' },
      refNow,
    );
    const smallBatch = computePriorityScore(
      { quantity: 5, dueDate: '2026-12-16', status: 'In Progress' },
      refNow,
    );
    assert.ok(largeBatch.score > smallBatch.score);
  });
});
