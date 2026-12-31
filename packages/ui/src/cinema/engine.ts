import type { Ref, RefCallback } from 'react';
import type {
  CinemaAxis,
  CinemaCuePhase,
  CinemaEngine,
  CinemaProgressMode,
  CinemaReducedMotionMode,
  CinemaResolvedMotionMode,
  CinemaScrollRoot,
} from './types';

/** Lightweight self-contained class-name joiner so cinema stays decoupled from main utils. */
export function joinCinemaClasses(
  ...values: ReadonlyArray<string | undefined | false | null>
): string {
  return values.filter(Boolean).join(' ');
}

/** Merges internal and forwarded React refs cleanly (supports callback cleanups in React 19). */
export function mergeCinemaRefs<T>(...refs: ReadonlyArray<Ref<T> | undefined>): RefCallback<T> {
  return (value: T | null) => {
    const cleanups: Array<() => void> = [];
    for (const ref of refs) {
      if (!ref) {
        continue;
      }
      if (typeof ref === 'function') {
        const cleanup = ref(value);
        if (typeof cleanup === 'function') {
          cleanups.push(cleanup);
        }
      } else {
        (ref as { current: T | null }).current = value;
      }
    }
    if (cleanups.length > 0) {
      return () => {
        for (const cleanup of cleanups) {
          cleanup();
        }
      };
    }
    return undefined;
  };
}

/** Clamps a finite numeric progress value strictly into `[0, 1]`. */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (value <= 0) {
    return 0;
  }
  if (value >= 1) {
    return 1;
  }
  return value;
}

/** Rounds normalized progress to 3 decimals to avoid noisy DOM attribute writes. */
export function formatProgress(value: number): string {
  return clampProgress(value).toFixed(3);
}

/** Returns `true` when executing in a browser DOM environment. */
export function isCinemaBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/** Resolves a `CinemaScrollRoot` (element or React ref object) into an `HTMLElement | null`. */
export function resolveScrollRootElement(root?: CinemaScrollRoot): HTMLElement | null {
  if (!root) {
    return null;
  }
  if (typeof root === 'object' && 'current' in root) {
    return root.current ?? null;
  }
  return root;
}

/** Feature-detects native CSS scroll-driven animation timelines (`animation-timeline: view()`). */
export function supportsCssScrollTimeline(): boolean {
  if (!isCinemaBrowser() || typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
    return false;
  }
  try {
    return CSS.supports('animation-timeline: view()');
  } catch {
    return false;
  }
}

/** Detects whether the user or an ancestor `ThemeProvider` requested reduced motion. */
export function prefersCinemaReducedMotion(element?: HTMLElement | null): boolean {
  if (!isCinemaBrowser()) {
    return false;
  }
  if (element && element.closest("[data-inpsrcl-reduced-motion='reduce']")) {
    return true;
  }
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Subscribes to live `(prefers-reduced-motion: reduce)` changes with legacy listener fallback. */
export function subscribeCinemaReducedMotion(listener: (matches: boolean) => void): () => void {
  if (!isCinemaBrowser() || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onChange = (event: MediaQueryListEvent) => {
    listener(event.matches);
  };
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', onChange);
    return () => {
      mql.removeEventListener('change', onChange);
    };
  }
  if (typeof mql.addListener === 'function') {
    mql.addListener(onChange);
    return () => {
      mql.removeListener(onChange);
    };
  }
  return () => {};
}

/** Resolves the effective motion mode (`'full' | 'crossfade' | 'instant'`) for an element. */
export function resolveEffectiveMotionMode(
  requested: CinemaReducedMotionMode = 'auto',
  element?: HTMLElement | null
): CinemaResolvedMotionMode {
  if (requested === 'instant') {
    return 'instant';
  }
  if (requested === 'crossfade') {
    return 'crossfade';
  }
  if (element && element.closest("[data-inpsrcl-reduced-motion='reduce']")) {
    return 'instant';
  }
  if (prefersCinemaReducedMotion(element)) {
    return 'crossfade';
  }
  return 'full';
}

/** Resolves which progress engine should drive an element. */
export function resolveCinemaEngine(requested: CinemaProgressMode = 'auto'): CinemaEngine {
  if (!isCinemaBrowser()) {
    return 'static';
  }
  if (requested === 'static') {
    return 'static';
  }
  if (requested === 'scroll-timeline') {
    return supportsCssScrollTimeline() ? 'scroll-timeline' : 'observer';
  }
  if (requested === 'observer') {
    return 'observer';
  }
  return supportsCssScrollTimeline() ? 'scroll-timeline' : 'observer';
}

/**
 * Computes normalized element scroll progress `[0, 1]` from its viewport rect.
 *
 * Supports both vertical (`axis='y'`) and horizontal (`axis='x'`) scrolling.
 */
export function computeElementProgress(
  rect: { top: number; height: number; left?: number; width?: number },
  viewportSize: number,
  startOffset = 0.95,
  endOffset = 0.15,
  axis: CinemaAxis = 'y'
): number {
  const safeViewport = viewportSize > 0 ? viewportSize : 1;
  const leading = axis === 'x' ? (rect.left ?? 0) : rect.top;
  const extent = axis === 'x' ? (rect.width ?? 0) : rect.height;
  const startPx = safeViewport * startOffset;
  const endPx = safeViewport * endOffset - extent;
  const span = startPx - endPx;
  if (span <= 0) {
    return leading <= startPx ? 1 : 0;
  }
  return clampProgress((startPx - leading) / span);
}

/** Computes normalized sticky-stage scroll progress `[0, 1]` across a tall/wide pinned track. */
export function computeStickyStageProgress(
  rect: { top: number; height: number; left?: number; width?: number },
  viewportSize: number,
  axis: CinemaAxis = 'y'
): number {
  const leading = axis === 'x' ? (rect.left ?? 0) : rect.top;
  const extent = axis === 'x' ? (rect.width ?? 0) : rect.height;
  const scrollableDistance = extent - viewportSize;
  if (scrollableDistance <= 0) {
    return leading <= 0 ? 1 : 0;
  }
  return clampProgress(-leading / scrollableDistance);
}

/** Derives a symmetric enter/active/exit lifecycle phase from raw progress and optional window. */
export function resolveCinemaPhase(
  rawProgress: number,
  enterAt?: number,
  exitAt?: number
): CinemaCuePhase {
  const start = enterAt ?? 0;
  const end = exitAt ?? 1;
  const span = end - start;
  if (rawProgress < start) {
    return 'before';
  }
  if (rawProgress > end) {
    return 'after';
  }
  if (span <= 0) {
    return 'active';
  }
  const local = clampProgress((rawProgress - start) / span);
  if (local < 0.2) {
    return 'enter';
  }
  if (local > 0.8) {
    return 'exit';
  }
  return 'active';
}

declare const process: { env?: { NODE_ENV?: string } } | undefined;

/**
 * Returns `true` only when `debug` is enabled in non-production environments.
 * Uses direct `process.env.NODE_ENV` access so consumer bundlers can statically fold it out.
 */
export function isCinemaDebugEnabled(debug?: boolean): boolean {
  return (
    typeof process !== 'undefined' &&
    process.env !== undefined &&
    process.env.NODE_ENV !== 'production' &&
    Boolean(debug)
  );
}

/** Applies progress and activation attributes/CSS vars directly to a DOM element. */
export function applyCinemaDomState(
  element: HTMLElement,
  progress: number,
  active: boolean,
  resolvedMotion: CinemaResolvedMotionMode,
  phase?: CinemaCuePhase
): void {
  const formatted = formatProgress(progress);
  const activeValue = active ? 'true' : 'false';

  if (element.getAttribute('data-progress') !== formatted) {
    element.setAttribute('data-progress', formatted);
  }
  if (element.getAttribute('data-active') !== activeValue) {
    element.setAttribute('data-active', activeValue);
  }
  if (element.getAttribute('data-reduced-motion-mode') !== resolvedMotion) {
    element.setAttribute('data-reduced-motion-mode', resolvedMotion);
  }
  if (phase !== undefined && element.getAttribute('data-phase') !== phase) {
    element.setAttribute('data-phase', phase);
  }
  element.style.setProperty('--inpsrcl-cinema-progress', formatted);
}

/** Updates a dev-only `[data-cinema-debug-live]` span directly on the DOM node without React renders. */
export function updateCinemaDebugBadge(
  element: HTMLElement,
  state: {
    progress: number;
    active: boolean;
    direction: string;
    reducedMotion: string;
    phase?: string;
  }
): void {
  const candidates = element.querySelectorAll<HTMLElement>('[data-cinema-debug-live]');
  if (candidates.length === 0) {
    return;
  }
  let target: HTMLElement | null = null;
  for (const node of candidates) {
    const badge = node.parentElement;
    const owner = badge?.parentElement;
    if (
      owner === element ||
      (owner?.getAttribute('data-inpsrcl-cinema') === 'stage-pin' &&
        owner.parentElement === element)
    ) {
      target = node;
      break;
    }
  }
  if (!target) {
    return;
  }
  const arrow = state.direction === 'down' ? '↓' : state.direction === 'up' ? '↑' : '·';
  const phaseLabel = state.phase ? ` · ${state.phase}` : '';
  target.textContent = ` · ${formatProgress(state.progress)} ${arrow}${phaseLabel} · ${state.active ? 'active' : 'idle'} · ${state.reducedMotion}`;
}

type IntersectionCallback = (entry: IntersectionObserverEntry) => void;

interface SharedObserverPoolEntry {
  observer: IntersectionObserver;
  callbacks: Map<Element, IntersectionCallback>;
}

const observerPool = new Map<string, SharedObserverPoolEntry>();
const rootIds = new WeakMap<Element, number>();
let nextRootId = 1;

function getRootId(root?: Element | null): string {
  if (!root) {
    return 'viewport';
  }
  let id = rootIds.get(root);
  if (id === undefined) {
    id = nextRootId++;
    rootIds.set(root, id);
  }
  return `root-${id}`;
}

function buildObserverKey(
  threshold: number | number[],
  rootMargin: string,
  root?: Element | null
): string {
  const thresholdKey = Array.isArray(threshold) ? threshold.join(',') : String(threshold);
  return `${getRootId(root)}|${rootMargin}|${thresholdKey}`;
}

/**
 * Subscribes an element to a shared `IntersectionObserver` pooled by `(root, rootMargin, threshold)`.
 * Falls back to a no-op unsubscribe when `IntersectionObserver` is unavailable.
 */
export function observeCinemaIntersection(
  element: Element,
  options: { threshold: number | number[]; rootMargin: string; root?: Element | null },
  callback: IntersectionCallback
): () => void {
  if (!isCinemaBrowser() || typeof IntersectionObserver !== 'function') {
    return () => {};
  }

  const root = options.root ?? null;
  const key = buildObserverKey(options.threshold, options.rootMargin, root);
  let poolEntry = observerPool.get(key);

  if (!poolEntry) {
    const callbacks = new Map<Element, IntersectionCallback>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const cb = callbacks.get(entry.target);
          if (cb) {
            cb(entry);
          }
        }
      },
      { root, threshold: options.threshold, rootMargin: options.rootMargin }
    );
    poolEntry = { observer, callbacks };
    observerPool.set(key, poolEntry);
  }

  poolEntry.callbacks.set(element, callback);
  poolEntry.observer.observe(element);

  const activePool = poolEntry;
  return () => {
    activePool.callbacks.delete(element);
    activePool.observer.unobserve(element);
    if (activePool.callbacks.size === 0) {
      activePool.observer.disconnect();
      observerPool.delete(key);
    }
  };
}

type ScrollFrameListener = () => void;

interface ScrollSourceChannel {
  target: Window | HTMLElement;
  listeners: Set<ScrollFrameListener>;
  rafId: number | null;
  flushPending: boolean;
  schedule: () => void;
}

const scrollChannels = new Map<Window | HTMLElement, ScrollSourceChannel>();

function getOrCreateScrollChannel(target: Window | HTMLElement): ScrollSourceChannel {
  let channel = scrollChannels.get(target);
  if (channel) {
    return channel;
  }

  const listeners = new Set<ScrollFrameListener>();
  const flush = () => {
    if (!channel) {
      return;
    }
    channel.flushPending = false;
    channel.rafId = null;
    for (const listener of channel.listeners) {
      listener();
    }
  };

  channel = {
    target,
    listeners,
    rafId: null,
    flushPending: false,
    schedule: () => {
      if (!channel || channel.flushPending || !isCinemaBrowser()) {
        return;
      }
      if (typeof window.requestAnimationFrame === 'function') {
        channel.flushPending = true;
        const id = window.requestAnimationFrame(flush);
        if (channel.flushPending) {
          channel.rafId = id;
        }
      } else {
        flush();
      }
    },
  };

  target.addEventListener('scroll', channel.schedule, { passive: true });
  window.addEventListener('resize', channel.schedule, { passive: true });
  scrollChannels.set(target, channel);
  return channel;
}

/**
 * Registers a callback on a shared passive `scroll` + `resize` rAF loop for either
 * `window` or a custom `HTMLElement` scroll container.
 */
export function subscribeCinemaScrollFrame(
  listener: ScrollFrameListener,
  root?: HTMLElement | null
): () => void {
  if (!isCinemaBrowser()) {
    return () => {};
  }
  const target: Window | HTMLElement = root ?? window;
  const channel = getOrCreateScrollChannel(target);
  channel.listeners.add(listener);

  return () => {
    channel.listeners.delete(listener);
    if (channel.listeners.size === 0) {
      channel.flushPending = false;
      channel.target.removeEventListener('scroll', channel.schedule);
      window.removeEventListener('resize', channel.schedule);
      if (channel.rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(channel.rafId);
        channel.rafId = null;
      }
      scrollChannels.delete(target);
    }
  };
}
