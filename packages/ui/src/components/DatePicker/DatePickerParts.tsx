import { type ChangeEvent, type KeyboardEvent } from 'react';
import {
  addDays,
  addMonths,
  addYears,
  createLocalDate,
  endOfWeek,
  formatDisplayDate,
  parseISODate,
  startOfWeek,
} from './datePickerCore';
import type {
  DatePickerDisplayFormat,
  DatePickerMonthOption,
  DatePickerValueFormat,
  DatePickerWeekdayHeader,
  DatePickerWeekStart,
} from './datePickerTypes';

export function resolveCalendarGridNavigationDate(
  event: KeyboardEvent<HTMLDivElement>,
  focusedIso: string,
  viewYear: number,
  viewMonth: number,
  weekStartsOn: DatePickerWeekStart
): { type: 'move'; nextDate: Date } | { type: 'select' } | { type: 'none' } {
  const currentDate = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);

  switch (event.key) {
    case 'ArrowLeft':
      return { type: 'move', nextDate: addDays(currentDate, -1) };
    case 'ArrowRight':
      return { type: 'move', nextDate: addDays(currentDate, 1) };
    case 'ArrowUp':
      return { type: 'move', nextDate: addDays(currentDate, -7) };
    case 'ArrowDown':
      return { type: 'move', nextDate: addDays(currentDate, 7) };
    case 'Home':
      return { type: 'move', nextDate: startOfWeek(currentDate, weekStartsOn) };
    case 'End':
      return { type: 'move', nextDate: endOfWeek(currentDate, weekStartsOn) };
    case 'PageUp':
      return {
        type: 'move',
        nextDate: event.shiftKey ? addYears(currentDate, -1) : addMonths(currentDate, -1),
      };
    case 'PageDown':
      return {
        type: 'move',
        nextDate: event.shiftKey ? addYears(currentDate, 1) : addMonths(currentDate, 1),
      };
    case 'Enter':
    case ' ':
      return { type: 'select' };
    default:
      return { type: 'none' };
  }
}

export function mergeDatePickerDescribedBy(
  a: string | undefined,
  b: string | undefined
): string | undefined {
  const tokens: string[] = [];
  for (const source of [a, b]) {
    if (!source) continue;
    for (const part of source.trim().split(/\s+/)) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

export function formatIsoPickerOutput(
  iso: string | null,
  options: {
    valueFormat: DatePickerValueFormat;
    formatOutput?: (date: Date, iso: string) => string;
    displayFormat: DatePickerDisplayFormat;
    locale: string;
  }
): { output: string | null; date: Date | null } {
  if (!iso) {
    return { output: null, date: null };
  }
  const parsed = parseISODate(iso);
  if (!parsed) {
    return { output: null, date: null };
  }

  if (options.valueFormat === 'formatted') {
    const formatted = options.formatOutput
      ? options.formatOutput(parsed, iso)
      : formatDisplayDate(iso, { format: options.displayFormat, locale: options.locale });
    return { output: formatted, date: parsed };
  }

  return { output: iso, date: parsed };
}

export function ChevronLeftIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10 3.5L5.5 8 10 12.5" />
    </svg>
  );
}

export function ChevronRightIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 3.5L10.5 8 6 12.5" />
    </svg>
  );
}

export function ClearDateIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

export function CalendarTriggerIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M5 1.75V4.25M11 1.75V4.25M2 6.5h12" />
    </svg>
  );
}

export function CalendarPopoverHeader({
  headingId,
  headingText,
  viewMonth,
  viewYear,
  monthOptions,
  yearRange,
  canGoPrevMonth,
  canGoNextMonth,
  previousMonthLabel,
  nextMonthLabel,
  monthSelectLabel,
  yearSelectLabel,
  onPrevMonth,
  onNextMonth,
  onMonthSelectChange,
  onYearSelectChange,
}: {
  headingId: string;
  headingText: string;
  viewMonth: number;
  viewYear: number;
  monthOptions: DatePickerMonthOption[];
  yearRange: number[];
  canGoPrevMonth: boolean;
  canGoNextMonth: boolean;
  previousMonthLabel: string;
  nextMonthLabel: string;
  monthSelectLabel: string;
  yearSelectLabel: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onMonthSelectChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  onYearSelectChange: (event: ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <div className="insrcl-date-picker__header">
      <button
        type="button"
        className="insrcl-date-picker__nav-button"
        aria-label={previousMonthLabel}
        disabled={!canGoPrevMonth}
        onClick={onPrevMonth}
      >
        <ChevronLeftIcon />
      </button>

      <div className="insrcl-date-picker__switchers">
        <span id={headingId} className="insrcl-date-picker__sr-only" aria-live="polite">
          {headingText}
        </span>
        <select
          className="insrcl-date-picker__select insrcl-date-picker__select--month"
          aria-label={monthSelectLabel}
          value={viewMonth}
          onChange={onMonthSelectChange}
        >
          {monthOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          className="insrcl-date-picker__select insrcl-date-picker__select--year"
          aria-label={yearSelectLabel}
          value={viewYear}
          onChange={onYearSelectChange}
        >
          {yearRange.map((yearOption) => (
            <option key={yearOption} value={yearOption}>
              {yearOption}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="insrcl-date-picker__nav-button"
        aria-label={nextMonthLabel}
        disabled={!canGoNextMonth}
        onClick={onNextMonth}
      >
        <ChevronRightIcon />
      </button>
    </div>
  );
}

export function CalendarWeekdayRow({
  weekdayHeaders,
}: {
  weekdayHeaders: DatePickerWeekdayHeader[];
}) {
  return (
    <div role="row" className="insrcl-date-picker__weekdays">
      {weekdayHeaders.map((header) => (
        <div
          key={header.dayIndex}
          role="columnheader"
          aria-label={header.longLabel}
          className="insrcl-date-picker__weekday"
        >
          {header.shortLabel}
        </div>
      ))}
    </div>
  );
}

export function CalendarPopoverFooter({
  showTodayButton,
  showClearButton,
  todayLabel,
  clearLabel,
  clearDisabled,
  onTodayClick,
  onClearClick,
}: {
  showTodayButton: boolean;
  showClearButton: boolean;
  todayLabel: string;
  clearLabel: string;
  clearDisabled: boolean;
  onTodayClick: () => void;
  onClearClick: () => void;
}) {
  if (!showTodayButton && !showClearButton) {
    return null;
  }
  return (
    <div className="insrcl-date-picker__footer">
      {showTodayButton ? (
        <button type="button" className="insrcl-date-picker__footer-button" onClick={onTodayClick}>
          {todayLabel}
        </button>
      ) : (
        <span />
      )}

      {showClearButton ? (
        <button
          type="button"
          className="insrcl-date-picker__footer-button insrcl-date-picker__footer-button--muted"
          disabled={clearDisabled}
          onClick={onClearClick}
        >
          {clearLabel}
        </button>
      ) : null}
    </div>
  );
}
