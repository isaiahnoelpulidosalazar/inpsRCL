import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface UseThrottleOptions {
  /** Emit immediately on the leading edge when the interval has elapsed. Defaults to `true`. */
  leading?: boolean;
  /** Emit the latest queued value after the remaining interval elapses. Defaults to `true`. */
  trailing?: boolean;
}

export interface ThrottledCallback<TArgs extends unknown[]> {
  (...args: TArgs): void;
  /** Cancel any scheduled trailing invocation. */
  cancel: () => void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useThrottle<T>(value: T, interval = 200, options: UseThrottleOptions = {}): T {
  const { leading = true, trailing = true } = options;
  const [throttledValue, setThrottledValue] = useState<T>(value);

  const mountedRef = useRef(false);
  const prevValueRef = useRef<T>(value);
  const latestValueRef = useRef<T>(value);
  const lastExecutedRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    latestValueRef.current = value;

    if (!mountedRef.current) {
      mountedRef.current = true;
      prevValueRef.current = value;
      lastExecutedRef.current = Date.now();
      return;
    }

    if (Object.is(prevValueRef.current, value)) {
      return;
    }
    prevValueRef.current = value;

    const normalizedInterval = Math.max(0, interval);
    const now = Date.now();
    const lastExecuted = lastExecutedRef.current ?? now;
    const elapsed = now - lastExecuted;
    const remaining = Math.max(0, normalizedInterval - elapsed);

    if (remaining === 0 && leading) {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        lastExecutedRef.current = Date.now();
        setThrottledValue(latestValueRef.current);
      }, 0);
      return;
    }

    if (trailing && timerRef.current === null) {
      const waitMs = remaining === 0 ? normalizedInterval : remaining;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        lastExecutedRef.current = Date.now();
        setThrottledValue(latestValueRef.current);
      }, waitMs);
    }
  }, [value, interval, leading, trailing]);

  return throttledValue;
}

export function useThrottledCallback<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  interval = 200,
  options: UseThrottleOptions = {}
): ThrottledCallback<TArgs> {
  const { leading = true, trailing = true } = options;

  const callbackRef = useRef(callback);
  const lastExecutedRef = useRef<number | null>(null);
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

  return useMemo<ThrottledCallback<TArgs>>(() => {
    const cancel = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      pendingArgsRef.current = null;
    };

    const throttled = ((...args: TArgs) => {
      const normalizedInterval = Math.max(0, interval);
      const now = nowMs();
      const lastExecuted = lastExecutedRef.current;
      const elapsed = lastExecuted === null ? normalizedInterval : now - lastExecuted;

      if (elapsed >= normalizedInterval) {
        if (timerRef.current !== null) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        pendingArgsRef.current = null;

        if (leading) {
          lastExecutedRef.current = now;
          callbackRef.current(...args);
          return;
        }

        if (trailing) {
          lastExecutedRef.current = now;
          pendingArgsRef.current = args;
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            lastExecutedRef.current = nowMs();
            const trailingArgs = pendingArgsRef.current;
            pendingArgsRef.current = null;
            if (trailingArgs !== null) {
              callbackRef.current(...trailingArgs);
            }
          }, normalizedInterval);
        }
        return;
      }

      if (trailing) {
        pendingArgsRef.current = args;
        if (timerRef.current === null) {
          const remaining = Math.max(0, normalizedInterval - elapsed);
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            lastExecutedRef.current = nowMs();
            const trailingArgs = pendingArgsRef.current;
            pendingArgsRef.current = null;
            if (trailingArgs !== null) {
              callbackRef.current(...trailingArgs);
            }
          }, remaining);
        }
      }
    }) as ThrottledCallback<TArgs>;

    throttled.cancel = cancel;

    return throttled;
  }, [interval, leading, trailing]);
}

function nowMs(): number {
  return Date.now();
}
