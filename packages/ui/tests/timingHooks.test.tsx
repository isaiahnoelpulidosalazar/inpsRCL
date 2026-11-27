import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebounce, useDebouncedCallback, useThrottle, useThrottledCallback } from '../src/index';

describe('useDebounce and useDebouncedCallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces rapid generic value updates until delay elapses', () => {
    const { result, rerender } = renderHook(
      ({ query, delay }: { query: string; delay: number }) => useDebounce(query, delay),
      { initialProps: { query: 'r', delay: 300 } }
    );

    expect(result.current).toBe('r');

    rerender({ query: 're', delay: 300 });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe('r');

    rerender({ query: 'react', delay: 300 });
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(result.current).toBe('r');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('react');
  });

  it('cancels pending debounce timer on unmount', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    const { rerender, unmount } = renderHook(
      ({ count }: { count: number }) => useDebounce(count, 250),
      { initialProps: { count: 1 } }
    );

    rerender({ count: 2 });
    unmount();

    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });

  it('supports useDebouncedCallback with cancel and flush controls', () => {
    const spy = vi.fn<(term: string, page: number) => void>();
    const { result } = renderHook(() => useDebouncedCallback(spy, 200));

    act(() => {
      result.current('alpha', 1);
      result.current('beta', 2);
    });
    expect(spy).not.toHaveBeenCalled();

    act(() => {
      result.current.flush();
    });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenLastCalledWith('beta', 2);

    act(() => {
      result.current('gamma', 3);
      result.current.cancel();
      vi.advanceTimersByTime(500);
    });
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('useThrottle and useThrottledCallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('throttles value updates over the interval and emits latest trailing value', () => {
    const { result, rerender } = renderHook(({ val }: { val: number }) => useThrottle(val, 200), {
      initialProps: { val: 1 },
    });

    expect(result.current).toBe(1);

    act(() => {
      vi.advanceTimersByTime(50);
    });
    rerender({ val: 2 });
    expect(result.current).toBe(1);

    act(() => {
      vi.advanceTimersByTime(50);
    });
    rerender({ val: 3 });
    expect(result.current).toBe(1);

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current).toBe(3);

    act(() => {
      vi.advanceTimersByTime(250);
    });
    rerender({ val: 4 });
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(result.current).toBe(4);
  });

  it('throttles callback invocations with leading and trailing behavior and cancel', () => {
    const spy = vi.fn<(pos: { x: number }) => void>();
    const { result } = renderHook(() => useThrottledCallback(spy, 150));

    act(() => {
      result.current({ x: 10 });
      result.current({ x: 20 });
      result.current({ x: 30 });
    });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenLastCalledWith({ x: 10 });

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenLastCalledWith({ x: 30 });

    act(() => {
      vi.advanceTimersByTime(200);
      result.current({ x: 40 });
      result.current({ x: 50 });
      result.current.cancel();
      vi.advanceTimersByTime(200);
    });

    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy).toHaveBeenLastCalledWith({ x: 40 });
  });
});
