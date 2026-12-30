import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export type MenuSeparatorProps = HTMLAttributes<HTMLDivElement>;

export const MenuSeparator = forwardRef<HTMLDivElement, MenuSeparatorProps>(
  function MenuSeparator(props, ref) {
    const { className, ...restProps } = props;

    return (
      <div
        {...restProps}
        ref={ref}
        role="separator"
        aria-orientation="horizontal"
        className={cn('inpsrcl-menu-separator', className)}
      />
    );
  }
);

MenuSeparator.displayName = 'MenuSeparator';
