import {
  useCallback,
  useMemo,
  type Dispatch,
  type FocusEvent,
  type KeyboardEvent,
  type SetStateAction,
} from 'react';
import { resolveCalendarGridNavigationDate } from './DatePickerParts';
import type { DatePickerValueInput, DatePickerWeekStart } from './datePickerTypes';
import {
  addMonths,
  createLocalDate,
  formatISODate,
  formatMonthYearLabel,
  getCalendarRangeGridWeeks,
  getMonthOptions,
  getTodayISODate,
  getWeekdayHeaders,
  hasDisabledDateInRange,
  isDateDisabledInBounds,
  parseFlexibleDateInput,
  parseISODate,
  type DateRangeValue,
} from './datePickerUtils';

export function useDateRangeInteractions({
  viewYear,
  viewMonth,
  focusedIso,
  setViewYear,
  setViewMonth,
  setFocusedIso,
  requestPendingFocus,
  updateFocusedDate,
  numberOfMonths,
  weekStartsOn,
  locale,
  selectedRange,
  pendingStartIso,
  setPendingStartIso,
  hoveredIso,
  setHoveredIso,
  minDate,
  maxDate,
  isDateDisabled,
  allowDisabledInRange,
  allowSameDayRange,
  allowInput,
  closeOnSelect,
  isOpen,
  resolvedDisabled,
  resolvedReadOnly,
  startDraftText,
  endDraftText,
  setStartDraftText,
  setEndDraftText,
  commitRange,
  openCalendar,
  closeCalendar,
  returnFocusToControl,
}: {
  viewYear: number;
  viewMonth: number;
  focusedIso: string;
  setViewYear: (year: number) => void;
  setViewMonth: (month: number) => void;
  setFocusedIso: (iso: string) => void;
  requestPendingFocus: () => void;
  updateFocusedDate: (nextDate: Date, focusGridCell?: boolean) => string;
  numberOfMonths: 1 | 2;
  weekStartsOn: DatePickerWeekStart;
  locale: string;
  selectedRange: DateRangeValue;
  pendingStartIso: string | null;
  setPendingStartIso: Dispatch<SetStateAction<string | null>>;
  hoveredIso: string | null;
  setHoveredIso: Dispatch<SetStateAction<string | null>>;
  minDate?: DatePickerValueInput;
  maxDate?: DatePickerValueInput;
  isDateDisabled?: (date: Date, iso: string) => boolean;
  allowDisabledInRange: boolean;
  allowSameDayRange: boolean;
  allowInput: boolean;
  closeOnSelect: boolean;
  isOpen: boolean;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  startDraftText: string | null;
  endDraftText: string | null;
  setStartDraftText: Dispatch<SetStateAction<string | null>>;
  setEndDraftText: Dispatch<SetStateAction<string | null>>;
  commitRange: (nextRange: DateRangeValue) => boolean;
  openCalendar: (focusGrid?: boolean) => void;
  closeCalendar: (restoreFocus?: boolean) => void;
  returnFocusToControl: () => void;
}) {
  const todayIso = getTodayISODate();
  const weekdayHeaders = useMemo(
    () => getWeekdayHeaders(locale, weekStartsOn),
    [locale, weekStartsOn]
  );
  const monthOptions = useMemo(() => getMonthOptions(locale), [locale]);

  const visibleMonths = useMemo(() => {
    const list: Array<{ year: number; month: number; heading: string }> = [
      {
        year: viewYear,
        month: viewMonth,
        heading: formatMonthYearLabel(viewYear, viewMonth, locale),
      },
    ];
    if (numberOfMonths === 2) {
      const secondMonthDate = addMonths(createLocalDate(viewYear, viewMonth, 1), 1);
      list.push({
        year: secondMonthDate.getFullYear(),
        month: secondMonthDate.getMonth(),
        heading: formatMonthYearLabel(
          secondMonthDate.getFullYear(),
          secondMonthDate.getMonth(),
          locale
        ),
      });
    }
    return list;
  }, [viewYear, viewMonth, numberOfMonths, locale]);

  const monthGrids = useMemo(
    () =>
      visibleMonths.map((item) => ({
        ...item,
        weeks: getCalendarRangeGridWeeks({
          year: item.year,
          month: item.month,
          weekStartsOn,
          selectedRange,
          pendingStartIso,
          hoveredIso,
          minDate,
          maxDate,
          isDateDisabled,
          todayIso,
          locale,
        }),
      })),
    [
      visibleMonths,
      weekStartsOn,
      selectedRange,
      pendingStartIso,
      hoveredIso,
      minDate,
      maxDate,
      isDateDisabled,
      todayIso,
      locale,
    ]
  );

  const handleDaySelect = (iso: string, disabled: boolean) => {
    if (disabled || resolvedDisabled || resolvedReadOnly) {
      return;
    }

    if (!pendingStartIso) {
      setPendingStartIso(iso);
      setHoveredIso(iso);
      setFocusedIso(iso);
      return;
    }

    if (!allowSameDayRange && iso === pendingStartIso) {
      return;
    }

    const startIso = iso < pendingStartIso ? iso : pendingStartIso;
    const endIso = iso < pendingStartIso ? pendingStartIso : iso;

    if (
      !allowDisabledInRange &&
      hasDisabledDateInRange(startIso, endIso, { minDate, maxDate, isDateDisabled })
    ) {
      setPendingStartIso(iso);
      setHoveredIso(iso);
      setFocusedIso(iso);
      return;
    }

    const committed = commitRange({ start: startIso, end: endIso });
    if (committed) {
      setPendingStartIso(null);
      setHoveredIso(null);
      setFocusedIso(endIso);
      if (closeOnSelect) {
        closeCalendar(true);
      }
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
    const nextIso = updateFocusedDate(action.nextDate, true);
    if (pendingStartIso) {
      setHoveredIso(nextIso);
    }
  };

  const handleTodayClick = () => {
    const todayDate = parseISODate(todayIso) ?? new Date();
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setFocusedIso(todayIso);
    requestPendingFocus();
    if (pendingStartIso) {
      setHoveredIso(todayIso);
    }
  };

  const handleClearClick = () => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    setPendingStartIso(null);
    setHoveredIso(null);
    commitRange({ start: null, end: null });
    if (isOpen && closeOnSelect) {
      closeCalendar(true);
    } else {
      returnFocusToControl();
    }
  };

  const commitManualInput = useCallback(
    (side: 'start' | 'end', rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) {
        commitRange({
          start: side === 'start' ? null : selectedRange.start,
          end: side === 'end' ? null : selectedRange.end,
        });
        return;
      }

      const parsed = parseFlexibleDateInput(trimmed);
      if (!parsed) {
        if (side === 'start') setStartDraftText(null);
        else setEndDraftText(null);
        return;
      }

      const iso = formatISODate(parsed);
      const committed = commitRange({
        start: side === 'start' ? iso : selectedRange.start,
        end: side === 'end' ? iso : selectedRange.end,
      });
      if (!committed) {
        if (side === 'start') setStartDraftText(null);
        else setEndDraftText(null);
      }
    },
    [commitRange, selectedRange.start, selectedRange.end, setEndDraftText, setStartDraftText]
  );

  const handleInputKeyDown = (side: 'start' | 'end', event: KeyboardEvent<HTMLInputElement>) => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    if (event.key === 'Enter' && allowInput) {
      event.preventDefault();
      const activeDraft = side === 'start' ? startDraftText : endDraftText;
      if (activeDraft !== null) {
        commitManualInput(side, activeDraft);
      }
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      openCalendar(true);
    }
  };

  const handleInputBlur = (side: 'start' | 'end', event: FocusEvent<HTMLInputElement>) => {
    const activeDraft = side === 'start' ? startDraftText : endDraftText;
    if (allowInput && !resolvedReadOnly && !resolvedDisabled && activeDraft !== null) {
      commitManualInput(side, event.target.value);
    } else if (side === 'start') {
      setStartDraftText(null);
    } else {
      setEndDraftText(null);
    }
  };

  const handleReadonlyFieldClick = () => {
    if (!allowInput && !resolvedDisabled && !resolvedReadOnly) {
      if (isOpen) closeCalendar(false);
      else openCalendar(true);
    }
  };

  return {
    weekdayHeaders,
    monthOptions,
    visibleMonths,
    monthGrids,
    handleDaySelect,
    handleGridKeyDown,
    handleTodayClick,
    handleClearClick,
    handleInputKeyDown,
    handleInputBlur,
    handleReadonlyFieldClick,
  };
}
