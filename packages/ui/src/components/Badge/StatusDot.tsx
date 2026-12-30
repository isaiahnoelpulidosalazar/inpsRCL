import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type StatusDotStatus =
  | 'online'
  | 'offline'
  | 'away'
  | 'busy'
  | 'info'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral';

export type StatusDotSize = 'sm' | 'md' | 'lg';

export interface StatusDotProps extends HTMLAttributes<HTMLSpanElement> {
  /** Semantic status color. Defaults to `'neutral'`. */
  status?: StatusDotStatus;
  /** Visual diameter of the dot. Defaults to `'md'`. */
  size?: StatusDotSize;
  /** Enable a subtle animated pulse ring around the dot. Defaults to `false`. */
  pulse?: boolean;
  /** Optional visible label rendered beside the indicator dot (alternative to `children`). */
  label?: ReactNode;
  /** Optional visible label rendered beside the indicator dot. */
  children?: ReactNode;
}

export const StatusDot = forwardRef<HTMLSpanElement, StatusDotProps>(function StatusDot(
  {
    status = 'neutral',
    size = 'md',
    pulse = false,
    label,
    children,
    className,
    role,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-hidden': ariaHidden,
    ...restProps
  },
  ref
) {
  const visibleLabel = children ?? label;
  const hasVisibleLabel = visibleLabel !== undefined && visibleLabel !== null;
  const hasAriaName = Boolean(ariaLabel || ariaLabelledBy);

  const resolvedRole = role ?? (!hasVisibleLabel && hasAriaName ? 'img' : undefined);
  const resolvedAriaHidden = ariaHidden ?? (!hasVisibleLabel && !hasAriaName ? true : undefined);

  return (
    <span
      ref={ref}
      role={resolvedRole}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-hidden={resolvedAriaHidden}
      className={cn(
        'inpsrcl-status-dot',
        `inpsrcl-status-dot--${status}`,
        `inpsrcl-status-dot--${size}`,
        pulse && 'inpsrcl-status-dot--pulse',
        className
      )}
      {...restProps}
    >
      <span className="inpsrcl-status-dot__indicator" aria-hidden="true" />
      {hasVisibleLabel ? <span className="inpsrcl-status-dot__label">{visibleLabel}</span> : null}
    </span>
  );
});

StatusDot.displayName = 'StatusDot';
