import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type MouseEvent,
  type RefAttributes,
  type RefObject,
} from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { DrawerBody } from './DrawerBody';
import {
  DrawerContext,
  type DrawerCloseReason,
  type DrawerContextValue,
  type DrawerPlacement,
  type DrawerSize,
} from './DrawerContext';
import { DrawerFooter } from './DrawerFooter';
import { DrawerHeader } from './DrawerHeader';

export interface DrawerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Whether the drawer panel is currently open. */
  open: boolean;
  /** Callback fired when Escape, backdrop click, or the header close button requests dismissal. */
  onClose?: (reason: DrawerCloseReason) => void;
  /** Optional convenience callback fired with `false` when dismissal is requested. */
  onOpenChange?: (open: boolean) => void;
  /** Screen edge from which the drawer slides in. Defaults to `'right'`. */
  placement?: DrawerPlacement;
  /** Drawer width (for `'left'`/`'right'`) or height (for `'top'`/`'bottom'`). Defaults to `'md'`. */
  size?: DrawerSize;
  /** Render dimmed overlay backdrop behind the drawer. Defaults to `true`. */
  showBackdrop?: boolean;
  /** Close when pressing Escape while this drawer is topmost. Defaults to `true`. */
  closeOnEscape?: boolean;
  /** Close when clicking outside the drawer panel on the backdrop. Defaults to `true`. */
  closeOnBackdrop?: boolean;
  /** Lock document body scrolling while open. Defaults to `true`. */
  lockBodyScroll?: boolean;
  /** Trap Tab navigation inside the open drawer. Defaults to `true`. */
  trapFocus?: boolean;
  /** Move focus into the drawer automatically upon opening. Defaults to `true`. */
  autoFocus?: boolean;
  /** Restore focus to the previously focused element upon closing. Defaults to `true`. */
  restoreFocus?: boolean;
  /** Optional element ref inside the drawer to receive initial focus. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Explicit element or ref to focus when the drawer closes. */
  returnFocusTo?: HTMLElement | RefObject<HTMLElement | null> | null;
  /** Default visibility of the dismiss button inside `DrawerHeader`. Defaults to `true`. */
  showCloseButton?: boolean;
  /** Accessible `aria-label` for the `DrawerHeader` close button. Defaults to `'Close drawer'`. */
  closeLabel?: string;
  /** Custom mount node or ref passed to `Portal`. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Render drawer inline instead of inside a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
  /** Optional class name applied to the outer backdrop overlay container. */
  backdropClassName?: string;
  /** WAI-ARIA dialog role (`'dialog'` or `'alertdialog'`). Defaults to `'dialog'`. */
  role?: 'dialog' | 'alertdialog';
}

export interface DrawerComponent extends ForwardRefExoticComponent<
  DrawerProps & RefAttributes<HTMLDivElement>
> {
  Header: typeof DrawerHeader;
  Body: typeof DrawerBody;
  Footer: typeof DrawerFooter;
}

const activeDrawerStack: string[] = [];

const DrawerRender = forwardRef<HTMLDivElement, DrawerProps>(function Drawer(props, ref) {
  const {
    open,
    onClose,
    onOpenChange,
    placement = 'right',
    size = 'md',
    showBackdrop = true,
    closeOnEscape = true,
    closeOnBackdrop = true,
    lockBodyScroll = true,
    trapFocus = true,
    autoFocus = true,
    restoreFocus = true,
    initialFocusRef,
    returnFocusTo,
    showCloseButton = true,
    closeLabel = 'Close drawer',
    portalContainer,
    disablePortal = false,
    backdropClassName,
    role = 'dialog',
    id,
    className,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...restProps
  } = props;

  const reactId = useId();
  const drawerId = id ?? `insrcl-drawer-${reactId}`;
  const titleId = `${drawerId}-title`;
  const descriptionId = `${drawerId}-description`;

  const panelRef = useRef<HTMLDivElement>(null);
  const pointerDownInsideRef = useRef(false);

  const [panelNode, setPanelNode] = useState<HTMLDivElement | null>(null);
  const [hasTitle, setHasTitle] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);

  const mergedPanelRef = useMemo(() => mergeRefs(panelRef, setPanelNode, ref), [ref]);

  const requestClose = useCallback(
    (reason: DrawerCloseReason) => {
      onClose?.(reason);
      onOpenChange?.(false);
    },
    [onClose, onOpenChange]
  );

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    activeDrawerStack.push(drawerId);
    return () => {
      const idx = activeDrawerStack.lastIndexOf(drawerId);
      if (idx !== -1) {
        activeDrawerStack.splice(idx, 1);
      }
    };
  }, [drawerId, open]);

  useLockBodyScroll({
    enabled: open && lockBodyScroll,
  });

  useFocusTrap(panelRef, {
    enabled: open && trapFocus && panelNode !== null,
    initialFocusRef,
    autoFocus,
    restoreFocus,
    returnFocusTo,
  });

  useEscapeKey(
    (event) => {
      if (activeDrawerStack[activeDrawerStack.length - 1] === drawerId) {
        event.preventDefault();
        requestClose('escape');
      }
    },
    {
      enabled: open && closeOnEscape,
      preventDefault: false,
    }
  );

  const contextValue = useMemo<DrawerContextValue>(
    () => ({
      isOpen: open,
      placement,
      size,
      titleId,
      descriptionId,
      setHasTitle,
      setHasDescription,
      showCloseButton,
      closeLabel,
      requestClose,
    }),
    [open, placement, size, titleId, descriptionId, showCloseButton, closeLabel, requestClose]
  );

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    pointerDownInsideRef.current = event.target !== event.currentTarget;
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    const startedInside = pointerDownInsideRef.current;
    pointerDownInsideRef.current = false;

    if (!closeOnBackdrop || startedInside || event.target !== event.currentTarget) {
      return;
    }
    requestClose('backdrop');
  };

  if (!open) {
    return null;
  }

  const resolvedAriaLabelledBy = ariaLabelledBy ?? (!ariaLabel && hasTitle ? titleId : undefined);
  const resolvedAriaDescribedBy = ariaDescribedBy ?? (hasDescription ? descriptionId : undefined);

  return (
    <Portal container={portalContainer} disabled={disablePortal}>
      <DrawerContext.Provider value={contextValue}>
        <div
          className={cn(
            'insrcl-drawer-backdrop',
            `insrcl-drawer-backdrop--placement-${placement}`,
            !showBackdrop && 'insrcl-drawer-backdrop--transparent',
            !showBackdrop && !closeOnBackdrop && 'insrcl-drawer-backdrop--passthrough',
            backdropClassName
          )}
          data-insrcl-drawer-backdrop=""
          onMouseDown={handleBackdropMouseDown}
          onClick={handleBackdropClick}
        >
          <div
            {...restProps}
            ref={mergedPanelRef}
            id={drawerId}
            role={role}
            aria-modal="true"
            aria-label={ariaLabel}
            aria-labelledby={resolvedAriaLabelledBy}
            aria-describedby={resolvedAriaDescribedBy}
            data-placement={placement}
            className={cn(
              'insrcl-drawer',
              `insrcl-drawer--placement-${placement}`,
              `insrcl-drawer--size-${size}`,
              className
            )}
          >
            {children}
          </div>
        </div>
      </DrawerContext.Provider>
    </Portal>
  );
});

export const Drawer = Object.assign(DrawerRender, {
  displayName: 'Drawer',
  Header: DrawerHeader,
  Body: DrawerBody,
  Footer: DrawerFooter,
}) as DrawerComponent;

export const SlideOver = Drawer;
export const SlideOverHeader = DrawerHeader;
export const SlideOverBody = DrawerBody;
export const SlideOverFooter = DrawerFooter;
export type SlideOverProps = DrawerProps;
export type SlideOverComponent = DrawerComponent;
