import { forwardRef, useEffect, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { usePopoverContext } from './PopoverContext';

export interface PopoverHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Primary heading content linked automatically to `aria-labelledby` on the popover. */
  title?: ReactNode;
  /** Optional supporting description linked automatically to `aria-describedby` on the popover. */
  subtitle?: ReactNode;
  /** Render a dismiss button in the header corner. Defaults to `false`. */
  showCloseButton?: boolean;
  /** Accessible `aria-label` for the close button. Defaults to `'Close popover'`. */
  closeLabel?: string;
  /** Optional callback fired when the header close button is clicked. */
  onClose?: () => void;
  /** Render a bottom divider border below the header. Defaults to `true`. */
  divider?: boolean;
}

export const PopoverHeader = forwardRef<HTMLDivElement, PopoverHeaderProps>(
  function PopoverHeader(props, ref) {
    const popover = usePopoverContext();
    const {
      title,
      subtitle,
      showCloseButton = false,
      closeLabel = 'Close popover',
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
      if (!popover) {
        return undefined;
      }
      popover.setHasTitle(registersTitle);
      return () => {
        popover.setHasTitle(false);
      };
    }, [popover, registersTitle]);

    useEffect(() => {
      if (!popover) {
        return undefined;
      }
      popover.setHasDescription(hasSubtitle);
      return () => {
        popover.setHasDescription(false);
      };
    }, [popover, hasSubtitle]);

    const handleCloseClick = () => {
      if (popover && !popover.isOpen) {
        return;
      }
      onClose?.();
      popover?.setOpen(false, 'close-button');
      if (popover && popover.restoreFocus) {
        const explicitTarget = popover.returnFocusTo;
        const focusTarget =
          explicitTarget && 'current' in explicitTarget
            ? explicitTarget.current
            : (explicitTarget ?? popover.triggerRef.current);
        focusTarget?.focus({ preventScroll: true });
      }
    };

    return (
      <div
        ref={ref}
        className={cn(
          'insrcl-popover__header',
          divider && 'insrcl-popover__header--divided',
          className
        )}
        {...restProps}
      >
        <div className="insrcl-popover__header-content">
          {hasTitle ? (
            <h3 id={popover?.titleId} className="insrcl-popover__title">
              {title}
            </h3>
          ) : hasChildren ? (
            <div id={popover?.titleId} className="insrcl-popover__title">
              {children}
            </div>
          ) : null}

          {hasSubtitle ? (
            <p id={popover?.descriptionId} className="insrcl-popover__subtitle">
              {subtitle}
            </p>
          ) : null}

          {hasTitle && hasChildren ? (
            <div className="insrcl-popover__header-extra">{children}</div>
          ) : null}
        </div>

        {showCloseButton ? (
          <button
            type="button"
            className="insrcl-popover__close"
            aria-label={closeLabel}
            onClick={handleCloseClick}
          >
            <svg
              className="insrcl-popover__close-icon"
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

PopoverHeader.displayName = 'PopoverHeader';
