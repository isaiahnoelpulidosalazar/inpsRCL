import { useState, type CSSProperties, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../utils/motion';

export type PopoverSide = 'top' | 'bottom' | 'left' | 'right';

export type PopoverAlign = 'start' | 'center' | 'end';

export type PopoverPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export interface PopoverRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface PopoverDimensions {
  width: number;
  height: number;
}

export interface ComputePopoverPositionInput {
  anchorRect: PopoverRect;
  floatingSize: PopoverDimensions;
  viewport: PopoverDimensions;
  placement?: PopoverPlacement;
  offset?: number;
  viewportPadding?: number;
  flip?: boolean;
  shift?: boolean;
}

export interface ComputedPopoverPosition {
  top: number;
  left: number;
  placement: PopoverPlacement;
  side: PopoverSide;
  align: PopoverAlign;
  flipped: boolean;
  arrowLeft: number;
  arrowTop: number;
}

export function parsePopoverPlacement(placement: PopoverPlacement): {
  side: PopoverSide;
  align: PopoverAlign;
} {
  const [rawSide, rawAlign] = placement.split('-') as [PopoverSide, PopoverAlign | undefined];
  return {
    side: rawSide,
    align: rawAlign ?? 'center',
  };
}

export function formatPopoverPlacement(side: PopoverSide, align: PopoverAlign): PopoverPlacement {
  if (align === 'center') {
    return side;
  }
  return `${side}-${align}` as PopoverPlacement;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

function getBaseCoordinates(
  side: PopoverSide,
  align: PopoverAlign,
  anchorRect: PopoverRect,
  floatingSize: PopoverDimensions,
  offset: number
): { top: number; left: number } {
  let top = 0;
  let left = 0;

  if (side === 'top') {
    top = anchorRect.top - offset - floatingSize.height;
  } else if (side === 'bottom') {
    top = anchorRect.bottom + offset;
  } else if (side === 'left') {
    left = anchorRect.left - offset - floatingSize.width;
  } else {
    left = anchorRect.right + offset;
  }

  if (side === 'top' || side === 'bottom') {
    if (align === 'start') {
      left = anchorRect.left;
    } else if (align === 'end') {
      left = anchorRect.right - floatingSize.width;
    } else {
      left = anchorRect.left + (anchorRect.width - floatingSize.width) / 2;
    }
  } else {
    if (align === 'start') {
      top = anchorRect.top;
    } else if (align === 'end') {
      top = anchorRect.bottom - floatingSize.height;
    } else {
      top = anchorRect.top + (anchorRect.height - floatingSize.height) / 2;
    }
  }

  return { top, left };
}

export function computePopoverPosition(
  input: ComputePopoverPositionInput
): ComputedPopoverPosition {
  const {
    anchorRect,
    floatingSize,
    viewport,
    placement = 'bottom',
    offset = 8,
    viewportPadding = 8,
    flip = true,
    shift = true,
  } = input;

  const { side: initialSide, align } = parsePopoverPlacement(placement);
  let resolvedSide: PopoverSide = initialSide;

  if (flip) {
    const spaceTop = anchorRect.top - viewportPadding - offset;
    const spaceBottom = viewport.height - anchorRect.bottom - viewportPadding - offset;
    const spaceLeft = anchorRect.left - viewportPadding - offset;
    const spaceRight = viewport.width - anchorRect.right - viewportPadding - offset;

    if (initialSide === 'bottom' && spaceBottom < floatingSize.height && spaceTop > spaceBottom) {
      resolvedSide = 'top';
    } else if (initialSide === 'top' && spaceTop < floatingSize.height && spaceBottom > spaceTop) {
      resolvedSide = 'bottom';
    } else if (
      initialSide === 'right' &&
      spaceRight < floatingSize.width &&
      spaceLeft > spaceRight
    ) {
      resolvedSide = 'left';
    } else if (initialSide === 'left' && spaceLeft < floatingSize.width && spaceRight > spaceLeft) {
      resolvedSide = 'right';
    }
  }

  let { top, left } = getBaseCoordinates(resolvedSide, align, anchorRect, floatingSize, offset);

  if (shift) {
    const maxLeft = viewport.width - floatingSize.width - viewportPadding;
    const maxTop = viewport.height - floatingSize.height - viewportPadding;

    left = clamp(left, viewportPadding, maxLeft);
    top = clamp(top, viewportPadding, maxTop);
  }

  const anchorCenterX = anchorRect.left + anchorRect.width / 2;
  const anchorCenterY = anchorRect.top + anchorRect.height / 2;
  const arrowInset = 12;

  const arrowLeft = clamp(
    anchorCenterX - left,
    arrowInset,
    Math.max(arrowInset, floatingSize.width - arrowInset)
  );
  const arrowTop = clamp(
    anchorCenterY - top,
    arrowInset,
    Math.max(arrowInset, floatingSize.height - arrowInset)
  );

  return {
    top,
    left,
    placement: formatPopoverPlacement(resolvedSide, align),
    side: resolvedSide,
    align,
    flipped: resolvedSide !== initialSide,
    arrowLeft,
    arrowTop,
  };
}

export function useFloatingPosition({
  enabled,
  floatingNode,
  anchorRef,
  fallbackAnchorRef,
  placement,
  offset,
  viewportPadding,
  flip,
  shift,
  matchAnchorWidth = false,
}: {
  enabled: boolean;
  floatingNode: HTMLElement | null;
  anchorRef?: RefObject<HTMLElement | null>;
  fallbackAnchorRef?: RefObject<HTMLElement | null>;
  placement: PopoverPlacement;
  offset: number;
  viewportPadding: number;
  flip: boolean;
  shift: boolean;
  matchAnchorWidth?: boolean;
}): (ComputedPopoverPosition & { minWidth?: number }) | null {
  const [position, setPosition] = useState<
    (ComputedPopoverPosition & { minWidth?: number }) | null
  >(null);

  useIsomorphicLayoutEffect(() => {
    if (!enabled || !floatingNode) {
      return undefined;
    }

    const anchor = anchorRef?.current ?? fallbackAnchorRef?.current ?? null;

    const updatePosition = () => {
      if (!anchor || !floatingNode) {
        return;
      }

      const anchorRect = anchor.getBoundingClientRect();
      const floatingRect = floatingNode.getBoundingClientRect();
      const floatingWidth =
        floatingNode.offsetWidth > 0 ? floatingNode.offsetWidth : floatingRect.width;
      const floatingHeight =
        floatingNode.offsetHeight > 0 ? floatingNode.offsetHeight : floatingRect.height;

      const minWidth = matchAnchorWidth ? anchorRect.width : undefined;
      const effectiveWidth =
        minWidth !== undefined ? Math.max(floatingWidth, minWidth) : floatingWidth;

      const computed = computePopoverPosition({
        anchorRect: {
          top: anchorRect.top,
          left: anchorRect.left,
          right: anchorRect.right,
          bottom: anchorRect.bottom,
          width: anchorRect.width,
          height: anchorRect.height,
        },
        floatingSize: {
          width: effectiveWidth,
          height: floatingHeight,
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        placement,
        offset,
        viewportPadding,
        flip,
        shift,
      });

      setPosition({ ...computed, minWidth });
    };

    updatePosition();

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(floatingNode);
      if (anchor) {
        resizeObserver.observe(anchor);
      }
    }

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      resizeObserver?.disconnect();
    };
  }, [
    anchorRef,
    enabled,
    fallbackAnchorRef,
    flip,
    floatingNode,
    matchAnchorWidth,
    offset,
    placement,
    shift,
    viewportPadding,
  ]);

  return position;
}

export function getFloatingSurfaceProps(
  position: (ComputedPopoverPosition & { minWidth?: number }) | null,
  fallbackPlacement: PopoverPlacement,
  userStyle?: CSSProperties,
  extraStyle?: CSSProperties
) {
  const activeSide =
    position?.side ?? (fallbackPlacement.split('-')[0] as PopoverSide | undefined) ?? 'bottom';
  const positionStyle: CSSProperties = {
    top: `${position?.top ?? 0}px`,
    left: `${position?.left ?? 0}px`,
    ...(position?.minWidth !== undefined ? { minWidth: `${position.minWidth}px` } : undefined),
    ...extraStyle,
    ...userStyle,
  };

  return {
    activeSide,
    surfaceProps: {
      'data-placement': position?.placement ?? fallbackPlacement,
      'data-side': activeSide,
      'data-flipped': String(position?.flipped ?? false),
      style: positionStyle,
    },
  };
}
