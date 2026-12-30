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
import { ModalBody } from './ModalBody';
import {
  ModalContext,
  type ModalCloseReason,
  type ModalContextValue,
  type ModalPlacement,
  type ModalScrollBehavior,
  type ModalSize,
} from './ModalContext';
import { ModalFooter } from './ModalFooter';
import { ModalHeader } from './ModalHeader';

export interface ModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Whether the modal dialog is currently open. */
  open: boolean;
  /** Callback fired when Escape, backdrop click, or the header close button requests dismissal. */
  onClose?: (reason: ModalCloseReason) => void;
  /** Optional convenience callback fired with `false` when dismissal is requested. */
  onOpenChange?: (open: boolean) => void;
  /** Dialog width preset. Defaults to `'md'`. */
  size?: ModalSize;
  /** Vertical dialog alignment within the viewport. Defaults to `'center'`. */
  placement?: ModalPlacement;
  /** Scroll container strategy when content exceeds viewport height. Defaults to `'inside'`. */
  scrollBehavior?: ModalScrollBehavior;
  /** Close when pressing Escape while this modal is topmost. Defaults to `true`. */
  closeOnEscape?: boolean;
  /** Close when clicking directly on the backdrop overlay. Defaults to `true`. */
  closeOnBackdrop?: boolean;
  /** Lock document body scrolling while open. Defaults to `true`. */
  lockBodyScroll?: boolean;
  /** Trap Tab navigation inside the open dialog. Defaults to `true`. */
  trapFocus?: boolean;
  /** Move focus into the dialog automatically upon opening. Defaults to `true`. */
  autoFocus?: boolean;
  /** Restore focus to the previously focused element upon closing. Defaults to `true`. */
  restoreFocus?: boolean;
  /** Optional element ref inside the dialog to receive initial focus. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Explicit element or ref to focus when the modal closes. */
  returnFocusTo?: HTMLElement | RefObject<HTMLElement | null> | null;
  /** Default visibility of the dismiss button inside `ModalHeader`. Defaults to `true`. */
  showCloseButton?: boolean;
  /** Accessible `aria-label` for the `ModalHeader` close button. Defaults to `'Close modal'`. */
  closeLabel?: string;
  /** Custom mount node or ref passed to `Portal`. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Render dialog inline instead of inside a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
  /** Optional class name applied to the outer backdrop overlay container. */
  backdropClassName?: string;
  /** WAI-ARIA dialog role (`'dialog'` or `'alertdialog'`). Defaults to `'dialog'`. */
  role?: 'dialog' | 'alertdialog';
}

export interface ModalComponent extends ForwardRefExoticComponent<
  ModalProps & RefAttributes<HTMLDivElement>
> {
  Header: typeof ModalHeader;
  Body: typeof ModalBody;
  Footer: typeof ModalFooter;
}

const activeModalStack: string[] = [];

const ModalRender = forwardRef<HTMLDivElement, ModalProps>(function Modal(props, ref) {
  const {
    size = 'md',
    placement = 'center',
    scrollBehavior = 'inside',
    showCloseButton = true,
    closeLabel = 'Close modal',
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
  } = useDialogLayer<ModalCloseReason, typeof dialogProps>(
    'modal',
    activeModalStack,
    ref,
    dialogProps
  );

  const contextValue = useMemo<ModalContextValue>(
    () => ({
      isOpen: open,
      size,
      scrollBehavior,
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
      size,
      scrollBehavior,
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
      <ModalContext.Provider value={contextValue}>
        <div
          className={cn(
            'inpsrcl-modal-backdrop',
            `inpsrcl-modal-backdrop--placement-${placement}`,
            `inpsrcl-modal-backdrop--scroll-${scrollBehavior}`,
            size === 'full' && 'inpsrcl-modal-backdrop--full',
            backdropClassName
          )}
          data-inpsrcl-modal-backdrop=""
          {...backdropProps}
        >
          <div
            {...surfaceProps}
            className={cn(
              'inpsrcl-modal',
              `inpsrcl-modal--size-${size}`,
              `inpsrcl-modal--scroll-${scrollBehavior}`,
              className
            )}
          >
            {children}
          </div>
        </div>
      </ModalContext.Provider>
    </Portal>
  );
});

export const Modal = Object.assign(ModalRender, {
  displayName: 'Modal',
  Header: ModalHeader,
  Body: ModalBody,
  Footer: ModalFooter,
}) as ModalComponent;
