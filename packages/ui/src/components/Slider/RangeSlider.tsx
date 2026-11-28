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
  clampNumber,
  clientPointToSliderValue,
  mergeDescribedBy,
  snapValueToStep,
  valueToPercent,
  type SliderMark,
  type SliderOrientation,
  type SliderSize,
  type SliderTone,
} from './sliderUtils';

export interface RangeSliderProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange' | 'aria-label'
> {
  /** Controlled `[start, end]` numeric tuple value. */
  value?: readonly [number, number];
  /** Initial `[start, end]` numeric tuple value for uncontrolled usage. */
  defaultValue?: readonly [number, number];
  /** Callback fired whenever either thumb changes via pointer or keyboard interaction. */
  onChange?: (value: [number, number]) => void;
  /** Convenience alias for `onChange`. */
  onValueChange?: (value: [number, number]) => void;
  /** Callback fired when pointer drag or discrete keyboard interaction finishes. */
  onChangeCommit?: (value: [number, number]) => void;
  /** Minimum bound. Defaults to `0`. */
  min?: number;
  /** Maximum bound. Defaults to `100`. */
  max?: number;
  /** Step increment granularity. Defaults to `1`. */
  step?: number;
  /** Large increment used by `PageUp` and `PageDown`. Defaults to `step * 10`. */
  largeStep?: number;
  /** Minimum number of steps enforced between the lower and upper thumbs. Defaults to `0`. */
  minStepsBetweenThumbs?: number;
  /** Optional form field name emitted via hidden `<input>` elements for start and end values. */
  name?: string;
  /** Track and thumb size scale. Inherits from `FormField` or defaults to `'md'`. */
  size?: SliderSize;
  /** Semantic color tone. Defaults to `'accent'`. */
  tone?: SliderTone;
  /** Track axis direction. Defaults to `'horizontal'`. */
  orientation?: SliderOrientation;
  /** Mark range slider invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Disable range slider interaction. */
  disabled?: boolean;
  /** Prevent value changes while keeping thumbs focusable. */
  readOnly?: boolean;
  /** Display current formatted `[start – end]` readout above the track. Defaults to `false`. */
  showValue?: boolean;
  /** Custom formatter used for displayed values and `aria-valuetext`. */
  formatValue?: (value: number) => string;
  /** Accessible `aria-label` applied directly or as `[minThumbLabel, maxThumbLabel]`. */
  'aria-label'?: string | readonly [string, string];
  /** Accessible labels for the minimum and maximum thumbs (`['Minimum', 'Maximum']` fallback). */
  thumbLabels?: readonly [string, string];
  /** Optional step marks along the horizontal track. */
  marks?: ReadonlyArray<SliderMark>;
  /** Optional header caption displayed alongside `showValue`. */
  label?: ReactNode;
}

function normalizeTuple(
  tuple: readonly [number, number],
  min: number,
  max: number,
  step: number,
  minDistance: number
): [number, number] {
  const low = snapValueToStep(tuple[0], min, max, step);
  const high = snapValueToStep(tuple[1], min, max, step);
  if (low + minDistance <= high) {
    return [low, high];
  }
  const adjustedHigh = snapValueToStep(clampNumber(low + minDistance, min, max), min, max, step);
  const adjustedLow =
    adjustedHigh - minDistance >= min
      ? snapValueToStep(adjustedHigh - minDistance, min, max, step)
      : min;
  return [Math.min(adjustedLow, adjustedHigh), adjustedHigh];
}

export const RangeSlider = forwardRef<HTMLDivElement, RangeSliderProps>(
  function RangeSlider(props, ref) {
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
      minStepsBetweenThumbs = 0,
      name,
      size: sizeProp,
      tone = 'accent',
      orientation = 'horizontal',
      invalid: invalidProp,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      showValue = false,
      formatValue,
      thumbLabels,
      marks,
      label,
      className,
      onKeyDown,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...restProps
    } = props;

    const field = useFormField();
    const reactId = useId();

    const trackRef = useRef<HTMLDivElement>(null);
    const thumbRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);
    const draggingRef = useRef<{ mode: 'pointer' | 'mouse'; index: 0 | 1 } | null>(null);
    const [activeThumbIndex, setActiveThumbIndex] = useState<0 | 1 | null>(null);

    const minDistance = Math.max(0, minStepsBetweenThumbs) * (step > 0 ? step : 1);

    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedId = idProp ?? field?.id ?? `insrcl-range-slider-${reactId}`;

    const resolvedLabelledBy = ariaLabelledBy ?? (!ariaLabel ? field?.labelId : undefined);
    const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);

    const [rawRange, setRawRange] = useControllableState<readonly [number, number]>({
      value: valueProp,
      defaultValue: defaultValue ?? [min, max],
    });

    const currentRange = normalizeTuple(rawRange ?? [min, max], min, max, step, minDistance);
    const latestRangeRef = useRef<[number, number]>(currentRange);

    useEffect(() => {
      latestRangeRef.current = currentRange;
    }, [currentRange]);

    const updateThumb = useCallback(
      (thumbIndex: 0 | 1, nextRaw: number, commit = false) => {
        if (resolvedDisabled || resolvedReadOnly) {
          return;
        }

        const snapped = snapValueToStep(nextRaw, min, max, step);
        const [prevMin, prevMax] = currentRange;

        let nextTuple: [number, number];
        if (thumbIndex === 0) {
          const upperLimit = prevMax - minDistance;
          const clampedLow = snapValueToStep(Math.min(snapped, upperLimit), min, max, step);
          nextTuple = [clampedLow, prevMax];
        } else {
          const lowerLimit = prevMin + minDistance;
          const clampedHigh = snapValueToStep(Math.max(snapped, lowerLimit), min, max, step);
          nextTuple = [prevMin, clampedHigh];
        }

        latestRangeRef.current = nextTuple;
        if (nextTuple[0] !== prevMin || nextTuple[1] !== prevMax) {
          setRawRange(nextTuple);
          onChange?.(nextTuple);
          onValueChange?.(nextTuple);
        }
        if (commit) {
          onChangeCommit?.(nextTuple);
        }
      },
      [
        currentRange,
        max,
        min,
        minDistance,
        onChange,
        onChangeCommit,
        onValueChange,
        resolvedDisabled,
        resolvedReadOnly,
        setRawRange,
        step,
      ]
    );

    const resolveClosestThumbIndex = useCallback(
      (targetValue: number): 0 | 1 => {
        const dist0 = Math.abs(targetValue - currentRange[0]);
        const dist1 = Math.abs(targetValue - currentRange[1]);
        if (dist0 === dist1) {
          return targetValue >= currentRange[1] ? 1 : 0;
        }
        return dist0 < dist1 ? 0 : 1;
      },
      [currentRange]
    );

    const updateFromClientPoint = useCallback(
      (clientX: number, clientY: number, thumbIndex: 0 | 1) => {
        const track = trackRef.current;
        if (!track) {
          return;
        }
        const rect = track.getBoundingClientRect();
        const next = clientPointToSliderValue(clientX, clientY, rect, orientation, min, max, step);
        updateThumb(thumbIndex, next, false);
      },
      [max, min, orientation, step, updateThumb]
    );

    useEffect(() => {
      const handlePointerMove = (event: PointerEvent) => {
        const active = draggingRef.current;
        if (!active || active.mode !== 'pointer') {
          return;
        }
        updateFromClientPoint(event.clientX, event.clientY, active.index);
      };

      const handlePointerUp = () => {
        const active = draggingRef.current;
        if (!active || active.mode !== 'pointer') {
          return;
        }
        draggingRef.current = null;
        setActiveThumbIndex(null);
        onChangeCommit?.(latestRangeRef.current);
      };

      const handleMouseMove = (event: MouseEvent) => {
        const active = draggingRef.current;
        if (!active || active.mode !== 'mouse') {
          return;
        }
        updateFromClientPoint(event.clientX, event.clientY, active.index);
      };

      const handleMouseUp = () => {
        const active = draggingRef.current;
        if (!active || active.mode !== 'mouse') {
          return;
        }
        draggingRef.current = null;
        setActiveThumbIndex(null);
        onChangeCommit?.(latestRangeRef.current);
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

    const beginDrag = (
      mode: 'pointer' | 'mouse',
      clientX: number,
      clientY: number,
      explicitIndex?: 0 | 1
    ) => {
      if (resolvedDisabled || resolvedReadOnly) {
        return;
      }

      const track = trackRef.current;
      let targetIndex: 0 | 1 = explicitIndex ?? 0;
      if (explicitIndex === undefined && track) {
        const candidateVal = clientPointToSliderValue(
          clientX,
          clientY,
          track.getBoundingClientRect(),
          orientation,
          min,
          max,
          step
        );
        targetIndex = resolveClosestThumbIndex(candidateVal);
      }

      draggingRef.current = { mode, index: targetIndex };
      setActiveThumbIndex(targetIndex);
      thumbRefs.current[targetIndex]?.focus();
      updateFromClientPoint(clientX, clientY, targetIndex);
    };

    const handleControlPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') {
        return;
      }
      beginDrag('pointer', event.clientX, event.clientY);
    };

    const handleControlMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
      if (event.button !== 0 || draggingRef.current !== null) {
        return;
      }
      beginDrag('mouse', event.clientX, event.clientY);
    };

    const handleThumbKeyDown = (thumbIndex: 0 | 1) => (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || resolvedDisabled || resolvedReadOnly) {
        return;
      }

      const pageDelta = largeStep ?? step * 10;
      const thumbVal = currentRange[thumbIndex];
      const thumbMin = thumbIndex === 0 ? min : currentRange[0] + minDistance;
      const thumbMax = thumbIndex === 1 ? max : currentRange[1] - minDistance;

      let nextValue: number | null = null;
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          nextValue = thumbVal + step;
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          nextValue = thumbVal - step;
          break;
        case 'PageUp':
          nextValue = thumbVal + pageDelta;
          break;
        case 'PageDown':
          nextValue = thumbVal - pageDelta;
          break;
        case 'Home':
          nextValue = thumbMin;
          break;
        case 'End':
          nextValue = thumbMax;
          break;
        default:
          break;
      }

      if (nextValue !== null) {
        event.preventDefault();
        updateThumb(thumbIndex, nextValue, true);
      }
    };

    const startPercent = valueToPercent(currentRange[0], min, max);
    const endPercent = valueToPercent(currentRange[1], min, max);

    const rangeStyle =
      orientation === 'vertical'
        ? { bottom: `${startPercent}%`, height: `${Math.max(0, endPercent - startPercent)}%` }
        : { left: `${startPercent}%`, width: `${Math.max(0, endPercent - startPercent)}%` };

    const formattedStart = formatValue ? formatValue(currentRange[0]) : String(currentRange[0]);
    const formattedEnd = formatValue ? formatValue(currentRange[1]) : String(currentRange[1]);

    const resolvedThumbLabels: readonly [string, string] =
      typeof ariaLabel !== 'string' && Array.isArray(ariaLabel)
        ? ariaLabel
        : thumbLabels
          ? thumbLabels
          : typeof ariaLabel === 'string'
            ? [`${ariaLabel} minimum`, `${ariaLabel} maximum`]
            : ['Minimum value', 'Maximum value'];

    return (
      <div
        {...restProps}
        ref={ref}
        className={cn(
          'insrcl-slider',
          `insrcl-slider--${resolvedSize}`,
          `insrcl-slider--${tone}`,
          `insrcl-slider--${orientation}`,
          resolvedInvalid && 'insrcl-slider--invalid',
          resolvedDisabled && 'insrcl-slider--disabled',
          resolvedReadOnly && 'insrcl-slider--readonly',
          className
        )}
      >
        {label !== undefined || showValue ? (
          <div className="insrcl-slider__header">
            {label !== undefined ? <span className="insrcl-slider__label">{label}</span> : <span />}
            {showValue ? (
              <span className="insrcl-slider__value">
                {formattedStart} – {formattedEnd}
              </span>
            ) : null}
          </div>
        ) : null}

        <div
          className="insrcl-slider__control"
          onPointerDown={handleControlPointerDown}
          onMouseDown={handleControlMouseDown}
        >
          <div ref={trackRef} className="insrcl-slider__track">
            <div className="insrcl-slider__range" style={rangeStyle} />

            {([0, 1] as const).map((thumbIndex) => {
              const thumbVal = currentRange[thumbIndex];
              const thumbPercent = thumbIndex === 0 ? startPercent : endPercent;
              const thumbMin = thumbIndex === 0 ? min : currentRange[0] + minDistance;
              const thumbMax = thumbIndex === 1 ? max : currentRange[1] - minDistance;
              const formattedThumb = thumbIndex === 0 ? formattedStart : formattedEnd;

              return (
                <div
                  key={thumbIndex}
                  ref={(node) => {
                    thumbRefs.current[thumbIndex] = node;
                  }}
                  id={thumbIndex === 0 ? `${resolvedId}-min` : `${resolvedId}-max`}
                  role="slider"
                  tabIndex={resolvedDisabled ? -1 : 0}
                  aria-orientation={orientation}
                  aria-valuemin={thumbMin}
                  aria-valuemax={thumbMax}
                  aria-valuenow={thumbVal}
                  aria-valuetext={formatValue ? formattedThumb : undefined}
                  aria-label={resolvedThumbLabels[thumbIndex]}
                  aria-labelledby={
                    resolvedLabelledBy && !Array.isArray(ariaLabel) && typeof ariaLabel !== 'string'
                      ? resolvedLabelledBy
                      : undefined
                  }
                  aria-describedby={resolvedDescribedBy}
                  aria-disabled={resolvedDisabled ? true : undefined}
                  aria-readonly={resolvedReadOnly ? true : undefined}
                  aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
                  style={
                    orientation === 'vertical'
                      ? { bottom: `${thumbPercent}%` }
                      : { left: `${thumbPercent}%` }
                  }
                  onPointerDown={(event) => {
                    if (event.button !== 0 && event.pointerType === 'mouse') {
                      return;
                    }
                    event.stopPropagation();
                    beginDrag('pointer', event.clientX, event.clientY, thumbIndex);
                  }}
                  onMouseDown={(event) => {
                    if (event.button !== 0 || draggingRef.current !== null) {
                      return;
                    }
                    event.stopPropagation();
                    beginDrag('mouse', event.clientX, event.clientY, thumbIndex);
                  }}
                  onKeyDown={handleThumbKeyDown(thumbIndex)}
                  className={cn(
                    'insrcl-slider__thumb',
                    activeThumbIndex === thumbIndex && 'insrcl-slider__thumb--active'
                  )}
                />
              );
            })}
          </div>
        </div>

        {marks && marks.length > 0 && orientation === 'horizontal' ? (
          <div className="insrcl-slider__marks" aria-hidden="true">
            {marks.map((mark) => {
              const markPercent = valueToPercent(mark.value, min, max);
              const active = mark.value >= currentRange[0] && mark.value <= currentRange[1];
              return (
                <div
                  key={mark.value}
                  className={cn('insrcl-slider__mark', active && 'insrcl-slider__mark--active')}
                  style={{ left: `${markPercent}%` }}
                >
                  <span className="insrcl-slider__mark-dot" />
                  {mark.label !== undefined ? <span>{mark.label}</span> : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {name !== undefined ? (
          <>
            <input
              type="hidden"
              name={name}
              value={String(currentRange[0])}
              disabled={resolvedDisabled}
            />
            <input
              type="hidden"
              name={name}
              value={String(currentRange[1])}
              disabled={resolvedDisabled}
            />
          </>
        ) : null}
      </div>
    );
  }
);

RangeSlider.displayName = 'RangeSlider';
