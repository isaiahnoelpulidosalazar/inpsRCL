import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

export interface UseFocusTrapOptions {
  /** Whether the focus trap is active. Defaults to `true`. */
  enabled?: boolean;
  /** Optional element ref inside the container to focus upon activation. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Whether to move focus into the container when the trap activates. Defaults to `true`. */
  autoFocus?: boolean;
  /** Whether to restore focus to the previously focused element on deactivation/unmount. Defaults to `true`. */
  restoreFocus?: boolean;
  /** Explicit element or ref to receive focus when the trap deactivates. */
  returnFocusTo?: HTMLElement | RefObject<HTMLElement | null> | null;
  /** Document instance to query activeElement and attach listeners. Defaults to global `document`. */
  targetDocument?: Document | null;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  'iframe',
  'object',
  'embed',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const activeTrapStack: HTMLElement[] = [];

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function isElementVisibleAndFocusable(element: HTMLElement): boolean {
  if (element.matches(':disabled')) {
    return false;
  }

  if (element.closest('[hidden], [inert]')) {
    return false;
  }

  if (element.hasAttribute('tabindex') && element.tabIndex < 0) {
    return false;
  }

  const view = element.ownerDocument.defaultView;
  if (view) {
    const style = view.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
  }

  return true;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter(isElementVisibleAndFocusable);
}

function resolveReturnTarget(
  explicitTarget: HTMLElement | RefObject<HTMLElement | null> | null | undefined,
  fallbackTarget: HTMLElement | null
): HTMLElement | null {
  if (explicitTarget) {
    if ('current' in explicitTarget) {
      return explicitTarget.current ?? fallbackTarget;
    }
    return explicitTarget;
  }

  return fallbackTarget;
}

export function useFocusTrap<T extends HTMLElement = HTMLElement>(
  containerRef: RefObject<T | null>,
  options: UseFocusTrapOptions = {}
): void {
  const {
    enabled = true,
    initialFocusRef,
    autoFocus = true,
    restoreFocus = true,
    returnFocusTo,
    targetDocument,
  } = options;

  const initialFocusRefHolder = useRef(initialFocusRef);
  const restoreFocusRef = useRef(restoreFocus);
  const returnFocusToRef = useRef(returnFocusTo);

  useIsomorphicLayoutEffect(() => {
    initialFocusRefHolder.current = initialFocusRef;
  }, [initialFocusRef]);

  useIsomorphicLayoutEffect(() => {
    restoreFocusRef.current = restoreFocus;
  }, [restoreFocus]);

  useIsomorphicLayoutEffect(() => {
    returnFocusToRef.current = returnFocusTo;
  }, [returnFocusTo]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    const doc =
      targetDocument === undefined
        ? (container.ownerDocument ?? (typeof document !== 'undefined' ? document : null))
        : targetDocument;
    if (!doc) {
      return undefined;
    }

    const previouslyFocused = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;

    let addedTemporaryTabIndex = false;
    const ensureContainerFocus = () => {
      if (!container.hasAttribute('tabindex')) {
        container.setAttribute('tabindex', '-1');
        addedTemporaryTabIndex = true;
      }
      container.focus({ preventScroll: true });
    };

    activeTrapStack.push(container);

    if (autoFocus) {
      const explicitInitial = initialFocusRefHolder.current?.current ?? null;
      if (explicitInitial && container.contains(explicitInitial)) {
        explicitInitial.focus({ preventScroll: true });
      } else if (!container.contains(doc.activeElement)) {
        const focusable = getFocusableElements(container);
        if (focusable.length > 0) {
          focusable[0]?.focus({ preventScroll: true });
        } else {
          ensureContainerFocus();
        }
      }
    }

    const isTopmostTrap = () => activeTrapStack[activeTrapStack.length - 1] === container;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopmostTrap()) {
        return;
      }

      if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      const focusable = getFocusableElements(container);
      if (focusable.length === 0) {
        event.preventDefault();
        ensureContainerFocus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;

      if (event.shiftKey) {
        if (
          !activeElement ||
          !container.contains(activeElement) ||
          activeElement === container ||
          activeElement === first
        ) {
          event.preventDefault();
          last?.focus({ preventScroll: true });
        }
        return;
      }

      if (
        !activeElement ||
        !container.contains(activeElement) ||
        activeElement === container ||
        activeElement === last
      ) {
        event.preventDefault();
        first?.focus({ preventScroll: true });
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (!isTopmostTrap()) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Node) || container.contains(target)) {
        return;
      }

      const focusable = getFocusableElements(container);
      if (focusable.length > 0) {
        focusable[0]?.focus({ preventScroll: true });
      } else {
        ensureContainerFocus();
      }
    };

    doc.addEventListener('keydown', handleKeyDown, { capture: true });
    doc.addEventListener('focusin', handleFocusIn);

    return () => {
      const index = activeTrapStack.lastIndexOf(container);
      if (index !== -1) {
        activeTrapStack.splice(index, 1);
      }

      doc.removeEventListener('keydown', handleKeyDown, { capture: true });
      doc.removeEventListener('focusin', handleFocusIn);

      if (addedTemporaryTabIndex) {
        container.removeAttribute('tabindex');
      }

      if (restoreFocusRef.current) {
        const returnTarget = resolveReturnTarget(returnFocusToRef.current, previouslyFocused);
        if (returnTarget && returnTarget.isConnected) {
          returnTarget.focus({ preventScroll: true });
        }
      }
    };
  }, [enabled, containerRef, autoFocus, targetDocument]);
}
