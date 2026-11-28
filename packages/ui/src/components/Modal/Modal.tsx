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
    open,
    onClose,
    onOpenChange,
    size = 'md',
    placement = 'center',
    scrollBehavior = 'inside',
    closeOnEscape = true,
    closeOnBackdrop = true,
    lockBodyScroll = true,
    trapFocus = true,
    autoFocus = true,
    restoreFocus = true,
    initialFocusRef,
    returnFocusTo,
    showCloseButton = true,
    closeLabel = 'Close modal',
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
  const modalId = id ?? `insrcl-modal-${reactId}`;
  const titleId = `${modalId}-title`;
  const descriptionId = `${modalId}-description`;

  const dialogRef = useRef<HTMLDivElement>(null);
  const pointerDownInsideRef = useRef(false);

  const [dialogNode, setDialogNode] = useState<HTMLDivElement | null>(null);
  const [hasTitle, setHasTitle] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);

  const mergedDialogRef = useMemo(() => mergeRefs(dialogRef, setDialogNode, ref), [ref]);

  const requestClose = useCallback(
    (reason: ModalCloseReason) => {
      onClose?.(reason);
      onOpenChange?.(false);
    },
    [onClose, onOpenChange]
  );

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    activeModalStack.push(modalId);
    return () => {
      const idx = activeModalStack.lastIndexOf(modalId);
      if (idx !== -1) {
        activeModalStack.splice(idx, 1);
      }
    };
  }, [modalId, open]);

  useLockBodyScroll({
    enabled: open && lockBodyScroll,
  });

  useFocusTrap(dialogRef, {
    enabled: open && trapFocus && dialogNode !== null,
    initialFocusRef,
    autoFocus,
    restoreFocus,
    returnFocusTo,
  });

  useEscapeKey(
    (event) => {
      if (activeModalStack[activeModalStack.length - 1] === modalId) {
        event.preventDefault();
        requestClose('escape');
      }
    },
    {
      enabled: open && closeOnEscape,
      preventDefault: false,
    }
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
    [open, size, scrollBehavior, titleId, descriptionId, showCloseButton, closeLabel, requestClose]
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
      <ModalContext.Provider value={contextValue}>
        <div
          className={cn(
            'insrcl-modal-backdrop',
            `insrcl-modal-backdrop--placement-${placement}`,
            `insrcl-modal-backdrop--scroll-${scrollBehavior}`,
            size === 'full' && 'insrcl-modal-backdrop--full',
            backdropClassName
          )}
          data-insrcl-modal-backdrop=""
          onMouseDown={handleBackdropMouseDown}
          onClick={handleBackdropClick}
        >
          <div
            {...restProps}
            ref={mergedDialogRef}
            id={modalId}
            role={role}
            aria-modal="true"
            aria-label={ariaLabel}
            aria-labelledby={resolvedAriaLabelledBy}
            aria-describedby={resolvedAriaDescribedBy}
            className={cn(
              'insrcl-modal',
              `insrcl-modal--size-${size}`,
              `insrcl-modal--scroll-${scrollBehavior}`,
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
