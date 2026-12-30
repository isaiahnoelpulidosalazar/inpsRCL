import {
  forwardRef,
  useCallback,
  useId,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { AlertDismissIcon, AlertStatusIcon, type AlertStatus } from './alertIcons';

export type CalloutStatus = AlertStatus;
export type CalloutVariant = 'left-accent' | 'subtle' | 'outline';
export type CalloutSize = 'sm' | 'md' | 'lg';

export interface CalloutProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Semantic callout status. Defaults to `'info'`. */
  status?: CalloutStatus;
  /** Visual surface treatment. Defaults to `'left-accent'`. */
  variant?: CalloutVariant;
  /** Padding and typography density. Defaults to `'md'`. */
  size?: CalloutSize;
  /** Shrink to inline-flex width to sit alongside text or inline layouts. Defaults to `false`. */
  inline?: boolean;
  /** Optional callout heading linked via `aria-labelledby`. */
  title?: ReactNode;
  /** Optional body description rendered inside the callout content area. */
  description?: ReactNode;
  /** Custom leading icon element, or `false`/`null` to suppress the default status icon. */
  icon?: ReactNode | false;
  /** Optional action controls rendered alongside or below the callout message. */
  actions?: ReactNode;
  /** Show the dismiss button. Defaults to `true` when `onDismiss`, `onOpenChange`, or `open` is provided. */
  dismissible?: boolean;
  /** Controlled visibility state. */
  open?: boolean;
  /** Initial visibility state for uncontrolled dismissal. Defaults to `true`. */
  defaultOpen?: boolean;
  /** Callback fired when visibility changes via dismissal. */
  onOpenChange?: (open: boolean) => void;
  /** Callback fired when the dismiss button is activated. */
  onDismiss?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Accessible `aria-label` for the dismiss button. Defaults to `'Dismiss callout'`. */
  dismissLabel?: string;
}

export const Callout = forwardRef<HTMLDivElement, CalloutProps>(function Callout(props, ref) {
  const {
    status = 'info',
    variant = 'left-accent',
    size = 'md',
    inline = false,
    title,
    description,
    icon,
    actions,
    dismissible,
    open,
    defaultOpen = true,
    onOpenChange,
    onDismiss,
    dismissLabel = 'Dismiss callout',
    role = 'note',
    className,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...restProps
  } = props;

  const reactId = useId();
  const titleId = `inpsrcl-callout-title-${reactId}`;
  const descriptionId = `inpsrcl-callout-desc-${reactId}`;

  const [isOpen, setIsOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const handleDismiss = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      onDismiss?.(event);
      if (event.defaultPrevented) {
        return;
      }
      setIsOpen(false);
    },
    [onDismiss, setIsOpen]
  );

  if (!isOpen) {
    return null;
  }

  const hasTitle = title !== undefined && title !== null && title !== false;
  const hasDescription = description !== undefined && description !== null && description !== false;
  const hasChildren = children !== undefined && children !== null && children !== false;
  const hasBody = hasDescription || hasChildren;
  const showIcon = icon !== false && icon !== null;
  const showDismiss =
    dismissible ?? Boolean(onDismiss || onOpenChange || open !== undefined || !defaultOpen);

  const resolvedAriaLabelledBy = ariaLabelledBy ?? (!ariaLabel && hasTitle ? titleId : undefined);
  const resolvedAriaDescribedBy =
    ariaDescribedBy ?? (hasTitle && hasBody ? descriptionId : undefined);

  return (
    <div
      {...restProps}
      ref={ref}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={resolvedAriaLabelledBy}
      aria-describedby={resolvedAriaDescribedBy}
      data-status={status}
      data-variant={variant}
      data-inline={inline ? 'true' : undefined}
      className={cn(
        'inpsrcl-callout',
        `inpsrcl-alert--status-${status}`,
        `inpsrcl-alert--variant-${variant}`,
        `inpsrcl-alert--size-${size}`,
        inline && 'inpsrcl-callout--inline',
        className
      )}
    >
      {showIcon ? (
        <span className="inpsrcl-alert__icon" aria-hidden="true">
          {icon !== undefined ? icon : <AlertStatusIcon status={status} />}
        </span>
      ) : null}

      <div className="inpsrcl-alert__content">
        {hasTitle ? (
          <div id={titleId} className="inpsrcl-alert__title">
            {title}
          </div>
        ) : null}

        {hasBody ? (
          <div id={hasTitle ? descriptionId : undefined} className="inpsrcl-alert__description">
            {hasDescription ? (
              <div className="inpsrcl-alert__description-text">{description}</div>
            ) : null}
            {hasChildren ? children : null}
          </div>
        ) : null}
      </div>

      {actions !== undefined && actions !== null && actions !== false ? (
        <div className="inpsrcl-alert__actions">{actions}</div>
      ) : null}

      {showDismiss ? (
        <button
          type="button"
          className="inpsrcl-alert__dismiss"
          aria-label={dismissLabel}
          onClick={handleDismiss}
        >
          <AlertDismissIcon />
        </button>
      ) : null}
    </div>
  );
});

Callout.displayName = 'Callout';
