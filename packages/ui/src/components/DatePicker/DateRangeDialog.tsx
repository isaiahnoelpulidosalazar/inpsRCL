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
  DatePickerMonthOption,
  DatePickerSize,
  DatePickerWeekdayHeader,
  DateRangeCalendarDay,
} from './datePickerTypes';

export function DateRangeDialog({
  dialogId,
  primaryHeadingId,
  calendarLabel,
  resolvedSize,
  numberOfMonths,
  popoverClassName,
  popoverCoords,
  handlePopoverRef,
  portalContainer,
  disablePortal,
  visibleMonths,
  monthGrids,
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
  handleGridsContainerRef,
  handleGridKeyDown,
  onMouseLeaveGrid,
  weekdayHeaders,
  focusedIso,
  pendingStartIso,
  onHoverDay,
  onDaySelect,
  showTodayButton,
  showClearButton,
  todayLabel,
  clearLabel,
  hasAnyValue,
  onTodayClick,
  onClearClick,
}: {
  dialogId: string;
  primaryHeadingId: string;
  calendarLabel: string;
  resolvedSize: DatePickerSize;
  numberOfMonths: 1 | 2;
  popoverClassName?: string;
  popoverCoords: { top: number; left: number };
  handlePopoverRef: (node: HTMLDivElement | null) => void;
  portalContainer?: Element | null;
  disablePortal: boolean;
  visibleMonths: Array<{ year: number; month: number; heading: string }>;
  monthGrids: Array<{
    year: number;
    month: number;
    heading: string;
    weeks: DateRangeCalendarDay[][];
  }>;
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
  handleGridsContainerRef: (node: HTMLDivElement | null) => void;
  handleGridKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onMouseLeaveGrid: () => void;
  weekdayHeaders: DatePickerWeekdayHeader[];
  focusedIso: string;
  pendingStartIso: string | null;
  onHoverDay: (iso: string) => void;
  onDaySelect: (iso: string, disabled: boolean) => void;
  showTodayButton: boolean;
  showClearButton: boolean;
  todayLabel: string;
  clearLabel: string;
  hasAnyValue: boolean;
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
          numberOfMonths === 2 && 'inpsrcl-date-picker__popover--range-two',
          popoverClassName
        )}
      >
        <CalendarPopoverHeader
          headingId={primaryHeadingId}
          headingText={visibleMonths.map((item) => item.heading).join(' – ')}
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
          ref={handleGridsContainerRef}
          className={cn(
            'inpsrcl-date-picker__range-grids',
            numberOfMonths === 2 && 'inpsrcl-date-picker__range-grids--two'
          )}
          onKeyDown={handleGridKeyDown}
          onMouseLeave={onMouseLeaveGrid}
        >
          {monthGrids.map((monthGrid, monthIdx) => {
            const gridHeadingId = `${primaryHeadingId}-month-${monthIdx}`;
            return (
              <div
                key={`${monthGrid.year}-${monthGrid.month}`}
                className="inpsrcl-date-picker__month-panel"
              >
                {numberOfMonths === 2 ? (
                  <div id={gridHeadingId} className="inpsrcl-date-picker__month-title">
                    {monthGrid.heading}
                  </div>
                ) : null}

                <div
                  role="grid"
                  aria-labelledby={numberOfMonths === 2 ? gridHeadingId : primaryHeadingId}
                  className="inpsrcl-date-picker__grid"
                >
                  <CalendarWeekdayRow weekdayHeaders={weekdayHeaders} />

                  {monthGrid.weeks.map((week) => (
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
                                'inpsrcl-date-picker__day',
                                !day.isCurrentMonth && 'inpsrcl-date-picker__day--outside',
                                day.isToday && 'inpsrcl-date-picker__day--today',
                                day.isInRange && 'inpsrcl-date-picker__day--in-range',
                                day.isRangeStart && 'inpsrcl-date-picker__day--range-start',
                                day.isRangeEnd && 'inpsrcl-date-picker__day--range-end',
                                day.isInPreview && 'inpsrcl-date-picker__day--in-preview',
                                day.isPreviewStart && 'inpsrcl-date-picker__day--preview-start',
                                day.isPreviewEnd && 'inpsrcl-date-picker__day--preview-end',
                                day.isSelected && 'inpsrcl-date-picker__day--selected',
                                day.isDisabled && 'inpsrcl-date-picker__day--disabled'
                              )}
                              onMouseEnter={() => {
                                if (pendingStartIso && !day.isDisabled) {
                                  onHoverDay(day.iso);
                                }
                              }}
                              onFocus={() => {
                                if (pendingStartIso && !day.isDisabled) {
                                  onHoverDay(day.iso);
                                }
                              }}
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
              </div>
            );
          })}
        </div>

        <CalendarPopoverFooter
          showTodayButton={showTodayButton}
          showClearButton={showClearButton}
          todayLabel={todayLabel}
          clearLabel={clearLabel}
          clearDisabled={!hasAnyValue}
          onTodayClick={onTodayClick}
          onClearClick={onClearClick}
        />
      </div>
    </Portal>
  );
}
