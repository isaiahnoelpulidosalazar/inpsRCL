import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
  type TransitionEvent,
} from 'react';
import { useReducedMotion } from '../theme/ThemeProvider';
import { getElementMotionDurationMs, useIsomorphicLayoutEffect } from './motion';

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

  return {
    phase: effectivePhase,
    isMounted: isOpen || effectivePhase !== 'closed',
    isClosing: !isOpen && effectivePhase === 'closing',
    prefersReducedMotion,
    handleTransitionEnd,
  };
}
