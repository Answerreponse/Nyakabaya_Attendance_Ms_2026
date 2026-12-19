export const INITIAL_FINE_AMOUNT = 2000;
export const INCREASED_FINE_AMOUNT = 4000;

export function toCents(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

export function fromCents(cents) {
  return (Math.round(cents) / 100).toFixed(2);
}

export function sumAmounts(items, getAmount = (item) => item.amount) {
  return fromCents(items.reduce((total, item) => total + toCents(getAmount(item)), 0));
}

export function monthKey(year, month) {
  return Number(year) * 12 + Number(month);
}

export function calendarNext(year, month, offset = 1) {
  const total = Number(year) * 12 + (Number(month) - 1) + Number(offset);
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

export function sortSessions(sessions) {
  return [...sessions].sort(
    (a, b) => Number(a.year) - Number(b.year) || Number(a.month) - Number(b.month) || Number(a.id) - Number(b.id)
  );
}

export function nextSession(sessions, sessionId) {
  const ordered = sortSessions(sessions);
  const index = ordered.findIndex((session) => Number(session.id) === Number(sessionId));
  return index === -1 ? null : ordered[index + 1] || null;
}

export function classifyFine(fine, context = {}) {
  if (fine.status === 'paid') return 'paid';
  if (fine.status === 'reversed' || fine.status === 'refunded') return 'closed';
  if (fine.increased === 1 || fine.increased === true) return 'overdue';
  const currentKey = monthKey(context.year, context.month);
  const deadlineKey =
    fine.deadlineYear && fine.deadlineMonth ? monthKey(fine.deadlineYear, fine.deadlineMonth) : null;
  if (deadlineKey === null || deadlineKey > currentKey) return 'upcoming';
  return 'payable';
}

export function isPayableInMonth(fine, year, month) {
  if (fine.status !== 'unpaid') return false;
  if (fine.increased === 1 || fine.increased === true) return true;
  if (!fine.deadlineYear || !fine.deadlineMonth) return false;
  return monthKey(fine.deadlineYear, fine.deadlineMonth) <= monthKey(year, month);
}
