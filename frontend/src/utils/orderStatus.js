/** Production order statuses, in lifecycle order. */
export const ORDER_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);

/** Completed is a terminal, read-only status. */
export function isReadOnlyStatus(status) {
  return status === 'Completed';
}

/**
 * Returns the next status in the forward-only lifecycle:
 * Pending -> In Progress -> Completed.
 * Completed is terminal, so it has no next status.
 * @param {string} status
 * @returns {string | null}
 */
export function getNextStatus(status) {
  if (status === 'Pending') return 'In Progress';
  if (status === 'In Progress') return 'Completed';
  return null;
}

const ACTION_LABELS = Object.freeze({
  Pending: 'Start',
  'In Progress': 'Complete',
});

/**
 * @param {string} status Current status
 * @returns {string | null} null when no action is available (Completed)
 */
export function getStatusActionLabel(status) {
  return ACTION_LABELS[status] ?? null;
}
