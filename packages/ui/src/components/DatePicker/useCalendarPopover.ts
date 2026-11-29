import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { computePopoverPosition, type PopoverPlacement } from '../Popover/popoverPosition';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useCalendarPopover({
  anchorRef,
  isOpen,
  placement,
  offset,
  fallbackWidth,
  fallbackHeight,
  viewYear,
  viewMonth,
  onClose,
}: {
  anchorRef: RefObject<HTMLDivElement | null>;
  isOpen: boolean;
  placement: PopoverPlacement;
  offset: number;
  fallbackWidth: number;
  fallbackHeight: number;
  viewYear: number;
  viewMonth: number;
  onClose: (restoreFocus: boolean) => void;
}) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const updatePopoverPosition = useCallback(() => {
    const anchorEl = anchorRef.current;
    const popoverEl = popoverRef.current;
    if (!anchorEl || !popoverEl || typeof window === 'undefined') {
      return;
    }
    const anchorRect = anchorEl.getBoundingClientRect();
    const floatingRect = popoverEl.getBoundingClientRect();
    const computed = computePopoverPosition({
      anchorRect,
      floatingSize: {
        width: floatingRect.width || fallbackWidth,
        height: floatingRect.height || fallbackHeight,
      },
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      placement,
      offset,
    });
    setPopoverCoords({ top: computed.top, left: computed.left });
  }, [anchorRef, fallbackHeight, fallbackWidth, offset, placement]);

  const handlePopoverRef = useCallback(
    (node: HTMLDivElement | null) => {
      popoverRef.current = node;
      if (node) {
        updatePopoverPosition();
      }
    },
    [updatePopoverPosition]
  );

  useIsomorphicLayoutEffect(() => {
    if (!isOpen) {
      return;
    }
    updatePopoverPosition();
    if (typeof window === 'undefined') {
      return;
    }
    window.addEventListener('resize', updatePopoverPosition);
    window.addEventListener('scroll', updatePopoverPosition, true);
    return () => {
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', updatePopoverPosition, true);
    };
  }, [isOpen, updatePopoverPosition, viewYear, viewMonth]);

  useClickOutside([anchorRef, popoverRef], () => onClose(false), {
    enabled: isOpen,
  });

  useEscapeKey(
    (event) => {
      event.stopPropagation();
      onClose(true);
    },
    { enabled: isOpen, preventDefault: true }
  );

  return {
    popoverCoords,
    handlePopoverRef,
  };
}
