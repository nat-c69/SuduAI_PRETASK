const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Formats a Date as local 'YYYY-MM-DD'.
 * @param {Date} [now]
 * @returns {string}
 */
export function toLocalIsoDate(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isoDateToUtcMs(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function getTierLabel(score) {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
}

/**
 * Mock AI-driven priority scoring model combining due-date urgency (0–65 pts)
 * and logarithmic batch quantity weight (0–35 pts) into a 0–100 score.
 *
 * @param {{ quantity: number, dueDate: string, status: string }} order
 * @param {Date} [now]
 * @returns {{ score: number, label: 'Critical'|'High'|'Medium'|'Low', reason: string }}
 */
export function computePriorityScore({ quantity, dueDate, status }, now = new Date()) {
  if (status === 'Completed') {
    return {
      score: 0,
      label: 'Low',
      reason: 'Order completed',
    };
  }

  const todayStr = toLocalIsoDate(now);
  const daysUntilDue = Math.round(
    (isoDateToUtcMs(dueDate) - isoDateToUtcMs(todayStr)) / MS_PER_DAY,
  );

  let urgencyPoints;
  let dueSummary;
  if (daysUntilDue < 0) {
    const overdueDays = Math.abs(daysUntilDue);
    urgencyPoints = 65;
    dueSummary = `Overdue by ${overdueDays}d`;
  } else if (daysUntilDue === 0) {
    urgencyPoints = 60;
    dueSummary = 'Due today';
  } else if (daysUntilDue <= 3) {
    urgencyPoints = 50;
    dueSummary = `Due in ${daysUntilDue}d`;
  } else if (daysUntilDue <= 7) {
    urgencyPoints = 35;
    dueSummary = `Due in ${daysUntilDue}d`;
  } else if (daysUntilDue <= 14) {
    urgencyPoints = 20;
    dueSummary = `Due in ${daysUntilDue}d`;
  } else {
    urgencyPoints = Math.max(5, Math.round(20 - (daysUntilDue - 14) * 0.5));
    dueSummary = `Due in ${daysUntilDue}d`;
  }

  const safeQty = Math.max(1, Number(quantity) || 1);
  const quantityPoints = Math.min(35, Math.round(Math.log10(safeQty + 1) * 10));
  const score = Math.min(100, urgencyPoints + quantityPoints);

  return {
    score,
    label: getTierLabel(score),
    reason: `${dueSummary} · ${safeQty.toLocaleString('en-US')} units`,
  };
}
