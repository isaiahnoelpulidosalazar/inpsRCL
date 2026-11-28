import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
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
          'insrcl-popover__footer',
          `insrcl-popover__footer--align-${align}`,
          `insrcl-popover__footer--gap-${gap}`,
          wrap && 'insrcl-popover__footer--wrap',
          divider && 'insrcl-popover__footer--divided',
          className
        )}
        {...restProps}
      >
        {children}
      </div>
    );
  }
);

PopoverFooter.displayName = 'PopoverFooter';
