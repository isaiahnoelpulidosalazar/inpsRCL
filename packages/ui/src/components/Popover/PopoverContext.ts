import { createContext, useContext, type RefObject } from 'react';
import type { PortalContainer } from '../../primitives/Portal';
import type { PopoverPlacement } from './popoverPosition';

export type PopoverCloseReason = 'escape' | 'click-outside' | 'close-button' | 'trigger';

export type PopoverBodyPadding = 'none' | 'sm' | 'md' | 'lg';

export type PopoverFooterAlign = 'start' | 'center' | 'end' | 'between';

export type PopoverFooterGap = 'none' | 'xs' | 'sm' | 'md' | 'lg';

export interface PopoverContextValue {
  isOpen: boolean;
  setOpen: (nextOpen: boolean, reason?: PopoverCloseReason) => void;
  toggle: () => void;
  triggerId: string;
  contentId: string;
  titleId: string;
  descriptionId: string;
  hasTitle: boolean;
  hasDescription: boolean;
  setHasTitle: (mounted: boolean) => void;
  setHasDescription: (mounted: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
  anchorRef?: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  placement: PopoverPlacement;
  offset: number;
  viewportPadding: number;
  flip: boolean;
  shift: boolean;
  closeOnEscape: boolean;
  closeOnClickOutside: boolean;
  matchAnchorWidth: boolean;
  showArrow: boolean;
  portalContainer?: PortalContainer;
  disablePortal: boolean;
  disabled: boolean;
  modal: boolean;
  trapFocus: boolean;
  autoFocus: boolean;
  restoreFocus: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusTo?: HTMLElement | RefObject<HTMLElement | null> | null;
}

export const PopoverContext = createContext<PopoverContextValue | null>(null);

export function usePopoverContext(): PopoverContextValue | null {
  return useContext(PopoverContext);
}
