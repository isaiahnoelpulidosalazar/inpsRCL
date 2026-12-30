import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import type { PortalContainer } from '../../primitives/Portal';
import {
  DropdownMenuContext,
  type DropdownMenuCloseReason,
  type DropdownMenuContextValue,
  type DropdownMenuFocusStrategy,
  type DropdownMenuPlacement,
} from './DropdownMenuContext';
import { MenuItem } from './MenuItem';
import { MenuList } from './MenuList';
import { MenuSeparator } from './MenuSeparator';
import { MenuTrigger } from './MenuTrigger';

export interface DropdownMenuProps {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired whenever open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Callback fired when dismissal occurs, receiving the dismissal reason. */
  onClose?: (reason: DropdownMenuCloseReason) => void;
  /** Preferred placement relative to the menu trigger. Defaults to `'bottom-start'`. */
  placement?: DropdownMenuPlacement;
  /** Gap in pixels between trigger and menu surface. Defaults to `6`. */
  offset?: number;
  /** Minimum clearance in pixels from viewport edges when flipping or shifting. Defaults to `8`. */
  viewportPadding?: number;
  /** Automatically flip to the opposite side when overflowing the viewport. Defaults to `true`. */
  flip?: boolean;
  /** Automatically shift along the cross-axis to stay within the viewport. Defaults to `true`. */
  shift?: boolean;
  /** Match the menu's minimum width to the trigger element's width. Defaults to `false`. */
  matchTriggerWidth?: boolean;
  /** Automatically close the menu when a `MenuItem` is activated. Defaults to `true`. */
  closeOnSelect?: boolean;
  /** Close when pressing Escape. Defaults to `true`. */
  closeOnEscape?: boolean;
  /** Close when clicking outside both trigger and menu list. Defaults to `true`. */
  closeOnClickOutside?: boolean;
  /** Close when pressing Tab while inside the menu list. Defaults to `true`. */
  closeOnTab?: boolean;
  /** Custom mount container passed to `Portal`. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Render inline instead of mounting into a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
  /** Prevent opening the menu from its trigger. Defaults to `false`. */
  disabled?: boolean;
  /** Restore focus to the trigger when closing via Escape, Tab, or item selection. Defaults to `true`. */
  restoreFocus?: boolean;
  /** Optional custom anchor ref used for positioning instead of `MenuTrigger`. */
  anchorRef?: RefObject<HTMLElement | null>;
  /** Custom ID prefix for linked trigger and menu IDs. */
  id?: string;
  /** Compound parts (`MenuTrigger`, `MenuList`, `MenuItem`, `MenuSeparator`). */
  children: ReactNode;
}

export interface DropdownMenuComponent extends FC<DropdownMenuProps> {
  Trigger: typeof MenuTrigger;
  List: typeof MenuList;
  Item: typeof MenuItem;
  Separator: typeof MenuSeparator;
}

const DropdownMenuRender: FC<DropdownMenuProps> = function DropdownMenu(props) {
  const {
    open,
    defaultOpen = false,
    onOpenChange,
    onClose,
    placement = 'bottom-start',
    offset = 6,
    viewportPadding = 8,
    flip = true,
    shift = true,
    matchTriggerWidth = false,
    closeOnSelect = true,
    closeOnEscape = true,
    closeOnClickOutside = true,
    closeOnTab = true,
    portalContainer,
    disablePortal = false,
    disabled = false,
    restoreFocus = true,
    anchorRef,
    id,
    children,
  } = props;

  const reactId = useId();
  const baseId = id ?? `inpsrcl-menu-${reactId}`;
  const triggerId = `${baseId}-trigger`;
  const menuId = `${baseId}-list`;

  const triggerRef = useRef<HTMLElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const focusStrategyRef = useRef<DropdownMenuFocusStrategy>('first');

  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const [isOpen, setIsOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const setOpen = useCallback(
    (
      nextOpen: boolean,
      reason: DropdownMenuCloseReason = 'trigger',
      focusStrategy: DropdownMenuFocusStrategy = 'first'
    ) => {
      if (nextOpen && disabled) {
        return;
      }

      if (nextOpen) {
        focusStrategyRef.current = focusStrategy;
      } else if (isOpen) {
        setActiveItemId(null);
        onClose?.(reason);
      }

      setIsOpen(nextOpen);
    },
    [disabled, isOpen, onClose, setIsOpen]
  );

  const toggle = useCallback(
    (focusStrategy: DropdownMenuFocusStrategy = 'first') => {
      setOpen(!isOpen, 'trigger', focusStrategy);
    },
    [isOpen, setOpen]
  );

  const contextValue = useMemo<DropdownMenuContextValue>(
    () => ({
      isOpen,
      setOpen,
      toggle,
      triggerId,
      menuId,
      triggerRef,
      anchorRef,
      menuRef,
      focusStrategyRef,
      activeItemId,
      setActiveItemId,
      placement,
      offset,
      viewportPadding,
      flip,
      shift,
      matchTriggerWidth,
      closeOnSelect,
      closeOnEscape,
      closeOnClickOutside,
      closeOnTab,
      portalContainer,
      disablePortal,
      disabled,
      restoreFocus,
    }),
    [
      activeItemId,
      anchorRef,
      closeOnClickOutside,
      closeOnEscape,
      closeOnSelect,
      closeOnTab,
      disablePortal,
      disabled,
      flip,
      isOpen,
      matchTriggerWidth,
      menuId,
      offset,
      placement,
      portalContainer,
      restoreFocus,
      setOpen,
      shift,
      toggle,
      triggerId,
      viewportPadding,
    ]
  );

  return (
    <DropdownMenuContext.Provider value={contextValue}>{children}</DropdownMenuContext.Provider>
  );
};

export const DropdownMenu = Object.assign(DropdownMenuRender, {
  displayName: 'DropdownMenu',
  Trigger: MenuTrigger,
  List: MenuList,
  Item: MenuItem,
  Separator: MenuSeparator,
}) as DropdownMenuComponent;
