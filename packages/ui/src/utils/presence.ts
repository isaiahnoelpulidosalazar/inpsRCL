import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ForwardedRef,
  type MouseEvent,
  type RefObject,
  type TransitionEvent,
  type TransitionEventHandler,
} from 'react';
import { useClickOutside } from '../hooks/useClickOutside';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';
import { useReducedMotion } from '../theme/ThemeProvider';
import { getElementMotionDurationMs, useIsomorphicLayoutEffect } from './motion';
import { assignRef } from './refs';

type PresencePhase = 'closed' | 'opening' | 'open' | 'closing';

const DEFAULT_TRANSITION_PROPERTIES = ['opacity', 'transform'];

export function useTransitionPresence<T extends HTMLElement>(
  isOpen: boolean,
  elementOrRef: T | null | RefObject<T | null>,
  transitionProperties: readonly string[] = DEFAULT_TRANSITION_PROPERTIES
) {
  const prefersReducedMotion = useReducedMotion();
  const prevOpenRef = useRef(isOpen);
  const rafRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<PresencePhase>(() => (isOpen ? 'open' : 'closed'));
  const phaseRef = useRef<PresencePhase>(phase);

  const commitPhase = useCallback((next: PresencePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearPendingMotion = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useIsomorphicLayoutEffect(() => {
    const el = elementOrRef && 'current' in elementOrRef ? elementOrRef.current : elementOrRef;
    if (prevOpenRef.current === isOpen) {
      return;
    }
    if (isOpen && !el) {
      return;
    }
    prevOpenRef.current = isOpen;
    clearPendingMotion();

    const durationMs = prefersReducedMotion ? 0 : getElementMotionDurationMs(el);

    if (isOpen) {
      if (durationMs <= 0 || phaseRef.current === 'closing') {
        commitPhase('open');
        return;
      }
      commitPhase('opening');
      if (el) {
        void el.offsetWidth;
      }
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        commitPhase('open');
      });
      return;
    }

    if (durationMs <= 0 || phaseRef.current === 'opening' || phaseRef.current === 'closed') {
      commitPhase('closed');
      return;
    }

    commitPhase('closing');
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      commitPhase('closed');
    }, durationMs + 60);
  }, [clearPendingMotion, commitPhase, elementOrRef, isOpen, prefersReducedMotion]);

  useEffect(() => clearPendingMotion, [clearPendingMotion]);

  const handleTransitionEnd = useCallback(
    (event: TransitionEvent<T>) => {
      if (
        event.target === event.currentTarget &&
        phaseRef.current === 'closing' &&
        (!event.propertyName || transitionProperties.includes(event.propertyName))
      ) {
        clearPendingMotion();
        commitPhase('closed');
      }
    },
    [clearPendingMotion, commitPhase, transitionProperties]
  );

  const effectivePhase: PresencePhase =
    isOpen && phase === 'closed' ? (prefersReducedMotion ? 'open' : 'opening') : phase;
  const attrs = {
    'data-state': isOpen ? ('open' as const) : ('closed' as const),
    'data-presence': effectivePhase,
    'data-inpsrcl-reduced-motion': prefersReducedMotion ? ('reduce' as const) : undefined,
  };
  const bindTransitionEnd = useCallback(
    (onTransitionEnd?: (event: TransitionEvent<T>) => void) => (event: TransitionEvent<T>) => {
      onTransitionEnd?.(event);
      handleTransitionEnd(event);
    },
    [handleTransitionEnd]
  );

  return {
    phase: effectivePhase,
    isMounted: isOpen || effectivePhase !== 'closed',
    isClosing: !isOpen && effectivePhase === 'closing',
    prefersReducedMotion,
    handleTransitionEnd,
    bindTransitionEnd,
    attrs,
  };
}

export function useBackdropDismiss(enabled: boolean, onDismiss: () => void) {
  const pointerDownInsideRef = useRef(false);
  return {
    onMouseDown: (event: MouseEvent<HTMLDivElement>) => {
      pointerDownInsideRef.current = event.target !== event.currentTarget;
    },
    onClick: (event: MouseEvent<HTMLDivElement>) => {
      const startedInside = pointerDownInsideRef.current;
      pointerDownInsideRef.current = false;

      if (!enabled || startedInside || event.target !== event.currentTarget) {
        return;
      }
      onDismiss();
    },
  };
}

export function useDialogLayer<
  R extends string,
  P extends {
    id?: string;
    open: boolean;
    onClose?: (reason: R) => void;
    onOpenChange?: (open: boolean) => void;
    closeOnEscape?: boolean;
    closeOnBackdrop?: boolean;
    lockBodyScroll?: boolean;
    trapFocus?: boolean;
    autoFocus?: boolean;
    restoreFocus?: boolean;
    initialFocusRef?: RefObject<HTMLElement | null>;
    returnFocusTo?: HTMLElement | RefObject<HTMLElement | null> | null;
    role?: 'dialog' | 'alertdialog';
    onTransitionEnd?: TransitionEventHandler<HTMLDivElement>;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
  },
>(prefix: 'modal' | 'drawer', stack: string[], ref: ForwardedRef<HTMLDivElement>, props: P) {
  const {
    id,
    open,
    onClose,
    onOpenChange,
    closeOnEscape = true,
    closeOnBackdrop = true,
    lockBodyScroll = true,
    trapFocus = true,
    autoFocus = true,
    restoreFocus = true,
    initialFocusRef,
    returnFocusTo,
    role = 'dialog',
    onTransitionEnd,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...restProps
  } = props;

  const reactId = useId();
  const dialogId = id ?? `inpsrcl-${prefix}-${reactId}`;
  const titleId = `${dialogId}-title`;
  const descriptionId = `${dialogId}-description`;

  const surfaceRef = useRef<HTMLDivElement>(null);
  const [surfaceNode, setSurfaceNode] = useState<HTMLDivElement | null>(null);
  const [hasTitle, setHasTitle] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);

  const mergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      surfaceRef.current = node;
      setSurfaceNode(node);
      return assignRef(ref, node);
    },
    [ref]
  );
  const presence = useTransitionPresence(open, surfaceNode);

  const requestClose = useCallback(
    (reason: R) => {
      if (!open) {
        return;
      }
      onClose?.(reason);
      onOpenChange?.(false);
    },
    [onClose, onOpenChange, open]
  );

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    stack.push(dialogId);
    return () => {
      const idx = stack.lastIndexOf(dialogId);
      if (idx !== -1) {
        stack.splice(idx, 1);
      }
    };
  }, [dialogId, open, stack]);

  useLockBodyScroll({
    enabled: presence.isMounted && lockBodyScroll,
  });

  useFocusTrap(surfaceRef, {
    enabled: presence.isMounted && trapFocus && surfaceNode !== null,
    initialFocusRef,
    autoFocus,
    restoreFocus,
    returnFocusTo,
  });

  useEscapeKey(
    (event) => {
      if (stack[stack.length - 1] === dialogId) {
        event.preventDefault();
        requestClose('escape' as R);
      }
    },
    {
      enabled: open && closeOnEscape,
      preventDefault: false,
    }
  );

  const backdropDismissProps = useBackdropDismiss(closeOnBackdrop, () =>
    requestClose('backdrop' as R)
  );
  const backdropProps = {
    ...presence.attrs,
    ...backdropDismissProps,
  };

  const surfaceProps = {
    ...restProps,
    ref: mergedRef,
    id: dialogId,
    role,
    'aria-modal': 'true' as const,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy ?? (!ariaLabel && hasTitle ? titleId : undefined),
    'aria-describedby': ariaDescribedBy ?? (hasDescription ? descriptionId : undefined),
    ...presence.attrs,
    onTransitionEnd: presence.bindTransitionEnd(onTransitionEnd),
  };

  return {
    presence,
    open,
    titleId,
    descriptionId,
    setHasTitle,
    setHasDescription,
    requestClose,
    backdropProps,
    surfaceProps,
  };
}

export function useHeaderMeta(
  ctx: {
    setHasTitle: (mounted: boolean) => void;
    setHasDescription: (mounted: boolean) => void;
  } | null,
  registersTitle: boolean,
  hasSubtitle: boolean
) {
  useEffect(() => {
    if (!ctx) {
      return undefined;
    }
    ctx.setHasTitle(registersTitle);
    return () => {
      ctx.setHasTitle(false);
    };
  }, [ctx, registersTitle]);

  useEffect(() => {
    if (!ctx) {
      return undefined;
    }
    ctx.setHasDescription(hasSubtitle);
    return () => {
      ctx.setHasDescription(false);
    };
  }, [ctx, hasSubtitle]);
}

export function useFloatingDismiss(
  enabled: boolean,
  closeOnClickOutside: boolean,
  closeOnEscape: boolean,
  surfaceRef: RefObject<HTMLElement | null>,
  triggerRef: RefObject<HTMLElement | null> | undefined,
  anchorRef: RefObject<HTMLElement | null> | undefined,
  onClickOutside: () => void,
  onEscape: () => void
) {
  const targets = useMemo(() => {
    const list: Array<RefObject<HTMLElement | null>> = [surfaceRef];
    if (triggerRef) {
      list.push(triggerRef);
    }
    if (anchorRef) {
      list.push(anchorRef);
    }
    return list;
  }, [anchorRef, surfaceRef, triggerRef]);

  useClickOutside(targets, onClickOutside, {
    enabled: enabled && closeOnClickOutside,
  });

  useEscapeKey(onEscape, {
    enabled: enabled && closeOnEscape,
    capture: true,
    preventDefault: true,
  });
}
