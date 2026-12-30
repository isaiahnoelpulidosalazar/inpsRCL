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
import { PopoverBody } from './PopoverBody';
import { PopoverContent } from './PopoverContent';
import {
  PopoverContext,
  type PopoverCloseReason,
  type PopoverContextValue,
} from './PopoverContext';
import { PopoverFooter } from './PopoverFooter';
import { PopoverHeader } from './PopoverHeader';
import { PopoverTrigger } from './PopoverTrigger';
import type { PopoverPlacement } from './popoverPosition';

export interface PopoverProps {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired whenever the open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Callback fired when dismissal occurs, receiving the dismissal reason. */
  onClose?: (reason: PopoverCloseReason) => void;
  /** Optional shorthand trigger element; when provided, `children` are rendered inside `PopoverContent`. */
  trigger?: ReactNode;
  /** Preferred placement relative to the anchor/trigger. Defaults to `'bottom'`. */
  placement?: PopoverPlacement;
  /** Gap in pixels between the anchor and popover surface. Defaults to `8`. */
  offset?: number;
  /** Minimum clearance in pixels from viewport edges when flipping or shifting. Defaults to `8`. */
  viewportPadding?: number;
  /** Automatically flip to the opposite side when overflowing the viewport. Defaults to `true`. */
  flip?: boolean;
  /** Automatically shift along the cross-axis to remain inside the viewport. Defaults to `true`. */
  shift?: boolean;
  /** Close when pressing Escape while open. Defaults to `true`. */
  closeOnEscape?: boolean;
  /** Close when clicking outside both the trigger and popover content. Defaults to `true`. */
  closeOnClickOutside?: boolean;
  /** Match the popover's minimum width to the anchor element's width. Defaults to `false`. */
  matchAnchorWidth?: boolean;
  /** Render a directional arrow pointing toward the anchor. Defaults to `false`. */
  showArrow?: boolean;
  /** Custom mount container passed to `Portal`. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Render inline instead of mounting into a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
  /** Prevent the trigger from opening the popover. Defaults to `false`. */
  disabled?: boolean;
  /** Mark the popover as modal (`aria-modal="true"`). Defaults to `false`. */
  modal?: boolean;
  /** Trap Tab focus within the open popover content. Defaults to `false`. */
  trapFocus?: boolean;
  /** Move focus into the popover when opened. Defaults to `true`. */
  autoFocus?: boolean;
  /** Restore focus to the trigger or `returnFocusTo` target on Escape or close-button dismissal. Defaults to `true`. */
  restoreFocus?: boolean;
  /** Optional custom anchor ref used for positioning instead of `PopoverTrigger`. */
  anchorRef?: RefObject<HTMLElement | null>;
  /** Optional element ref inside the popover content to receive initial focus. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Explicit element or ref to focus when focus is restored on close. */
  returnFocusTo?: HTMLElement | RefObject<HTMLElement | null> | null;
  /** Custom ID prefix for linked trigger/content/title/description IDs. */
  id?: string;
  /** Compound parts (`PopoverTrigger`, `PopoverContent`) or shorthand content when `trigger` is provided. */
  children: ReactNode;
}

export interface PopoverComponent extends FC<PopoverProps> {
  Trigger: typeof PopoverTrigger;
  Content: typeof PopoverContent;
  Header: typeof PopoverHeader;
  Body: typeof PopoverBody;
  Footer: typeof PopoverFooter;
}

const PopoverRender: FC<PopoverProps> = function Popover(props) {
  const {
    open,
    defaultOpen = false,
    onOpenChange,
    onClose,
    trigger,
    placement = 'bottom',
    offset = 8,
    viewportPadding = 8,
    flip = true,
    shift = true,
    closeOnEscape = true,
    closeOnClickOutside = true,
    matchAnchorWidth = false,
    showArrow = false,
    portalContainer,
    disablePortal = false,
    disabled = false,
    modal = false,
    trapFocus = false,
    autoFocus = true,
    restoreFocus = true,
    anchorRef,
    initialFocusRef,
    returnFocusTo,
    id,
    children,
  } = props;

  const reactId = useId();
  const baseId = id ?? `inpsrcl-popover-${reactId}`;
  const triggerId = `${baseId}-trigger`;
  const contentId = `${baseId}-content`;
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;

  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [hasTitle, setHasTitle] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);

  const [isOpen, setIsOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const setOpen = useCallback(
    (nextOpen: boolean, reason: PopoverCloseReason = 'trigger') => {
      if (nextOpen && disabled) {
        return;
      }

      if (!nextOpen && isOpen) {
        onClose?.(reason);
      }

      setIsOpen(nextOpen);
    },
    [disabled, isOpen, onClose, setIsOpen]
  );

  const toggle = useCallback(() => {
    setOpen(!isOpen, 'trigger');
  }, [isOpen, setOpen]);

  const contextValue = useMemo<PopoverContextValue>(
    () => ({
      isOpen,
      setOpen,
      toggle,
      triggerId,
      contentId,
      titleId,
      descriptionId,
      hasTitle,
      hasDescription,
      setHasTitle,
      setHasDescription,
      triggerRef,
      anchorRef,
      contentRef,
      placement,
      offset,
      viewportPadding,
      flip,
      shift,
      closeOnEscape,
      closeOnClickOutside,
      matchAnchorWidth,
      showArrow,
      portalContainer,
      disablePortal,
      disabled,
      modal,
      trapFocus,
      autoFocus,
      restoreFocus,
      initialFocusRef,
      returnFocusTo,
    }),
    [
      anchorRef,
      autoFocus,
      closeOnClickOutside,
      closeOnEscape,
      contentId,
      descriptionId,
      disablePortal,
      disabled,
      flip,
      hasDescription,
      hasTitle,
      initialFocusRef,
      isOpen,
      matchAnchorWidth,
      modal,
      offset,
      placement,
      portalContainer,
      restoreFocus,
      returnFocusTo,
      setOpen,
      shift,
      showArrow,
      titleId,
      toggle,
      trapFocus,
      triggerId,
      viewportPadding,
    ]
  );

  const hasShorthandTrigger = trigger !== undefined && trigger !== null;

  return (
    <PopoverContext.Provider value={contextValue}>
      {hasShorthandTrigger ? (
        <>
          <PopoverTrigger>{trigger}</PopoverTrigger>
          <PopoverContent>{children}</PopoverContent>
        </>
      ) : (
        children
      )}
    </PopoverContext.Provider>
  );
};

export const Popover = Object.assign(PopoverRender, {
  displayName: 'Popover',
  Trigger: PopoverTrigger,
  Content: PopoverContent,
  Header: PopoverHeader,
  Body: PopoverBody,
  Footer: PopoverFooter,
}) as PopoverComponent;
