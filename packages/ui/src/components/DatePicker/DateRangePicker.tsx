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
  type HTMLAttributes,
  type KeyboardEvent,
  type Ref,
} from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Portal } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import { computePopoverPosition, type PopoverPlacement } from '../Popover/popoverPosition';
import { type DatePickerSize, type DatePickerVariant } from './DatePicker';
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
  getCalendarRangeGridWeeks,
  getDaysInMonth,
  getMonthOptions,
  getTodayISODate,
  getWeekdayHeaders,
  hasDisabledDateInRange,
  isDateDisabledInBounds,
  normalizeRangeValue,
  parseFlexibleDateInput,
  parseISODate,
  startOfWeek,
  type DatePickerDisplayFormat,
  type DatePickerValueFormat,
  type DatePickerValueInput,
  type DatePickerWeekStart,
  type DateRangeDateObjects,
  type DateRangeInputValue,
  type DateRangeValue,
} from './datePickerUtils';

export interface DateRangePickerProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  /** Controlled selected date range (`start` / `end` as ISO `YYYY-MM-DD`, `Date`, or `null`). */
  value?: DateRangeInputValue | null;
  /** Initial date range in uncontrolled mode. */
  defaultValue?: DateRangeInputValue | null;
  /** Fired whenever the committed start/end date range changes. */
  onChange?: (value: DateRangeValue, dates: DateRangeDateObjects, isoValue: DateRangeValue) => void;
  /** Convenience callback emitting only `{ start, end }` output strings. */
  onValueChange?: (value: DateRangeValue) => void;
  /** Controls whether `onChange` / `onValueChange` emit `'iso'` or `'formatted'` strings. Defaults to `'iso'`. */
  valueFormat?: DatePickerValueFormat;
  /** Formatting applied to visible input texts (and output when `valueFormat="formatted"`). Defaults to `'iso'`. */
  displayFormat?: DatePickerDisplayFormat;
  /** Custom formatter used when `valueFormat="formatted"`. */
  formatOutput?: (date: Date, iso: string) => string;
  /** BCP 47 locale tag used for month/weekday names and `Intl.DateTimeFormat`. Defaults to `'en-US'`. */
  locale?: string;
  /** First day of the week (`0` = Sunday ... `6` = Saturday). Defaults to `0`. */
  weekStartsOn?: DatePickerWeekStart;
  /** Earliest selectable date (inclusive). */
  minDate?: DatePickerValueInput;
  /** Latest selectable date (inclusive). */
  maxDate?: DatePickerValueInput;
  /** Predicate to disable individual dates in the calendar grid and manual entry. */
  isDateDisabled?: (date: Date, iso: string) => boolean;
  /** Whether a range may span across disabled dates. When `false`, picking across a disabled date starts a new range. Defaults to `true`. */
  allowDisabledInRange?: boolean;
  /** Allow selecting the same date as both start and end. Defaults to `true`. */
  allowSameDayRange?: boolean;
  /** Number of calendar months shown side-by-side inside the popup (`1` or `2`). Defaults to `1`. */
  numberOfMonths?: 1 | 2;
  /** Minimum year displayed in the year switcher dropdown. Defaults to `1900`. */
  minYear?: number;
  /** Maximum year displayed in the year switcher dropdown. Defaults to `2100`. */
  maxYear?: number;
  /** Controlled open state of the calendar dialog. */
  open?: boolean;
  /** Initial open state in uncontrolled mode. */
  defaultOpen?: boolean;
  /** Called when the calendar dialog opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Automatically close the popup after selecting a complete range. Defaults to `true`. */
  closeOnSelect?: boolean;
  /** Allow typing dates directly into the start and end inputs. Defaults to `true`. */
  allowInput?: boolean;
  /** Show an inline clear button when either start or end is populated. Defaults to `false`. */
  clearable?: boolean;
  /** Show the footer Clear button inside the calendar dialog. Defaults to `true`. */
  showClearButton?: boolean;
  /** Show a footer Today jump button inside the calendar dialog. Defaults to `true`. */
  showTodayButton?: boolean;
  /** Base form field name; renders hidden inputs `${name}.start` and `${name}.end` unless `startName`/`endName` are set. */
  name?: string;
  /** Explicit hidden input name for start date. */
  startName?: string;
  /** Explicit hidden input name for end date. */
  endName?: string;
  /** Accessible `aria-label` for the start date input. Defaults to `'Start date'`. */
  startInputLabel?: string;
  /** Accessible `aria-label` for the end date input. Defaults to `'End date'`. */
  endInputLabel?: string;
  /** Placeholder for the start input. Defaults to `'Start date'`. */
  startPlaceholder?: string;
  /** Placeholder for the end input. Defaults to `'End date'`. */
  endPlaceholder?: string;
  /** Text for the footer Today button. Defaults to `'Today'`. */
  todayLabel?: string;
  /** Text for the footer Clear button. Defaults to `'Clear'`. */
  clearLabel?: string;
  /** Accessible `aria-label` for the inline clear button. Defaults to `'Clear date range'`. */
  clearInputLabel?: string;
  /** Accessible `aria-label` for the calendar toggle button. Defaults to `'Choose date range'`. */
  calendarButtonLabel?: string;
  /** Accessible `aria-label` for the calendar dialog. Defaults to `'Calendar range'`. */
  calendarLabel?: string;
  /** Accessible `aria-label` for the previous month button. Defaults to `'Previous month'`. */
  previousMonthLabel?: string;
  /** Accessible `aria-label` for the next month button. Defaults to `'Next month'`. */
  nextMonthLabel?: string;
  /** Accessible `aria-label` for the month selector. Defaults to `'Month'`. */
  monthSelectLabel?: string;
  /** Accessible `aria-label` for the year selector. Defaults to `'Year'`. */
  yearSelectLabel?: string;
  /** Optional ref forwarded to the end `<input>` element (`ref` forwards to the start `<input>`). */
  endInputRef?: Ref<HTMLInputElement>;
  /** Control height and spacing scale. Inherits from `FormField` when omitted. */
  size?: DatePickerSize;
  /** Visual input surface variant. Defaults to `'outline'`. */
  variant?: DatePickerVariant;
  /** Mark the field invalid. Inherits from `FormField` when omitted. */
  invalid?: boolean;
  /** Disable interactions. Inherits from `FormField` when omitted. */
  disabled?: boolean;
  /** Prevent editing. Inherits from `FormField` when omitted. */
  readOnly?: boolean;
  /** Mark inputs required. Inherits from `FormField` when omitted. */
  required?: boolean;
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
  /** Additional class name for the start and end `<input>` elements. */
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

function resolveInitialRangeView(
  range: DateRangeValue,
  minDate: DatePickerValueInput,
  maxDate: DatePickerValueInput
): { year: number; month: number; focusIso: string } {
  const baseIso = range.start ?? range.end ?? clampISODate(getTodayISODate(), minDate, maxDate);
  const parsed = parseISODate(baseIso) ?? new Date();
  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth(),
    focusIso: formatISODate(parsed),
  };
}

export const DateRangePicker = forwardRef<HTMLInputElement, DateRangePickerProps>(
  function DateRangePicker(props, ref) {
    const {
      id: idProp,
      name,
      startName,
      endName,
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
      allowDisabledInRange = true,
      allowSameDayRange = true,
      numberOfMonths = 1,
      minYear = 1900,
      maxYear = 2100,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      closeOnSelect = true,
      allowInput = true,
      clearable = false,
      showClearButton = true,
      showTodayButton = true,
      startInputLabel = 'Start date',
      endInputLabel = 'End date',
      startPlaceholder = 'Start date',
      endPlaceholder = 'End date',
      todayLabel = 'Today',
      clearLabel = 'Clear',
      clearInputLabel = 'Clear date range',
      calendarButtonLabel = 'Choose date range',
      calendarLabel = 'Calendar range',
      previousMonthLabel = 'Previous month',
      nextMonthLabel = 'Next month',
      monthSelectLabel = 'Month',
      yearSelectLabel = 'Year',
      endInputRef: endInputRefProp,
      size: sizeProp,
      variant = 'outline',
      invalid: invalidProp,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      required: requiredProp,
      fullWidth = true,
      placement = 'bottom-start',
      offset = 6,
      portalContainer,
      disablePortal = false,
      className,
      popoverClassName,
      inputClassName,
      style,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...restRootProps
    } = props;

    const field = useFormField();
    const generatedId = useId();
    const dialogId = `insrcl-date-range-dialog-${generatedId}`;
    const primaryHeadingId = `insrcl-date-range-heading-${generatedId}`;

    const resolvedStartId = idProp ?? field?.id;
    const resolvedEndId = resolvedStartId ? `${resolvedStartId}-end` : undefined;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);
    const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);

    const anchorRef = useRef<HTMLDivElement>(null);
    const startInputRef = useRef<HTMLInputElement>(null);
    const endInputRef = useRef<HTMLInputElement>(null);
    const triggerButtonRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);
    const gridsContainerRef = useRef<HTMLDivElement>(null);
    const pendingGridFocusRef = useRef(false);

    const isControlledValue = valueProp !== undefined;
    const normalizedControlledRange = useMemo(
      () => (isControlledValue ? normalizeRangeValue(valueProp) : undefined),
      [isControlledValue, valueProp]
    );
    const normalizedDefaultRange = useMemo(() => normalizeRangeValue(defaultValue), [defaultValue]);

    const [selectedRange, setSelectedRange] = useControllableState<DateRangeValue>({
      value: normalizedControlledRange,
      defaultValue: normalizedDefaultRange,
    });

    const [isOpen, setIsOpen] = useControllableState<boolean>({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });

    const [pendingStartIso, setPendingStartIso] = useState<string | null>(null);
    const [hoveredIso, setHoveredIso] = useState<string | null>(null);

    const [startDraftText, setStartDraftText] = useState<string | null>(null);
    const [endDraftText, setEndDraftText] = useState<string | null>(null);

    const initialView = useMemo(
      () => resolveInitialRangeView(selectedRange, minDate, maxDate),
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

    const formatSingleOutput = useCallback(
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

    const commitRange = useCallback(
      (nextRange: DateRangeValue) => {
        const normalized = normalizeRangeValue(nextRange);
        if (
          normalized.start &&
          isDateDisabledInBounds(normalized.start, { minDate, maxDate, isDateDisabled })
        ) {
          return false;
        }
        if (
          normalized.end &&
          isDateDisabledInBounds(normalized.end, { minDate, maxDate, isDateDisabled })
        ) {
          return false;
        }
        if (
          !allowDisabledInRange &&
          normalized.start &&
          normalized.end &&
          hasDisabledDateInRange(normalized.start, normalized.end, {
            minDate,
            maxDate,
            isDateDisabled,
          })
        ) {
          return false;
        }

        setSelectedRange(normalized);
        setStartDraftText(null);
        setEndDraftText(null);

        const startOut = formatSingleOutput(normalized.start);
        const endOut = formatSingleOutput(normalized.end);
        const outputRange: DateRangeValue = { start: startOut.output, end: endOut.output };
        const dateObjects: DateRangeDateObjects = { start: startOut.date, end: endOut.date };

        onChange?.(outputRange, dateObjects, normalized);
        onValueChange?.(outputRange);
        return true;
      },
      [
        minDate,
        maxDate,
        isDateDisabled,
        allowDisabledInRange,
        setSelectedRange,
        formatSingleOutput,
        onChange,
        onValueChange,
      ]
    );

    const returnFocusToControl = useCallback(() => {
      if (allowInput && !resolvedReadOnly) {
        startInputRef.current?.focus();
      } else {
        triggerButtonRef.current?.focus();
      }
    }, [allowInput, resolvedReadOnly]);

    const openCalendar = useCallback(
      (focusGrid = false) => {
        if (resolvedDisabled || resolvedReadOnly) {
          return;
        }
        const target = resolveInitialRangeView(selectedRange, minDate, maxDate);
        setViewYear(target.year);
        setViewMonth(target.month);
        setFocusedIso(target.focusIso);
        setPendingStartIso(null);
        setHoveredIso(null);
        pendingGridFocusRef.current = focusGrid;
        setIsOpen(true);
      },
      [resolvedDisabled, resolvedReadOnly, selectedRange, minDate, maxDate, setIsOpen]
    );

    const closeCalendar = useCallback(
      (restoreFocus = false) => {
        pendingGridFocusRef.current = false;
        setPendingStartIso(null);
        setHoveredIso(null);
        setIsOpen(false);
        if (restoreFocus) {
          returnFocusToControl();
        }
      },
      [setIsOpen, returnFocusToControl]
    );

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

    const handleGridsContainerRef = useCallback(
      (node: HTMLDivElement | null) => {
        gridsContainerRef.current = node;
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
      focusDayButton(gridsContainerRef.current, focusedIso);
    }, [isOpen, focusedIso, viewYear, viewMonth, focusDayButton]);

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
        if (pendingStartIso) {
          setHoveredIso(nextIso);
        }
        if (shouldFocusButton) {
          pendingGridFocusRef.current = true;
        }
      },
      [minYear, maxYear, numberOfMonths, viewYear, viewMonth, pendingStartIso]
    );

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
          width: floatingRect.width || (numberOfMonths === 2 ? 592 : 304),
          height: floatingRect.height || 328,
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        placement,
        offset,
      });
      setPopoverCoords({ top: computed.top, left: computed.left });
    }, [numberOfMonths, placement, offset]);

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
        // Restart range from the newly selected date instead of spanning a disabled day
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

    const handlePrevMonth = () => {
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
    };

    const handleNextMonth = () => {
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
    };

    const handleMonthSelectChange = (event: ChangeEvent<HTMLSelectElement>) => {
      const nextMonth = Number(event.target.value);
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const maxDay = getDaysInMonth(viewYear, nextMonth);
      setViewMonth(nextMonth);
      setFocusedIso(
        formatISODate(
          createLocalDate(viewYear, nextMonth, Math.min(currentFocus.getDate(), maxDay))
        )
      );
    };

    const handleYearSelectChange = (event: ChangeEvent<HTMLSelectElement>) => {
      const nextYear = Number(event.target.value);
      const currentFocus = parseISODate(focusedIso) ?? createLocalDate(viewYear, viewMonth, 1);
      const maxDay = getDaysInMonth(nextYear, viewMonth);
      setViewYear(nextYear);
      setFocusedIso(
        formatISODate(
          createLocalDate(nextYear, viewMonth, Math.min(currentFocus.getDate(), maxDay))
        )
      );
    };

    const handleTodayClick = () => {
      const todayDate = parseISODate(todayIso) ?? new Date();
      setViewYear(todayDate.getFullYear());
      setViewMonth(todayDate.getMonth());
      setFocusedIso(todayIso);
      pendingGridFocusRef.current = true;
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
          if (side === 'start') {
            setStartDraftText(null);
          } else {
            setEndDraftText(null);
          }
          return;
        }

        const iso = formatISODate(parsed);
        const committed = commitRange({
          start: side === 'start' ? iso : selectedRange.start,
          end: side === 'end' ? iso : selectedRange.end,
        });
        if (!committed) {
          if (side === 'start') {
            setStartDraftText(null);
          } else {
            setEndDraftText(null);
          }
        }
      },
      [commitRange, selectedRange.start, selectedRange.end]
    );

    const displayedStartText = useMemo(() => {
      const activeIso = pendingStartIso ?? selectedRange.start;
      return formatDisplayDate(activeIso, { format: displayFormat, locale });
    }, [pendingStartIso, selectedRange.start, displayFormat, locale]);

    const displayedEndText = useMemo(() => {
      const activeIso = pendingStartIso ? null : selectedRange.end;
      return formatDisplayDate(activeIso, { format: displayFormat, locale });
    }, [pendingStartIso, selectedRange.end, displayFormat, locale]);

    const startInputValue = startDraftText !== null ? startDraftText : displayedStartText;
    const endInputValue = endDraftText !== null ? endDraftText : displayedEndText;

    const resolvedStartName = startName ?? (name ? `${name}.start` : undefined);
    const resolvedEndName = endName ?? (name ? `${name}.end` : undefined);
    const hiddenStartValue = formatSingleOutput(selectedRange.start).output ?? '';
    const hiddenEndValue = formatSingleOutput(selectedRange.end).output ?? '';

    const hasAnyValue = Boolean(selectedRange.start || selectedRange.end || pendingStartIso);
    const showInlineClear = clearable && hasAnyValue && !resolvedDisabled && !resolvedReadOnly;
    const canGoPrevMonth = !(viewYear <= minYear && viewMonth <= 0);
    const canGoNextMonth = !(viewYear >= maxYear && viewMonth >= 11);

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
            numberOfMonths === 2 && 'insrcl-date-picker__popover--range-two',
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
              <span
                id={primaryHeadingId}
                className="insrcl-date-picker__sr-only"
                aria-live="polite"
              >
                {visibleMonths.map((item) => item.heading).join(' – ')}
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
            ref={handleGridsContainerRef}
            className={cn(
              'insrcl-date-picker__range-grids',
              numberOfMonths === 2 && 'insrcl-date-picker__range-grids--two'
            )}
            onKeyDown={handleGridKeyDown}
            onMouseLeave={() => setHoveredIso(null)}
          >
            {monthGrids.map((monthGrid, monthIdx) => {
              const gridHeadingId = `${primaryHeadingId}-month-${monthIdx}`;
              return (
                <div
                  key={`${monthGrid.year}-${monthGrid.month}`}
                  className="insrcl-date-picker__month-panel"
                >
                  {numberOfMonths === 2 ? (
                    <div id={gridHeadingId} className="insrcl-date-picker__month-title">
                      {monthGrid.heading}
                    </div>
                  ) : null}

                  <div
                    role="grid"
                    aria-labelledby={numberOfMonths === 2 ? gridHeadingId : primaryHeadingId}
                    className="insrcl-date-picker__grid"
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

                    {monthGrid.weeks.map((week) => (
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
                                data-in-range={day.isInRange ? 'true' : undefined}
                                data-range-start={day.isRangeStart ? 'true' : undefined}
                                data-range-end={day.isRangeEnd ? 'true' : undefined}
                                data-in-preview={day.isInPreview ? 'true' : undefined}
                                data-preview-start={day.isPreviewStart ? 'true' : undefined}
                                data-preview-end={day.isPreviewEnd ? 'true' : undefined}
                                tabIndex={isFocused ? 0 : -1}
                                aria-label={day.label}
                                aria-current={day.isToday ? 'date' : undefined}
                                aria-pressed={day.isSelected}
                                aria-disabled={day.isDisabled ? true : undefined}
                                className={cn(
                                  'insrcl-date-picker__day',
                                  !day.isCurrentMonth && 'insrcl-date-picker__day--outside',
                                  day.isToday && 'insrcl-date-picker__day--today',
                                  day.isInRange && 'insrcl-date-picker__day--in-range',
                                  day.isRangeStart && 'insrcl-date-picker__day--range-start',
                                  day.isRangeEnd && 'insrcl-date-picker__day--range-end',
                                  day.isInPreview && 'insrcl-date-picker__day--in-preview',
                                  day.isPreviewStart && 'insrcl-date-picker__day--preview-start',
                                  day.isPreviewEnd && 'insrcl-date-picker__day--preview-end',
                                  day.isSelected && 'insrcl-date-picker__day--selected',
                                  day.isDisabled && 'insrcl-date-picker__day--disabled'
                                )}
                                onMouseEnter={() => {
                                  if (pendingStartIso && !day.isDisabled) {
                                    setHoveredIso(day.iso);
                                  }
                                }}
                                onFocus={() => {
                                  if (pendingStartIso && !day.isDisabled) {
                                    setHoveredIso(day.iso);
                                  }
                                }}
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
                </div>
              );
            })}
          </div>

          {showTodayButton || showClearButton ? (
            <div className="insrcl-date-picker__footer">
              {showTodayButton ? (
                <button
                  type="button"
                  className="insrcl-date-picker__footer-button"
                  onClick={handleTodayClick}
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
                  disabled={!hasAnyValue}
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
          'insrcl-date-picker--range',
          `insrcl-date-picker--${resolvedSize}`,
          `insrcl-date-picker--${variant}`,
          fullWidth && 'insrcl-date-picker--full-width',
          resolvedInvalid && 'insrcl-date-picker--invalid',
          resolvedDisabled && 'insrcl-date-picker--disabled',
          !allowInput && 'insrcl-date-picker--readonly-trigger',
          className
        )}
        {...restRootProps}
      >
        {resolvedStartName ? (
          <input type="hidden" name={resolvedStartName} value={hiddenStartValue} />
        ) : null}
        {resolvedEndName ? (
          <input type="hidden" name={resolvedEndName} value={hiddenEndValue} />
        ) : null}

        <div
          className={cn(
            'insrcl-date-picker__field',
            'insrcl-date-picker__field--range',
            resolvedDisabled && 'insrcl-date-picker__field--disabled',
            isOpen && 'insrcl-date-picker__field--open'
          )}
        >
          <input
            ref={mergeRefs(startInputRef, ref)}
            id={resolvedStartId}
            type="text"
            aria-label={startInputLabel}
            value={startInputValue}
            placeholder={startPlaceholder}
            disabled={resolvedDisabled}
            readOnly={!allowInput || resolvedReadOnly}
            required={resolvedRequired}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={resolvedAriaInvalid}
            aria-required={resolvedRequired ? true : undefined}
            autoComplete="off"
            onChange={(event) => {
              if (!allowInput || resolvedReadOnly || resolvedDisabled) return;
              setStartDraftText(event.target.value);
            }}
            onBlur={(event) => handleInputBlur('start', event)}
            onClick={() => {
              if (!allowInput && !resolvedDisabled && !resolvedReadOnly) {
                if (isOpen) closeCalendar(false);
                else openCalendar(true);
              }
            }}
            onKeyDown={(event) => handleInputKeyDown('start', event)}
            className={cn(
              'insrcl-date-picker__input insrcl-date-picker__input--range',
              inputClassName
            )}
          />

          <span className="insrcl-date-picker__range-separator" aria-hidden="true">
            →
          </span>

          <input
            ref={mergeRefs(endInputRef, endInputRefProp)}
            id={resolvedEndId}
            type="text"
            aria-label={endInputLabel}
            value={endInputValue}
            placeholder={endPlaceholder}
            disabled={resolvedDisabled}
            readOnly={!allowInput || resolvedReadOnly}
            required={resolvedRequired}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={resolvedAriaInvalid}
            aria-required={resolvedRequired ? true : undefined}
            autoComplete="off"
            onChange={(event) => {
              if (!allowInput || resolvedReadOnly || resolvedDisabled) return;
              setEndDraftText(event.target.value);
            }}
            onBlur={(event) => handleInputBlur('end', event)}
            onClick={() => {
              if (!allowInput && !resolvedDisabled && !resolvedReadOnly) {
                if (isOpen) closeCalendar(false);
                else openCalendar(true);
              }
            }}
            onKeyDown={(event) => handleInputKeyDown('end', event)}
            className={cn(
              'insrcl-date-picker__input insrcl-date-picker__input--range',
              inputClassName
            )}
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

DateRangePicker.displayName = 'DateRangePicker';
