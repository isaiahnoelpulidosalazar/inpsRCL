import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { OverlayHeaderView } from '../../utils/overlayCloseIcon';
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
    return (
      <OverlayHeaderView
        {...props}
        innerRef={ref}
        prefix="inpsrcl-drawer"
        headingTag="h2"
        defaultCloseLabel="Close drawer"
        ctx={drawer}
        onDismiss={() => drawer?.requestClose('close-button')}
      />
    );
  }
);

DrawerHeader.displayName = 'DrawerHeader';
