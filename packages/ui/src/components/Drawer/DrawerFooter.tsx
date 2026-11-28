import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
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
          'insrcl-drawer__footer',
          `insrcl-drawer__footer--align-${align}`,
          `insrcl-drawer__footer--gap-${gap}`,
          wrap && 'insrcl-drawer__footer--wrap',
          divider && 'insrcl-drawer__footer--divided',
          className
        )}
        {...restProps}
      >
        {children}
      </div>
    );
  }
);

DrawerFooter.displayName = 'DrawerFooter';
