import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { useFormField } from '../FormField/FormFieldContext';
import {
  clientPointToSliderValue,
  mergeDescribedBy,
  snapValueToStep,
  valueToPercent,
  type SliderMark,
  type SliderOrientation,
  type SliderSize,
  type SliderTone,
} from './sliderUtils';

export type { SliderMark, SliderOrientation, SliderSize, SliderTone } from './sliderUtils';

export interface SliderProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  /** Controlled numeric value. */
  value?: number;
  /** Initial numeric value for uncontrolled usage. */
  defaultValue?: number;
  /** Callback fired whenever the value changes via pointer or keyboard interaction. */
  onChange?: (value: number) => void;
  /** Convenience alias for `onChange`. */
  onValueChange?: (value: number) => void;
  /** Callback fired when pointer drag ends or a discrete keyboard adjustment completes. */
  onChangeCommit?: (value: number) => void;
  /** Minimum bound. Defaults to `0`. */
  min?: number;
  /** Maximum bound. Defaults to `100`. */
  max?: number;
  /** Step increment granularity. Defaults to `1`. */
  step?: number;
  /** Large increment used by `PageUp` and `PageDown`. Defaults to `step * 10`. */
  largeStep?: number;
  /** Optional form field name emitted via a hidden `<input>`. */
  name?: string;
  /** Track and thumb size scale. Inherits from `FormField` or defaults to `'md'`. */
  size?: SliderSize;
  /** Semantic color tone. Defaults to `'accent'`. */
  tone?: SliderTone;
  /** Track axis direction. Defaults to `'horizontal'`. */
  orientation?: SliderOrientation;
  /** Mark slider invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Disable slider interaction. */
  disabled?: boolean;
  /** Prevent value changes while keeping thumb focusable. */
  readOnly?: boolean;
  /** Display current formatted value readout above the track. Defaults to `false`. */
  showValue?: boolean;
  /** Custom formatter used for displayed value text and `aria-valuetext`. */
  formatValue?: (value: number) => string;
  /** Optional step marks or labeled tick stops along the horizontal track. */
  marks?: ReadonlyArray<SliderMark>;
  /** Optional header caption displayed alongside `showValue`. */
  label?: ReactNode;
}

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(props, ref) {
  const {
    id: idProp,
    value: valueProp,
    defaultValue,
    onChange,
    onValueChange,
    onChangeCommit,
    min = 0,
    max = 100,
    step = 1,
    largeStep,
    name,
    size: sizeProp,
    tone = 'accent',
    orientation = 'horizontal',
    invalid: invalidProp,
    disabled: disabledProp,
    readOnly: readOnlyProp,
    showValue = false,
    formatValue,
    marks,
    label,
    className,
    onKeyDown,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-valuetext': ariaValueText,
    ...restProps
  } = props;

  const field = useFormField();
  const reactId = useId();

  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<'pointer' | 'mouse' | null>(null);
  const latestValueRef = useRef<number>(min);

  const resolvedSize = sizeProp ?? field?.size ?? 'md';
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
  const resolvedId = idProp ?? field?.id ?? `inpsrcl-slider-${reactId}`;

  const resolvedLabelledBy = ariaLabelledBy ?? (!ariaLabel ? field?.labelId : undefined);
  const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);

  const [rawValue, setRawValue] = useControllableState<number>({
    value: valueProp,
    defaultValue: defaultValue ?? min,
  });

  const currentValue = snapValueToStep(rawValue ?? min, min, max, step);
  const percent = valueToPercent(currentValue, min, max);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    latestValueRef.current = currentValue;
  }, [currentValue]);

  const updateValue = useCallback(
    (nextRaw: number, commit = false) => {
      if (resolvedDisabled || resolvedReadOnly) {
        return;
      }
      const next = snapValueToStep(nextRaw, min, max, step);
      latestValueRef.current = next;
      if (next !== currentValue) {
        setRawValue(next);
        onChange?.(next);
        onValueChange?.(next);
      }
      if (commit) {
        onChangeCommit?.(next);
      }
    },
    [
      currentValue,
      max,
      min,
      onChange,
      onChangeCommit,
      onValueChange,
      resolvedDisabled,
      resolvedReadOnly,
      setRawValue,
      step,
    ]
  );

  const updateFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const track = trackRef.current;
      if (!track) {
        return;
      }
      const rect = track.getBoundingClientRect();
      const next = clientPointToSliderValue(clientX, clientY, rect, orientation, min, max, step);
      updateValue(next, false);
    },
    [max, min, orientation, step, updateValue]
  );

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (draggingRef.current !== 'pointer') {
        return;
      }
      updateFromClientPoint(event.clientX, event.clientY);
    };

    const handlePointerUp = () => {
      if (draggingRef.current !== 'pointer') {
        return;
      }
      draggingRef.current = null;
      setIsDragging(false);
      onChangeCommit?.(latestValueRef.current);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (draggingRef.current !== 'mouse') {
        return;
      }
      updateFromClientPoint(event.clientX, event.clientY);
    };

    const handleMouseUp = () => {
      if (draggingRef.current !== 'mouse') {
        return;
      }
      draggingRef.current = null;
      setIsDragging(false);
      onChangeCommit?.(latestValueRef.current);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [onChangeCommit, updateFromClientPoint]);

  const startDrag = (mode: 'pointer' | 'mouse', clientX: number, clientY: number) => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    draggingRef.current = mode;
    setIsDragging(true);
    thumbRef.current?.focus();
    updateFromClientPoint(clientX, clientY);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    startDrag('pointer', event.clientX, event.clientY);
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || draggingRef.current !== null) {
      return;
    }
    startDrag('mouse', event.clientX, event.clientY);
  };

  const handleThumbKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || resolvedDisabled || resolvedReadOnly) {
      return;
    }

    const pageDelta = largeStep ?? step * 10;
    let nextValue: number | null = null;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        nextValue = currentValue + step;
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        nextValue = currentValue - step;
        break;
      case 'PageUp':
        nextValue = currentValue + pageDelta;
        break;
      case 'PageDown':
        nextValue = currentValue - pageDelta;
        break;
      case 'Home':
        nextValue = min;
        break;
      case 'End':
        nextValue = max;
        break;
      default:
        break;
    }

    if (nextValue !== null) {
      event.preventDefault();
      updateValue(nextValue, true);
    }
  };

  const formattedValue = formatValue ? formatValue(currentValue) : String(currentValue);
  const resolvedValueText = ariaValueText ?? (formatValue ? formattedValue : undefined);

  const rangeStyle =
    orientation === 'vertical'
      ? { height: `${percent}%`, bottom: '0%' }
      : { width: `${percent}%`, left: '0%' };

  const thumbStyle =
    orientation === 'vertical' ? { bottom: `${percent}%` } : { left: `${percent}%` };

  return (
    <div
      {...restProps}
      ref={ref}
      className={cn(
        'inpsrcl-slider',
        `inpsrcl-slider--${resolvedSize}`,
        `inpsrcl-slider--${tone}`,
        `inpsrcl-slider--${orientation}`,
        resolvedInvalid && 'inpsrcl-slider--invalid',
        resolvedDisabled && 'inpsrcl-slider--disabled',
        resolvedReadOnly && 'inpsrcl-slider--readonly',
        isDragging && 'inpsrcl-slider--dragging',
        className
      )}
    >
      {label !== undefined || showValue ? (
        <div className="inpsrcl-slider__header">
          {label !== undefined ? <span className="inpsrcl-slider__label">{label}</span> : <span />}
          {showValue ? <span className="inpsrcl-slider__value">{formattedValue}</span> : null}
        </div>
      ) : null}

      <div
        className="inpsrcl-slider__control"
        onPointerDown={handlePointerDown}
        onMouseDown={handleMouseDown}
      >
        <div ref={trackRef} className="inpsrcl-slider__track">
          <div className="inpsrcl-slider__range" style={rangeStyle} />
          <div
            ref={thumbRef}
            id={resolvedId}
            role="slider"
            tabIndex={resolvedDisabled ? -1 : 0}
            aria-orientation={orientation}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={currentValue}
            aria-valuetext={resolvedValueText}
            aria-label={ariaLabel}
            aria-labelledby={resolvedLabelledBy}
            aria-describedby={resolvedDescribedBy}
            aria-disabled={resolvedDisabled ? true : undefined}
            aria-readonly={resolvedReadOnly ? true : undefined}
            aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
            style={thumbStyle}
            onKeyDown={handleThumbKeyDown}
            className={cn('inpsrcl-slider__thumb', isDragging && 'inpsrcl-slider__thumb--active')}
          />
        </div>
      </div>

      {marks && marks.length > 0 && orientation === 'horizontal' ? (
        <div className="inpsrcl-slider__marks" aria-hidden="true">
          {marks.map((mark) => {
            const markPercent = valueToPercent(mark.value, min, max);
            const active = mark.value <= currentValue;
            return (
              <div
                key={mark.value}
                className={cn('inpsrcl-slider__mark', active && 'inpsrcl-slider__mark--active')}
                style={{ left: `${markPercent}%` }}
              >
                <span className="inpsrcl-slider__mark-dot" />
                {mark.label !== undefined ? <span>{mark.label}</span> : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {name !== undefined ? (
        <input type="hidden" name={name} value={String(currentValue)} disabled={resolvedDisabled} />
      ) : null}
    </div>
  );
});

Slider.displayName = 'Slider';
