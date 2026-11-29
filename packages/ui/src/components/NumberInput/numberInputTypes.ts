import type { InputHTMLAttributes, ReactNode } from 'react';

export type NumberInputSize = 'sm' | 'md' | 'lg';

export type NumberInputVariant = 'outline' | 'filled' | 'underline';

export type NumberInputStepperLayout = 'stacked' | 'split' | 'none';

export interface NumberInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'prefix' | 'value' | 'defaultValue' | 'onChange' | 'type'
> {
  /** Controlled numeric value (or `null` when cleared). */
  value?: number | null;
  /** Initial numeric value for uncontrolled usage. */
  defaultValue?: number | null;
  /** Callback fired whenever the numeric value changes. */
  onChange?: (value: number | null) => void;
  /** Convenience alias for `onChange`. */
  onValueChange?: (value: number | null) => void;
  /** Minimum allowed value. Defaults to `-Infinity`. */
  min?: number;
  /** Maximum allowed value. Defaults to `Infinity`. */
  max?: number;
  /** Increment/decrement step interval. Defaults to `1`. */
  step?: number;
  /** Large step applied by `Shift+Arrow` or `PageUp`/`PageDown`. Defaults to `step * 10`. */
  largeStep?: number;
  /** Fixed decimal places enforced on formatting and rounding. Auto-derived from `step` if omitted. */
  precision?: number;
  /** Clamp typed out-of-range numbers back into `[min, max]` when blurred or committed. Defaults to `true`. */
  clampValueOnBlur?: boolean;
  /** Allow mouse wheel stepping while the input is focused. Defaults to `false`. */
  allowMouseWheel?: boolean;
  /** Control height and typography scale. Inherits from `FormField` or defaults to `'md'`. */
  size?: NumberInputSize;
  /** Visual surface treatment. Defaults to `'outline'`. */
  variant?: NumberInputVariant;
  /** Stepper button layout (`'stacked'`, `'split'`, or `'none'`). Defaults to `'stacked'`. */
  stepperLayout?: NumberInputStepperLayout;
  /** Accessible `aria-label` for the increment button. Defaults to `'Increment'`. */
  incrementLabel?: string;
  /** Accessible `aria-label` for the decrement button. Defaults to `'Decrement'`. */
  decrementLabel?: string;
  /** Inline prefix icon or unit label rendered inside the field before the input. */
  prefix?: ReactNode;
  /** Inline suffix icon or unit label rendered inside the field after the input. */
  suffix?: ReactNode;
  /** Optional custom formatter rendered when the input is not focused. */
  formatValue?: (value: number) => string;
  /** Optional parser transforming raw input text back into a finite number or `null`. */
  parseValue?: (raw: string) => number | null;
  /** Mark input invalid and set `aria-invalid="true"`. Inherits from `FormField`. */
  invalid?: boolean;
  /** Stretch component to `100%` container width. Defaults to `true`. */
  fullWidth?: boolean;
  /** Optional class name applied directly to the inner `<input>` element. */
  inputClassName?: string;
}
