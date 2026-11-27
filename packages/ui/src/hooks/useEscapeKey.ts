import { useEffect, useLayoutEffect, useRef } from 'react';

export type EscapeKeyEventType = 'keydown' | 'keyup';

export type EscapeKeyHandler = (event: KeyboardEvent) => void;

export interface UseEscapeKeyOptions {
  /** Whether the Escape key listener is active. Defaults to `true`. */
  enabled?: boolean;
  /** Keyboard event type to listen for. Defaults to `'keydown'`. */
  eventType?: EscapeKeyEventType;
  /** Whether to listen during the capture phase. Defaults to `false`. */
  capture?: boolean;
  /** Whether to call `event.preventDefault()` when Escape is handled. Defaults to `false`. */
  preventDefault?: boolean;
  /** Whether to call `event.stopPropagation()` when Escape is handled. Defaults to `false`. */
  stopPropagation?: boolean;
  /** Skip calling handler if `event.defaultPrevented` is already true. Defaults to `true`. */
  ignoreDefaultPrevented?: boolean;
  /** Document or element target to attach the listener to. Defaults to global `document`. */
  target?: Document | HTMLElement | null;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useEscapeKey(handler: EscapeKeyHandler, options: UseEscapeKeyOptions = {}): void {
  const {
    enabled = true,
    eventType = 'keydown',
    capture = false,
    preventDefault = false,
    stopPropagation = false,
    ignoreDefaultPrevented = true,
    target,
  } = options;

  const handlerRef = useRef<EscapeKeyHandler>(handler);

  useIsomorphicLayoutEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const eventTarget =
      target === undefined ? (typeof document !== 'undefined' ? document : null) : target;

    if (!eventTarget) {
      return undefined;
    }

    const handleKeyEvent = (event: Event) => {
      if (!(event instanceof KeyboardEvent)) {
        return;
      }

      if (event.key !== 'Escape' && event.key !== 'Esc') {
        return;
      }

      if (event.isComposing) {
        return;
      }

      if (ignoreDefaultPrevented && event.defaultPrevented) {
        return;
      }

      if (preventDefault) {
        event.preventDefault();
      }

      if (stopPropagation) {
        event.stopPropagation();
      }

      handlerRef.current(event);
    };

    eventTarget.addEventListener(eventType, handleKeyEvent, { capture });

    return () => {
      eventTarget.removeEventListener(eventType, handleKeyEvent, { capture });
    };
  }, [
    enabled,
    eventType,
    capture,
    preventDefault,
    stopPropagation,
    ignoreDefaultPrevented,
    target,
  ]);
}
