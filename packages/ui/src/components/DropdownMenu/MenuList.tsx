import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { Portal } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { useIsomorphicLayoutEffect } from '../../utils/motion';
import { useFloatingDismiss, useTransitionPresence } from '../../utils/presence';
import { mergeRefs } from '../../utils/refs';
import { getFloatingSurfaceProps, useFloatingPosition } from '../Popover/popoverPosition';
import { useDropdownMenuContext } from './DropdownMenuContext';

export type MenuListSize = 'sm' | 'md' | 'lg';

export interface MenuListProps extends HTMLAttributes<HTMLDivElement> {
  /** Width and item density preset for the menu list. Defaults to `'md'`. */
  size?: MenuListSize;
  /** Accessible `aria-label` when overriding the default `aria-labelledby` trigger link. */
  'aria-label'?: string;
}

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
    onTransitionEnd,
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

  const mergedMenuRef = useMemo(
    () => mergeRefs(contextMenuRef, localMenuRef, setMenuNode, ref),
    [contextMenuRef, ref]
  );

  const presence = useTransitionPresence(isOpen, menuNode);

  useFloatingDismiss(
    isOpen && menuNode !== null,
    closeOnClickOutside,
    closeOnEscape,
    localMenuRef,
    triggerRef,
    anchorRef,
    () => menu?.setOpen(false, 'click-outside'),
    () => {
      menu?.setOpen(false, 'escape');
      if (restoreFocus) {
        triggerRef?.current?.focus({ preventScroll: true });
      }
    }
  );

  useEffect(() => {
    return () => {
      if (typeaheadTimerRef.current !== null) {
        clearTimeout(typeaheadTimerRef.current);
      }
    };
  }, []);

  const position = useFloatingPosition({
    enabled: isOpen,
    floatingNode: menuNode,
    anchorRef,
    fallbackAnchorRef: triggerRef,
    placement: placementProp,
    offset,
    viewportPadding,
    flip,
    shift,
    matchAnchorWidth: matchTriggerWidth,
  });

  const focusStrategyRef = menu?.focusStrategyRef;
  const setActiveItemId = menu?.setActiveItemId;

  useIsomorphicLayoutEffect(() => {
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
      if (event.defaultPrevented || !menuNode || !isOpen) {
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
    [closeOnTab, focusItemAtIndex, isOpen, menu, menuNode, onKeyDown, restoreFocus, triggerRef]
  );

  if (!presence.isMounted) {
    return null;
  }

  const menuId = idProp ?? menu?.menuId;
  const resolvedAriaLabelledBy = ariaLabelledBy ?? (!ariaLabel ? menu?.triggerId : undefined);

  const { activeSide, surfaceProps } = getFloatingSurfaceProps(position, placementProp, style);

  return (
    <Portal container={portalContainer} disabled={disablePortal}>
      <div
        {...restProps}
        ref={mergedMenuRef}
        id={menuId}
        role="menu"
        aria-orientation="vertical"
        aria-hidden={presence.isClosing ? true : undefined}
        aria-label={ariaLabel}
        aria-labelledby={resolvedAriaLabelledBy}
        tabIndex={-1}
        {...presence.attrs}
        {...surfaceProps}
        className={cn(
          'inpsrcl-menu-list',
          `inpsrcl-menu-list--size-${size}`,
          `inpsrcl-menu-list--side-${activeSide}`,
          presence.isClosing && 'inpsrcl-menu-list--closing',
          className
        )}
        onKeyDown={handleMenuKeyDown}
        onTransitionEnd={presence.bindTransitionEnd(onTransitionEnd)}
      >
        {children}
      </div>
    </Portal>
  );
});

MenuList.displayName = 'MenuList';
