import { forwardRef, useMemo, type CSSProperties } from 'react';
import { CinemaChapterContext } from './ChapterContext';
import { isCinemaDebugEnabled, joinCinemaClasses, mergeCinemaRefs } from './engine';
import type { CinemaChapterContextValue, CinemaStickyStageProps } from './types';
import { useCinemaTimeline } from './useCinemaTimeline';

/**
 * Scroll-pinned choreography track that reserves an explicit height upfront (preventing CLS)
 * and updates `--inpsrcl-cinema-progress` (`0..1`) directly on the DOM node across the pinned
 * scroll range without triggering per-frame React re-renders.
 */
export const StickyStage = forwardRef<HTMLElement, CinemaStickyStageProps>(function StickyStage(
  {
    as = 'section',
    id,
    height = '220vh',
    pinTop = '0px',
    reducedMotion = 'auto',
    debug = false,
    className,
    style,
    pinClassName,
    pinStyle,
    onProgress,
    onActiveChange,
    children,
    ...rest
  },
  forwardedRef
) {
  const showDebug = isCinemaDebugEnabled(debug);
  const { ref: timelineRef } = useCinemaTimeline<HTMLElement>({
    mode: 'observer',
    reducedMotion,
    once: false,
    stickyStage: true,
    onProgress,
    onActiveChange,
  });

  const contextValue = useMemo<CinemaChapterContextValue>(
    () => ({
      id,
      reducedMotion,
      scrollDriven: false,
      hero: false,
      debug: showDebug,
    }),
    [id, reducedMotion, showDebug]
  );

  const stageStyle: CSSProperties = {
    ...style,
    '--inpsrcl-cinema-stage-height': height,
    '--inpsrcl-cinema-stage-top': pinTop,
  } as CSSProperties;

  const Element = as;

  return (
    <CinemaChapterContext.Provider value={contextValue}>
      <Element
        ref={mergeCinemaRefs(timelineRef, forwardedRef)}
        id={id}
        className={joinCinemaClasses('inpsrcl-cinema-stage', className)}
        style={stageStyle}
        data-inpsrcl-cinema="stage"
        data-active="false"
        data-progress="0.000"
        data-reduced-motion-mode={reducedMotion === 'auto' ? undefined : reducedMotion}
        {...rest}
      >
        <div
          className={joinCinemaClasses('inpsrcl-cinema-stage__pin', pinClassName)}
          style={pinStyle}
          data-inpsrcl-cinema="stage-pin"
        >
          {showDebug ? (
            <span className="inpsrcl-cinema-debug" aria-hidden="true" data-cinema-debug="stage">
              {id ? `stage:${id}` : 'stage'} · {height}
            </span>
          ) : null}
          {children}
        </div>
      </Element>
    </CinemaChapterContext.Provider>
  );
});

StickyStage.displayName = 'StickyStage';
