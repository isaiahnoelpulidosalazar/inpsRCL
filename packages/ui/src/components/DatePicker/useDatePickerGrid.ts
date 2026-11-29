import { useMemo, type KeyboardEvent } from 'react';
import { resolveCalendarGridNavigationDate } from './DatePickerParts';
import type { DatePickerValueInput, DatePickerWeekStart } from './datePickerTypes';
import {
  formatMonthYearLabel,
  getCalendarGridWeeks,
  getMonthOptions,
  getTodayISODate,
  getWeekdayHeaders,
  isDateDisabledInBounds,
  parseISODate,
} from './datePickerUtils';

export function useDatePickerGrid({
  viewYear,
  viewMonth,
  focusedIso,
  weekStartsOn,
  selectedIso,
  minDate,
  maxDate,
  isDateDisabled,
  locale,
  resolvedDisabled,
  resolvedReadOnly,
  closeOnSelect,
  commitSelection,
  closeCalendar,
  updateFocusedDate,
}: {
  viewYear: number;
  viewMonth: number;
  focusedIso: string;
  weekStartsOn: DatePickerWeekStart;
  selectedIso: string | null;
  minDate?: DatePickerValueInput;
  maxDate?: DatePickerValueInput;
  isDateDisabled?: (date: Date, iso: string) => boolean;
  locale: string;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  closeOnSelect: boolean;
  commitSelection: (nextIso: string | null) => boolean;
  closeCalendar: (restoreFocus?: boolean) => void;
  updateFocusedDate: (nextDate: Date, focusGridCell?: boolean) => string;
}) {
  const todayIso = getTodayISODate();

  const weekdayHeaders = useMemo(
    () => getWeekdayHeaders(locale, weekStartsOn),
    [locale, weekStartsOn]
  );

  const monthOptions = useMemo(() => getMonthOptions(locale), [locale]);

  const calendarWeeks = useMemo(
    () =>
      getCalendarGridWeeks({
        year: viewYear,
        month: viewMonth,
        weekStartsOn,
        selectedIso,
        minDate,
        maxDate,
        isDateDisabled,
        todayIso,
        locale,
      }),
    [
      viewYear,
      viewMonth,
      weekStartsOn,
      selectedIso,
      minDate,
      maxDate,
      isDateDisabled,
      todayIso,
      locale,
    ]
  );

  const headingLabel = useMemo(
    () => formatMonthYearLabel(viewYear, viewMonth, locale),
    [viewYear, viewMonth, locale]
  );

  const handleDaySelect = (iso: string, disabled: boolean) => {
    if (disabled || resolvedDisabled || resolvedReadOnly) {
      return;
    }
    const committed = commitSelection(iso);
    if (committed && closeOnSelect) {
      closeCalendar(true);
    }
  };

  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const action = resolveCalendarGridNavigationDate(
      event,
      focusedIso,
      viewYear,
      viewMonth,
      weekStartsOn
    );
    if (action.type === 'none') {
      return;
    }
    event.preventDefault();
    if (action.type === 'select') {
      const isDayDisabled = isDateDisabledInBounds(focusedIso, {
        minDate,
        maxDate,
        isDateDisabled,
      });
      handleDaySelect(focusedIso, isDayDisabled);
      return;
    }
    updateFocusedDate(action.nextDate, true);
  };

  const handleSelectToday = () => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    const todayDate = parseISODate(todayIso) ?? new Date();
    const todayDisabled = isDateDisabledInBounds(todayIso, {
      minDate,
      maxDate,
      isDateDisabled,
    });

    if (todayDisabled) {
      updateFocusedDate(todayDate, true);
      return;
    }

    commitSelection(todayIso);
    if (closeOnSelect) {
      closeCalendar(true);
    }
  };

  return {
    weekdayHeaders,
    monthOptions,
    calendarWeeks,
    headingLabel,
    handleDaySelect,
    handleGridKeyDown,
    handleSelectToday,
  };
}
