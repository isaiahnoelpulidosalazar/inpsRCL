import {
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type TransitionEvent,
} from 'react';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { cn } from '../../utils/cn';
import { getElementMotionDurationMs, useIsomorphicLayoutEffect } from '../../utils/motion';
import { mergeRefs } from '../../utils/refs';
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

type ToastEntryState = 'open' | 'closing';

interface RenderedToastEntry {
  record: ToastRecord;
  state: ToastEntryState;
}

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
  entryState: ToastEntryState;
  pauseOnHover: boolean;
  pauseOnFocusWithin: boolean;
  onDismiss: (id: string) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onExitComplete: (id: string) => void;
}

function ToastCard({
  item,
  entryState,
  pauseOnHover,
  pauseOnFocusWithin,
  onDismiss,
  onPause,
  onResume,
  onExitComplete,
}: ToastCardProps) {
  const isClosing = entryState === 'closing';
  const isAssertive = item.status === 'error' || item.status === 'warning';
  const showIcon = item.icon !== false && item.icon !== null;
  const hasAction = item.action !== undefined && item.action !== null && item.action !== false;

  return (
    <div
      className="inpsrcl-toast-slot"
      data-toast-slot-id={item.id}
      data-state={entryState}
      onTransitionEnd={(event: TransitionEvent<HTMLDivElement>) => {
        if (
          isClosing &&
          event.target === event.currentTarget &&
          event.propertyName === 'grid-template-rows'
        ) {
          onExitComplete(item.id);
        }
      }}
    >
      <div className="inpsrcl-toast-slot-inner">
        <div
          role={isClosing ? undefined : isAssertive ? 'alert' : 'status'}
          aria-live={isClosing ? undefined : isAssertive ? 'assertive' : 'polite'}
          aria-atomic={isClosing ? undefined : 'true'}
          aria-hidden={isClosing || undefined}
          data-toast-id={item.id}
          data-status={item.status}
          data-state={entryState}
          data-paused={item.paused ? 'true' : undefined}
          className={cn('inpsrcl-toast', `inpsrcl-toast--status-${item.status}`)}
          onMouseEnter={!isClosing && pauseOnHover ? () => onPause(item.id) : undefined}
          onMouseLeave={!isClosing && pauseOnHover ? () => onResume(item.id) : undefined}
          onFocus={!isClosing && pauseOnFocusWithin ? () => onPause(item.id) : undefined}
          onBlur={
            !isClosing && pauseOnFocusWithin
              ? (event: FocusEvent<HTMLDivElement>) => {
                  const next = event.relatedTarget as Node | null;
                  if (!next || !event.currentTarget.contains(next)) onResume(item.id);
                }
              : undefined
          }
          onKeyDown={
            !isClosing && item.dismissible
              ? (event: KeyboardEvent<HTMLDivElement>) => {
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    onDismiss(item.id);
                  }
                }
              : undefined
          }
        >
          {showIcon ? (
            <span className="inpsrcl-toast__icon" aria-hidden="true">
              {item.icon !== undefined ? (
                item.icon
              ) : (
                <AlertStatusIcon status={item.status === 'neutral' ? 'info' : item.status} />
              )}
            </span>
          ) : null}

          <div className="inpsrcl-toast__content">
            {item.title !== undefined && item.title !== null && item.title !== false ? (
              <div className="inpsrcl-toast__title">{item.title}</div>
            ) : null}
            {item.description !== undefined &&
            item.description !== null &&
            item.description !== false ? (
              <div className="inpsrcl-toast__description">{item.description}</div>
            ) : null}
            {hasAction ? (
              <div className="inpsrcl-toast__actions">
                {isToastActionObject(item.action) ? (
                  <button
                    type="button"
                    className="inpsrcl-toast__action"
                    tabIndex={isClosing ? -1 : undefined}
                    disabled={isClosing}
                    onClick={(event: MouseEvent<HTMLButtonElement>) => {
                      const actionConfig = item.action as ToastAction;
                      actionConfig.onClick(event);
                      if (!event.defaultPrevented && actionConfig.closeOnClick) {
                        onDismiss(item.id);
                      }
                    }}
                  >
                    {item.action.label}
                  </button>
                ) : (
                  item.action
                )}
              </div>
            ) : null}
          </div>

          {item.dismissible ? (
            <button
              type="button"
              className="inpsrcl-toast__dismiss"
              aria-label={item.dismissLabel}
              tabIndex={isClosing ? -1 : undefined}
              disabled={isClosing}
              onClick={() => onDismiss(item.id)}
            >
              <AlertDismissIcon />
            </button>
          ) : null}
        </div>
      </div>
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
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const mergedViewportRef = useMemo(() => mergeRefs(viewportRef, ref), [ref]);
    const exitTimersRef = useRef<Map<string, number>>(new Map());
    const [renderedEntries, setRenderedEntries] = useState<RenderedToastEntry[]>(() =>
      (context?.toasts ?? []).map((record) => ({ record, state: 'open' }))
    );

    const prefersReducedMotion = useReducedMotion();

    useIsomorphicLayoutEffect(() => {
      if (isAutoViewport || !registerViewport) return undefined;
      return registerViewport();
    }, [isAutoViewport, registerViewport]);

    const getSlotMotionMs = useCallback(
      (id: string): number => {
        if (prefersReducedMotion) return 0;
        const container = viewportRef.current;
        if (!container) return 0;
        for (const child of container.children) {
          if (child instanceof HTMLElement && child.dataset.toastSlotId === id) {
            return Math.max(
              getElementMotionDurationMs(child),
              getElementMotionDurationMs(child.querySelector<HTMLElement>('.inpsrcl-toast'))
            );
          }
        }
        return 0;
      },
      [prefersReducedMotion]
    );

    const removeToastEntry = useCallback((id: string) => {
      const timer = exitTimersRef.current.get(id);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        exitTimersRef.current.delete(id);
      }
      setRenderedEntries((prev) => prev.filter((entry) => entry.record.id !== id));
    }, []);

    const activeToasts = context?.toasts;

    useIsomorphicLayoutEffect(() => {
      if (!activeToasts) return;

      const activeMap = new Map<string, ToastRecord>();
      for (const record of activeToasts) {
        activeMap.set(record.id, record);
        const timer = exitTimersRef.current.get(record.id);
        if (timer !== undefined) {
          window.clearTimeout(timer);
          exitTimersRef.current.delete(record.id);
        }
      }

      setRenderedEntries((prev) => {
        const next: RenderedToastEntry[] = [];
        const seen = new Set<string>();

        for (const entry of prev) {
          const id = entry.record.id;
          const live = activeMap.get(id);
          if (live) {
            next.push({ record: live, state: 'open' });
            seen.add(id);
          } else if (entry.state === 'closing' || getSlotMotionMs(id) > 0) {
            next.push({ record: entry.record, state: 'closing' });
            seen.add(id);
          }
        }

        for (const record of activeToasts) {
          if (!seen.has(record.id)) {
            next.push({ record, state: 'open' });
          }
        }

        return next;
      });
    }, [activeToasts, getSlotMotionMs]);

    useEffect(() => {
      if (typeof window === 'undefined') return;
      for (const entry of renderedEntries) {
        const id = entry.record.id;
        if (entry.state !== 'closing' || exitTimersRef.current.has(id)) continue;
        exitTimersRef.current.set(
          id,
          window.setTimeout(() => removeToastEntry(id), getSlotMotionMs(id) + 60)
        );
      }
    }, [getSlotMotionMs, removeToastEntry, renderedEntries]);

    useEffect(() => {
      const timers = exitTimersRef.current;
      return () => {
        for (const timerId of timers.values()) {
          window.clearTimeout(timerId);
        }
        timers.clear();
      };
    }, []);

    if (!context) return null;

    const activePlacement = placementProp ?? context.placement;

    return (
      <Portal container={portalContainer} disabled={disablePortal}>
        <div
          {...restProps}
          ref={mergedViewportRef}
          role="region"
          aria-label={label}
          data-placement={activePlacement}
          data-count={context.toasts.length}
          data-queued-count={context.queuedToasts.length}
          data-inpsrcl-reduced-motion={prefersReducedMotion ? 'reduce' : undefined}
          className={cn(
            'inpsrcl-toast-viewport',
            `inpsrcl-toast-viewport--${activePlacement}`,
            className
          )}
        >
          {renderedEntries.map((entry) => (
            <ToastCard
              key={entry.record.id}
              item={entry.record}
              entryState={entry.state}
              pauseOnHover={context.pauseOnHover}
              pauseOnFocusWithin={context.pauseOnFocusWithin}
              onDismiss={(id) => context.dismiss(id, 'manual')}
              onPause={context.pause}
              onResume={context.resume}
              onExitComplete={removeToastEntry}
            />
          ))}
        </div>
      </Portal>
    );
  }
);

ToastViewport.displayName = 'ToastViewport';
