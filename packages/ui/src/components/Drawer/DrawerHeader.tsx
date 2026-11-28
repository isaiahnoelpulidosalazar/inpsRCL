import { forwardRef, useEffect, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { useDrawerContext } from './DrawerContext';

export interface DrawerHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Primary heading content linked automatically to `aria-labelledby` on the drawer. */
  title?: ReactNode;
  /** Optional supporting description linked automatically to `aria-describedby` on the drawer. */
  subtitle?: ReactNode;
  /** Render the dismiss button in the header corner. Inherits from `Drawer` (`true` default). */
  showCloseButton?: boolean;
  /** Accessible `aria-label` for the close button. Inherits from `Drawer` (`'Close drawer'` default). */
  closeLabel?: string;
  /** Optional close callback when used outside `Drawer` or to supplement `Drawer` close handling. */
  onClose?: () => void;
  /** Render a bottom divider border below the header. Defaults to `true`. */
  divider?: boolean;
}

export const DrawerHeader = forwardRef<HTMLDivElement, DrawerHeaderProps>(
  function DrawerHeader(props, ref) {
    const drawer = useDrawerContext();
    const {
      title,
      subtitle,
      showCloseButton = drawer?.showCloseButton ?? true,
      closeLabel = drawer?.closeLabel ?? 'Close drawer',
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
      if (!drawer) {
        return undefined;
      }
      drawer.setHasTitle(registersTitle);
      return () => {
        drawer.setHasTitle(false);
      };
    }, [drawer, registersTitle]);

    useEffect(() => {
      if (!drawer) {
        return undefined;
      }
      drawer.setHasDescription(hasSubtitle);
      return () => {
        drawer.setHasDescription(false);
      };
    }, [drawer, hasSubtitle]);

    const handleCloseClick = () => {
      onClose?.();
      drawer?.requestClose('close-button');
    };

    return (
      <div
        ref={ref}
        className={cn(
          'insrcl-drawer__header',
          divider && 'insrcl-drawer__header--divided',
          className
        )}
        {...restProps}
      >
        <div className="insrcl-drawer__header-content">
          {hasTitle ? (
            <h2 id={drawer?.titleId} className="insrcl-drawer__title">
              {title}
            </h2>
          ) : hasChildren ? (
            <div id={drawer?.titleId} className="insrcl-drawer__title">
              {children}
            </div>
          ) : null}

          {hasSubtitle ? (
            <p id={drawer?.descriptionId} className="insrcl-drawer__subtitle">
              {subtitle}
            </p>
          ) : null}

          {hasTitle && hasChildren ? (
            <div className="insrcl-drawer__header-extra">{children}</div>
          ) : null}
        </div>

        {showCloseButton ? (
          <button
            type="button"
            className="insrcl-drawer__close"
            aria-label={closeLabel}
            onClick={handleCloseClick}
          >
            <svg
              className="insrcl-drawer__close-icon"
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

DrawerHeader.displayName = 'DrawerHeader';
