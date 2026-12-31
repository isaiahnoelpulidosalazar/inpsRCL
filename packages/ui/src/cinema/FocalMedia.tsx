import { forwardRef, type CSSProperties } from 'react';
import { useChapterContext } from './ChapterContext';
import { isCinemaDebugEnabled, joinCinemaClasses, mergeCinemaRefs } from './engine';
import type { CinemaFocalMediaProps } from './types';
import { useCinemaTimeline } from './useCinemaTimeline';

/**
 * CLS-safe media container reserving an explicit CSS `aspect-ratio` and applying
 * scroll-linked focal positioning, subtle parallax, and zoom strictly via CSS custom
 * properties and GPU-composited transforms (no per-frame React re-renders).
 */
export const FocalMedia = forwardRef<HTMLElement, CinemaFocalMediaProps>(function FocalMedia(
  {
    aspectRatio = '16 / 9',
    focalPoint = '50% 50%',
    parallax = 24,
    zoom = [1, 1.06],
    hero,
    reducedMotion,
    scrollDriven,
    enterAt,
    exitAt,
    caption,
    debug,
    className,
    style,
    onProgress,
    children,
    ...rest
  },
  forwardedRef
) {
  const chapter = useChapterContext();
  const isHero = hero ?? chapter.hero;
  const effectiveAxis = chapter.axis ?? 'y';
  const effectiveScrollContainer = chapter.scrollContainer;
  const effectiveReducedMotion = reducedMotion ?? chapter.reducedMotion;
  const effectiveScrollDriven =
    (scrollDriven ?? chapter.scrollDriven) &&
    !isHero &&
    !chapter.subscribeStageProgress &&
    !effectiveScrollContainer &&
    effectiveAxis === 'y';
  const effectiveParallax = isHero ? 0 : parallax;
  const showDebug = isCinemaDebugEnabled(debug ?? chapter.debug);

  const { ref: timelineRef } = useCinemaTimeline<HTMLElement>({
    axis: effectiveAxis,
    scrollContainer: effectiveScrollContainer,
    reducedMotion: effectiveReducedMotion,
    hero: isHero,
    once: false,
    enterAt,
    exitAt,
    debug: showDebug,
    subscribeStageProgress: chapter.subscribeStageProgress,
    getStageProgress: chapter.getStageProgress,
    onProgress,
  });

  const mediaStyle: CSSProperties = {
    ...style,
    '--inpsrcl-cinema-aspect': aspectRatio,
    '--inpsrcl-cinema-focal': focalPoint,
    '--inpsrcl-cinema-parallax': `${effectiveParallax}px`,
    '--inpsrcl-cinema-parallax-abs': `${Math.abs(effectiveParallax)}px`,
    '--inpsrcl-cinema-zoom-from': String(isHero ? 1 : zoom[0]),
    '--inpsrcl-cinema-zoom-to': String(isHero ? 1 : zoom[1]),
  } as CSSProperties;

  return (
    <figure
      ref={mergeCinemaRefs(timelineRef, forwardedRef)}
      className={joinCinemaClasses('inpsrcl-cinema-media', className)}
      style={mediaStyle}
      data-inpsrcl-cinema="focal-media"
      data-hero={isHero ? 'true' : 'false'}
      data-active={isHero ? 'true' : 'false'}
      data-progress={isHero ? '1.000' : '0.000'}
      data-scroll-driven={effectiveScrollDriven ? 'true' : 'false'}
      data-reduced-motion-mode={
        effectiveReducedMotion === 'auto' ? undefined : effectiveReducedMotion
      }
      {...rest}
    >
      <div className="inpsrcl-cinema-media__frame">{children}</div>
      {caption ? (
        <figcaption className="inpsrcl-cinema-media__caption">{caption}</figcaption>
      ) : null}
      {showDebug ? (
        <span className="inpsrcl-cinema-debug" aria-hidden="true" data-cinema-debug="media">
          media · {aspectRatio}
          <span data-cinema-debug-live="" />
        </span>
      ) : null}
    </figure>
  );
});

FocalMedia.displayName = 'FocalMedia';
