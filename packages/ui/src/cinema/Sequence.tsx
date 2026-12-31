import { forwardRef, type CSSProperties } from 'react';
import { joinCinemaClasses } from './engine';
import type { CinemaSequenceProps } from './types';

/**
 * Stagger orchestrator configuring `--inpsrcl-cinema-stagger` and layout spacing
 * for child `Cue` elements while preserving natural DOM and focus order.
 */
export const Sequence = forwardRef<HTMLElement, CinemaSequenceProps>(function Sequence(
  {
    as = 'div',
    layout = 'stack',
    staggerMs = 80,
    gap,
    columns,
    minColumnWidth = '240px',
    className,
    style,
    children,
    ...rest
  },
  forwardedRef
) {
  const sequenceStyle: CSSProperties = {
    ...style,
    '--inpsrcl-cinema-stagger': `${Math.max(0, staggerMs)}ms`,
    ...(gap !== undefined ? { '--inpsrcl-cinema-gap': gap } : null),
    ...(columns !== undefined ? { '--inpsrcl-cinema-columns': String(columns) } : null),
    ...(layout === 'grid' ? { '--inpsrcl-cinema-min-column': minColumnWidth } : null),
  } as CSSProperties;

  const Element = as;

  return (
    <Element
      ref={forwardedRef as never}
      className={joinCinemaClasses('inpsrcl-cinema-sequence', className)}
      style={sequenceStyle}
      data-inpsrcl-cinema="sequence"
      data-layout={layout}
      {...rest}
    >
      {children}
    </Element>
  );
});

Sequence.displayName = 'Sequence';
