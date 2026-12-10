/** Production order statuses, in lifecycle order. */
export const ORDER_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);

/** Completed is a terminal, read-only status. */
export function isReadOnlyStatus(status) {
  return status === 'Completed';
}

export function getNextStatus(status) {
  if (status === 'Pending') return 'In Progress';
  if (status === 'In Progress') return 'Completed';
  return null;
}

const ACTION_LABELS = Object.freeze({
  Pending: 'Start',
  'In Progress': 'Complete',
});

export function getStatusActionLabel(status) {
  return ACTION_LABELS[status] ?? null;
}
