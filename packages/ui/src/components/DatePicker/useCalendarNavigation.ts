import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  addMonths,
  clampISODate,
  createLocalDate,
  formatISODate,
  getDaysInMonth,
  getTodayISODate,
  parseISODate,
} from './datePickerCore';
import type { DatePickerValueInput } from './datePickerTypes';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function resolveInitialCalendarView(
  anchorIso: string | null,
  minDate: DatePickerValueInput,
  maxDate: DatePickerValueInput
): { year: number; month: number; focusIso: string } {
  const baseIso = anchorIso ?? clampISODate(getTodayISODate(), minDate, maxDate);
  const parsed = parseISODate(baseIso) ?? new Date();
  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth(),
    focusIso: formatISODate(parsed),
  };
}

export function useCalendarNavigation({
  initialAnchorIso,
  minDate,
  maxDate,
  minYear,
  maxYear,
  numberOfMonths = 1,
  isOpen,
}: {
  initialAnchorIso: string | null;
  minDate: DatePickerValueInput;
  maxDate: DatePickerValueInput;
  minYear: number;
  maxYear: number;
  numberOfMonths?: 1 | 2;
  isOpen: boolean;
}) {
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const pendingGridFocusRef = useRef(false);

  const initialView = useMemo(
    () => resolveInitialCalendarView(initialAnchorIso, minDate, maxDate),
    // Only compute initial view coordinates on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [viewYear, setViewYear] = useState(initialView.year);
  const [viewMonth, setViewMonth] = useState(initialView.month);
  const [focusedIso, setFocusedIso] = useState(initialView.focusIso);

  const focusedIsoRef = useRef(focusedIso);
  useIsomorphicLayoutEffect(() => {
    focusedIsoRef.current = focusedIso;
  }, [focusedIso]);

  const resolvedYearRange = useMemo(() => {
    const low = Math.min(minYear, maxYear, viewYear);
    const high = Math.max(minYear, maxYear, viewYear);
    const years: number[] = [];
    for (let yr = low; yr <= high; yr += 1) {
      years.push(yr);
    }
    return years;
  }, [minYear, maxYear, viewYear]);

  const focusDayButton = useCallback((containerEl: HTMLDivElement | null, targetIso: string) => {
    if (!containerEl) {
      return;
    }
    const dayButton =
      containerEl.querySelector<HTMLButtonElement>(
        `button[data-date="${targetIso}"]:not(.insrcl-date-picker__day--outside)`
      ) ?? containerEl.querySelector<HTMLButtonElement>(`button[data-date="${targetIso}"]`);
    if (dayButton) {
      pendingGridFocusRef.current = false;
      dayButton.focus();
    }
  }, []);

  const handleGridContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      gridContainerRef.current = node;
      if (node && pendingGridFocusRef.current) {
        focusDayButton(node, focusedIsoRef.current);
      }
    },
    [focusDayButton]
  );

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || !pendingGridFocusRef.current) {
      return;
    }
    focusDayButton(gridContainerRef.current, focusedIso);
  }, [isOpen, focusedIso, viewYear, viewMonth, focusDayButton]);

  const resetViewToIso = useCallback(
    (anchorIso: string | null, focusGrid = false) => {
      const target = resolveInitialCalendarView(anchorIso, minDate, maxDate);
      setViewYear(target.year);
      setViewMonth(target.month);
      setFocusedIso(target.focusIso);
      pendingGridFocusRef.current = focusGrid;
    },
    [minDate, maxDate]
  );

  const clearPendingFocus = useCallback(() => {
    pendingGridFocusRef.current = false;
  }, []);

  const requestPendingFocus = useCallback(() => {
    pendingGridFocusRef.current = true;
  }, []);

  const updateFocusedDate = useCallback(
    (targetDate: Date, shouldFocusButton = true): string => {
      const clampedYear = Math.min(Math.max(targetDate.getFullYear(), minYear), maxYear);
      const maxDay = getDaysInMonth(clampedYear, targetDate.getMonth());
      const normalizedDate = createLocalDate(
        clampedYear,
        targetDate.getMonth(),
        Math.min(targetDate.getDate(), maxDay)
      );
      const nextIso = formatISODate(normalizedDate);

      if (numberOfMonths === 2) {
        const firstMonthStart = formatISODate(createLocalDate(viewYear, viewMonth, 1));
        const secondMonthEndDate = addMonths(createLocalDate(viewYear, viewMonth, 1), 1);
        const secondMonthEnd = formatISODate(
          createLocalDate(
            secondMonthEndDate.getFullYear(),
            secondMonthEndDate.getMonth(),
            getDaysInMonth(secondMonthEndDate.getFullYear(), secondMonthEndDate.getMonth())
          )
        );
        if (nextIso < firstMonthStart || nextIso > secondMonthEnd) {
          setViewYear(normalizedDate.getFullYear());
          setViewMonth(normalizedDate.getMonth());
        }
      } else {
        setViewYear(normalizedDate.getFullYear());
        setViewMonth(normalizedDate.getMonth());
      }

      setFocusedIso(nextIso);
      if (shouldFocusButton) {
        pendingGridFocusRef.current = true;
      }
      return nextIso;
    },
    [minYear, maxYear, numberOfMonths, viewYear, viewMonth]
  );

  const handlePrevMonth = useCallback(() => {
    const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
    const prevViewDate = addMonths(createLocalDate(viewYear, viewMonth, 1), -1);
    if (prevViewDate.getFullYear() < minYear) {
      return;
    }
    setViewYear(prevViewDate.getFullYear());
    setViewMonth(prevViewDate.getMonth());
    const movedFocus = addMonths(currentFocus, -1);
    if (movedFocus.getFullYear() >= minYear) {
      setFocusedIso(formatISODate(movedFocus));
    }
  }, [focusedIso, viewYear, viewMonth, minYear]);

  const handleNextMonth = useCallback(() => {
    const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
    const nextViewDate = addMonths(createLocalDate(viewYear, viewMonth, 1), 1);
    if (nextViewDate.getFullYear() > maxYear) {
      return;
    }
    setViewYear(nextViewDate.getFullYear());
    setViewMonth(nextViewDate.getMonth());
    const movedFocus = addMonths(currentFocus, 1);
    if (movedFocus.getFullYear() <= maxYear) {
      setFocusedIso(formatISODate(movedFocus));
    }
  }, [focusedIso, viewYear, viewMonth, maxYear]);

  const handleMonthSelectChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const nextMonth = Number(event.target.value);
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const maxDay = getDaysInMonth(viewYear, nextMonth);
      setViewMonth(nextMonth);
      setFocusedIso(
        formatISODate(
          createLocalDate(viewYear, nextMonth, Math.min(currentFocus.getDate(), maxDay))
        )
      );
    },
    [focusedIso, viewYear, viewMonth]
  );

  const handleYearSelectChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const nextYear = Number(event.target.value);
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const maxDay = getDaysInMonth(nextYear, viewMonth);
      setViewYear(nextYear);
      setFocusedIso(
        formatISODate(
          createLocalDate(nextYear, viewMonth, Math.min(currentFocus.getDate(), maxDay))
        )
      );
    },
    [focusedIso, viewYear, viewMonth]
  );

  const canGoPrevMonth = !(viewYear <= minYear && viewMonth <= 0);
  const canGoNextMonth = !(viewYear >= maxYear && viewMonth >= 11);

  return {
    viewYear,
    setViewYear,
    viewMonth,
    setViewMonth,
    focusedIso,
    setFocusedIso,
    resolvedYearRange,
    canGoPrevMonth,
    canGoNextMonth,
    handleGridContainerRef,
    resetViewToIso,
    clearPendingFocus,
    requestPendingFocus,
    updateFocusedDate,
    handlePrevMonth,
    handleNextMonth,
    handleMonthSelectChange,
    handleYearSelectChange,
  };
}
