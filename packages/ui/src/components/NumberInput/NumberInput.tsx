import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type WheelEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';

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

function getStepPrecision(step: number): number {
  if (!Number.isFinite(step) || step <= 0) {
    return 0;
  }
  const str = step.toString();
  const expIndex = str.indexOf('e-');
  if (expIndex !== -1) {
    return Number.parseInt(str.slice(expIndex + 2), 10) || 0;
  }
  const dotIndex = str.indexOf('.');
  return dotIndex === -1 ? 0 : str.length - dotIndex - 1;
}

function clampNumeric(value: number, min: number, max: number): number {
  let result = value;
  if (Number.isFinite(min) && result < min) {
    result = min;
  }
  if (Number.isFinite(max) && result > max) {
    result = max;
  }
  return result;
}

function roundToPrecision(value: number, precision: number): number {
  const safePrecision = Math.max(0, Math.min(20, Math.trunc(precision)));
  const rounded = Number(value.toFixed(safePrecision));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function defaultParseNumeric(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '+' || trimmed === '.' || trimmed === '-.') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatNumericText(
  value: number | null,
  explicitPrecision: number | undefined,
  inferredPrecision: number
): string {
  if (value === null || !Number.isFinite(value)) {
    return '';
  }
  if (explicitPrecision !== undefined) {
    const safePrecision = Math.max(0, Math.min(20, Math.trunc(explicitPrecision)));
    return value.toFixed(safePrecision);
  }
  return String(roundToPrecision(value, inferredPrecision));
}

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  function NumberInput(props, ref) {
    const {
      id: idProp,
      value: valueProp,
      defaultValue = null,
      onChange,
      onValueChange,
      min = -Infinity,
      max = Infinity,
      step = 1,
      largeStep,
      precision: precisionProp,
      clampValueOnBlur = true,
      allowMouseWheel = false,
      size: sizeProp,
      variant = 'outline',
      stepperLayout = 'stacked',
      incrementLabel = 'Increment',
      decrementLabel = 'Decrement',
      prefix,
      suffix,
      formatValue,
      parseValue,
      invalid: invalidProp,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      required: requiredProp,
      fullWidth = true,
      className,
      inputClassName,
      style,
      onFocus,
      onBlur,
      onKeyDown,
      onWheel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      'aria-valuetext': ariaValueText,
      ...restProps
    } = props;

    const field = useFormField();
    const internalInputRef = useRef<HTMLInputElement>(null);

    const resolvedId = idProp ?? field?.id;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;

    const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);
    const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);
    const resolvedAriaRequired = ariaRequired ?? (resolvedRequired ? true : undefined);

    const inferredPrecision = Math.max(
      precisionProp ?? 0,
      getStepPrecision(step),
      Number.isFinite(min) ? getStepPrecision(min) : 0,
      Number.isFinite(max) ? getStepPrecision(max) : 0
    );
    const effectivePrecision = precisionProp ?? inferredPrecision;

    const [rawValue, setRawValue] = useControllableState<number | null>({
      value: valueProp,
      defaultValue,
    });

    const currentValue =
      rawValue === null || rawValue === undefined || !Number.isFinite(rawValue) ? null : rawValue;

    const latestValueRef = useRef<number | null>(currentValue);
    const [isFocused, setIsFocused] = useState(false);
    const [draftText, setDraftText] = useState('');

    useEffect(() => {
      latestValueRef.current = currentValue;
    }, [currentValue]);

    const emitValue = useCallback(
      (next: number | null) => {
        if (next === latestValueRef.current) {
          return;
        }
        latestValueRef.current = next;
        setRawValue(next);
        onChange?.(next);
        onValueChange?.(next);
      },
      [onChange, onValueChange, setRawValue]
    );

    const parseDraft = useCallback(
      (raw: string): number | null => {
        return parseValue ? parseValue(raw) : defaultParseNumeric(raw);
      },
      [parseValue]
    );

    const commitNumeric = useCallback(
      (candidate: number | null, shouldClamp: boolean): number | null => {
        if (candidate === null || !Number.isFinite(candidate)) {
          emitValue(null);
          return null;
        }
        const bounded = shouldClamp ? clampNumeric(candidate, min, max) : candidate;
        const rounded = roundToPrecision(bounded, effectivePrecision);
        emitValue(rounded);
        return rounded;
      },
      [effectivePrecision, emitValue, max, min]
    );

    const stepByDelta = useCallback(
      (delta: number) => {
        if (resolvedDisabled || resolvedReadOnly) {
          return;
        }
        const activeNumber = isFocused ? (parseDraft(draftText) ?? currentValue) : currentValue;
        const base =
          activeNumber !== null
            ? activeNumber
            : Number.isFinite(min) && delta > 0
              ? min - delta
              : Number.isFinite(max) && delta < 0
                ? max - delta
                : 0;
        const next = commitNumeric(base + delta, true);
        if (isFocused) {
          setDraftText(formatNumericText(next, precisionProp, effectivePrecision));
        }
      },
      [
        commitNumeric,
        currentValue,
        draftText,
        effectivePrecision,
        isFocused,
        max,
        min,
        parseDraft,
        precisionProp,
        resolvedDisabled,
        resolvedReadOnly,
      ]
    );

    const handleInputFocus = (event: FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      setDraftText(formatNumericText(latestValueRef.current, precisionProp, effectivePrecision));
      onFocus?.(event);
    };

    const handleInputBlur = (event: FocusEvent<HTMLInputElement>) => {
      const trimmed = draftText.trim();
      if (trimmed === '') {
        emitValue(null);
      } else {
        const parsed = parseDraft(draftText);
        if (parsed !== null) {
          commitNumeric(parsed, clampValueOnBlur);
        }
      }
      setIsFocused(false);
      onBlur?.(event);
    };

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
      const nextText = event.target.value;
      setDraftText(nextText);
      const trimmed = nextText.trim();
      if (trimmed === '') {
        emitValue(null);
        return;
      }
      const parsed = parseDraft(nextText);
      if (parsed !== null) {
        emitValue(roundToPrecision(parsed, effectivePrecision));
      }
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || resolvedDisabled || resolvedReadOnly) {
        return;
      }

      const safeStep = step > 0 ? step : 1;
      const pageStep = largeStep ?? safeStep * 10;
      const activeStep = event.shiftKey ? pageStep : safeStep;

      switch (event.key) {
        case 'ArrowUp':
          event.preventDefault();
          stepByDelta(activeStep);
          break;
        case 'ArrowDown':
          event.preventDefault();
          stepByDelta(-activeStep);
          break;
        case 'PageUp':
          event.preventDefault();
          stepByDelta(pageStep);
          break;
        case 'PageDown':
          event.preventDefault();
          stepByDelta(-pageStep);
          break;
        case 'Home':
          if (Number.isFinite(min)) {
            event.preventDefault();
            const committed = commitNumeric(min, true);
            if (isFocused) {
              setDraftText(formatNumericText(committed, precisionProp, effectivePrecision));
            }
          }
          break;
        case 'End':
          if (Number.isFinite(max)) {
            event.preventDefault();
            const committed = commitNumeric(max, true);
            if (isFocused) {
              setDraftText(formatNumericText(committed, precisionProp, effectivePrecision));
            }
          }
          break;
        case 'Enter': {
          const parsed = parseDraft(draftText);
          const committed = commitNumeric(parsed, clampValueOnBlur);
          setDraftText(formatNumericText(committed, precisionProp, effectivePrecision));
          break;
        }
        default:
          break;
      }
    };

    const handleInputWheel = (event: WheelEvent<HTMLInputElement>) => {
      onWheel?.(event);
      if (
        !allowMouseWheel ||
        !isFocused ||
        event.defaultPrevented ||
        resolvedDisabled ||
        resolvedReadOnly
      ) {
        return;
      }
      if (event.deltaY !== 0) {
        event.preventDefault();
        stepByDelta(event.deltaY < 0 ? step : -step);
      }
    };

    const handleStepperMouseDown = (event: ReactMouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
    };

    const formattedDisplay =
      currentValue === null
        ? ''
        : formatValue
          ? formatValue(currentValue)
          : formatNumericText(currentValue, precisionProp, effectivePrecision);

    const displayValue = isFocused ? draftText : formattedDisplay;

    const isAtMin =
      currentValue !== null && Number.isFinite(min) && roundToPrecision(currentValue, 10) <= min;
    const isAtMax =
      currentValue !== null && Number.isFinite(max) && roundToPrecision(currentValue, 10) >= max;

    const decrementDisabled = resolvedDisabled || resolvedReadOnly || isAtMin;
    const incrementDisabled = resolvedDisabled || resolvedReadOnly || isAtMax;

    const resolvedValueText =
      ariaValueText ??
      (formatValue && currentValue !== null ? formatValue(currentValue) : undefined);

    const hasPrefix = prefix !== undefined && prefix !== null && prefix !== false;
    const hasSuffix = suffix !== undefined && suffix !== null && suffix !== false;

    return (
      <div
        style={style}
        className={cn(
          'insrcl-number-input',
          `insrcl-number-input--${resolvedSize}`,
          `insrcl-number-input--${variant}`,
          `insrcl-number-input--${stepperLayout}`,
          fullWidth && 'insrcl-number-input--full-width',
          resolvedInvalid && 'insrcl-number-input--invalid',
          resolvedDisabled && 'insrcl-number-input--disabled',
          className
        )}
      >
        {stepperLayout === 'split' ? (
          <button
            type="button"
            tabIndex={-1}
            className="insrcl-number-input__stepper insrcl-number-input__stepper--split insrcl-number-input__stepper--decrement"
            aria-label={decrementLabel}
            disabled={decrementDisabled}
            onMouseDown={handleStepperMouseDown}
            onClick={(event) => {
              stepByDelta(event.shiftKey ? -(largeStep ?? step * 10) : -step);
              internalInputRef.current?.focus();
            }}
          >
            <svg
              className="insrcl-number-input__stepper-icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3.5 8h9" />
            </svg>
          </button>
        ) : null}

        <div className="insrcl-number-input__field">
          {hasPrefix ? (
            <span className="insrcl-number-input__affix insrcl-number-input__affix--prefix">
              {prefix}
            </span>
          ) : null}

          <input
            {...restProps}
            ref={mergeRefs(internalInputRef, ref)}
            id={resolvedId}
            type="text"
            inputMode="decimal"
            role="spinbutton"
            aria-valuemin={Number.isFinite(min) ? min : undefined}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            aria-valuenow={currentValue ?? undefined}
            aria-valuetext={resolvedValueText}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={resolvedAriaInvalid}
            aria-required={resolvedAriaRequired}
            value={displayValue}
            disabled={resolvedDisabled}
            readOnly={resolvedReadOnly}
            required={resolvedRequired}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onChange={handleInputChange}
            onKeyDown={handleInputKeyDown}
            onWheel={handleInputWheel}
            className={cn('insrcl-number-input__control', inputClassName)}
          />

          {hasSuffix ? (
            <span className="insrcl-number-input__affix insrcl-number-input__affix--suffix">
              {suffix}
            </span>
          ) : null}
        </div>

        {stepperLayout === 'stacked' ? (
          <div className="insrcl-number-input__steppers">
            <button
              type="button"
              tabIndex={-1}
              className="insrcl-number-input__stepper"
              aria-label={incrementLabel}
              disabled={incrementDisabled}
              onMouseDown={handleStepperMouseDown}
              onClick={(event) => {
                stepByDelta(event.shiftKey ? (largeStep ?? step * 10) : step);
                internalInputRef.current?.focus();
              }}
            >
              <svg
                className="insrcl-number-input__stepper-icon"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4.5 9.75 8 6.25l3.5 3.5" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              className="insrcl-number-input__stepper"
              aria-label={decrementLabel}
              disabled={decrementDisabled}
              onMouseDown={handleStepperMouseDown}
              onClick={(event) => {
                stepByDelta(event.shiftKey ? -(largeStep ?? step * 10) : -step);
                internalInputRef.current?.focus();
              }}
            >
              <svg
                className="insrcl-number-input__stepper-icon"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4.5 6.25 8 9.75l3.5-3.5" />
              </svg>
            </button>
          </div>
        ) : stepperLayout === 'split' ? (
          <button
            type="button"
            tabIndex={-1}
            className="insrcl-number-input__stepper insrcl-number-input__stepper--split insrcl-number-input__stepper--increment"
            aria-label={incrementLabel}
            disabled={incrementDisabled}
            onMouseDown={handleStepperMouseDown}
            onClick={(event) => {
              stepByDelta(event.shiftKey ? (largeStep ?? step * 10) : step);
              internalInputRef.current?.focus();
            }}
          >
            <svg
              className="insrcl-number-input__stepper-icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
          </button>
        ) : null}
      </div>
    );
  }
);

NumberInput.displayName = 'NumberInput';
