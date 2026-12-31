import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  type CSSProperties,
  type ReactElement,
} from 'react';
import { joinCinemaClasses } from './engine';
import type { CinemaSequenceProps } from './types';

function isCueElement(node: unknown): node is ReactElement<{ index?: number }> {
  if (!isValidElement(node)) {
    return false;
  }
  const type = node.type as { displayName?: string };
  return type?.displayName === 'Cue';
}

/**
 * Stagger orchestrator configuring `--inpsrcl-cinema-stagger` and layout spacing
 * for child `Cue` elements while preserving natural DOM and focus order.
 *
 * When `autoIndex` is `true` (default), direct `Cue` children without an explicit
 * `index` prop receive sequential indices (`0, 1, 2, ...`).
 */
export const Sequence = forwardRef<HTMLElement, CinemaSequenceProps>(function Sequence(
  {
    as = 'div',
    layout = 'stack',
    staggerMs = 80,
    gap,
    columns,
    minColumnWidth = '240px',
    autoIndex = true,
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

  let nextAutoIndex = 0;
  const resolvedChildren = autoIndex
    ? Children.map(children, (child) => {
        if (!isCueElement(child)) {
          return child;
        }
        const currentIndex = nextAutoIndex++;
        if (child.props.index !== undefined) {
          return child;
        }
        return cloneElement(child, { index: currentIndex });
      })
    : children;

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
      {resolvedChildren}
    </Element>
  );
});

Sequence.displayName = 'Sequence';
