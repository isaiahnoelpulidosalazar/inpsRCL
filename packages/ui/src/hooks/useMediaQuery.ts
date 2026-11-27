import { useCallback, useMemo, useSyncExternalStore } from 'react';

export const BREAKPOINTS = {
  base: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type BreakpointScale = typeof BREAKPOINTS;
export type BreakpointKey = keyof BreakpointScale;

export interface UseMediaQueryOptions {
  /** Initial fallback value used during SSR or when `matchMedia` is unavailable. Defaults to `false`. */
  defaultMatches?: boolean;
  /** Optional `matchMedia` implementation override (defaults to `window.matchMedia`). */
  matchMedia?: ((query: string) => MediaQueryList) | null;
}

export interface UseBreakpointOptions extends UseMediaQueryOptions {
  /** Fallback active breakpoint used during SSR or when `matchMedia` is unavailable. Defaults to `'base'`. */
  defaultBreakpoint?: BreakpointKey;
  /** Optional custom min-width thresholds (in px) overriding default `BREAKPOINTS`. */
  breakpoints?: Partial<Record<Exclude<BreakpointKey, 'base'>, number>>;
}

export interface BreakpointState {
  current: BreakpointKey;
  base: boolean;
  sm: boolean;
  md: boolean;
  lg: boolean;
  xl: boolean;
  '2xl': boolean;
}

const BREAKPOINT_RANK: Record<BreakpointKey, number> = {
  base: 0,
  sm: 1,
  md: 2,
  lg: 3,
  xl: 4,
  '2xl': 5,
};

function getMediaQueryList(
  query: string,
  customMatchMedia?: ((query: string) => MediaQueryList) | null
): MediaQueryList | null {
  if (customMatchMedia === null) {
    return null;
  }

  if (typeof customMatchMedia === 'function') {
    return customMatchMedia(query);
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia(query);
  }

  return null;
}

export function useMediaQuery(query: string, options: UseMediaQueryOptions = {}): boolean {
  const { defaultMatches = false, matchMedia } = options;

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mql = getMediaQueryList(query, matchMedia);
      if (!mql) {
        return () => undefined;
      }

      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onStoreChange);
        return () => {
          mql.removeEventListener('change', onStoreChange);
        };
      }

      mql.addListener(onStoreChange);
      return () => {
        mql.removeListener(onStoreChange);
      };
    },
    [query, matchMedia]
  );

  const getSnapshot = useCallback(() => {
    const mql = getMediaQueryList(query, matchMedia);
    return mql ? mql.matches : defaultMatches;
  }, [query, matchMedia, defaultMatches]);

  const getServerSnapshot = useCallback(() => defaultMatches, [defaultMatches]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useBreakpoint(breakpoint: BreakpointKey, options?: UseMediaQueryOptions): boolean;

export function useBreakpoint(options?: UseBreakpointOptions): BreakpointState;

export function useBreakpoint(
  breakpointOrOptions?: BreakpointKey | UseBreakpointOptions,
  maybeOptions?: UseMediaQueryOptions
): boolean | BreakpointState {
  const isKeyQuery = typeof breakpointOrOptions === 'string';
  const targetKey = isKeyQuery ? breakpointOrOptions : undefined;
  const options: UseBreakpointOptions = isKeyQuery
    ? (maybeOptions ?? {})
    : (breakpointOrOptions ?? {});

  const { defaultBreakpoint = 'base', defaultMatches, matchMedia, breakpoints } = options;

  const smThreshold = breakpoints?.sm ?? BREAKPOINTS.sm;
  const mdThreshold = breakpoints?.md ?? BREAKPOINTS.md;
  const lgThreshold = breakpoints?.lg ?? BREAKPOINTS.lg;
  const xlThreshold = breakpoints?.xl ?? BREAKPOINTS.xl;
  const xxlThreshold = breakpoints?.['2xl'] ?? BREAKPOINTS['2xl'];

  const fallbackRank = BREAKPOINT_RANK[defaultBreakpoint];
  const fallbackFor = (key: Exclude<BreakpointKey, 'base'>): boolean =>
    targetKey === key && defaultMatches !== undefined
      ? defaultMatches
      : fallbackRank >= BREAKPOINT_RANK[key];

  const sm = useMediaQuery(`(min-width: ${smThreshold}px)`, {
    defaultMatches: fallbackFor('sm'),
    matchMedia,
  });
  const md = useMediaQuery(`(min-width: ${mdThreshold}px)`, {
    defaultMatches: fallbackFor('md'),
    matchMedia,
  });
  const lg = useMediaQuery(`(min-width: ${lgThreshold}px)`, {
    defaultMatches: fallbackFor('lg'),
    matchMedia,
  });
  const xl = useMediaQuery(`(min-width: ${xlThreshold}px)`, {
    defaultMatches: fallbackFor('xl'),
    matchMedia,
  });
  const xxl = useMediaQuery(`(min-width: ${xxlThreshold}px)`, {
    defaultMatches: fallbackFor('2xl'),
    matchMedia,
  });

  const state = useMemo<BreakpointState>(() => {
    const current: BreakpointKey = xxl
      ? '2xl'
      : xl
        ? 'xl'
        : lg
          ? 'lg'
          : md
            ? 'md'
            : sm
              ? 'sm'
              : 'base';

    return {
      current,
      base: true,
      sm,
      md,
      lg,
      xl,
      '2xl': xxl,
    };
  }, [sm, md, lg, xl, xxl]);

  if (targetKey !== undefined) {
    return state[targetKey];
  }

  return state;
}
