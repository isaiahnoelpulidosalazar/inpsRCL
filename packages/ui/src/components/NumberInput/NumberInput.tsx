import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type WheelEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import { NumberInputSplitButton, NumberInputStackedSteppers } from './NumberInputSteppers';
import type {
  NumberInputProps,
  NumberInputSize,
  NumberInputStepperLayout,
  NumberInputVariant,
} from './numberInputTypes';
import {
  clampNumeric,
  defaultParseNumeric,
  formatNumericText,
  getStepPrecision,
  mergeNumberInputDescribedBy,
  roundToPrecision,
} from './numberInputUtils';

export type { NumberInputProps, NumberInputSize, NumberInputStepperLayout, NumberInputVariant };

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

    const resolvedDescribedBy = mergeNumberInputDescribedBy(ariaDescribedBy, field?.describedBy);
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

    const handleStepAction = (direction: 1 | -1, shiftKey: boolean) => {
      const magnitude = shiftKey ? (largeStep ?? step * 10) : step;
      stepByDelta(direction * magnitude);
      internalInputRef.current?.focus();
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
          'inpsrcl-number-input',
          `inpsrcl-number-input--${resolvedSize}`,
          `inpsrcl-number-input--${variant}`,
          `inpsrcl-number-input--${stepperLayout}`,
          fullWidth && 'inpsrcl-number-input--full-width',
          resolvedInvalid && 'inpsrcl-number-input--invalid',
          resolvedDisabled && 'inpsrcl-number-input--disabled',
          className
        )}
      >
        {stepperLayout === 'split' ? (
          <NumberInputSplitButton
            direction="decrement"
            label={decrementLabel}
            disabled={decrementDisabled}
            onStep={(shiftKey) => handleStepAction(-1, shiftKey)}
          />
        ) : null}

        <div className="inpsrcl-number-input__field">
          {hasPrefix ? (
            <span className="inpsrcl-number-input__affix inpsrcl-number-input__affix--prefix">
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
            className={cn('inpsrcl-number-input__control', inputClassName)}
          />

          {hasSuffix ? (
            <span className="inpsrcl-number-input__affix inpsrcl-number-input__affix--suffix">
              {suffix}
            </span>
          ) : null}
        </div>

        {stepperLayout === 'stacked' ? (
          <NumberInputStackedSteppers
            incrementLabel={incrementLabel}
            decrementLabel={decrementLabel}
            incrementDisabled={incrementDisabled}
            decrementDisabled={decrementDisabled}
            onIncrement={(shiftKey) => handleStepAction(1, shiftKey)}
            onDecrement={(shiftKey) => handleStepAction(-1, shiftKey)}
          />
        ) : stepperLayout === 'split' ? (
          <NumberInputSplitButton
            direction="increment"
            label={incrementLabel}
            disabled={incrementDisabled}
            onStep={(shiftKey) => handleStepAction(1, shiftKey)}
          />
        ) : null}
      </div>
    );
  }
);

NumberInput.displayName = 'NumberInput';
