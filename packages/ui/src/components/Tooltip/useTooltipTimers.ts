import { useCallback, useEffect, useRef } from 'react';

export function useTooltipTimers({
  isDisabled,
  setIsOpenState,
}: {
  isDisabled: boolean;
  setIsOpenState: (next: boolean) => void;
}) {
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleOpen = useCallback(
    (delay: number) => {
      if (isDisabled) {
        return;
      }

      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      if (delay <= 0) {
        setIsOpenState(true);
        return;
      }

      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        setIsOpenState(true);
      }, delay);
    },
    [isDisabled, setIsOpenState]
  );

  const scheduleClose = useCallback(
    (delay: number) => {
      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (delay <= 0) {
        setIsOpenState(false);
        return;
      }

      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null;
        setIsOpenState(false);
      }, delay);
    },
    [setIsOpenState]
  );

  const closeImmediately = useCallback(() => {
    clearTimers();
    setIsOpenState(false);
  }, [clearTimers, setIsOpenState]);

  useEffect(() => {
    if (isDisabled) {
      clearTimers();
    }
  }, [clearTimers, isDisabled]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  return {
    scheduleOpen,
    scheduleClose,
    closeImmediately,
  };
}
