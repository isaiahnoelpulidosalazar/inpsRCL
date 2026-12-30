import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import type { PopoverBodyPadding } from './PopoverContext';

export interface PopoverBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** Padding scale inside the popover body. Defaults to `'md'`. */
  padding?: PopoverBodyPadding;
}

export const PopoverBody = forwardRef<HTMLDivElement, PopoverBodyProps>(
  function PopoverBody(props, ref) {
    const { padding = 'md', className, children, ...restProps } = props;

    return (
      <div
        ref={ref}
        className={cn(
          'inpsrcl-popover__body',
          `inpsrcl-popover__body--padding-${padding}`,
          className
        )}
        {...restProps}
      >
        {children}
      </div>
    );
  }
);

PopoverBody.displayName = 'PopoverBody';
