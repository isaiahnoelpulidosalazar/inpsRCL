import { forwardRef, type HTMLAttributes } from 'react';
import { OverlayFooterView } from '../../utils/overlayCloseIcon';
import type { PopoverFooterAlign, PopoverFooterGap } from './PopoverContext';

export interface PopoverFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Horizontal alignment of footer actions. Defaults to `'end'`. */
  align?: PopoverFooterAlign;
  /** Spacing gap between footer items. Defaults to `'sm'`. */
  gap?: PopoverFooterGap;
  /** Allow footer items to wrap onto multiple lines. Defaults to `true`. */
  wrap?: boolean;
  /** Render a top divider border above the footer. Defaults to `true`. */
  divider?: boolean;
}

export const PopoverFooter = forwardRef<HTMLDivElement, PopoverFooterProps>(
  function PopoverFooter(props, ref) {
    return <OverlayFooterView {...props} innerRef={ref} prefix="inpsrcl-popover" />;
  }
);

PopoverFooter.displayName = 'PopoverFooter';
