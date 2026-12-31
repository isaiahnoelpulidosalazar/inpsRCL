import { useCallback, useEffect, useRef } from 'react';
import {
  applyCinemaDomState,
  clampProgress,
  computeElementProgress,
  computeStickyStageProgress,
  isCinemaBrowser,
  observeCinemaIntersection,
  resolveCinemaEngine,
  resolveEffectiveMotionMode,
  subscribeCinemaScrollFrame,
} from './engine';
import type {
  CinemaSubscribeStageProgress,
  CinemaTimelineState,
  CinemaWaapiOptions,
  UseCinemaTimelineOptions,
  UseCinemaTimelineReturn,
} from './types';

interface InternalTimelineOptions extends UseCinemaTimelineOptions {
  /** Uses sticky-track progress math instead of standard viewport-entry math. */
  stickyStage?: boolean;
  /** Optional parent `StickyStage` subscription channel driving this element. */
  subscribeStageProgress?: CinemaSubscribeStageProgress;
  /** Reads the latest parent `StickyStage` progress snapshot on mount. */
  getStageProgress?: () => { progress: number; active: boolean };
}

function mapTimelineWindow(rawProgress: number, enterAt?: number, exitAt?: number): number {
  if (enterAt === undefined && exitAt === undefined) {
    return rawProgress;
  }
  const start = enterAt ?? 0;
  const end = exitAt ?? 1;
  const span = end - start;
  return span > 0 ? clampProgress((rawProgress - start) / span) : rawProgress >= start ? 1 : 0;
}

const DEFAULT_WAAPI_DURATION = 560;
const DEFAULT_WAAPI_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

function filterKeyframesForCrossfade(
  keyframes: Keyframe[] | PropertyIndexedKeyframes
): Keyframe[] | PropertyIndexedKeyframes {
  if (Array.isArray(keyframes)) {
    return keyframes.map((frame) => {
      const next: Keyframe = {};
      if (frame.opacity !== undefined) {
        next.opacity = frame.opacity;
      }
      if (frame.offset !== undefined) {
        next.offset = frame.offset;
      }
      return next;
    });
  }

  const next: PropertyIndexedKeyframes = {};
  if (keyframes.opacity !== undefined) {
    next.opacity = keyframes.opacity;
  }
  return next;
}

function createWaapiAnimation(
  element: HTMLElement,
  waapi: CinemaWaapiOptions,
  motionMode: 'full' | 'crossfade' | 'instant'
): Animation | null {
  if (typeof element.animate !== 'function' || motionMode === 'instant') {
    return null;
  }

  const keyframes =
    motionMode === 'crossfade' ? filterKeyframesForCrossfade(waapi.keyframes) : waapi.keyframes;

  try {
    const duration =
      motionMode === 'crossfade' ? Math.min(waapi.duration ?? 240, 240) : (waapi.duration ?? DEFAULT_WAAPI_DURATION);
    const animation = element.animate(keyframes, {
      duration,
      easing: waapi.easing ?? DEFAULT_WAAPI_EASING,
      delay: waapi.scrub ? 0 : (waapi.delay ?? 0),
      fill: waapi.fill ?? 'both',
    });

    if (waapi.scrub) {
      animation.pause();
    }
    return animation;
  } catch {
    return null;
  }
}

/**
 * Tracks an element's scroll progress and viewport activation without per-frame React re-renders.
 *
 * Updates `data-active`, `data-progress`, `data-reduced-motion-mode`, and
 * `--inpsrcl-cinema-progress` directly on the attached DOM node via a shared
 * `IntersectionObserver` pool and passive `requestAnimationFrame` scroll loop.
 */
export function useCinemaTimeline<T extends HTMLElement = HTMLElement>(
  options: InternalTimelineOptions = {}
): UseCinemaTimelineReturn<T> {
  const {
    mode = 'auto',
    reducedMotion = 'auto',
    hero = false,
    threshold = 0.15,
    rootMargin = '0px 0px -8% 0px',
    once = true,
    startOffset = 0.95,
    endOffset = 0.15,
    enterAt,
    exitAt,
    waapi,
    onProgress,
    onActiveChange,
    stickyStage = false,
    subscribeStageProgress,
    getStageProgress,
  } = options;

  const elementRef = useRef<T | null>(null);
  const animationRef = useRef<Animation | null>(null);
  const onProgressRef = useRef(onProgress);
  const onActiveChangeRef = useRef(onActiveChange);
  const waapiRef = useRef(waapi);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onActiveChangeRef.current = onActiveChange;
    waapiRef.current = waapi;
  });

  const stateRef = useRef<CinemaTimelineState>({
    progress: hero ? 1 : 0,
    active: hero,
    entered: hero,
    direction: 'none',
    engine: resolveCinemaEngine(mode),
    reducedMotion: resolveEffectiveMotionMode(reducedMotion),
  });

  const syncDom = useCallback(
    (nextProgress: number, nextActive: boolean, emitActive = true) => {
      const element = elementRef.current;
      const prev = stateRef.current;
      const clamped = clampProgress(nextProgress);

      const direction: CinemaTimelineState['direction'] =
        clamped > prev.progress ? 'down' : clamped < prev.progress ? 'up' : prev.direction;

      const resolvedMotion = resolveEffectiveMotionMode(reducedMotion, element);
      const nextState: CinemaTimelineState = {
        progress: clamped,
        active: nextActive,
        entered: prev.entered || nextActive,
        direction,
        engine: prev.engine,
        reducedMotion: resolvedMotion,
      };

      const progressChanged = Math.abs(clamped - prev.progress) >= 0.001;
      const activeChanged = nextActive !== prev.active;
      stateRef.current = nextState;

      if (element) {
        applyCinemaDomState(element, clamped, nextActive, resolvedMotion);

        const waapiConfig = waapiRef.current;
        if (waapiConfig && waapiConfig.scrub && animationRef.current) {
          const duration = waapiConfig.duration ?? DEFAULT_WAAPI_DURATION;
          animationRef.current.currentTime = resolvedMotion === 'instant' ? duration : clamped * duration;
        } else if (waapiConfig && !waapiConfig.scrub && activeChanged && nextActive) {
          if (animationRef.current && typeof animationRef.current.play === 'function') {
            animationRef.current.play();
          }
        }
      }

      if (progressChanged && onProgressRef.current) {
        onProgressRef.current(clamped, nextState);
      }
      if (emitActive && activeChanged && onActiveChangeRef.current) {
        onActiveChangeRef.current(nextActive, nextState);
      }
    },
    [reducedMotion]
  );

  const ref = useCallback((node: T | null) => {
    elementRef.current = node;
    if (node) {
      const resolvedMotion = resolveEffectiveMotionMode(reducedMotion, node);
      const engine = resolveCinemaEngine(mode);
      stateRef.current = {
        ...stateRef.current,
        engine,
        reducedMotion: resolvedMotion,
      };
      applyCinemaDomState(node, stateRef.current.progress, stateRef.current.active, resolvedMotion);
    }
  }, [mode, reducedMotion]);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !isCinemaBrowser()) {
      return undefined;
    }

    const resolvedMotion = resolveEffectiveMotionMode(reducedMotion, element);
    const engine = resolveCinemaEngine(mode);
    stateRef.current = {
      ...stateRef.current,
      engine,
      reducedMotion: resolvedMotion,
    };

    if (waapiRef.current) {
      animationRef.current = createWaapiAnimation(element, waapiRef.current, resolvedMotion);
    }

    if (hero) {
      syncDom(1, true, false);
    }

    if (engine === 'static' || resolvedMotion === 'instant') {
      syncDom(1, true, false);
      return () => {
        animationRef.current?.cancel();
        animationRef.current = null;
      };
    }

    if (subscribeStageProgress) {
      const applyStageSample = (rawProgress: number, stageActive: boolean) => {
        const mapped = mapTimelineWindow(rawProgress, enterAt, exitAt);
        const hasWindow = enterAt !== undefined || exitAt !== undefined;
        const nextActive = hero
          ? true
          : hasWindow
            ? (() => {
                const start = enterAt ?? 0;
                const end = exitAt ?? 1;
                return once
                  ? stateRef.current.entered || rawProgress >= start
                  : rawProgress >= start && rawProgress <= end;
              })()
            : once
              ? stateRef.current.entered || stageActive
              : stageActive;

        syncDom(mapped, nextActive);
      };

      const initialSnapshot = getStageProgress?.();
      if (initialSnapshot) {
        applyStageSample(initialSnapshot.progress, initialSnapshot.active);
      }

      const unsubscribeStage = subscribeStageProgress(applyStageSample);
      return () => {
        unsubscribeStage();
        animationRef.current?.cancel();
        animationRef.current = null;
      };
    }

    const updateProgressFromViewport = () => {
      if (!elementRef.current) {
        return;
      }
      const rect = elementRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 1;
      const rawProgress = stickyStage
        ? computeStickyStageProgress(rect, viewportHeight)
        : computeElementProgress(rect, viewportHeight, startOffset, endOffset);

      const mapped = mapTimelineWindow(rawProgress, enterAt, exitAt);

      const nextActive = stickyStage
        ? rect.top <= 0 && rect.bottom >= 0
        : stateRef.current.active || hero;

      syncDom(mapped, once ? stateRef.current.entered || nextActive : nextActive);
    };

    const unsubscribeScroll = subscribeCinemaScrollFrame(updateProgressFromViewport);

    const hasObserver = typeof IntersectionObserver === 'function';
    const unsubscribeObserver = hasObserver
      ? observeCinemaIntersection(element, { threshold, rootMargin }, (entry) => {
          const isVisible = entry.isIntersecting;
          if (isVisible) {
            updateProgressFromViewport();
            syncDom(stateRef.current.progress, true);
          } else if (!once && !hero) {
            syncDom(stateRef.current.progress, false);
          }
        })
      : () => {};

    if (!hasObserver) {
      syncDom(1, true, false);
    } else {
      updateProgressFromViewport();
    }

    return () => {
      unsubscribeObserver();
      unsubscribeScroll();
      animationRef.current?.cancel();
      animationRef.current = null;
    };
  }, [
    endOffset,
    enterAt,
    exitAt,
    getStageProgress,
    hero,
    mode,
    once,
    reducedMotion,
    rootMargin,
    startOffset,
    stickyStage,
    subscribeStageProgress,
    syncDom,
    threshold,
  ]);

  const getState = useCallback(() => stateRef.current, []);

  const setProgress = useCallback(
    (value: number) => {
      syncDom(value, stateRef.current.active);
    },
    [syncDom]
  );

  const replay = useCallback(() => {
    const animation = animationRef.current;
    if (!animation) {
      return;
    }
    try {
      animation.currentTime = 0;
      animation.play();
    } catch {
      // Ignore environments where WAAPI playback controls are stubbed.
    }
  }, []);

  return { ref, getState, setProgress, replay };
}
