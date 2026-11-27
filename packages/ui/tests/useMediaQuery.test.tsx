import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BREAKPOINTS, useBreakpoint, useMediaQuery } from '../src/index';

interface MockMediaQueryController {
  matchMedia: (query: string) => MediaQueryList;
  setViewportWidth: (width: number) => void;
  listenerCount: () => number;
}

function parseMinWidth(query: string): number | null {
  const match = /\(min-width:\s*(\d+)px\)/.exec(query);
  return match ? Number(match[1]) : null;
}

function createMockMatchMedia(initialWidth: number): MockMediaQueryController {
  let width = initialWidth;
  const subscribers = new Map<string, Set<() => void>>();

  const evaluates = (query: string): boolean => {
    const minWidth = parseMinWidth(query);
    if (minWidth !== null) {
      return width >= minWidth;
    }
    if (query === '(prefers-color-scheme: dark)') {
      return width >= 1000;
    }
    return false;
  };

  const matchMedia = (query: string): MediaQueryList => {
    if (!subscribers.has(query)) {
      subscribers.set(query, new Set());
    }
    const queryListeners = subscribers.get(query)!;

    return {
      get matches() {
        return evaluates(query);
      },
      media: query,
      onchange: null,
      addEventListener: (_event: string, listener: EventListenerOrEventListenerObject) => {
        if (typeof listener === 'function') {
          queryListeners.add(listener as () => void);
        }
      },
      removeEventListener: (_event: string, listener: EventListenerOrEventListenerObject) => {
        if (typeof listener === 'function') {
          queryListeners.delete(listener as () => void);
        }
      },
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    } as unknown as MediaQueryList;
  };

  const setViewportWidth = (nextWidth: number) => {
    width = nextWidth;
    for (const listeners of subscribers.values()) {
      for (const listener of listeners) {
        listener();
      }
    }
  };

  const listenerCount = () => {
    let total = 0;
    for (const listeners of subscribers.values()) {
      total += listeners.size;
    }
    return total;
  };

  return { matchMedia, setViewportWidth, listenerCount };
}

describe('useMediaQuery and useBreakpoint', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('returns defaultMatches when matchMedia is unavailable and supports SSR renderToString', () => {
    function SsrProbe() {
      const matched = useMediaQuery('(min-width: 768px)', {
        defaultMatches: true,
        matchMedia: null,
      });
      const bp = useBreakpoint({ defaultBreakpoint: 'md', matchMedia: null });
      return <span>{`matched:${matched ? 'yes' : 'no'}|bp:${bp.current}`}</span>;
    }

    expect(renderToString(<SsrProbe />)).toBe('<span>matched:yes|bp:md</span>');

    const { result } = renderHook(() =>
      useMediaQuery('(min-width: 768px)', { defaultMatches: true, matchMedia: null })
    );
    expect(result.current).toBe(true);
  });

  it('subscribes to window.matchMedia changes and cleans up listeners on unmount', () => {
    const controller = createMockMatchMedia(500);
    window.matchMedia = controller.matchMedia;

    const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(false);
    expect(controller.listenerCount()).toBe(1);

    act(() => {
      controller.setViewportWidth(800);
    });
    expect(result.current).toBe(true);

    act(() => {
      controller.setViewportWidth(600);
    });
    expect(result.current).toBe(false);

    unmount();
    expect(controller.listenerCount()).toBe(0);
  });

  it('resolves BreakpointState and updates across all standard BREAKPOINTS thresholds', () => {
    const controller = createMockMatchMedia(375);
    window.matchMedia = controller.matchMedia;

    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toEqual({
      current: 'base',
      base: true,
      sm: false,
      md: false,
      lg: false,
      xl: false,
      '2xl': false,
    });

    act(() => {
      controller.setViewportWidth(BREAKPOINTS.md);
    });
    expect(result.current.current).toBe('md');
    expect(result.current.sm).toBe(true);
    expect(result.current.md).toBe(true);
    expect(result.current.lg).toBe(false);

    act(() => {
      controller.setViewportWidth(BREAKPOINTS['2xl']);
    });
    expect(result.current.current).toBe('2xl');
    expect(result.current['2xl']).toBe(true);
  });

  it('supports querying a single BreakpointKey boolean and custom breakpoint thresholds', () => {
    const controller = createMockMatchMedia(900);
    window.matchMedia = controller.matchMedia;

    const { result } = renderHook(() => useBreakpoint('lg'));
    expect(result.current).toBe(false);

    act(() => {
      controller.setViewportWidth(1100);
    });
    expect(result.current).toBe(true);

    const { result: customResult } = renderHook(() =>
      useBreakpoint({ breakpoints: { md: 900, lg: 1200 } })
    );
    expect(customResult.current.current).toBe('md');
    expect(customResult.current.lg).toBe(false);
  });
});
