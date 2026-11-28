import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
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
    const {
      align = 'end',
      gap = 'sm',
      wrap = true,
      divider = true,
      className,
      children,
      ...restProps
    } = props;

    return (
      <div
        ref={ref}
        className={cn(
          'insrcl-modal__footer',
          `insrcl-modal__footer--align-${align}`,
          `insrcl-modal__footer--gap-${gap}`,
          wrap && 'insrcl-modal__footer--wrap',
          divider && 'insrcl-modal__footer--divided',
          className
        )}
        {...restProps}
      >
        {children}
      </div>
    );
  }
);

ModalFooter.displayName = 'ModalFooter';
