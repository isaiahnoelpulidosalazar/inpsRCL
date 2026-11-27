import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface DebouncedCallback<TArgs extends unknown[]> {
  (...args: TArgs): void;
  /** Cancel any pending debounced invocation. */
  cancel: () => void;
  /** Immediately invoke any pending debounced call and clear the timer. */
  flush: () => void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const normalizedDelay = Math.max(0, delay);
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, normalizedDelay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function useDebouncedCallback<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  delay = 300
): DebouncedCallback<TArgs> {
  const callbackRef = useRef(callback);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingArgsRef = useRef<TArgs | null>(null);

  useIsomorphicLayoutEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      pendingArgsRef.current = null;
    };
  }, []);

  return useMemo<DebouncedCallback<TArgs>>(() => {
    const cancel = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      pendingArgsRef.current = null;
    };

    const flush = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const args = pendingArgsRef.current;
      pendingArgsRef.current = null;
      if (args !== null) {
        callbackRef.current(...args);
      }
    };

    const debounced = ((...args: TArgs) => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
      pendingArgsRef.current = args;
      const normalizedDelay = Math.max(0, delay);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const latestArgs = pendingArgsRef.current;
        pendingArgsRef.current = null;
        if (latestArgs !== null) {
          callbackRef.current(...latestArgs);
        }
      }, normalizedDelay);
    }) as DebouncedCallback<TArgs>;

    debounced.cancel = cancel;
    debounced.flush = flush;

    return debounced;
  }, [delay]);
}
