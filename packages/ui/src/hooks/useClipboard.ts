import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface UseClipboardOptions {
  /** Duration in milliseconds before `copied` resets to `false`. Set to `0` to disable auto-reset. Defaults to `2000`. */
  timeout?: number;
  /** Callback invoked after a successful clipboard write. */
  onCopy?: (value: string) => void;
  /** Callback invoked when writing to the clipboard fails. */
  onError?: (error: Error) => void;
}

export interface UseClipboardReturn {
  /** Whether a recent copy succeeded within the active `timeout` window. */
  copied: boolean;
  /** Most recently copied string value, or `null` if none / reset. */
  value: string | null;
  /** Error from the most recent failed copy attempt, or `null`. */
  error: Error | null;
  /** Asynchronously writes `text` to `navigator.clipboard`. Returns `true` on success, `false` on error. */
  copy: (text: string) => Promise<boolean>;
  /** Clears `copied`, `value`, `error`, and any active reset timer. */
  reset: () => void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function normalizeError(err: unknown): Error {
  if (err instanceof Error) {
    return err;
  }
  return new Error(typeof err === 'string' ? err : 'Failed to copy to clipboard');
}

export function useClipboard(options: UseClipboardOptions = {}): UseClipboardReturn {
  const { timeout = 2000, onCopy, onError } = options;

  const [copied, setCopied] = useState(false);
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const onCopyRef = useRef(onCopy);
  const onErrorRef = useRef(onError);

  useIsomorphicLayoutEffect(() => {
    onCopyRef.current = onCopy;
  }, [onCopy]);

  useIsomorphicLayoutEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const clearResetTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearResetTimer();
    };
  }, [clearResetTimer]);

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    clearResetTimer();
    setCopied(false);
    setValue(null);
    setError(null);
  }, [clearResetTimer]);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      const requestId = ++requestIdRef.current;
      clearResetTimer();

      try {
        if (
          typeof navigator === 'undefined' ||
          !navigator.clipboard ||
          typeof navigator.clipboard.writeText !== 'function'
        ) {
          throw new Error('Clipboard API is unavailable in this environment');
        }

        await navigator.clipboard.writeText(text);

        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return false;
        }

        setCopied(true);
        setValue(text);
        setError(null);
        onCopyRef.current?.(text);

        if (timeout > 0 && Number.isFinite(timeout)) {
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            if (isMountedRef.current && requestId === requestIdRef.current) {
              setCopied(false);
            }
          }, timeout);
        }

        return true;
      } catch (err) {
        const normalized = normalizeError(err);

        if (isMountedRef.current && requestId === requestIdRef.current) {
          setCopied(false);
          setError(normalized);
          onErrorRef.current?.(normalized);
        }

        return false;
      }
    },
    [timeout, clearResetTimer]
  );

  return {
    copied,
    value,
    error,
    copy,
    reset,
  };
}
