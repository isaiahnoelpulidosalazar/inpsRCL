import { forwardRef, useCallback, useId, useMemo, useRef, useState } from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { useFormField } from '../FormField/FormFieldContext';
import { formatIsoPickerOutput, mergeDatePickerDescribedBy } from './DatePickerParts';
import { DateRangeDialog } from './DateRangeDialog';
import { DateRangeField } from './DateRangeField';
import type { DateRangePickerProps } from './datePickerTypes';
import {
  formatDisplayDate,
  hasDisabledDateInRange,
  isDateDisabledInBounds,
  normalizeRangeValue,
  type DateRangeDateObjects,
  type DateRangeValue,
} from './datePickerUtils';
import { useCalendarNavigation } from './useCalendarNavigation';
import { useCalendarPopover } from './useCalendarPopover';
import { useDateRangeInteractions } from './useDateRangeInteractions';

export type { DateRangePickerProps } from './datePickerTypes';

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
    const dialogId = `inpsrcl-date-range-dialog-${generatedId}`;
    const primaryHeadingId = `inpsrcl-date-range-heading-${generatedId}`;

    const resolvedStartId = idProp ?? field?.id;
    const resolvedEndId = resolvedStartId ? `${resolvedStartId}-end` : undefined;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedDescribedBy = mergeDatePickerDescribedBy(ariaDescribedBy, field?.describedBy);
    const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);

    const anchorRef = useRef<HTMLDivElement>(null);
    const startInputRef = useRef<HTMLInputElement>(null);
    const endInputRef = useRef<HTMLInputElement>(null);
    const triggerButtonRef = useRef<HTMLButtonElement>(null);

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

    const nav = useCalendarNavigation({
      initialAnchorIso: selectedRange.start ?? selectedRange.end,
      minDate,
      maxDate,
      minYear,
      maxYear,
      numberOfMonths,
      isOpen,
    });

    const formatSingleOutput = useCallback(
      (iso: string | null) =>
        formatIsoPickerOutput(iso, { valueFormat, formatOutput, displayFormat, locale }),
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
        nav.resetViewToIso(selectedRange.start ?? selectedRange.end, focusGrid);
        setPendingStartIso(null);
        setHoveredIso(null);
        setIsOpen(true);
      },
      [resolvedDisabled, resolvedReadOnly, nav, selectedRange.start, selectedRange.end, setIsOpen]
    );

    const closeCalendar = useCallback(
      (restoreFocus = false) => {
        nav.clearPendingFocus();
        setPendingStartIso(null);
        setHoveredIso(null);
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
      fallbackWidth: numberOfMonths === 2 ? 592 : 304,
      fallbackHeight: 328,
      viewYear: nav.viewYear,
      viewMonth: nav.viewMonth,
      onClose: closeCalendar,
    });

    const interactions = useDateRangeInteractions({
      viewYear: nav.viewYear,
      viewMonth: nav.viewMonth,
      focusedIso: nav.focusedIso,
      setViewYear: nav.setViewYear,
      setViewMonth: nav.setViewMonth,
      setFocusedIso: nav.setFocusedIso,
      requestPendingFocus: nav.requestPendingFocus,
      updateFocusedDate: nav.updateFocusedDate,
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
    });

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

    return (
      <div
        ref={anchorRef}
        style={style}
        className={cn(
          'inpsrcl-date-picker',
          'inpsrcl-date-picker--range',
          `inpsrcl-date-picker--${resolvedSize}`,
          `inpsrcl-date-picker--${variant}`,
          fullWidth && 'inpsrcl-date-picker--full-width',
          resolvedInvalid && 'inpsrcl-date-picker--invalid',
          resolvedDisabled && 'inpsrcl-date-picker--disabled',
          !allowInput && 'inpsrcl-date-picker--readonly-trigger',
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

        <DateRangeField
          startInputRef={startInputRef}
          endInputRef={endInputRef}
          forwardedStartRef={ref}
          forwardedEndRef={endInputRefProp}
          triggerButtonRef={triggerButtonRef}
          resolvedStartId={resolvedStartId}
          resolvedEndId={resolvedEndId}
          startInputLabel={startInputLabel}
          endInputLabel={endInputLabel}
          startInputValue={startInputValue}
          endInputValue={endInputValue}
          startPlaceholder={startPlaceholder}
          endPlaceholder={endPlaceholder}
          resolvedDisabled={resolvedDisabled}
          resolvedReadOnly={resolvedReadOnly}
          resolvedRequired={resolvedRequired}
          allowInput={allowInput}
          resolvedDescribedBy={resolvedDescribedBy}
          resolvedAriaInvalid={resolvedAriaInvalid}
          inputClassName={inputClassName}
          isOpen={isOpen}
          dialogId={dialogId}
          showInlineClear={showInlineClear}
          clearInputLabel={clearInputLabel}
          calendarButtonLabel={calendarButtonLabel}
          onStartDraftChange={setStartDraftText}
          onEndDraftChange={setEndDraftText}
          onInputBlur={interactions.handleInputBlur}
          onInputClick={interactions.handleReadonlyFieldClick}
          onInputKeyDown={interactions.handleInputKeyDown}
          onClearClick={interactions.handleClearClick}
          onToggleCalendar={() => (isOpen ? closeCalendar(true) : openCalendar(true))}
        />

        {isOpen ? (
          <DateRangeDialog
            dialogId={dialogId}
            primaryHeadingId={primaryHeadingId}
            calendarLabel={calendarLabel}
            resolvedSize={resolvedSize}
            numberOfMonths={numberOfMonths}
            popoverClassName={popoverClassName}
            popoverCoords={popoverCoords}
            handlePopoverRef={handlePopoverRef}
            portalContainer={portalContainer}
            disablePortal={disablePortal}
            visibleMonths={interactions.visibleMonths}
            monthGrids={interactions.monthGrids}
            viewMonth={nav.viewMonth}
            viewYear={nav.viewYear}
            monthOptions={interactions.monthOptions}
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
            handleGridsContainerRef={nav.handleGridContainerRef}
            handleGridKeyDown={interactions.handleGridKeyDown}
            onMouseLeaveGrid={() => setHoveredIso(null)}
            weekdayHeaders={interactions.weekdayHeaders}
            focusedIso={nav.focusedIso}
            pendingStartIso={pendingStartIso}
            onHoverDay={setHoveredIso}
            onDaySelect={interactions.handleDaySelect}
            showTodayButton={showTodayButton}
            showClearButton={showClearButton}
            todayLabel={todayLabel}
            clearLabel={clearLabel}
            hasAnyValue={hasAnyValue}
            onTodayClick={interactions.handleTodayClick}
            onClearClick={interactions.handleClearClick}
          />
        ) : null}
      </div>
    );
  }
);

DateRangePicker.displayName = 'DateRangePicker';
