import { forwardRef, useEffect, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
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
    const {
      title,
      subtitle,
      showCloseButton = modal?.showCloseButton ?? true,
      closeLabel = modal?.closeLabel ?? 'Close modal',
      onClose,
      divider = true,
      className,
      children,
      ...restProps
    } = props;

    const hasTitle = title !== undefined && title !== null && title !== false;
    const hasSubtitle = subtitle !== undefined && subtitle !== null && subtitle !== false;
    const hasChildren = children !== undefined && children !== null && children !== false;
    const registersTitle = hasTitle || hasChildren;

    useEffect(() => {
      if (!modal) {
        return undefined;
      }
      modal.setHasTitle(registersTitle);
      return () => {
        modal.setHasTitle(false);
      };
    }, [modal, registersTitle]);

    useEffect(() => {
      if (!modal) {
        return undefined;
      }
      modal.setHasDescription(hasSubtitle);
      return () => {
        modal.setHasDescription(false);
      };
    }, [modal, hasSubtitle]);

    const handleCloseClick = () => {
      onClose?.();
      modal?.requestClose('close-button');
    };

    return (
      <div
        ref={ref}
        className={cn(
          'insrcl-modal__header',
          divider && 'insrcl-modal__header--divided',
          className
        )}
        {...restProps}
      >
        <div className="insrcl-modal__header-content">
          {hasTitle ? (
            <h2 id={modal?.titleId} className="insrcl-modal__title">
              {title}
            </h2>
          ) : hasChildren ? (
            <div id={modal?.titleId} className="insrcl-modal__title">
              {children}
            </div>
          ) : null}

          {hasSubtitle ? (
            <p id={modal?.descriptionId} className="insrcl-modal__subtitle">
              {subtitle}
            </p>
          ) : null}

          {hasTitle && hasChildren ? (
            <div className="insrcl-modal__header-extra">{children}</div>
          ) : null}
        </div>

        {showCloseButton ? (
          <button
            type="button"
            className="insrcl-modal__close"
            aria-label={closeLabel}
            onClick={handleCloseClick}
          >
            <svg
              className="insrcl-modal__close-icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        ) : null}
      </div>
    );
  }
);

ModalHeader.displayName = 'ModalHeader';
