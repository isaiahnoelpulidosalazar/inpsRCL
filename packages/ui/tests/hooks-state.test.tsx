import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  useBreakpoint,
  useClipboard,
  useControllableState,
  useDebounce,
  useDebouncedCallback,
  useMediaQuery,
  useThrottle,
  useThrottledCallback,
} from '../src/index';

interface MockMediaQueryController {
  matchMedia: (query: string) => MediaQueryList;
  setMatches: (query: string, nextMatches: boolean) => void;
}

function createMockMatchMedia(initialMatches: Record<string, boolean>): MockMediaQueryController {
  const state = new Map<string, boolean>(Object.entries(initialMatches));
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();

  const matchMedia = (query: string): MediaQueryList => {
    const queryListeners = listeners.get(query) ?? new Set();
    listeners.set(query, queryListeners);

    return {
      get matches() {
        return state.get(query) ?? false;
      },
      media: query,
      onchange: null,
      addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => {
        if (type === 'change' && typeof listener === 'function') {
          queryListeners.add(listener as (event: MediaQueryListEvent) => void);
        }
      },
      removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => {
        if (type === 'change' && typeof listener === 'function') {
          queryListeners.delete(listener as (event: MediaQueryListEvent) => void);
        }
      },
      addListener: (listener: (this: MediaQueryList, ev: MediaQueryListEvent) => unknown) => {
        queryListeners.add(listener as (event: MediaQueryListEvent) => void);
      },
      removeListener: (listener: (this: MediaQueryList, ev: MediaQueryListEvent) => unknown) => {
        queryListeners.delete(listener as (event: MediaQueryListEvent) => void);
      },
      dispatchEvent: () => true,
    } as MediaQueryList;
  };

  const setMatches = (query: string, nextMatches: boolean) => {
    state.set(query, nextMatches);
    const event = { matches: nextMatches, media: query } as MediaQueryListEvent;
    for (const listener of listeners.get(query) ?? []) {
      listener(event);
    }
  };

  return { matchMedia, setMatches };
}

describe('hooks-state suite', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('useControllableState', () => {
    it('supports uncontrolled lazy defaultValue, functional updaters, and deduped onChange', () => {
      const onChange = vi.fn();
      const { result } = renderHook(() =>
        useControllableState<number>({
          defaultValue: () => 5,
          onChange,
        })
      );

      expect(result.current[0]).toBe(5);

      act(() => {
        result.current[1]((prev) => prev + 3);
      });
      expect(result.current[0]).toBe(8);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenLastCalledWith(8);

      act(() => {
        result.current[1](8);
      });
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('defers state mutations to parent in controlled mode', () => {
      const onExternalChange = vi.fn();

      function ControlledHarness() {
        const [count, setCount] = useState(1);
        const [current, setCurrent] = useControllableState({
          value: count,
          onChange: (next) => {
            onExternalChange(next);
            if (next <= 2) {
              setCount(next);
            }
          },
        });

        return (
          <div>
            <span data-testid="ctrl-val">{current}</span>
            <button type="button" onClick={() => setCurrent((prev) => prev + 1)}>
              Increment
            </button>
          </div>
        );
      }

      render(<ControlledHarness />);
      expect(screen.getByTestId('ctrl-val')).toHaveTextContent('1');

      fireEvent.click(screen.getByRole('button', { name: 'Increment' }));
      expect(screen.getByTestId('ctrl-val')).toHaveTextContent('2');
      expect(onExternalChange).toHaveBeenLastCalledWith(2);

      // Parent blocks values > 2 so controlled value stays 2
      fireEvent.click(screen.getByRole('button', { name: 'Increment' }));
      expect(screen.getByTestId('ctrl-val')).toHaveTextContent('2');
      expect(onExternalChange).toHaveBeenLastCalledWith(3);
    });
  });

  describe('useDebounce & useDebouncedCallback', () => {
    it('debounces rapid state updates and supports cancel/flush on callbacks', () => {
      vi.useFakeTimers();

      const { result, rerender } = renderHook(({ query }) => useDebounce(query, 250), {
        initialProps: { query: 'a' },
      });

      rerender({ query: 'ab' });
      rerender({ query: 'abc' });
      expect(result.current).toBe('a');

      act(() => {
        vi.advanceTimersByTime(249);
      });
      expect(result.current).toBe('a');

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current).toBe('abc');

      const fn = vi.fn();
      const { result: cbResult } = renderHook(() => useDebouncedCallback(fn, 200));

      act(() => {
        cbResult.current('first');
        cbResult.current('second');
        cbResult.current.cancel();
      });

      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(fn).not.toHaveBeenCalled();

      act(() => {
        cbResult.current('flushed');
        cbResult.current.flush();
      });
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('flushed');
    });
  });

  describe('useThrottle & useThrottledCallback', () => {
    it('rate-limits value updates and enforces leading/trailing callback timing', () => {
      vi.useFakeTimers();

      const { result, rerender } = renderHook(({ count }) => useThrottle(count, 200), {
        initialProps: { count: 0 },
      });

      expect(result.current).toBe(0);

      rerender({ count: 1 });
      rerender({ count: 2 });
      rerender({ count: 3 });

      act(() => {
        vi.advanceTimersByTime(199);
      });
      expect(result.current).toBe(0);

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current).toBe(3);

      const spy = vi.fn();
      const { result: cbResult } = renderHook(() =>
        useThrottledCallback(spy, 150, { leading: true, trailing: true })
      );

      act(() => {
        cbResult.current('lead');
        cbResult.current('mid');
        cbResult.current('trail');
      });
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenLastCalledWith('lead');

      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy).toHaveBeenLastCalledWith('trail');

      act(() => {
        vi.advanceTimersByTime(150);
        cbResult.current('to-cancel');
        cbResult.current('pending');
        cbResult.current.cancel();
        vi.advanceTimersByTime(200);
      });
      expect(spy).toHaveBeenCalledTimes(3);
      expect(spy).toHaveBeenLastCalledWith('to-cancel');
    });
  });

  describe('useClipboard', () => {
    it('tracks copied state, persistent timeout=0, error state, and reset()', async () => {
      vi.useFakeTimers();
      const originalDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

      try {
        const writeText = vi
          .fn()
          .mockResolvedValueOnce(undefined)
          .mockRejectedValueOnce(new Error('Denied'));

        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: { writeText },
        });

        const onCopy = vi.fn();
        const onError = vi.fn();

        const { result, rerender } = renderHook(
          ({ timeout }) => useClipboard({ timeout, onCopy, onError }),
          { initialProps: { timeout: 500 } }
        );

        await act(async () => {
          const ok = await result.current.copy('inpsrcl');
          expect(ok).toBe(true);
        });

        expect(result.current.copied).toBe(true);
        expect(result.current.value).toBe('inpsrcl');
        expect(result.current.error).toBeNull();
        expect(onCopy).toHaveBeenCalledWith('inpsrcl');

        act(() => {
          vi.advanceTimersByTime(500);
        });
        expect(result.current.copied).toBe(false);

        rerender({ timeout: 0 });
        await act(async () => {
          const ok = await result.current.copy('fail-me');
          expect(ok).toBe(false);
        });
        expect(result.current.copied).toBe(false);
        expect(result.current.error?.message).toBe('Denied');
        expect(onError).toHaveBeenCalledTimes(1);

        act(() => {
          result.current.reset();
        });
        expect(result.current.value).toBeNull();
        expect(result.current.error).toBeNull();
      } finally {
        if (originalDescriptor) {
          Object.defineProperty(navigator, 'clipboard', originalDescriptor);
        } else {
          Reflect.deleteProperty(navigator, 'clipboard');
        }
      }
    });
  });

  describe('useMediaQuery & useBreakpoint', () => {
    it('tracks live media query changes and honors SSR fallback options', () => {
      const controller = createMockMatchMedia({
        '(min-width: 768px)': false,
        '(prefers-reduced-motion: reduce)': false,
      });

      const { result } = renderHook(() => ({
        reducedMotion: useMediaQuery('(prefers-reduced-motion: reduce)', {
          matchMedia: controller.matchMedia,
        }),
        isMd: useBreakpoint('md', { matchMedia: controller.matchMedia }),
      }));

      expect(result.current.reducedMotion).toBe(false);
      expect(result.current.isMd).toBe(false);

      act(() => {
        controller.setMatches('(prefers-reduced-motion: reduce)', true);
        controller.setMatches('(min-width: 768px)', true);
      });

      expect(result.current.reducedMotion).toBe(true);
      expect(result.current.isMd).toBe(true);

      function SsrComponent() {
        const darkPref = useMediaQuery('(prefers-color-scheme: dark)', {
          defaultMatches: true,
          matchMedia: null,
        });
        const bp = useBreakpoint({ defaultBreakpoint: 'xl', matchMedia: null });
        return <span>{`${darkPref ? 'dark' : 'light'}:${bp.current}:${bp.lg ? 'lg' : 'no'}`}</span>;
      }

      const markup = renderToString(<SsrComponent />);
      expect(markup).toContain('dark:xl:lg');
    });
  });
});
