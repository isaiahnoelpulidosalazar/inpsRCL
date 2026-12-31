import { forwardRef, useCallback, useMemo, useRef, type CSSProperties } from 'react';
import { CinemaChapterContext, useChapterContext } from './ChapterContext';
import { isCinemaDebugEnabled, joinCinemaClasses, mergeCinemaRefs } from './engine';
import type {
  CinemaChapterContextValue,
  CinemaStageProgressListener,
  CinemaStickyStageProps,
  CinemaTimelineState,
} from './types';
import { useCinemaTimeline } from './useCinemaTimeline';

/**
 * Scroll-pinned choreography track that reserves an explicit height upfront (preventing CLS),
 * updates `--inpsrcl-cinema-progress` (`0..1`) directly on the DOM node, and broadcasts progress
 * to nested `Cue` and `FocalMedia` primitives without triggering per-frame React re-renders.
 */
export const StickyStage = forwardRef<HTMLElement, CinemaStickyStageProps>(function StickyStage(
  {
    as = 'section',
    id,
    height = '220vh',
    pinTop = '0px',
    axis,
    scrollContainer,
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
  const parent = useChapterContext();
  const effectiveAxis = axis ?? parent.axis ?? 'y';
  const effectiveScrollContainer = scrollContainer ?? parent.scrollContainer;
  const showDebug = isCinemaDebugEnabled(debug);
  const stageListenersRef = useRef<Set<CinemaStageProgressListener>>(new Set());
  const stageSnapshotRef = useRef({ progress: 0, active: false });

  const broadcastStageSnapshot = useCallback((progress: number, active: boolean) => {
    stageSnapshotRef.current = { progress, active };
    for (const listener of stageListenersRef.current) {
      listener(progress, active);
    }
  }, []);

  const subscribeStageProgress = useCallback((listener: CinemaStageProgressListener) => {
    stageListenersRef.current.add(listener);
    return () => {
      stageListenersRef.current.delete(listener);
    };
  }, []);

  const getStageProgress = useCallback(() => stageSnapshotRef.current, []);

  const handleStageProgress = useCallback(
    (progress: number, state: CinemaTimelineState) => {
      broadcastStageSnapshot(progress, state.active);
      onProgress?.(progress, state);
    },
    [broadcastStageSnapshot, onProgress]
  );

  const handleStageActiveChange = useCallback(
    (active: boolean, state: CinemaTimelineState) => {
      broadcastStageSnapshot(state.progress, active);
      onActiveChange?.(active, state);
    },
    [broadcastStageSnapshot, onActiveChange]
  );

  const { ref: timelineRef } = useCinemaTimeline<HTMLElement>({
    mode: 'observer',
    axis: effectiveAxis,
    scrollContainer: effectiveScrollContainer,
    reducedMotion,
    once: false,
    stickyStage: true,
    debug: showDebug,
    onProgress: handleStageProgress,
    onActiveChange: handleStageActiveChange,
  });

  const contextValue = useMemo<CinemaChapterContextValue>(
    () => ({
      id,
      reducedMotion,
      scrollDriven: false,
      hero: false,
      debug: showDebug,
      axis: effectiveAxis,
      scrollContainer: effectiveScrollContainer,
      subscribeStageProgress,
      getStageProgress,
    }),
    [
      effectiveAxis,
      effectiveScrollContainer,
      getStageProgress,
      id,
      reducedMotion,
      showDebug,
      subscribeStageProgress,
    ]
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
        data-axis={effectiveAxis}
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
              <span data-cinema-debug-live="" />
            </span>
          ) : null}
          {children}
        </div>
      </Element>
    </CinemaChapterContext.Provider>
  );
});

StickyStage.displayName = 'StickyStage';
