import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Portal } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import {
  computePopoverPosition,
  type PopoverPlacement,
  type PopoverSide,
} from '../Popover/popoverPosition';
import { useDropdownMenuContext } from './DropdownMenuContext';

export type MenuListSize = 'sm' | 'md' | 'lg';

export interface MenuListProps extends HTMLAttributes<HTMLDivElement> {
  /** Width and item density preset for the menu list. Defaults to `'md'`. */
  size?: MenuListSize;
  /** Accessible `aria-label` when overriding the default `aria-labelledby` trigger link. */
  'aria-label'?: string;
}

interface MenuPositionState {
  top: number;
  left: number;
  placement: PopoverPlacement;
  side: PopoverSide;
  flipped: boolean;
  minWidth?: number;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const ENABLED_MENUITEM_SELECTOR = [
  '[role="menuitem"]:not([aria-disabled="true"]):not(:disabled)',
  '[role="menuitemcheckbox"]:not([aria-disabled="true"]):not(:disabled)',
  '[role="menuitemradio"]:not([aria-disabled="true"]):not(:disabled)',
].join(', ');

function getEnabledMenuItems(container: HTMLElement | null): HTMLElement[] {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll<HTMLElement>(ENABLED_MENUITEM_SELECTOR));
}

function getItemTextForTypeahead(item: HTMLElement): string {
  const explicit = item.getAttribute('data-text-value');
  if (explicit) {
    return explicit.trim().toLowerCase();
  }
  return (item.textContent ?? '').trim().toLowerCase();
}

export const MenuList = forwardRef<HTMLDivElement, MenuListProps>(function MenuList(props, ref) {
  const menu = useDropdownMenuContext();
  const {
    size = 'md',
    className,
    style,
    id: idProp,
    onKeyDown,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...restProps
  } = props;

  const isOpen = menu?.isOpen ?? false;
  const placementProp = menu?.placement ?? 'bottom-start';
  const offset = menu?.offset ?? 6;
  const viewportPadding = menu?.viewportPadding ?? 8;
  const flip = menu?.flip ?? true;
  const shift = menu?.shift ?? true;
  const matchTriggerWidth = menu?.matchTriggerWidth ?? false;
  const closeOnEscape = menu?.closeOnEscape ?? true;
  const closeOnClickOutside = menu?.closeOnClickOutside ?? true;
  const closeOnTab = menu?.closeOnTab ?? true;
  const portalContainer = menu?.portalContainer;
  const disablePortal = menu?.disablePortal ?? false;
  const restoreFocus = menu?.restoreFocus ?? true;
  const triggerRef = menu?.triggerRef;
  const anchorRef = menu?.anchorRef;
  const contextMenuRef = menu?.menuRef;

  const localMenuRef = useRef<HTMLDivElement>(null);
  const typeaheadBufferRef = useRef('');
  const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [menuNode, setMenuNode] = useState<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<MenuPositionState | null>(null);

  const mergedMenuRef = useMemo(
    () => mergeRefs(contextMenuRef, localMenuRef, setMenuNode, ref),
    [contextMenuRef, ref]
  );

  const clickOutsideTargets = useMemo(() => {
    const targets: Array<RefObject<HTMLElement | null>> = [localMenuRef];
    if (triggerRef) {
      targets.push(triggerRef);
    }
    if (anchorRef) {
      targets.push(anchorRef);
    }
    return targets;
  }, [anchorRef, triggerRef]);

  useClickOutside(
    clickOutsideTargets,
    () => {
      menu?.setOpen(false, 'click-outside');
    },
    {
      enabled: isOpen && closeOnClickOutside && menuNode !== null,
    }
  );

  useEscapeKey(
    () => {
      menu?.setOpen(false, 'escape');
      if (restoreFocus) {
        triggerRef?.current?.focus({ preventScroll: true });
      }
    },
    {
      enabled: isOpen && closeOnEscape && menuNode !== null,
      capture: true,
      preventDefault: true,
    }
  );

  useEffect(() => {
    return () => {
      if (typeaheadTimerRef.current !== null) {
        clearTimeout(typeaheadTimerRef.current);
      }
    };
  }, []);

  const focusStrategyRef = menu?.focusStrategyRef;
  const setActiveItemId = menu?.setActiveItemId;

  useEffect(() => {
    if (!isOpen || !menuNode) {
      return;
    }

    const items = getEnabledMenuItems(menuNode);
    if (items.length === 0) {
      setActiveItemId?.(null);
      menuNode.focus({ preventScroll: true });
      return;
    }

    const strategy = focusStrategyRef?.current ?? 'first';
    const targetItem = strategy === 'last' ? items[items.length - 1] : items[0];

    if (targetItem) {
      setActiveItemId?.(targetItem.id || null);
      targetItem.focus({ preventScroll: true });
    }
  }, [focusStrategyRef, isOpen, menuNode, setActiveItemId]);

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || !menuNode) {
      return undefined;
    }

    const anchor = anchorRef?.current ?? triggerRef?.current ?? null;

    const updatePosition = () => {
      if (!anchor || !menuNode) {
        return;
      }

      const anchorRect = anchor.getBoundingClientRect();
      const menuRect = menuNode.getBoundingClientRect();
      const floatingWidth = menuNode.offsetWidth > 0 ? menuNode.offsetWidth : menuRect.width;
      const floatingHeight = menuNode.offsetHeight > 0 ? menuNode.offsetHeight : menuRect.height;

      const minWidth = matchTriggerWidth ? anchorRect.width : undefined;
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
        placement: placementProp,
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
        minWidth,
      });
    };

    updatePosition();

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(menuNode);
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
    flip,
    isOpen,
    matchTriggerWidth,
    menuNode,
    offset,
    placementProp,
    shift,
    triggerRef,
    viewportPadding,
  ]);

  const focusItemAtIndex = useCallback(
    (items: HTMLElement[], index: number) => {
      const target = items[index];
      if (!target) {
        return;
      }
      menu?.setActiveItemId(target.id || null);
      target.focus({ preventScroll: true });
    },
    [menu]
  );

  const handleMenuKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || !menuNode) {
        return;
      }

      const items = getEnabledMenuItems(menuNode);
      const activeElement = menuNode.ownerDocument.activeElement as HTMLElement | null;
      const currentIndex = activeElement ? items.indexOf(activeElement) : -1;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (items.length === 0) {
          return;
        }
        const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
        focusItemAtIndex(items, nextIndex);
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (items.length === 0) {
          return;
        }
        const prevIndex =
          currentIndex === -1 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
        focusItemAtIndex(items, prevIndex);
        return;
      }

      if (event.key === 'Home' || event.key === 'PageUp') {
        event.preventDefault();
        if (items.length > 0) {
          focusItemAtIndex(items, 0);
        }
        return;
      }

      if (event.key === 'End' || event.key === 'PageDown') {
        event.preventDefault();
        if (items.length > 0) {
          focusItemAtIndex(items, items.length - 1);
        }
        return;
      }

      if (event.key === 'Tab' && closeOnTab) {
        event.preventDefault();
        menu?.setOpen(false, 'tab');
        if (restoreFocus) {
          triggerRef?.current?.focus({ preventScroll: true });
        }
        return;
      }

      if (
        event.key.length === 1 &&
        event.key.trim() !== '' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        items.length > 0
      ) {
        if (typeaheadTimerRef.current !== null) {
          clearTimeout(typeaheadTimerRef.current);
        }

        const char = event.key.toLowerCase();
        const isRepeatedSameChar =
          typeaheadBufferRef.current.length === 1 && typeaheadBufferRef.current === char;
        const nextBuffer = isRepeatedSameChar ? char : typeaheadBufferRef.current + char;
        typeaheadBufferRef.current = nextBuffer;

        typeaheadTimerRef.current = setTimeout(() => {
          typeaheadBufferRef.current = '';
          typeaheadTimerRef.current = null;
        }, 500);

        const startOffset =
          currentIndex >= 0 && (isRepeatedSameChar || nextBuffer.length === 1)
            ? currentIndex + 1
            : Math.max(currentIndex, 0);

        const findMatchIndex = (query: string) => {
          for (let step = 0; step < items.length; step += 1) {
            const candidateIndex = (startOffset + step) % items.length;
            const candidate = items[candidateIndex];
            if (candidate && getItemTextForTypeahead(candidate).startsWith(query)) {
              return candidateIndex;
            }
          }
          return -1;
        };

        let matchedIndex = findMatchIndex(nextBuffer);
        if (matchedIndex === -1 && nextBuffer.length > 1) {
          matchedIndex = findMatchIndex(char);
          if (matchedIndex !== -1) {
            typeaheadBufferRef.current = char;
          }
        }

        if (matchedIndex !== -1) {
          event.preventDefault();
          focusItemAtIndex(items, matchedIndex);
        }
      }
    },
    [closeOnTab, focusItemAtIndex, menu, menuNode, onKeyDown, restoreFocus, triggerRef]
  );

  if (!isOpen) {
    return null;
  }

  const menuId = idProp ?? menu?.menuId;
  const resolvedAriaLabelledBy = ariaLabelledBy ?? (!ariaLabel ? menu?.triggerId : undefined);

  const activePlacement = position?.placement ?? placementProp;
  const activeSide =
    position?.side ?? (placementProp.split('-')[0] as PopoverSide | undefined) ?? 'bottom';

  const positionStyle: CSSProperties = {
    top: `${position?.top ?? 0}px`,
    left: `${position?.left ?? 0}px`,
    ...(position?.minWidth !== undefined ? { minWidth: `${position.minWidth}px` } : undefined),
  };

  return (
    <Portal container={portalContainer} disabled={disablePortal}>
      <div
        {...restProps}
        ref={mergedMenuRef}
        id={menuId}
        role="menu"
        aria-orientation="vertical"
        aria-label={ariaLabel}
        aria-labelledby={resolvedAriaLabelledBy}
        tabIndex={-1}
        data-state="open"
        data-placement={activePlacement}
        data-side={activeSide}
        data-flipped={String(position?.flipped ?? false)}
        style={style ? { ...positionStyle, ...style } : positionStyle}
        className={cn(
          'insrcl-menu-list',
          `insrcl-menu-list--size-${size}`,
          `insrcl-menu-list--side-${activeSide}`,
          className
        )}
        onKeyDown={handleMenuKeyDown}
      >
        {children}
      </div>
    </Portal>
  );
});

MenuList.displayName = 'MenuList';
