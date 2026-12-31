import { forwardRef, useMemo } from 'react';
import { CinemaChapterContext } from './ChapterContext';
import {
  isCinemaDebugEnabled,
  joinCinemaClasses,
  mergeCinemaRefs,
  resolveCinemaEngine,
} from './engine';
import type { CinemaChapterContextValue, CinemaChapterProps } from './types';
import { useCinemaTimeline } from './useCinemaTimeline';

/**
 * Semantic scroll-choreography landmark (`<section>` by default) that tracks viewport
 * activation and normalized progress via CSS custom properties (`--inpsrcl-cinema-progress`)
 * and data attributes (`data-active`, `data-progress`) without per-frame React re-renders.
 */
export const Chapter = forwardRef<HTMLElement, CinemaChapterProps>(function Chapter(
  {
    as = 'section',
    id,
    hero = false,
    axis = 'y',
    scrollContainer,
    reducedMotion = 'auto',
    mode = 'auto',
    scrollDriven = true,
    threshold = 0.15,
    rootMargin = '0px 0px -8% 0px',
    once = true,
    debug = false,
    onProgress,
    onActiveChange,
    className,
    children,
    ...rest
  },
  forwardedRef
) {
  const showDebug = isCinemaDebugEnabled(debug);
  const { ref: timelineRef } = useCinemaTimeline<HTMLElement>({
    mode,
    axis,
    scrollContainer,
    reducedMotion,
    hero,
    threshold,
    rootMargin,
    once,
    debug: showDebug,
    onProgress,
    onActiveChange,
  });

  const engine = resolveCinemaEngine(mode);
  const effectiveScrollDriven =
    scrollDriven && engine === 'scroll-timeline' && !hero && !scrollContainer && axis === 'y';

  const contextValue = useMemo<CinemaChapterContextValue>(
    () => ({
      id,
      reducedMotion,
      scrollDriven: effectiveScrollDriven,
      hero,
      debug: showDebug,
      axis,
      scrollContainer,
    }),
    [axis, effectiveScrollDriven, hero, id, reducedMotion, scrollContainer, showDebug]
  );

  const Element = as;

  return (
    <CinemaChapterContext.Provider value={contextValue}>
      <Element
        ref={mergeCinemaRefs(timelineRef, forwardedRef)}
        id={id}
        className={joinCinemaClasses('inpsrcl-cinema-chapter', className)}
        data-inpsrcl-cinema="chapter"
        data-axis={axis}
        data-hero={hero ? 'true' : 'false'}
        data-active={hero ? 'true' : 'false'}
        data-progress={hero ? '1.000' : '0.000'}
        data-scroll-driven={effectiveScrollDriven ? 'true' : 'false'}
        data-reduced-motion-mode={reducedMotion === 'auto' ? undefined : reducedMotion}
        {...rest}
      >
        {showDebug ? (
          <span className="inpsrcl-cinema-debug" aria-hidden="true" data-cinema-debug="chapter">
            {id ? `chapter:${id}` : 'chapter'} · {engine}
            <span data-cinema-debug-live="" />
          </span>
        ) : null}
        {children}
      </Element>
    </CinemaChapterContext.Provider>
  );
});

Chapter.displayName = 'Chapter';
