import type { Ref, RefCallback } from 'react';
import type {
  CinemaEngine,
  CinemaProgressMode,
  CinemaReducedMotionMode,
  CinemaResolvedMotionMode,
} from './types';

/** Lightweight self-contained class-name joiner so cinema stays decoupled from main utils. */
export function joinCinemaClasses(...values: ReadonlyArray<string | undefined | false | null>): string {
  return values.filter(Boolean).join(' ');
}

/** Merges internal and forwarded React refs cleanly (supports callback cleanups in React 19). */
export function mergeCinemaRefs<T>(
  ...refs: ReadonlyArray<Ref<T> | undefined>
): RefCallback<T> {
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
 * Pure and deterministic so it can be unit-tested in Node/jsdom without layout engines.
 */
export function computeElementProgress(
  rect: { top: number; height: number },
  viewportHeight: number,
  startOffset = 0.95,
  endOffset = 0.15
): number {
  const safeViewport = viewportHeight > 0 ? viewportHeight : 1;
  const startPx = safeViewport * startOffset;
  const endPx = safeViewport * endOffset - rect.height;
  const span = startPx - endPx;
  if (span <= 0) {
    return rect.top <= startPx ? 1 : 0;
  }
  return clampProgress((startPx - rect.top) / span);
}

/** Computes normalized sticky-stage scroll progress `[0, 1]` across a tall pinned track. */
export function computeStickyStageProgress(
  rect: { top: number; height: number },
  viewportHeight: number
): number {
  const scrollableDistance = rect.height - viewportHeight;
  if (scrollableDistance <= 0) {
    return rect.top <= 0 ? 1 : 0;
  }
  return clampProgress(-rect.top / scrollableDistance);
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
  resolvedMotion: CinemaResolvedMotionMode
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
  element.style.setProperty('--inpsrcl-cinema-progress', formatted);
}

type IntersectionCallback = (entry: IntersectionObserverEntry) => void;

interface SharedObserverPoolEntry {
  observer: IntersectionObserver;
  callbacks: Map<Element, IntersectionCallback>;
}

const observerPool = new Map<string, SharedObserverPoolEntry>();

function buildObserverKey(
  threshold: number | number[],
  rootMargin: string
): string {
  const thresholdKey = Array.isArray(threshold) ? threshold.join(',') : String(threshold);
  return `${rootMargin}|${thresholdKey}`;
}

/**
 * Subscribes an element to a shared `IntersectionObserver` pooled by `(rootMargin, threshold)`.
 * Falls back to a no-op unsubscribe when `IntersectionObserver` is unavailable.
 */
export function observeCinemaIntersection(
  element: Element,
  options: { threshold: number | number[]; rootMargin: string },
  callback: IntersectionCallback
): () => void {
  if (!isCinemaBrowser() || typeof IntersectionObserver !== 'function') {
    return () => {};
  }

  const key = buildObserverKey(options.threshold, options.rootMargin);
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
      { threshold: options.threshold, rootMargin: options.rootMargin }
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

const scrollListeners = new Set<ScrollFrameListener>();
let rafId: number | null = null;
let flushPending = false;
let listenersAttached = false;

function flushScrollListeners(): void {
  flushPending = false;
  rafId = null;
  for (const listener of scrollListeners) {
    listener();
  }
}

function scheduleScrollFlush(): void {
  if (flushPending || !isCinemaBrowser()) {
    return;
  }
  if (typeof window.requestAnimationFrame === 'function') {
    flushPending = true;
    const id = window.requestAnimationFrame(flushScrollListeners);
    if (flushPending) {
      rafId = id;
    }
  } else {
    flushScrollListeners();
  }
}

function attachGlobalScrollListeners(): void {
  if (listenersAttached || !isCinemaBrowser()) {
    return;
  }
  listenersAttached = true;
  window.addEventListener('scroll', scheduleScrollFlush, { passive: true });
  window.addEventListener('resize', scheduleScrollFlush, { passive: true });
}

function detachGlobalScrollListeners(): void {
  if (!listenersAttached || scrollListeners.size > 0 || !isCinemaBrowser()) {
    return;
  }
  listenersAttached = false;
  flushPending = false;
  window.removeEventListener('scroll', scheduleScrollFlush);
  window.removeEventListener('resize', scheduleScrollFlush);
  if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
}

/**
 * Registers a callback on a single shared passive `scroll` + `resize` rAF loop.
 * Eliminates per-element scroll listeners and prevents per-frame React re-renders.
 */
export function subscribeCinemaScrollFrame(listener: ScrollFrameListener): () => void {
  if (!isCinemaBrowser()) {
    return () => {};
  }
  scrollListeners.add(listener);
  attachGlobalScrollListeners();
  return () => {
    scrollListeners.delete(listener);
    detachGlobalScrollListeners();
  };
}
