import type { RefObject } from 'react';
import { useFloatingPosition, type PopoverPlacement } from '../Popover/popoverPosition';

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
}) {
  return useFloatingPosition({
    enabled: isOpen,
    floatingNode: tooltipNode,
    anchorRef: triggerRef,
    placement,
    offset,
    viewportPadding,
    flip,
    shift,
  });
}
