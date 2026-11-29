import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import {
  computePopoverPosition,
  type PopoverPlacement,
  type PopoverSide,
} from '../Popover/popoverPosition';

interface TooltipPositionState {
  top: number;
  left: number;
  placement: PopoverPlacement;
  side: PopoverSide;
  flipped: boolean;
  arrowLeft: number;
  arrowTop: number;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function mergeTooltipDescribedBy(
  existing: string | undefined,
  tooltipId: string | undefined
): string | undefined {
  const parts: string[] = [];

  if (existing) {
    for (const token of existing.split(/\s+/)) {
      if (token && !parts.includes(token)) {
        parts.push(token);
      }
    }
  }

  if (tooltipId && !parts.includes(tooltipId)) {
    parts.push(tooltipId);
  }

  return parts.length > 0 ? parts.join(' ') : undefined;
}

export function useTooltipPosition({
  isOpen,
  tooltipNode,
  triggerRef,
  placement,
  offset,
  viewportPadding,
  flip,
  shift,
}: {
  isOpen: boolean;
  tooltipNode: HTMLDivElement | null;
  triggerRef: RefObject<HTMLElement | null>;
  placement: PopoverPlacement;
  offset: number;
  viewportPadding: number;
  flip: boolean;
  shift: boolean;
}): TooltipPositionState | null {
  const [position, setPosition] = useState<TooltipPositionState | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || !tooltipNode) {
      return undefined;
    }

    const trigger = triggerRef.current;

    const updatePosition = () => {
      if (!trigger || !tooltipNode) {
        return;
      }

      const anchorRect = trigger.getBoundingClientRect();
      const tooltipRect = tooltipNode.getBoundingClientRect();
      const floatingWidth =
        tooltipNode.offsetWidth > 0 ? tooltipNode.offsetWidth : tooltipRect.width;
      const floatingHeight =
        tooltipNode.offsetHeight > 0 ? tooltipNode.offsetHeight : tooltipRect.height;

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
          width: floatingWidth,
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

      setPosition({
        top: computed.top,
        left: computed.left,
        placement: computed.placement,
        side: computed.side,
        flipped: computed.flipped,
        arrowLeft: computed.arrowLeft,
        arrowTop: computed.arrowTop,
      });
    };

    updatePosition();

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(tooltipNode);
      if (trigger) {
        resizeObserver.observe(trigger);
      }
    }

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      resizeObserver?.disconnect();
    };
  }, [flip, isOpen, offset, placement, shift, tooltipNode, triggerRef, viewportPadding]);

  return position;
}
