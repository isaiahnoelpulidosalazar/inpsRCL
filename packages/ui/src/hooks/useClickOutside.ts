import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

export type ClickOutsideTarget<T extends HTMLElement = HTMLElement> =
  RefObject<T | null> | ReadonlyArray<RefObject<HTMLElement | null>>;

export type ClickOutsideEventType =
  'pointerdown' | 'mousedown' | 'mouseup' | 'click' | 'touchstart';

export type ClickOutsideHandler = (event: Event) => void;

export interface UseClickOutsideOptions {
  /** Whether the outside-click listener is active. Defaults to `true`. */
  enabled?: boolean;
  /** DOM event type to listen for. Defaults to `'pointerdown'`. */
  eventType?: ClickOutsideEventType;
  /** Whether to listen during the capture phase. Defaults to `true`. */
  capture?: boolean;
  /** Document instance to attach the listener to. Defaults to global `document`. */
  targetDocument?: Document | null;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function isTargetInsideRefs(target: ClickOutsideTarget, event: Event): boolean {
  const eventTarget = event.target;
  if (!(eventTarget instanceof Node)) {
    return false;
  }

  const refs = Array.isArray(target) ? target : [target];
  const composedPath = typeof event.composedPath === 'function' ? event.composedPath() : [];

  return refs.some((ref) => {
    const element = ref.current;
    if (!element) {
      return false;
    }

    return (
      element === eventTarget || element.contains(eventTarget) || composedPath.includes(element)
    );
  });
}

export function useClickOutside<T extends HTMLElement = HTMLElement>(
  target: ClickOutsideTarget<T>,
  handler: ClickOutsideHandler,
  options: UseClickOutsideOptions = {}
): void {
  const { enabled = true, eventType = 'pointerdown', capture = true, targetDocument } = options;

  const targetRef = useRef<ClickOutsideTarget<T>>(target);
  const handlerRef = useRef<ClickOutsideHandler>(handler);

  useIsomorphicLayoutEffect(() => {
    targetRef.current = target;
  }, [target]);

  useIsomorphicLayoutEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const doc =
      targetDocument === undefined
        ? typeof document !== 'undefined'
          ? document
          : null
        : targetDocument;
    if (!doc) {
      return undefined;
    }

    const handleOutsideEvent = (event: Event) => {
      if (isTargetInsideRefs(targetRef.current, event)) {
        return;
      }

      handlerRef.current(event);
    };

    doc.addEventListener(eventType, handleOutsideEvent, { capture });

    return () => {
      doc.removeEventListener(eventType, handleOutsideEvent, { capture });
    };
  }, [enabled, eventType, capture, targetDocument]);
}
