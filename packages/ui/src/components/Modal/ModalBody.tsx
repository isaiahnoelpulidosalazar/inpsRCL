import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { useModalContext, type ModalBodyPadding } from './ModalContext';

export interface ModalBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** Padding scale inside the modal body. Defaults to `'md'`. */
  padding?: ModalBodyPadding;
}

export const ModalBody = forwardRef<HTMLDivElement, ModalBodyProps>(function ModalBody(props, ref) {
  const modal = useModalContext();
  const { padding = 'md', className, children, ...restProps } = props;
  const scrollInside = (modal?.scrollBehavior ?? 'inside') === 'inside';

  return (
    <div
      ref={ref}
      className={cn(
        'inpsrcl-modal__body',
        `inpsrcl-modal__body--padding-${padding}`,
        scrollInside && 'inpsrcl-modal__body--scroll-inside',
        className
      )}
      {...restProps}
    >
      {children}
    </div>
  );
});

ModalBody.displayName = 'ModalBody';
