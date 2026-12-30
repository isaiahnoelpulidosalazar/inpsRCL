import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import type { DrawerBodyPadding } from './DrawerContext';

export interface DrawerBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** Padding scale inside the drawer body. Defaults to `'md'`. */
  padding?: DrawerBodyPadding;
}

export const DrawerBody = forwardRef<HTMLDivElement, DrawerBodyProps>(
  function DrawerBody(props, ref) {
    const { padding = 'md', className, children, ...restProps } = props;

    return (
      <div
        ref={ref}
        className={cn(
          'inpsrcl-drawer__body',
          `inpsrcl-drawer__body--padding-${padding}`,
          className
        )}
        {...restProps}
      >
        {children}
      </div>
    );
  }
);

DrawerBody.displayName = 'DrawerBody';
