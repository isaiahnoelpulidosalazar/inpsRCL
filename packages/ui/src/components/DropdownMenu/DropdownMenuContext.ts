import { createContext, useContext, type RefObject } from 'react';
import type { PortalContainer } from '../../primitives/Portal';
import type { PopoverPlacement } from '../Popover/popoverPosition';

export type DropdownMenuPlacement = PopoverPlacement;

export type DropdownMenuCloseReason = 'escape' | 'click-outside' | 'select' | 'trigger' | 'tab';

export type DropdownMenuFocusStrategy = 'first' | 'last';

export interface DropdownMenuContextValue {
  isOpen: boolean;
  setOpen: (
    nextOpen: boolean,
    reason?: DropdownMenuCloseReason,
    focusStrategy?: DropdownMenuFocusStrategy
  ) => void;
  toggle: (focusStrategy?: DropdownMenuFocusStrategy) => void;
  triggerId: string;
  menuId: string;
  triggerRef: RefObject<HTMLElement | null>;
  anchorRef?: RefObject<HTMLElement | null>;
  menuRef: RefObject<HTMLDivElement | null>;
  focusStrategyRef: RefObject<DropdownMenuFocusStrategy>;
  activeItemId: string | null;
  setActiveItemId: (id: string | null) => void;
  placement: DropdownMenuPlacement;
  offset: number;
  viewportPadding: number;
  flip: boolean;
  shift: boolean;
  matchTriggerWidth: boolean;
  closeOnSelect: boolean;
  closeOnEscape: boolean;
  closeOnClickOutside: boolean;
  closeOnTab: boolean;
  portalContainer?: PortalContainer;
  disablePortal: boolean;
  disabled: boolean;
  restoreFocus: boolean;
}

export const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null);

export function useDropdownMenuContext(): DropdownMenuContextValue | null {
  return useContext(DropdownMenuContext);
}
