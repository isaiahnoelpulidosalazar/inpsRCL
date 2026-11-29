import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Portal } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import { computePopoverPosition, type PopoverPlacement } from '../Popover/popoverPosition';
import {
  addDays,
  addMonths,
  addYears,
  clampISODate,
  createLocalDate,
  endOfWeek,
  formatDisplayDate,
  formatISODate,
  formatMonthYearLabel,
  getCalendarGridWeeks,
  getDaysInMonth,
  getMonthOptions,
  getTodayISODate,
  getWeekdayHeaders,
  isDateDisabledInBounds,
  normalizeDateValue,
  parseFlexibleDateInput,
  parseISODate,
  startOfWeek,
  type DatePickerDisplayFormat,
  type DatePickerValueFormat,
  type DatePickerValueInput,
  type DatePickerWeekStart,
} from './datePickerUtils';

export type DatePickerSize = 'sm' | 'md' | 'lg';
export type DatePickerVariant = 'outline' | 'filled';

export interface DatePickerProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'defaultValue' | 'onChange'
> {
  /** Controlled selected date as an ISO `YYYY-MM-DD` string, `Date`, or `null`. */
  value?: DatePickerValueInput;
  /** Initial selected date in uncontrolled mode. */
  defaultValue?: DatePickerValueInput;
  /** Fired when the date selection changes. Receives output string, local `Date`, and canonical ISO `YYYY-MM-DD`. */
  onChange?: (value: string | null, date: Date | null, isoValue: string | null) => void;
  /** Convenience callback emitting only the output string (or `null` when cleared). */
  onValueChange?: (value: string | null) => void;
  /** Controls whether `onChange` / `onValueChange` emit `'iso'` (`YYYY-MM-DD`) or `'formatted'` strings. Defaults to `'iso'`. */
  valueFormat?: DatePickerValueFormat;
  /** Formatting applied to the visible input text (and to output when `valueFormat="formatted"`). Defaults to `'iso'`. */
  displayFormat?: DatePickerDisplayFormat;
  /** Custom formatter used when `valueFormat="formatted"`. Overrides `displayFormat` for emitted output strings. */
  formatOutput?: (date: Date, iso: string) => string;
  /** BCP 47 locale tag used for month/weekday names and `Intl.DateTimeFormat` formatting. Defaults to `'en-US'`. */
  locale?: string;
  /** First day of the week (`0` = Sunday ... `6` = Saturday). Defaults to `0`. */
  weekStartsOn?: DatePickerWeekStart;
  /** Earliest selectable date (inclusive). */
  minDate?: DatePickerValueInput;
  /** Latest selectable date (inclusive). */
  maxDate?: DatePickerValueInput;
  /** Predicate to disable individual dates in the calendar grid and manual entry. */
  isDateDisabled?: (date: Date, iso: string) => boolean;
  /** Minimum year displayed in the year switcher dropdown. Defaults to `1900`. */
  minYear?: number;
  /** Maximum year displayed in the year switcher dropdown. Defaults to `2100`. */
  maxYear?: number;
  /** Controlled open state of the calendar popup. */
  open?: boolean;
  /** Initial open state in uncontrolled mode. */
  defaultOpen?: boolean;
  /** Called when the calendar popup opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Close the calendar popup automatically after selecting a day. Defaults to `true`. */
  closeOnSelect?: boolean;
  /** Allow typing a date directly into the input. When `false`, the input acts as a read-only trigger. Defaults to `true`. */
  allowInput?: boolean;
  /** Show the "Today" footer action button. Defaults to `true`. */
  showTodayButton?: boolean;
  /** Show the "Clear" footer action button. Defaults to `true`. */
  showClearButton?: boolean;
  /** Show an inline clear button inside the input when a date is selected. Defaults to `false`. */
  clearable?: boolean;
  /** Text for the footer Today button. Defaults to `'Today'`. */
  todayLabel?: string;
  /** Text for the footer Clear button. Defaults to `'Clear'`. */
  clearLabel?: string;
  /** Accessible `aria-label` for the inline clear button. Defaults to `'Clear date'`. */
  clearInputLabel?: string;
  /** Accessible `aria-label` for the calendar toggle button. Defaults to `'Choose date'`. */
  calendarButtonLabel?: string;
  /** Accessible `aria-label` for the calendar dialog. Defaults to `'Calendar'`. */
  calendarLabel?: string;
  /** Accessible `aria-label` for the previous month button. Defaults to `'Previous month'`. */
  previousMonthLabel?: string;
  /** Accessible `aria-label` for the next month button. Defaults to `'Next month'`. */
  nextMonthLabel?: string;
  /** Accessible `aria-label` for the month selector. Defaults to `'Month'`. */
  monthSelectLabel?: string;
  /** Accessible `aria-label` for the year selector. Defaults to `'Year'`. */
  yearSelectLabel?: string;
  /** Control height and spacing scale. Inherits from `FormField` when omitted. */
  size?: DatePickerSize;
  /** Visual input surface variant. Defaults to `'outline'`. */
  variant?: DatePickerVariant;
  /** Mark the input invalid. Inherits from `FormField` when omitted. */
  invalid?: boolean;
  /** Stretch control container to `100%` width. Defaults to `true`. */
  fullWidth?: boolean;
  /** Preferred popup placement relative to the input container. Defaults to `'bottom-start'`. */
  placement?: PopoverPlacement;
  /** Gap in pixels between the input container and calendar popup. Defaults to `6`. */
  offset?: number;
  /** Custom DOM container for the calendar `Portal`. */
  portalContainer?: Element | null;
  /** Render the calendar popup inline instead of inside a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
  /** Additional class name for the floating calendar dialog. */
  popoverClassName?: string;
  /** Additional class name for the inner `<input>` element. */
  inputClassName?: string;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function mergeDescribedBy(a: string | undefined, b: string | undefined): string | undefined {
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

function resolveInitialViewTarget(
  selectedIso: string | null,
  minDate: DatePickerValueInput,
  maxDate: DatePickerValueInput
): { year: number; month: number; focusIso: string } {
  const baseIso = selectedIso ?? clampISODate(getTodayISODate(), minDate, maxDate);
  const parsed = parseISODate(baseIso) ?? new Date();
  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth(),
    focusIso: formatISODate(parsed),
  };
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  function DatePicker(props, ref) {
    const {
      id: idProp,
      name,
      value: valueProp,
      defaultValue,
      onChange,
      onValueChange,
      valueFormat = 'iso',
      displayFormat = 'iso',
      formatOutput,
      locale = 'en-US',
      weekStartsOn = 0,
      minDate,
      maxDate,
      isDateDisabled,
      minYear = 1900,
      maxYear = 2100,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      closeOnSelect = true,
      allowInput = true,
      showTodayButton = true,
      showClearButton = true,
      clearable = false,
      todayLabel = 'Today',
      clearLabel = 'Clear',
      clearInputLabel = 'Clear date',
      calendarButtonLabel = 'Choose date',
      calendarLabel = 'Calendar',
      previousMonthLabel = 'Previous month',
      nextMonthLabel = 'Next month',
      monthSelectLabel = 'Month',
      yearSelectLabel = 'Year',
      size: sizeProp,
      variant = 'outline',
      invalid: invalidProp,
      fullWidth = true,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      required: requiredProp,
      placeholder = 'YYYY-MM-DD',
      placement = 'bottom-start',
      offset = 6,
      portalContainer,
      disablePortal = false,
      className,
      popoverClassName,
      inputClassName,
      style,
      onFocus,
      onBlur,
      onClick,
      onKeyDown,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      ...restInputProps
    } = props;

    const field = useFormField();
    const generatedId = useId();
    const dialogId = `insrcl-date-picker-dialog-${generatedId}`;
    const headingId = `insrcl-date-picker-heading-${generatedId}`;

    const resolvedId = idProp ?? field?.id;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);
    const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);
    const resolvedAriaRequired = ariaRequired ?? (resolvedRequired ? true : undefined);

    const anchorRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const triggerButtonRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);
    const pendingGridFocusRef = useRef(false);

    const isControlledValue = valueProp !== undefined;
    const normalizedControlledIso = useMemo(
      () => (isControlledValue ? normalizeDateValue(valueProp) : undefined),
      [isControlledValue, valueProp]
    );
    const normalizedDefaultIso = useMemo(() => normalizeDateValue(defaultValue), [defaultValue]);

    const [selectedIso, setSelectedIso] = useControllableState<string | null>({
      value: normalizedControlledIso,
      defaultValue: normalizedDefaultIso,
    });

    const [isOpen, setIsOpen] = useControllableState<boolean>({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });

    const formattedSelectedText = useMemo(
      () => formatDisplayDate(selectedIso, { format: displayFormat, locale }),
      [selectedIso, displayFormat, locale]
    );

    const [draftText, setDraftText] = useState<string | null>(null);

    const initialView = useMemo(
      () => resolveInitialViewTarget(selectedIso, minDate, maxDate),
      // Only compute initial view coordinates on mount
      // eslint-disable-next-line react-hooks/exhaustive-deps
      []
    );

    const [viewYear, setViewYear] = useState(initialView.year);
    const [viewMonth, setViewMonth] = useState(initialView.month);
    const [focusedIso, setFocusedIso] = useState(initialView.focusIso);

    const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number }>({
      top: 0,
      left: 0,
    });

    const resolvedYearRange = useMemo(() => {
      const low = Math.min(minYear, maxYear, viewYear);
      const high = Math.max(minYear, maxYear, viewYear);
      const years: number[] = [];
      for (let yr = low; yr <= high; yr += 1) {
        years.push(yr);
      }
      return years;
    }, [minYear, maxYear, viewYear]);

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

    const formatEmittedOutput = useCallback(
      (iso: string | null): { output: string | null; date: Date | null } => {
        if (!iso) {
          return { output: null, date: null };
        }
        const parsed = parseISODate(iso);
        if (!parsed) {
          return { output: null, date: null };
        }

        if (valueFormat === 'formatted') {
          const formatted = formatOutput
            ? formatOutput(parsed, iso)
            : formatDisplayDate(iso, { format: displayFormat, locale });
          return { output: formatted, date: parsed };
        }

        return { output: iso, date: parsed };
      },
      [valueFormat, formatOutput, displayFormat, locale]
    );

    const commitSelection = useCallback(
      (nextIso: string | null) => {
        if (nextIso && isDateDisabledInBounds(nextIso, { minDate, maxDate, isDateDisabled })) {
          return false;
        }

        setSelectedIso(nextIso);
        setDraftText(null);

        const { output, date } = formatEmittedOutput(nextIso);
        onChange?.(output, date, nextIso);
        onValueChange?.(output);

        if (nextIso) {
          const parsed = parseISODate(nextIso);
          if (parsed) {
            setViewYear(parsed.getFullYear());
            setViewMonth(parsed.getMonth());
            setFocusedIso(nextIso);
          }
        }
        return true;
      },
      [
        minDate,
        maxDate,
        isDateDisabled,
        setSelectedIso,
        formatEmittedOutput,
        onChange,
        onValueChange,
      ]
    );

    const returnFocusToControl = useCallback(() => {
      if (allowInput && !resolvedReadOnly) {
        inputRef.current?.focus();
      } else {
        triggerButtonRef.current?.focus();
      }
    }, [allowInput, resolvedReadOnly]);

    const openCalendar = useCallback(
      (focusGrid = false) => {
        if (resolvedDisabled || resolvedReadOnly) {
          return;
        }
        const target = resolveInitialViewTarget(selectedIso, minDate, maxDate);
        setViewYear(target.year);
        setViewMonth(target.month);
        setFocusedIso(target.focusIso);
        pendingGridFocusRef.current = focusGrid;
        setIsOpen(true);
      },
      [resolvedDisabled, resolvedReadOnly, selectedIso, minDate, maxDate, setIsOpen]
    );

    const closeCalendar = useCallback(
      (restoreFocus = false) => {
        pendingGridFocusRef.current = false;
        setIsOpen(false);
        if (restoreFocus) {
          returnFocusToControl();
        }
      },
      [setIsOpen, returnFocusToControl]
    );

    const updateFocusedDate = useCallback(
      (targetDate: Date, shouldFocusButton = true) => {
        const clampedYear = Math.min(Math.max(targetDate.getFullYear(), minYear), maxYear);
        const maxDay = getDaysInMonth(clampedYear, targetDate.getMonth());
        const normalizedDate = createLocalDate(
          clampedYear,
          targetDate.getMonth(),
          Math.min(targetDate.getDate(), maxDay)
        );
        const nextIso = formatISODate(normalizedDate);
        setViewYear(normalizedDate.getFullYear());
        setViewMonth(normalizedDate.getMonth());
        setFocusedIso(nextIso);
        if (shouldFocusButton) {
          pendingGridFocusRef.current = true;
        }
      },
      [minYear, maxYear]
    );

    const focusedIsoRef = useRef(focusedIso);
    useIsomorphicLayoutEffect(() => {
      focusedIsoRef.current = focusedIso;
    }, [focusedIso]);

    const focusDayButton = useCallback((gridEl: HTMLDivElement | null, targetIso: string) => {
      if (!gridEl) {
        return;
      }
      const dayButton = gridEl.querySelector<HTMLButtonElement>(`button[data-date="${targetIso}"]`);
      if (dayButton) {
        pendingGridFocusRef.current = false;
        dayButton.focus();
      }
    }, []);

    const handleGridRef = useCallback(
      (node: HTMLDivElement | null) => {
        gridRef.current = node;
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
      focusDayButton(gridRef.current, focusedIso);
    }, [isOpen, focusedIso, viewYear, viewMonth, focusDayButton]);

    const updatePopoverPosition = useCallback(() => {
      const anchorEl = anchorRef.current;
      const popoverEl = popoverRef.current;
      if (!anchorEl || !popoverEl || typeof window === 'undefined') {
        return;
      }
      const anchorRect = anchorEl.getBoundingClientRect();
      const floatingRect = popoverEl.getBoundingClientRect();
      const computed = computePopoverPosition({
        anchorRect,
        floatingSize: {
          width: floatingRect.width || 296,
          height: floatingRect.height || 320,
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        placement,
        offset,
      });
      setPopoverCoords({ top: computed.top, left: computed.left });
    }, [placement, offset]);

    const handlePopoverRef = useCallback(
      (node: HTMLDivElement | null) => {
        popoverRef.current = node;
        if (node) {
          updatePopoverPosition();
        }
      },
      [updatePopoverPosition]
    );

    useIsomorphicLayoutEffect(() => {
      if (!isOpen) {
        return;
      }
      updatePopoverPosition();
      if (typeof window === 'undefined') {
        return;
      }
      window.addEventListener('resize', updatePopoverPosition);
      window.addEventListener('scroll', updatePopoverPosition, true);
      return () => {
        window.removeEventListener('resize', updatePopoverPosition);
        window.removeEventListener('scroll', updatePopoverPosition, true);
      };
    }, [isOpen, updatePopoverPosition, viewYear, viewMonth]);

    useClickOutside([anchorRef, popoverRef], () => closeCalendar(false), {
      enabled: isOpen,
    });

    useEscapeKey(
      (event) => {
        event.stopPropagation();
        closeCalendar(true);
      },
      { enabled: isOpen, preventDefault: true }
    );

    const commitTypedInput = useCallback(
      (rawValue: string) => {
        const trimmed = rawValue.trim();
        if (!trimmed) {
          commitSelection(null);
          return;
        }

        const parsed = parseFlexibleDateInput(trimmed);
        if (!parsed) {
          setDraftText(null);
          return;
        }

        const iso = formatISODate(parsed);
        const committed = commitSelection(iso);
        if (!committed) {
          setDraftText(null);
        }
      },
      [commitSelection]
    );

    const handleInputFocus = (event: FocusEvent<HTMLInputElement>) => {
      onFocus?.(event);
    };

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
      if (!allowInput || resolvedReadOnly || resolvedDisabled) {
        return;
      }
      setDraftText(event.target.value);
    };

    const handleInputBlur = (event: FocusEvent<HTMLInputElement>) => {
      if (allowInput && !resolvedReadOnly && !resolvedDisabled && draftText !== null) {
        commitTypedInput(event.target.value);
      } else {
        setDraftText(null);
      }
      onBlur?.(event);
    };

    const handleInputClick = (event: React.MouseEvent<HTMLInputElement>) => {
      if (!allowInput && !resolvedDisabled && !resolvedReadOnly) {
        if (isOpen) {
          closeCalendar(false);
        } else {
          openCalendar(true);
        }
      }
      onClick?.(event);
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      if (resolvedDisabled || resolvedReadOnly) {
        onKeyDown?.(event);
        return;
      }

      if (event.key === 'Enter' && allowInput) {
        event.preventDefault();
        if (draftText !== null) {
          commitTypedInput(draftText);
        }
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        openCalendar(true);
      }

      onKeyDown?.(event);
    };

    const handlePrevMonth = () => {
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const nextDate = addMonths(currentFocus, -1);
      if (nextDate.getFullYear() < minYear) {
        return;
      }
      updateFocusedDate(nextDate, false);
    };

    const handleNextMonth = () => {
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const nextDate = addMonths(currentFocus, 1);
      if (nextDate.getFullYear() > maxYear) {
        return;
      }
      updateFocusedDate(nextDate, false);
    };

    const handleMonthSelectChange = (event: ChangeEvent<HTMLSelectElement>) => {
      const nextMonth = Number(event.target.value);
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const maxDay = getDaysInMonth(viewYear, nextMonth);
      updateFocusedDate(
        createLocalDate(viewYear, nextMonth, Math.min(currentFocus.getDate(), maxDay)),
        false
      );
    };

    const handleYearSelectChange = (event: ChangeEvent<HTMLSelectElement>) => {
      const nextYear = Number(event.target.value);
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const maxDay = getDaysInMonth(nextYear, viewMonth);
      updateFocusedDate(
        createLocalDate(nextYear, viewMonth, Math.min(currentFocus.getDate(), maxDay)),
        false
      );
    };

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
      const currentDate = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      let nextDate: Date;

      switch (event.key) {
        case 'ArrowLeft':
          nextDate = addDays(currentDate, -1);
          break;
        case 'ArrowRight':
          nextDate = addDays(currentDate, 1);
          break;
        case 'ArrowUp':
          nextDate = addDays(currentDate, -7);
          break;
        case 'ArrowDown':
          nextDate = addDays(currentDate, 7);
          break;
        case 'Home':
          nextDate = startOfWeek(currentDate, weekStartsOn);
          break;
        case 'End':
          nextDate = endOfWeek(currentDate, weekStartsOn);
          break;
        case 'PageUp':
          nextDate = event.shiftKey ? addYears(currentDate, -1) : addMonths(currentDate, -1);
          break;
        case 'PageDown':
          nextDate = event.shiftKey ? addYears(currentDate, 1) : addMonths(currentDate, 1);
          break;
        case 'Enter':
        case ' ': {
          event.preventDefault();
          const isDayDisabled = isDateDisabledInBounds(focusedIso, {
            minDate,
            maxDate,
            isDateDisabled,
          });
          handleDaySelect(focusedIso, isDayDisabled);
          return;
        }
        default:
          return;
      }

      event.preventDefault();
      updateFocusedDate(nextDate, true);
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

    const handleClearClick = () => {
      if (resolvedDisabled || resolvedReadOnly) {
        return;
      }
      commitSelection(null);
      if (isOpen && closeOnSelect) {
        closeCalendar(true);
      } else {
        returnFocusToControl();
      }
    };

    const hiddenOutputValue = useMemo(
      () => formatEmittedOutput(selectedIso).output ?? '',
      [formatEmittedOutput, selectedIso]
    );

    const displayedInputValue = draftText !== null ? draftText : formattedSelectedText;
    const showInlineClear =
      clearable && Boolean(selectedIso) && !resolvedDisabled && !resolvedReadOnly;
    const canGoPrevMonth = !(viewYear <= minYear && viewMonth <= 0);
    const canGoNextMonth = !(viewYear >= maxYear && viewMonth >= 11);

    const calendarDialog = isOpen ? (
      <Portal container={portalContainer} disabled={disablePortal}>
        <div
          ref={handlePopoverRef}
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-label={calendarLabel}
          style={{
            top: `${popoverCoords.top}px`,
            left: `${popoverCoords.left}px`,
          }}
          className={cn(
            'insrcl-date-picker__popover',
            `insrcl-date-picker__popover--${resolvedSize}`,
            popoverClassName
          )}
        >
          <div className="insrcl-date-picker__header">
            <button
              type="button"
              className="insrcl-date-picker__nav-button"
              aria-label={previousMonthLabel}
              disabled={!canGoPrevMonth}
              onClick={handlePrevMonth}
            >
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
            </button>

            <div className="insrcl-date-picker__switchers">
              <span id={headingId} className="insrcl-date-picker__sr-only" aria-live="polite">
                {headingLabel}
              </span>
              <select
                className="insrcl-date-picker__select insrcl-date-picker__select--month"
                aria-label={monthSelectLabel}
                value={viewMonth}
                onChange={handleMonthSelectChange}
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
                onChange={handleYearSelectChange}
              >
                {resolvedYearRange.map((yearOption) => (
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
              onClick={handleNextMonth}
            >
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
            </button>
          </div>

          <div
            ref={handleGridRef}
            role="grid"
            aria-labelledby={headingId}
            className="insrcl-date-picker__grid"
            onKeyDown={handleGridKeyDown}
          >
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

            {calendarWeeks.map((week) => (
              <div key={week[0].iso} role="row" className="insrcl-date-picker__week">
                {week.map((day) => {
                  const isFocused = day.iso === focusedIso;
                  return (
                    <div
                      key={day.iso}
                      role="gridcell"
                      aria-selected={day.isSelected ? true : undefined}
                      aria-disabled={day.isDisabled ? true : undefined}
                      className="insrcl-date-picker__cell"
                    >
                      <button
                        type="button"
                        data-date={day.iso}
                        tabIndex={isFocused ? 0 : -1}
                        aria-label={day.label}
                        aria-current={day.isToday ? 'date' : undefined}
                        aria-pressed={day.isSelected}
                        aria-disabled={day.isDisabled ? true : undefined}
                        className={cn(
                          'insrcl-date-picker__day',
                          !day.isCurrentMonth && 'insrcl-date-picker__day--outside',
                          day.isToday && 'insrcl-date-picker__day--today',
                          day.isSelected && 'insrcl-date-picker__day--selected',
                          day.isDisabled && 'insrcl-date-picker__day--disabled'
                        )}
                        onClick={() => handleDaySelect(day.iso, day.isDisabled)}
                      >
                        {day.day}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {showTodayButton || showClearButton ? (
            <div className="insrcl-date-picker__footer">
              {showTodayButton ? (
                <button
                  type="button"
                  className="insrcl-date-picker__footer-button"
                  onClick={handleSelectToday}
                >
                  {todayLabel}
                </button>
              ) : (
                <span />
              )}

              {showClearButton ? (
                <button
                  type="button"
                  className="insrcl-date-picker__footer-button insrcl-date-picker__footer-button--muted"
                  disabled={!selectedIso}
                  onClick={handleClearClick}
                >
                  {clearLabel}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </Portal>
    ) : null;

    return (
      <div
        ref={anchorRef}
        style={style}
        className={cn(
          'insrcl-date-picker',
          `insrcl-date-picker--${resolvedSize}`,
          `insrcl-date-picker--${variant}`,
          fullWidth && 'insrcl-date-picker--full-width',
          resolvedInvalid && 'insrcl-date-picker--invalid',
          resolvedDisabled && 'insrcl-date-picker--disabled',
          !allowInput && 'insrcl-date-picker--readonly-trigger',
          className
        )}
      >
        {name ? <input type="hidden" name={name} value={hiddenOutputValue} /> : null}

        <div
          className={cn(
            'insrcl-date-picker__field',
            resolvedDisabled && 'insrcl-date-picker__field--disabled',
            isOpen && 'insrcl-date-picker__field--open'
          )}
        >
          <input
            ref={mergeRefs(inputRef, ref)}
            id={resolvedId}
            type="text"
            value={displayedInputValue}
            placeholder={placeholder}
            disabled={resolvedDisabled}
            readOnly={!allowInput || resolvedReadOnly}
            required={resolvedRequired}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={resolvedAriaInvalid}
            aria-required={resolvedAriaRequired}
            autoComplete="off"
            onFocus={handleInputFocus}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            onClick={handleInputClick}
            onKeyDown={handleInputKeyDown}
            className={cn('insrcl-date-picker__input', inputClassName)}
            {...restInputProps}
          />

          {showInlineClear ? (
            <button
              type="button"
              className="insrcl-date-picker__clear"
              aria-label={clearInputLabel}
              onClick={handleClearClick}
            >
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
            </button>
          ) : null}

          <button
            ref={triggerButtonRef}
            type="button"
            className="insrcl-date-picker__trigger"
            disabled={resolvedDisabled || resolvedReadOnly}
            aria-label={calendarButtonLabel}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            aria-controls={isOpen ? dialogId : undefined}
            onClick={() => (isOpen ? closeCalendar(true) : openCalendar(true))}
          >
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
          </button>
        </div>

        {calendarDialog}
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';
