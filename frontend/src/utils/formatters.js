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

export function formatDate(isoDate) {
  return dateFormatter.format(parseIsoDate(isoDate));
}

export function todayIso(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isOverdue(order, now = new Date()) {
  return order.status !== 'Completed' && order.dueDate < todayIso(now);
}

export function isCompletedLate(order, now = new Date()) {
  if (order.status !== 'Completed') return false;
  const completedDate = order.updatedAt ? todayIso(new Date(order.updatedAt)) : todayIso(now);
  return order.dueDate < completedDate;
}
