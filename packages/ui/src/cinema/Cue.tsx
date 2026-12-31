import { forwardRef, type CSSProperties } from 'react';
import { useChapterContext } from './ChapterContext';
import { isCinemaDebugEnabled, joinCinemaClasses, mergeCinemaRefs } from './engine';
import type { CinemaCueProps } from './types';
import { useCinemaTimeline } from './useCinemaTimeline';

/**
 * Composable choreographed element driven by CSS custom properties, native scroll-driven
 * timelines, shared `IntersectionObserver` fallback, or optional WAAPI keyframes.
 *
 * Defaults to visible (`opacity: 1`) on initial SSR/hydration paint to avoid LCP traps.
 * Pass `initialHidden` only on below-the-fold elements that should animate in from hidden.
 */
export const Cue = forwardRef<HTMLElement, CinemaCueProps>(function Cue(
  {
    as = 'div',
    preset = 'rise',
    exitPreset,
    index = 0,
    axis,
    scrollContainer,
    delayMs,
    hero,
    initialHidden = false,
    reducedMotion,
    scrollDriven,
    threshold = 0.15,
    rootMargin = '0px 0px -8% 0px',
    once = true,
    enterAt,
    exitAt,
    waapi,
    debug,
    className,
    style,
    onProgress,
    onActiveChange,
    children,
    ...rest
  },
  forwardedRef
) {
  const chapter = useChapterContext();
  const isHero = hero ?? chapter.hero;
  const effectiveAxis = axis ?? chapter.axis ?? 'y';
  const effectiveScrollContainer = scrollContainer ?? chapter.scrollContainer;
  const effectiveReducedMotion = reducedMotion ?? chapter.reducedMotion;
  const effectiveScrollDriven =
    (scrollDriven ?? chapter.scrollDriven) &&
    !isHero &&
    !initialHidden &&
    !chapter.subscribeStageProgress &&
    !effectiveScrollContainer &&
    effectiveAxis === 'y';
  const safeInitialHidden = initialHidden && !isHero;
  const showDebug = isCinemaDebugEnabled(debug ?? chapter.debug);

  const { ref: timelineRef } = useCinemaTimeline<HTMLElement>({
    axis: effectiveAxis,
    scrollContainer: effectiveScrollContainer,
    reducedMotion: effectiveReducedMotion,
    hero: isHero,
    threshold,
    rootMargin,
    once,
    enterAt,
    exitAt,
    waapi,
    debug: showDebug,
    subscribeStageProgress: chapter.subscribeStageProgress,
    getStageProgress: chapter.getStageProgress,
    onProgress,
    onActiveChange,
  });

  const cueStyle: CSSProperties = {
    ...style,
    '--inpsrcl-cinema-cue-index': String(Math.max(0, index)),
    ...(delayMs !== undefined
      ? { '--inpsrcl-cinema-cue-delay': `${Math.max(0, delayMs)}ms` }
      : null),
  } as CSSProperties;

  const Element = as;

  return (
    <Element
      ref={mergeCinemaRefs(timelineRef, forwardedRef) as never}
      className={joinCinemaClasses('inpsrcl-cinema-cue', className)}
      style={cueStyle}
      data-inpsrcl-cinema="cue"
      data-preset={preset}
      data-exit-preset={exitPreset}
      data-axis={effectiveAxis}
      data-hero={isHero ? 'true' : 'false'}
      data-initial-hidden={safeInitialHidden ? 'true' : 'false'}
      data-active={isHero || !safeInitialHidden ? 'true' : 'false'}
      data-progress={isHero ? '1.000' : '0.000'}
      data-scroll-driven={effectiveScrollDriven ? 'true' : 'false'}
      data-reduced-motion-mode={
        effectiveReducedMotion === 'auto' ? undefined : effectiveReducedMotion
      }
      {...rest}
    >
      {showDebug ? (
        <span className="inpsrcl-cinema-debug" aria-hidden="true" data-cinema-debug="cue">
          cue[{index}] · {preset}
          <span data-cinema-debug-live="" />
        </span>
      ) : null}
      {children}
    </Element>
  );
});

Cue.displayName = 'Cue';
