import {
  addDays,
  createLocalDate,
  formatISODate,
  getTodayISODate,
  isDateDisabledInBounds,
  normalizeDateValue,
  parseISODate,
  startOfWeek,
} from './datePickerCore';
import type {
  CalendarGridOptions,
  CalendarRangeGridOptions,
  DatePickerBoundsOptions,
  DatePickerCalendarDay,
  DatePickerMonthOption,
  DatePickerWeekdayHeader,
  DatePickerWeekStart,
  DateRangeCalendarDay,
  DateRangeInputValue,
  DateRangePreviewBounds,
  DateRangeValue,
} from './datePickerTypes';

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
