export function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

function safeLocale(locale) {
  if (!locale) return 'en-GB';
  try {
    const supported = Intl.DateTimeFormat.supportedLocalesOf([locale]);
    return supported.length > 0 ? locale : 'en-GB';
  } catch {
    return 'en-GB';
  }
}

export function formatDate(value, locale = 'en', options = {}) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(safeLocale(locale), {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    ...options,
  }).format(date);
}

export function formatDateTime(value, locale = 'en') {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(safeLocale(locale), {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function monthName(month, locale = 'en') {
  const index = Number(month) - 1;
  if (index < 0 || index > 11) return '';
  const date = new Date(Date.UTC(2024, index, 1));
  return new Intl.DateTimeFormat(safeLocale(locale), { month: 'long', timeZone: 'UTC' }).format(date);
}

export function monthNameShort(month, locale = 'en') {
  const index = Number(month) - 1;
  if (index < 0 || index > 11) return '';
  const date = new Date(Date.UTC(2024, index, 1));
  return new Intl.DateTimeFormat(safeLocale(locale), { month: 'short', timeZone: 'UTC' }).format(date);
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function formatNumber(value, locale = 'en') {
  return new Intl.NumberFormat(safeLocale(locale)).format(Number(value || 0));
}

export function formatMoney(value, locale = 'en', currency = 'RWF') {
  const amount = Number(value || 0);
  try {
    return new Intl.NumberFormat(safeLocale(locale), {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${formatNumber(amount, locale)} ${currency}`;
  }
}

export function addMonths(year, month, offset) {
  const date = new Date(Number(year), Number(month) - 1 + Number(offset), 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

export function fineDisplayPeriod(fine) {
  if (isShiftedFine(fine)) {
    const year = Number(fine?.deadlineYear) || Number(fine?.originalYear);
    const month = Number(fine?.deadlineMonth) || Number(fine?.originalMonth);
    if (year && month) return { year, month };
  }
  const year = Number(fine?.originalYear) || Number(fine?.deadlineYear);
  const month = Number(fine?.originalMonth) || Number(fine?.deadlineMonth);
  return { year, month };
}

export function isShiftedFine(fine) {
  if (Boolean(fine?.shifted)) return true;
  const increased = fine?.increased === 1 || fine?.increased === true;
  const deadlineYear = Number(fine?.deadlineYear);
  const deadlineMonth = Number(fine?.deadlineMonth);
  const originalYear = Number(fine?.originalYear);
  const originalMonth = Number(fine?.originalMonth);
  const movedPastOriginal =
    Boolean(deadlineYear) &&
    Boolean(deadlineMonth) &&
    Boolean(originalYear) &&
    Boolean(originalMonth) &&
    (deadlineYear !== originalYear || deadlineMonth !== originalMonth);
  return increased && fine?.status === 'unpaid' && movedPastOriginal;
}

export function formatFineAmountLabel(fine, t, locale = 'en') {
  const amount = formatNumber(fine?.amount, locale);
  return fine?.status === 'paid'
    ? t('fines.paidAmountLabel', { amount })
    : t('fines.amountLabel', { amount });
}

export function formatPercent(value) {
  if (value === null || value === undefined) return '—';
  return `${Math.round(Number(value))}%`;
}

export function toInputDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export const MIN_ATTENDANCE_YEAR = 2024;
export const SETTINGS_MAX_ATTENDANCE_YEAR = 2050;

export function buildYearRange(startYear, endYear) {
  const start = Math.max(MIN_ATTENDANCE_YEAR, Number(startYear) || MIN_ATTENDANCE_YEAR);
  const end = Math.max(start, Number(endYear) || start);
  const years = [];
  for (let year = start; year <= end; year += 1) years.push(year);
  return years;
}

export function buildSettingsYearOptions(currentYear) {
  const configuredYear = Number(currentYear) || MIN_ATTENDANCE_YEAR;
  return buildYearRange(
    MIN_ATTENDANCE_YEAR,
    Math.max(SETTINGS_MAX_ATTENDANCE_YEAR, configuredYear)
  );
}

export function buildMeetingYearOptions(currentYear) {
  const configuredYear = Number(currentYear) || MIN_ATTENDANCE_YEAR;
  return buildYearRange(MIN_ATTENDANCE_YEAR, configuredYear);
}
