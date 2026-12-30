import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type ProgressBarTone = 'accent' | 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export type ProgressBarSize = 'xs' | 'sm' | 'md' | 'lg';

export type ProgressBarRadius = 'none' | 'sm' | 'md' | 'full';

export interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Current determinate value. Omit (or pass `indeterminate`) for indeterminate mode. */
  value?: number;
  /** Minimum value of the progress range. Defaults to `0`. */
  min?: number;
  /** Maximum value of the progress range. Defaults to `100`. */
  max?: number;
  /** Render continuous indeterminate animation and omit `aria-valuenow`. */
  indeterminate?: boolean;
  /** Optional visible label linked to the `progressbar` via `aria-labelledby`. */
  label?: ReactNode;
  /** Display the numeric percentage/formatted value beside the label in determinate mode. */
  showValue?: boolean;
  /** Custom formatter for the visible value readout. */
  formatValue?: (value: number, percent: number) => ReactNode;
  /** Explicit `aria-valuetext` override (or formatter function). */
  valueText?: string | ((value: number, percent: number) => string);
  /** Semantic fill color tone. Defaults to `'accent'`. */
  tone?: ProgressBarTone;
  /** Track height scale. Defaults to `'md'`. */
  size?: ProgressBarSize;
  /** Track and fill border radius. Defaults to `'full'`. */
  radius?: ProgressBarRadius;
  /** Render diagonal stripes across the progress fill. Defaults to `false`. */
  striped?: boolean;
  /** Animate stripes in determinate mode. Defaults to `false`. */
  animated?: boolean;
  /** Smoothly interpolate determinate fill width using motion tokens. Defaults to `true`. */
  smooth?: boolean;
}

export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(
  function ProgressBar(props, ref) {
    const {
      value,
      min = 0,
      max = 100,
      indeterminate: indeterminateProp,
      label,
      showValue = false,
      formatValue,
      valueText,
      tone = 'accent',
      size = 'md',
      radius = 'full',
      striped = false,
      animated = false,
      smooth = true,
      className,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      ...restProps
    } = props;

    const generatedLabelId = useId();
    const hasLabel = label !== undefined && label !== null;

    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;

    const isIndeterminate =
      indeterminateProp !== undefined ? indeterminateProp : value === undefined;

    const rawValue = value !== undefined && Number.isFinite(value) ? value : safeMin;
    const clampedValue = Math.min(safeMax, Math.max(safeMin, rawValue));
    const percent = ((clampedValue - safeMin) / (safeMax - safeMin)) * 100;
    const roundedPercent = Math.round(percent);

    const resolvedValueText = isIndeterminate
      ? undefined
      : typeof valueText === 'function'
        ? valueText(clampedValue, roundedPercent)
        : valueText;

    const formattedReadout = isIndeterminate
      ? null
      : formatValue
        ? formatValue(clampedValue, roundedPercent)
        : `${roundedPercent}%`;

    const showHeader = hasLabel || (showValue && !isIndeterminate);
    const resolvedLabelledBy = ariaLabelledBy ?? (hasLabel ? generatedLabelId : undefined);

    return (
      <div
        ref={ref}
        className={cn(
          'inpsrcl-progress',
          `inpsrcl-progress--${tone}`,
          `inpsrcl-progress--${size}`,
          `inpsrcl-progress--radius-${radius}`,
          className
        )}
        {...restProps}
      >
        {showHeader ? (
          <div className="inpsrcl-progress__header">
            {hasLabel ? (
              <span id={generatedLabelId} className="inpsrcl-progress__label">
                {label}
              </span>
            ) : null}
            {showValue && !isIndeterminate ? (
              <span className="inpsrcl-progress__value">{formattedReadout}</span>
            ) : null}
          </div>
        ) : null}

        <div
          role="progressbar"
          aria-valuemin={safeMin}
          aria-valuemax={safeMax}
          aria-valuenow={isIndeterminate ? undefined : clampedValue}
          aria-valuetext={resolvedValueText}
          aria-label={ariaLabel}
          aria-labelledby={resolvedLabelledBy}
          data-indeterminate={isIndeterminate ? 'true' : undefined}
          className="inpsrcl-progress__track"
        >
          <div
            className={cn(
              'inpsrcl-progress__fill',
              smooth && !isIndeterminate && 'inpsrcl-progress__fill--smooth',
              isIndeterminate && 'inpsrcl-progress__fill--indeterminate',
              striped && 'inpsrcl-progress__fill--striped',
              striped && animated && !isIndeterminate && 'inpsrcl-progress__fill--animated'
            )}
            style={isIndeterminate ? undefined : { width: `${percent}%` }}
          />
        </div>
      </div>
    );
  }
);

ProgressBar.displayName = 'ProgressBar';
