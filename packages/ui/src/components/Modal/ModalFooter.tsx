import { forwardRef, type HTMLAttributes } from 'react';
import { OverlayFooterView } from '../../utils/overlayCloseIcon';
import type { ModalFooterAlign, ModalFooterGap } from './ModalContext';

export interface ModalFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Horizontal alignment of footer actions. Defaults to `'end'`. */
  align?: ModalFooterAlign;
  /** Spacing gap between footer items. Defaults to `'sm'`. */
  gap?: ModalFooterGap;
  /** Allow footer items to wrap onto multiple lines. Defaults to `true`. */
  wrap?: boolean;
  /** Render a top divider border above the footer. Defaults to `true`. */
  divider?: boolean;
}

export const ModalFooter = forwardRef<HTMLDivElement, ModalFooterProps>(
  function ModalFooter(props, ref) {
    return <OverlayFooterView {...props} innerRef={ref} prefix="inpsrcl-modal" />;
  }
);

ModalFooter.displayName = 'ModalFooter';
