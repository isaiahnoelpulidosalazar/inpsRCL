import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { OverlayHeaderView } from '../../utils/overlayCloseIcon';
import { useModalContext } from './ModalContext';

export interface ModalHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Primary heading content linked automatically to `aria-labelledby` on the dialog. */
  title?: ReactNode;
  /** Optional supporting description linked automatically to `aria-describedby` on the dialog. */
  subtitle?: ReactNode;
  /** Render the dismiss button in the header corner. Inherits from `Modal` (`true` default). */
  showCloseButton?: boolean;
  /** Accessible `aria-label` for the close button. Inherits from `Modal` (`'Close modal'` default). */
  closeLabel?: string;
  /** Optional close callback when used outside `Modal` or to supplement `Modal` close handling. */
  onClose?: () => void;
  /** Render a bottom divider border below the header. Defaults to `true`. */
  divider?: boolean;
}

export const ModalHeader = forwardRef<HTMLDivElement, ModalHeaderProps>(
  function ModalHeader(props, ref) {
    const modal = useModalContext();
    return (
      <OverlayHeaderView
        {...props}
        innerRef={ref}
        prefix="inpsrcl-modal"
        headingTag="h2"
        defaultCloseLabel="Close modal"
        ctx={modal}
        onDismiss={() => modal?.requestClose('close-button')}
      />
    );
  }
);

ModalHeader.displayName = 'ModalHeader';
