import { type ChangeEvent, type KeyboardEvent } from 'react';
import { Portal } from '../../primitives/Portal';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { cn } from '../../utils/cn';
import {
  CalendarPopoverFooter,
  CalendarPopoverHeader,
  CalendarWeekdayRow,
} from './DatePickerParts';
import type {
  DatePickerCalendarDay,
  DatePickerMonthOption,
  DatePickerSize,
  DatePickerWeekdayHeader,
} from './datePickerTypes';

export function DatePickerDialog({
  dialogId,
  headingId,
  calendarLabel,
  resolvedSize,
  popoverClassName,
  popoverCoords,
  handlePopoverRef,
  portalContainer,
  disablePortal,
  headingLabel,
  viewMonth,
  viewYear,
  monthOptions,
  resolvedYearRange,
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
  handleGridRef,
  handleGridKeyDown,
  weekdayHeaders,
  calendarWeeks,
  focusedIso,
  onDaySelect,
  showTodayButton,
  showClearButton,
  todayLabel,
  clearLabel,
  selectedIso,
  onTodayClick,
  onClearClick,
}: {
  dialogId: string;
  headingId: string;
  calendarLabel: string;
  resolvedSize: DatePickerSize;
  popoverClassName?: string;
  popoverCoords: { top: number; left: number };
  handlePopoverRef: (node: HTMLDivElement | null) => void;
  portalContainer?: Element | null;
  disablePortal: boolean;
  headingLabel: string;
  viewMonth: number;
  viewYear: number;
  monthOptions: DatePickerMonthOption[];
  resolvedYearRange: number[];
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
  handleGridRef: (node: HTMLDivElement | null) => void;
  handleGridKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  weekdayHeaders: DatePickerWeekdayHeader[];
  calendarWeeks: DatePickerCalendarDay[][];
  focusedIso: string;
  onDaySelect: (iso: string, disabled: boolean) => void;
  showTodayButton: boolean;
  showClearButton: boolean;
  todayLabel: string;
  clearLabel: string;
  selectedIso: string | null;
  onTodayClick: () => void;
  onClearClick: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <Portal container={portalContainer} disabled={disablePortal}>
      <div
        ref={handlePopoverRef}
        id={dialogId}
        role="dialog"
        aria-modal="false"
        aria-label={calendarLabel}
        data-inpsrcl-reduced-motion={prefersReducedMotion ? 'reduce' : undefined}
        style={{
          top: `${popoverCoords.top}px`,
          left: `${popoverCoords.left}px`,
        }}
        className={cn(
          'inpsrcl-date-picker__popover',
          `inpsrcl-date-picker__popover--${resolvedSize}`,
          popoverClassName
        )}
      >
        <CalendarPopoverHeader
          headingId={headingId}
          headingText={headingLabel}
          viewMonth={viewMonth}
          viewYear={viewYear}
          monthOptions={monthOptions}
          yearRange={resolvedYearRange}
          canGoPrevMonth={canGoPrevMonth}
          canGoNextMonth={canGoNextMonth}
          previousMonthLabel={previousMonthLabel}
          nextMonthLabel={nextMonthLabel}
          monthSelectLabel={monthSelectLabel}
          yearSelectLabel={yearSelectLabel}
          onPrevMonth={onPrevMonth}
          onNextMonth={onNextMonth}
          onMonthSelectChange={onMonthSelectChange}
          onYearSelectChange={onYearSelectChange}
        />

        <div
          ref={handleGridRef}
          role="grid"
          aria-labelledby={headingId}
          className="inpsrcl-date-picker__grid"
          onKeyDown={handleGridKeyDown}
        >
          <CalendarWeekdayRow weekdayHeaders={weekdayHeaders} />

          {calendarWeeks.map((week) => (
            <div key={week[0].iso} role="row" className="inpsrcl-date-picker__week">
              {week.map((day) => {
                const isFocused = day.iso === focusedIso;
                return (
                  <div
                    key={day.iso}
                    role="gridcell"
                    aria-selected={day.isSelected ? true : undefined}
                    aria-disabled={day.isDisabled ? true : undefined}
                    className="inpsrcl-date-picker__cell"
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
                        'inpsrcl-date-picker__day',
                        !day.isCurrentMonth && 'inpsrcl-date-picker__day--outside',
                        day.isToday && 'inpsrcl-date-picker__day--today',
                        day.isSelected && 'inpsrcl-date-picker__day--selected',
                        day.isDisabled && 'inpsrcl-date-picker__day--disabled'
                      )}
                      onClick={() => onDaySelect(day.iso, day.isDisabled)}
                    >
                      {day.day}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <CalendarPopoverFooter
          showTodayButton={showTodayButton}
          showClearButton={showClearButton}
          todayLabel={todayLabel}
          clearLabel={clearLabel}
          clearDisabled={!selectedIso}
          onTodayClick={onTodayClick}
          onClearClick={onClearClick}
        />
      </div>
    </Portal>
  );
}
