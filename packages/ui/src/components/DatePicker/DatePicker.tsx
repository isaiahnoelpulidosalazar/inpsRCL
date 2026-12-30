import {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { useFormField } from '../FormField/FormFieldContext';
import { DatePickerDialog } from './DatePickerDialog';
import { DatePickerField } from './DatePickerField';
import { formatIsoPickerOutput, mergeDatePickerDescribedBy } from './DatePickerParts';
import type { DatePickerProps } from './datePickerTypes';
import {
  formatDisplayDate,
  formatISODate,
  isDateDisabledInBounds,
  normalizeDateValue,
  parseFlexibleDateInput,
  parseISODate,
} from './datePickerUtils';
import { useCalendarNavigation } from './useCalendarNavigation';
import { useCalendarPopover } from './useCalendarPopover';
import { useDatePickerGrid } from './useDatePickerGrid';

export type { DatePickerProps, DatePickerSize, DatePickerVariant } from './datePickerTypes';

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
    const dialogId = `inpsrcl-date-picker-dialog-${generatedId}`;
    const headingId = `inpsrcl-date-picker-heading-${generatedId}`;

    const resolvedId = idProp ?? field?.id;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedDescribedBy = mergeDatePickerDescribedBy(ariaDescribedBy, field?.describedBy);
    const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);
    const resolvedAriaRequired = ariaRequired ?? (resolvedRequired ? true : undefined);

    const anchorRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const triggerButtonRef = useRef<HTMLButtonElement>(null);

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

    const nav = useCalendarNavigation({
      initialAnchorIso: selectedIso,
      minDate,
      maxDate,
      minYear,
      maxYear,
      numberOfMonths: 1,
      isOpen,
    });

    const formatEmittedOutput = useCallback(
      (iso: string | null) =>
        formatIsoPickerOutput(iso, { valueFormat, formatOutput, displayFormat, locale }),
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
            nav.setViewYear(parsed.getFullYear());
            nav.setViewMonth(parsed.getMonth());
            nav.setFocusedIso(nextIso);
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
        nav,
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
        nav.resetViewToIso(selectedIso, focusGrid);
        setIsOpen(true);
      },
      [resolvedDisabled, resolvedReadOnly, nav, selectedIso, setIsOpen]
    );

    const closeCalendar = useCallback(
      (restoreFocus = false) => {
        nav.clearPendingFocus();
        setIsOpen(false);
        if (restoreFocus) {
          returnFocusToControl();
        }
      },
      [nav, setIsOpen, returnFocusToControl]
    );

    const { popoverCoords, handlePopoverRef } = useCalendarPopover({
      anchorRef,
      isOpen,
      placement,
      offset,
      fallbackWidth: 296,
      fallbackHeight: 320,
      viewYear: nav.viewYear,
      viewMonth: nav.viewMonth,
      onClose: closeCalendar,
    });

    const grid = useDatePickerGrid({
      viewYear: nav.viewYear,
      viewMonth: nav.viewMonth,
      focusedIso: nav.focusedIso,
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
      updateFocusedDate: nav.updateFocusedDate,
    });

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
        if (!commitSelection(iso)) {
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

    const handleInputClick = (event: MouseEvent<HTMLInputElement>) => {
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

    return (
      <div
        ref={anchorRef}
        style={style}
        className={cn(
          'inpsrcl-date-picker',
          `inpsrcl-date-picker--${resolvedSize}`,
          `inpsrcl-date-picker--${variant}`,
          fullWidth && 'inpsrcl-date-picker--full-width',
          resolvedInvalid && 'inpsrcl-date-picker--invalid',
          resolvedDisabled && 'inpsrcl-date-picker--disabled',
          !allowInput && 'inpsrcl-date-picker--readonly-trigger',
          className
        )}
      >
        {name ? <input type="hidden" name={name} value={hiddenOutputValue} /> : null}

        <DatePickerField
          inputRef={inputRef}
          forwardedRef={ref}
          triggerButtonRef={triggerButtonRef}
          resolvedId={resolvedId}
          displayedInputValue={displayedInputValue}
          placeholder={placeholder}
          resolvedDisabled={resolvedDisabled}
          resolvedReadOnly={resolvedReadOnly}
          resolvedRequired={resolvedRequired}
          allowInput={allowInput}
          resolvedDescribedBy={resolvedDescribedBy}
          resolvedAriaInvalid={resolvedAriaInvalid}
          resolvedAriaRequired={resolvedAriaRequired}
          inputClassName={inputClassName}
          isOpen={isOpen}
          dialogId={dialogId}
          showInlineClear={showInlineClear}
          clearInputLabel={clearInputLabel}
          calendarButtonLabel={calendarButtonLabel}
          restInputProps={restInputProps}
          onInputFocus={handleInputFocus}
          onInputChange={handleInputChange}
          onInputBlur={handleInputBlur}
          onInputClick={handleInputClick}
          onInputKeyDown={handleInputKeyDown}
          onClearClick={handleClearClick}
          onToggleCalendar={() => (isOpen ? closeCalendar(true) : openCalendar(true))}
        />

        {isOpen ? (
          <DatePickerDialog
            dialogId={dialogId}
            headingId={headingId}
            calendarLabel={calendarLabel}
            resolvedSize={resolvedSize}
            popoverClassName={popoverClassName}
            popoverCoords={popoverCoords}
            handlePopoverRef={handlePopoverRef}
            portalContainer={portalContainer}
            disablePortal={disablePortal}
            headingLabel={grid.headingLabel}
            viewMonth={nav.viewMonth}
            viewYear={nav.viewYear}
            monthOptions={grid.monthOptions}
            resolvedYearRange={nav.resolvedYearRange}
            canGoPrevMonth={nav.canGoPrevMonth}
            canGoNextMonth={nav.canGoNextMonth}
            previousMonthLabel={previousMonthLabel}
            nextMonthLabel={nextMonthLabel}
            monthSelectLabel={monthSelectLabel}
            yearSelectLabel={yearSelectLabel}
            onPrevMonth={nav.handlePrevMonth}
            onNextMonth={nav.handleNextMonth}
            onMonthSelectChange={nav.handleMonthSelectChange}
            onYearSelectChange={nav.handleYearSelectChange}
            handleGridRef={nav.handleGridContainerRef}
            handleGridKeyDown={grid.handleGridKeyDown}
            weekdayHeaders={grid.weekdayHeaders}
            calendarWeeks={grid.calendarWeeks}
            focusedIso={nav.focusedIso}
            onDaySelect={grid.handleDaySelect}
            showTodayButton={showTodayButton}
            showClearButton={showClearButton}
            todayLabel={todayLabel}
            clearLabel={clearLabel}
            selectedIso={selectedIso}
            onTodayClick={grid.handleSelectToday}
            onClearClick={handleClearClick}
          />
        ) : null}
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';
