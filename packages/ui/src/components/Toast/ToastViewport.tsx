import {
  forwardRef,
  isValidElement,
  useContext,
  useEffect,
  useLayoutEffect,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { AlertDismissIcon, AlertStatusIcon } from '../Alert/alertIcons';
import {
  ToastContext,
  type ToastAction,
  type ToastPlacement,
  type ToastRecord,
} from './ToastContext';

export interface ToastViewportProps extends HTMLAttributes<HTMLDivElement> {
  /** Screen corner/edge placement for stacked notifications. Defaults to `ToastProvider`'s `placement`. */
  placement?: ToastPlacement;
  /** Accessible `aria-label` describing the notifications region. Defaults to `'Notifications'`. */
  label?: string;
  /** Custom mount target passed to `Portal`. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Render inline instead of mounting into a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
  /** Internal flag used when `ToastProvider` renders its automatic fallback viewport. */
  isAutoViewport?: boolean;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function isToastActionObject(value: unknown): value is ToastAction {
  return (
    typeof value === 'object' &&
    value !== null &&
    !isValidElement(value) &&
    'label' in value &&
    'onClick' in value &&
    typeof (value as ToastAction).onClick === 'function'
  );
}

interface ToastCardProps {
  item: ToastRecord;
  pauseOnHover: boolean;
  pauseOnFocusWithin: boolean;
  onDismiss: (id: string) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
}

function ToastCard({
  item,
  pauseOnHover,
  pauseOnFocusWithin,
  onDismiss,
  onPause,
  onResume,
}: ToastCardProps) {
  const isAssertive = item.status === 'error' || item.status === 'warning';
  const showIcon = item.icon !== false && item.icon !== null;
  const hasTitle = item.title !== undefined && item.title !== null && item.title !== false;
  const hasDescription =
    item.description !== undefined && item.description !== null && item.description !== false;

  const handleMouseEnter = () => {
    if (pauseOnHover) {
      onPause(item.id);
    }
  };

  const handleMouseLeave = () => {
    if (pauseOnHover) {
      onResume(item.id);
    }
  };

  const handleFocus = () => {
    if (pauseOnFocusWithin) {
      onPause(item.id);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!pauseOnFocusWithin) {
      return;
    }
    const nextFocused = event.relatedTarget as Node | null;
    if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
      onResume(item.id);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && item.dismissible) {
      event.stopPropagation();
      onDismiss(item.id);
    }
  };

  const renderAction = () => {
    if (item.action === undefined || item.action === null || item.action === false) {
      return null;
    }

    if (isToastActionObject(item.action)) {
      const actionConfig = item.action;
      return (
        <div className="insrcl-toast__actions">
          <button
            type="button"
            className="insrcl-toast__action"
            onClick={(event: MouseEvent<HTMLButtonElement>) => {
              actionConfig.onClick(event);
              if (!event.defaultPrevented && actionConfig.closeOnClick) {
                onDismiss(item.id);
              }
            }}
          >
            {actionConfig.label}
          </button>
        </div>
      );
    }

    return <div className="insrcl-toast__actions">{item.action}</div>;
  };

  return (
    <div
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      aria-atomic="true"
      data-toast-id={item.id}
      data-status={item.status}
      data-paused={item.paused ? 'true' : undefined}
      className={cn('insrcl-toast', `insrcl-toast--status-${item.status}`)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      {showIcon ? (
        <span className="insrcl-toast__icon" aria-hidden="true">
          {item.icon !== undefined ? (
            item.icon
          ) : (
            <AlertStatusIcon status={item.status === 'neutral' ? 'info' : item.status} />
          )}
        </span>
      ) : null}

      <div className="insrcl-toast__content">
        {hasTitle ? <div className="insrcl-toast__title">{item.title}</div> : null}
        {hasDescription ? (
          <div className="insrcl-toast__description">{item.description}</div>
        ) : null}
        {renderAction()}
      </div>

      {item.dismissible ? (
        <button
          type="button"
          className="insrcl-toast__dismiss"
          aria-label={item.dismissLabel}
          onClick={() => onDismiss(item.id)}
        >
          <AlertDismissIcon />
        </button>
      ) : null}
    </div>
  );
}

export const ToastViewport = forwardRef<HTMLDivElement, ToastViewportProps>(
  function ToastViewport(props, ref) {
    const context = useContext(ToastContext);
    const {
      placement: placementProp,
      label = 'Notifications',
      portalContainer,
      disablePortal = false,
      isAutoViewport = false,
      className,
      ...restProps
    } = props;

    const registerViewport = context?.registerViewport;

    useIsomorphicLayoutEffect(() => {
      if (isAutoViewport || !registerViewport) {
        return undefined;
      }
      return registerViewport();
    }, [isAutoViewport, registerViewport]);

    if (!context) {
      return null;
    }

    const activePlacement = placementProp ?? context.placement;

    return (
      <Portal container={portalContainer} disabled={disablePortal}>
        <div
          {...restProps}
          ref={ref}
          role="region"
          aria-label={label}
          data-placement={activePlacement}
          data-count={context.toasts.length}
          data-queued-count={context.queuedToasts.length}
          className={cn(
            'insrcl-toast-viewport',
            `insrcl-toast-viewport--${activePlacement}`,
            className
          )}
        >
          {context.toasts.map((item) => (
            <ToastCard
              key={item.id}
              item={item}
              pauseOnHover={context.pauseOnHover}
              pauseOnFocusWithin={context.pauseOnFocusWithin}
              onDismiss={(id) => context.dismiss(id, 'manual')}
              onPause={context.pause}
              onResume={context.resume}
            />
          ))}
        </div>
      </Portal>
    );
  }
);

ToastViewport.displayName = 'ToastViewport';
