import type {
  DatePickerBoundsOptions,
  DatePickerDisplayFormat,
  DatePickerValueInput,
  DatePickerWeekStart,
} from './datePickerTypes';

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const SLASH_OR_DASH_YMD_PATTERN = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/;
const SLASH_MDY_PATTERN = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function pad4(value: number): string {
  return String(value).padStart(4, '0');
}

export function createLocalDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setFullYear(year, month, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${pad4(year)}-${pad2(month)}-${pad2(day)}`;
}

export function parseISODate(iso: string): Date | null {
  const trimmed = iso.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = createLocalDate(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

export function getTodayISODate(): string {
  return formatISODate(new Date());
}

export function parseFlexibleDateInput(input: string): Date | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const isoMatch = parseISODate(trimmed);
  if (isoMatch) {
    return isoMatch;
  }

  const ymdMatch = SLASH_OR_DASH_YMD_PATTERN.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const candidate = createLocalDate(year, month - 1, day);
      if (
        candidate.getFullYear() === year &&
        candidate.getMonth() === month - 1 &&
        candidate.getDate() === day
      ) {
        return candidate;
      }
    }
    return null;
  }

  const mdyMatch = SLASH_MDY_PATTERN.exec(trimmed);
  if (mdyMatch) {
    const month = Number(mdyMatch[1]);
    const day = Number(mdyMatch[2]);
    const year = Number(mdyMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const candidate = createLocalDate(year, month - 1, day);
      if (
        candidate.getFullYear() === year &&
        candidate.getMonth() === month - 1 &&
        candidate.getDate() === day
      ) {
        return candidate;
      }
    }
    return null;
  }

  const timestamp = Date.parse(trimmed);
  if (!Number.isNaN(timestamp)) {
    const parsed = new Date(timestamp);
    return createLocalDate(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  return null;
}

export function normalizeDateValue(value: DatePickerValueInput): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return null;
    }
    return formatISODate(value);
  }

  const parsed = parseFlexibleDateInput(value);
  return parsed ? formatISODate(parsed) : null;
}

export function formatDisplayDate(
  iso: string | null,
  options?: {
    format?: DatePickerDisplayFormat;
    locale?: string;
  }
): string {
  if (!iso) {
    return '';
  }

  const date = parseISODate(iso);
  if (!date) {
    return '';
  }

  const { format = 'iso', locale = 'en-US' } = options ?? {};

  if (typeof format === 'function') {
    return format(date, iso);
  }

  if (format === 'iso') {
    return iso;
  }

  if (format === 'short') {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).format(date);
  }

  if (format === 'medium') {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  }

  if (format === 'long') {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  }

  return new Intl.DateTimeFormat(locale, format).format(date);
}

export function addDays(date: Date, amount: number): Date {
  return createLocalDate(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function getDaysInMonth(year: number, month: number): number {
  return createLocalDate(year, month + 1, 0).getDate();
}

export function addMonths(date: Date, amount: number): Date {
  const targetMonthDate = createLocalDate(date.getFullYear(), date.getMonth() + amount, 1);
  const maxDay = getDaysInMonth(targetMonthDate.getFullYear(), targetMonthDate.getMonth());
  const clampedDay = Math.min(date.getDate(), maxDay);
  return createLocalDate(targetMonthDate.getFullYear(), targetMonthDate.getMonth(), clampedDay);
}

export function addYears(date: Date, amount: number): Date {
  return addMonths(date, amount * 12);
}

export function startOfWeek(date: Date, weekStartsOn: DatePickerWeekStart = 0): Date {
  const diff = (date.getDay() - weekStartsOn + 7) % 7;
  return addDays(date, -diff);
}

export function endOfWeek(date: Date, weekStartsOn: DatePickerWeekStart = 0): Date {
  return addDays(startOfWeek(date, weekStartsOn), 6);
}

export function isDateDisabledInBounds(
  iso: string,
  options: DatePickerBoundsOptions = {}
): boolean {
  const { minDate, maxDate, isDateDisabled } = options;
  const minIso = normalizeDateValue(minDate);
  const maxIso = normalizeDateValue(maxDate);

  if (minIso && iso < minIso) {
    return true;
  }

  if (maxIso && iso > maxIso) {
    return true;
  }

  if (isDateDisabled) {
    const parsed = parseISODate(iso);
    if (!parsed) {
      return true;
    }
    return isDateDisabled(parsed, iso);
  }

  return false;
}

export function clampISODate(
  iso: string,
  minDate?: DatePickerValueInput,
  maxDate?: DatePickerValueInput
): string {
  const minIso = normalizeDateValue(minDate);
  const maxIso = normalizeDateValue(maxDate);

  if (minIso && iso < minIso) {
    return minIso;
  }

  if (maxIso && iso > maxIso) {
    return maxIso;
  }

  return iso;
}
