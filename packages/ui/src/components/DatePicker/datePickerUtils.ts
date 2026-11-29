export type DatePickerWeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DatePickerValueFormat = 'iso' | 'formatted';

export type DatePickerDisplayFormat =
  | 'iso'
  | 'short'
  | 'medium'
  | 'long'
  | Intl.DateTimeFormatOptions
  | ((date: Date, iso: string) => string);

export type DatePickerValueInput = string | Date | null | undefined;

export interface DatePickerCalendarDay {
  date: Date;
  iso: string;
  day: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  label: string;
}

export interface DatePickerWeekdayHeader {
  dayIndex: number;
  shortLabel: string;
  longLabel: string;
}

export interface DatePickerMonthOption {
  value: number;
  label: string;
}

export interface DatePickerBoundsOptions {
  minDate?: DatePickerValueInput;
  maxDate?: DatePickerValueInput;
  isDateDisabled?: (date: Date, iso: string) => boolean;
}

export interface CalendarGridOptions extends DatePickerBoundsOptions {
  year: number;
  month: number;
  weekStartsOn?: DatePickerWeekStart;
  selectedIso?: string | null;
  todayIso?: string;
  locale?: string;
}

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

export function formatAccessibleDayLabel(date: Date, locale = 'en-US'): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function formatMonthYearLabel(year: number, month: number, locale = 'en-US'): string {
  const anchor = createLocalDate(year, month, 1);
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
  }).format(anchor);
}

export function getWeekdayHeaders(
  locale = 'en-US',
  weekStartsOn: DatePickerWeekStart = 0
): DatePickerWeekdayHeader[] {
  // 2024-01-07 is a Sunday (dayIndex === 0)
  const sundayAnchor = createLocalDate(2024, 0, 7);
  const shortFormatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const longFormatter = new Intl.DateTimeFormat(locale, { weekday: 'long' });

  const headers: DatePickerWeekdayHeader[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const dayIndex = (weekStartsOn + offset) % 7;
    const sampleDate = addDays(sundayAnchor, dayIndex);
    headers.push({
      dayIndex,
      shortLabel: shortFormatter.format(sampleDate),
      longLabel: longFormatter.format(sampleDate),
    });
  }

  return headers;
}

export function getMonthOptions(locale = 'en-US'): DatePickerMonthOption[] {
  const formatter = new Intl.DateTimeFormat(locale, { month: 'long' });
  const options: DatePickerMonthOption[] = [];
  for (let month = 0; month < 12; month += 1) {
    options.push({
      value: month,
      label: formatter.format(createLocalDate(2024, month, 1)),
    });
  }
  return options;
}

export function getCalendarGridWeeks(options: CalendarGridOptions): DatePickerCalendarDay[][] {
  const {
    year,
    month,
    weekStartsOn = 0,
    selectedIso = null,
    minDate,
    maxDate,
    isDateDisabled,
    todayIso = getTodayISODate(),
    locale = 'en-US',
  } = options;

  const firstOfMonth = createLocalDate(year, month, 1);
  const gridStart = startOfWeek(firstOfMonth, weekStartsOn);
  const weeks: DatePickerCalendarDay[][] = [];

  for (let weekIndex = 0; weekIndex < 6; weekIndex += 1) {
    const week: DatePickerCalendarDay[] = [];
    for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
      const date = addDays(gridStart, weekIndex * 7 + dayOffset);
      const iso = formatISODate(date);
      const cellYear = date.getFullYear();
      const cellMonth = date.getMonth();
      const cellDay = date.getDate();

      week.push({
        date,
        iso,
        day: cellDay,
        month: cellMonth,
        year: cellYear,
        isCurrentMonth: cellYear === year && cellMonth === month,
        isToday: iso === todayIso,
        isSelected: selectedIso !== null && iso === selectedIso,
        isDisabled: isDateDisabledInBounds(iso, { minDate, maxDate, isDateDisabled }),
        label: formatAccessibleDayLabel(date, locale),
      });
    }
    weeks.push(week);
  }

  return weeks;
}

export interface DateRangeValue {
  start: string | null;
  end: string | null;
}

export interface DateRangeDateObjects {
  start: Date | null;
  end: Date | null;
}

export interface DateRangeInputValue {
  start?: DatePickerValueInput;
  end?: DatePickerValueInput;
}

export interface DateRangePreviewBounds {
  start: string | null;
  end: string | null;
  isPreview: boolean;
}

export interface DateRangeCalendarDay extends DatePickerCalendarDay {
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
  isPreviewStart: boolean;
  isPreviewEnd: boolean;
  isInPreview: boolean;
}

export interface CalendarRangeGridOptions extends DatePickerBoundsOptions {
  year: number;
  month: number;
  weekStartsOn?: DatePickerWeekStart;
  selectedRange?: DateRangeValue | null;
  pendingStartIso?: string | null;
  hoveredIso?: string | null;
  todayIso?: string;
  locale?: string;
}

export function normalizeRangeValue(value: DateRangeInputValue | null | undefined): DateRangeValue {
  if (!value) {
    return { start: null, end: null };
  }

  const start = normalizeDateValue(value.start);
  const end = normalizeDateValue(value.end);

  if (start && end && end < start) {
    return { start: end, end: start };
  }

  return { start, end };
}

export function computeRangePreviewBounds(
  selectedRange: DateRangeValue,
  pendingStartIso: string | null,
  hoveredIso: string | null
): DateRangePreviewBounds {
  if (pendingStartIso && hoveredIso) {
    return hoveredIso < pendingStartIso
      ? { start: hoveredIso, end: pendingStartIso, isPreview: true }
      : { start: pendingStartIso, end: hoveredIso, isPreview: true };
  }

  if (pendingStartIso) {
    return { start: pendingStartIso, end: pendingStartIso, isPreview: true };
  }

  return {
    start: selectedRange.start,
    end: selectedRange.end,
    isPreview: false,
  };
}

export function hasDisabledDateInRange(
  startIso: string,
  endIso: string,
  options: DatePickerBoundsOptions = {}
): boolean {
  const orderedStart = startIso <= endIso ? startIso : endIso;
  const orderedEnd = startIso <= endIso ? endIso : startIso;
  const startDate = parseISODate(orderedStart);
  const endDate = parseISODate(orderedEnd);

  if (!startDate || !endDate) {
    return true;
  }

  let cursor = startDate;
  while (formatISODate(cursor) <= orderedEnd) {
    const cursorIso = formatISODate(cursor);
    if (isDateDisabledInBounds(cursorIso, options)) {
      return true;
    }
    cursor = addDays(cursor, 1);
  }

  return false;
}

export function getCalendarRangeGridWeeks(
  options: CalendarRangeGridOptions
): DateRangeCalendarDay[][] {
  const {
    year,
    month,
    weekStartsOn = 0,
    selectedRange = { start: null, end: null },
    pendingStartIso = null,
    hoveredIso = null,
    minDate,
    maxDate,
    isDateDisabled,
    todayIso = getTodayISODate(),
    locale = 'en-US',
  } = options;

  const resolvedRange = selectedRange ?? { start: null, end: null };
  const preview = computeRangePreviewBounds(resolvedRange, pendingStartIso, hoveredIso);
  const baseWeeks = getCalendarGridWeeks({
    year,
    month,
    weekStartsOn,
    selectedIso: null,
    minDate,
    maxDate,
    isDateDisabled,
    todayIso,
    locale,
  });

  return baseWeeks.map((week) =>
    week.map((day) => {
      const committedStart = resolvedRange.start;
      const committedEnd = resolvedRange.end;
      const isCommittedStart = Boolean(
        (pendingStartIso && day.iso === pendingStartIso) ||
        (!pendingStartIso && committedStart && day.iso === committedStart)
      );
      const isCommittedEnd = Boolean(!pendingStartIso && committedEnd && day.iso === committedEnd);
      const isCommittedInRange = Boolean(
        !pendingStartIso &&
        committedStart &&
        committedEnd &&
        day.iso >= committedStart &&
        day.iso <= committedEnd
      );

      const isPreviewStart = Boolean(
        preview.isPreview && preview.start && day.iso === preview.start
      );
      const isPreviewEnd = Boolean(preview.isPreview && preview.end && day.iso === preview.end);
      const isInPreview = Boolean(
        preview.isPreview &&
        preview.start &&
        preview.end &&
        day.iso >= preview.start &&
        day.iso <= preview.end
      );

      return {
        ...day,
        isSelected: isCommittedStart || isCommittedEnd,
        isRangeStart: isCommittedStart,
        isRangeEnd: isCommittedEnd,
        isInRange: isCommittedInRange,
        isPreviewStart,
        isPreviewEnd,
        isInPreview,
      };
    })
  );
}
