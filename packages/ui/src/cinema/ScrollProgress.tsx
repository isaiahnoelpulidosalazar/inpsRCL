import { forwardRef, useEffect, useRef, type CSSProperties } from 'react';
import { useChapterContext } from './ChapterContext';
import {
  clampProgress,
  formatProgress,
  isCinemaBrowser,
  joinCinemaClasses,
  mergeCinemaRefs,
  resolveScrollRootElement,
  subscribeCinemaScrollFrame,
} from './engine';
import type { CinemaScrollProgressProps } from './types';

/**
 * Zero-re-render scroll progress indicator (`role="progressbar"`) that tracks either an enclosing
 * `StickyStage`, a custom `scrollContainer`, or the document viewport along `axis="y"` / `"x"`.
 */
export const ScrollProgress = forwardRef<HTMLDivElement, CinemaScrollProgressProps>(
  function ScrollProgress(
    {
      orientation = 'horizontal',
      axis,
      scrollContainer,
      placement = 'none',
      thickness = '3px',
      label = 'Scroll progress',
      className,
      style,
      ...rest
    },
    forwardedRef
  ) {
    const chapter = useChapterContext();
    const effectiveAxis = axis ?? chapter.axis ?? 'y';
    const effectiveScrollContainer = scrollContainer ?? chapter.scrollContainer;
    const rootRef = useRef<HTMLDivElement | null>(null);
    const barRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      const node = rootRef.current;
      const bar = barRef.current;
      if (!node || !bar || !isCinemaBrowser()) {
        return undefined;
      }

      const writeProgress = (value: number) => {
        const clamped = clampProgress(value);
        const formatted = formatProgress(clamped);
        node.style.setProperty('--inpsrcl-cinema-progress', formatted);
        node.setAttribute('data-progress', formatted);
        node.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
        bar.style.transform =
          orientation === 'vertical' ? `scaleY(${formatted})` : `scaleX(${formatted})`;
      };

      if (chapter.subscribeStageProgress) {
        const initial = chapter.getStageProgress?.();
        if (initial) {
          writeProgress(initial.progress);
        }
        return chapter.subscribeStageProgress((progress) => {
          writeProgress(progress);
        });
      }

      const scrollEl = resolveScrollRootElement(effectiveScrollContainer);

      const update = () => {
        if (scrollEl) {
          const maxScroll =
            effectiveAxis === 'x'
              ? scrollEl.scrollWidth - scrollEl.clientWidth
              : scrollEl.scrollHeight - scrollEl.clientHeight;
          const current = effectiveAxis === 'x' ? scrollEl.scrollLeft : scrollEl.scrollTop;
          writeProgress(maxScroll > 0 ? current / maxScroll : 0);
          return;
        }

        const doc = document.documentElement;
        if (effectiveAxis === 'x') {
          const maxScroll = doc.scrollWidth - (window.innerWidth || doc.clientWidth || 0);
          const current = window.scrollX || doc.scrollLeft || 0;
          writeProgress(maxScroll > 0 ? current / maxScroll : 0);
        } else {
          const maxScroll = doc.scrollHeight - (window.innerHeight || doc.clientHeight || 0);
          const current = window.scrollY || doc.scrollTop || 0;
          writeProgress(maxScroll > 0 ? current / maxScroll : 0);
        }
      };

      update();
      return subscribeCinemaScrollFrame(update, scrollEl);
    }, [
      chapter,
      effectiveAxis,
      effectiveScrollContainer,
      orientation,
    ]);

    const progressStyle: CSSProperties = {
      ...style,
      '--inpsrcl-cinema-progress-thickness': thickness,
    } as CSSProperties;

    return (
      <div
        ref={mergeCinemaRefs(rootRef, forwardedRef)}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        aria-orientation={orientation}
        className={joinCinemaClasses('inpsrcl-cinema-progress', className)}
        style={progressStyle}
        data-inpsrcl-cinema="scroll-progress"
        data-orientation={orientation}
        data-placement={placement}
        data-progress="0.000"
        {...rest}
      >
        <div ref={barRef} className="inpsrcl-cinema-progress__bar" />
      </div>
    );
  }
);

ScrollProgress.displayName = 'ScrollProgress';
