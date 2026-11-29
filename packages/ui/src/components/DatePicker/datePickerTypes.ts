import type { HTMLAttributes, InputHTMLAttributes, Ref } from 'react';
import type { PopoverPlacement } from '../Popover/popoverPosition';

export type DatePickerWeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DatePickerValueFormat = 'iso' | 'formatted';

export type DatePickerDisplayFormat =
  | 'iso'
  | 'short'
  | 'medium'
  | 'long'
  | Intl.DateTimeFormatOptions
  | ((date: Date, iso: string) => string);

export type DatePickerValueInput = string | Date | null | undefined;

export type DatePickerSize = 'sm' | 'md' | 'lg';
export type DatePickerVariant = 'outline' | 'filled';

export interface DatePickerCalendarDay {
  date: Date;
  iso: string;
  day: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  label: string;
}

export interface DatePickerWeekdayHeader {
  dayIndex: number;
  shortLabel: string;
  longLabel: string;
}

export interface DatePickerMonthOption {
  value: number;
  label: string;
}

export interface DatePickerBoundsOptions {
  minDate?: DatePickerValueInput;
  maxDate?: DatePickerValueInput;
  isDateDisabled?: (date: Date, iso: string) => boolean;
}

export interface CalendarGridOptions extends DatePickerBoundsOptions {
  year: number;
  month: number;
  weekStartsOn?: DatePickerWeekStart;
  selectedIso?: string | null;
  todayIso?: string;
  locale?: string;
}

export interface DateRangeValue {
  start: string | null;
  end: string | null;
}

export interface DateRangeDateObjects {
  start: Date | null;
  end: Date | null;
}

export interface DateRangeInputValue {
  start?: DatePickerValueInput;
  end?: DatePickerValueInput;
}

export interface DateRangePreviewBounds {
  start: string | null;
  end: string | null;
  isPreview: boolean;
}

export interface DateRangeCalendarDay extends DatePickerCalendarDay {
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
  isPreviewStart: boolean;
  isPreviewEnd: boolean;
  isInPreview: boolean;
}

export interface CalendarRangeGridOptions extends DatePickerBoundsOptions {
  year: number;
  month: number;
  weekStartsOn?: DatePickerWeekStart;
  selectedRange?: DateRangeValue | null;
  pendingStartIso?: string | null;
  hoveredIso?: string | null;
  todayIso?: string;
  locale?: string;
}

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
