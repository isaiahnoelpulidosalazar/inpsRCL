import { forwardRef, type HTMLAttributes } from 'react';
import { OverlayFooterView } from '../../utils/overlayCloseIcon';
import type { DrawerFooterAlign, DrawerFooterGap } from './DrawerContext';

export interface DrawerFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Horizontal alignment of footer actions. Defaults to `'end'`. */
  align?: DrawerFooterAlign;
  /** Spacing gap between footer items. Defaults to `'sm'`. */
  gap?: DrawerFooterGap;
  /** Allow footer items to wrap onto multiple lines. Defaults to `true`. */
  wrap?: boolean;
  /** Render a top divider border above the footer. Defaults to `true`. */
  divider?: boolean;
}

export const DrawerFooter = forwardRef<HTMLDivElement, DrawerFooterProps>(
  function DrawerFooter(props, ref) {
    return <OverlayFooterView {...props} innerRef={ref} prefix="inpsrcl-drawer" />;
  }
);

DrawerFooter.displayName = 'DrawerFooter';
