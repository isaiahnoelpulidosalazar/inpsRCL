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

export type { AlertStatus };

export type AlertVariant = 'subtle' | 'solid' | 'outline' | 'left-accent';
export type AlertSize = 'sm' | 'md' | 'lg';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Semantic feedback status. Defaults to `'info'`. */
  status?: AlertStatus;
  /** Visual surface presentation. Defaults to `'subtle'`. */
  variant?: AlertVariant;
  /** Padding and typography density. Defaults to `'md'`. */
  size?: AlertSize;
  /** Render as a full-width, square-edged top/section banner. Defaults to `false`. */
  banner?: boolean;
  /** Optional heading displayed above the alert body and linked via `aria-labelledby`. */
  title?: ReactNode;
  /** Optional body description rendered inside the alert content area. */
  description?: ReactNode;
  /** Custom leading icon element, or `false`/`null` to suppress the default status icon. */
  icon?: ReactNode | false;
  /** Optional trailing or inline action controls (e.g., retry or undo buttons). */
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
  /** Accessible `aria-label` for the dismiss button. Defaults to `'Dismiss alert'`. */
  dismissLabel?: string;
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(props, ref) {
  const {
    status = 'info',
    variant = 'subtle',
    size = 'md',
    banner = false,
    title,
    description,
    icon,
    actions,
    dismissible,
    open,
    defaultOpen = true,
    onOpenChange,
    onDismiss,
    dismissLabel = 'Dismiss alert',
    role = 'alert',
    className,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...restProps
  } = props;

  const reactId = useId();
  const titleId = `inpsrcl-alert-title-${reactId}`;
  const descriptionId = `inpsrcl-alert-desc-${reactId}`;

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
      data-banner={banner ? 'true' : undefined}
      className={cn(
        'inpsrcl-alert',
        `inpsrcl-alert--status-${status}`,
        `inpsrcl-alert--variant-${variant}`,
        `inpsrcl-alert--size-${size}`,
        banner && 'inpsrcl-alert--banner',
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

Alert.displayName = 'Alert';
