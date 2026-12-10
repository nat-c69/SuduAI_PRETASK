/**
 * Formats a numeric order ID for display: 1 -> "P01", 42 -> "P42", 123 -> "P123".
 * @param {number} id
 * @returns {string}
 */
export function formatOrderId(id) {
  return `P${String(id).padStart(2, '0')}`;
}

function parseIsoDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

/**
 * @param {string} isoDate 'YYYY-MM-DD'
 * @returns {string} e.g. "Dec 15, 2026"
 */
export function formatDate(isoDate) {
  return dateFormatter.format(parseIsoDate(isoDate));
}

/**
 * Today's date as 'YYYY-MM-DD' in local time.
 * @param {Date} [now]
 */
export function todayIso(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * An order is overdue when its due date has passed and it is not completed.
 * @param {{ dueDate: string, status: string }} order
 * @param {Date} [now]
 */
export function isOverdue(order, now = new Date()) {
  return order.status !== 'Completed' && order.dueDate < todayIso(now);
}

/**
 * True when a Completed order was completed after its due date.
 * Uses updatedAt (the completion timestamp, since Completed orders cannot be modified)
 * when available so orders completed on time do not turn "late" in the future.
 * @param {{ dueDate: string, status: string, updatedAt?: string }} order
 * @param {Date} [now]
 */
export function isCompletedLate(order, now = new Date()) {
  if (order.status !== 'Completed') return false;
  const completedDate = order.updatedAt ? todayIso(new Date(order.updatedAt)) : todayIso(now);
  return order.dueDate < completedDate;
}
