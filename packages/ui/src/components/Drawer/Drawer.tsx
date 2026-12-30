import {
  forwardRef,
  useMemo,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type RefAttributes,
  type RefObject,
} from 'react';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { useDialogLayer } from '../../utils/presence';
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
    placement = 'right',
    size = 'md',
    showBackdrop = true,
    showCloseButton = true,
    closeLabel = 'Close drawer',
    portalContainer,
    disablePortal = false,
    backdropClassName,
    className,
    children,
    ...dialogProps
  } = props;

  const {
    presence,
    open,
    titleId,
    descriptionId,
    setHasTitle,
    setHasDescription,
    requestClose,
    backdropProps,
    surfaceProps,
  } = useDialogLayer<DrawerCloseReason, typeof dialogProps>(
    'drawer',
    activeDrawerStack,
    ref,
    dialogProps
  );
  const closeOnBackdrop = dialogProps.closeOnBackdrop ?? true;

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
    [
      open,
      placement,
      size,
      titleId,
      descriptionId,
      setHasTitle,
      setHasDescription,
      showCloseButton,
      closeLabel,
      requestClose,
    ]
  );

  if (!presence.isMounted) {
    return null;
  }

  return (
    <Portal container={portalContainer} disabled={disablePortal}>
      <DrawerContext.Provider value={contextValue}>
        <div
          className={cn(
            'inpsrcl-drawer-backdrop',
            `inpsrcl-drawer-backdrop--placement-${placement}`,
            !showBackdrop && 'inpsrcl-drawer-backdrop--transparent',
            !showBackdrop && !closeOnBackdrop && 'inpsrcl-drawer-backdrop--passthrough',
            backdropClassName
          )}
          data-inpsrcl-drawer-backdrop=""
          {...backdropProps}
        >
          <div
            {...surfaceProps}
            data-placement={placement}
            className={cn(
              'inpsrcl-drawer',
              `inpsrcl-drawer--placement-${placement}`,
              `inpsrcl-drawer--size-${size}`,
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
