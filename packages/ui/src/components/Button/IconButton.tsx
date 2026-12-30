import {
  forwardRef,
  type ElementType,
  type ForwardedRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { Button, type ButtonOwnProps } from './Button';

export interface IconButtonOwnProps extends Omit<
  ButtonOwnProps,
  'leftIcon' | 'rightIcon' | 'iconOnly' | 'loadingText' | 'spinnerPlacement'
> {
  /** Accessible name required for screen-reader support on icon-only buttons. */
  'aria-label': string;
  /** Icon element rendered inside the button (falls back to `children` if omitted). */
  icon?: ReactNode;
}

export type IconButtonProps<T extends ElementType = 'button'> = PolymorphicComponentProps<
  T,
  IconButtonOwnProps
>;

export type IconButtonComponent = <T extends ElementType = 'button'>(
  props: PolymorphicComponentPropsWithRef<T, IconButtonOwnProps>
) => ReactElement | null;

const IconButtonRender = forwardRef<Element, IconButtonProps<'button'>>(
  function IconButton(props, ref) {
    const { icon, children, className, loading = false, ...restProps } = props;
    const content = icon ?? children;

    return (
      <Button
        ref={ref as ForwardedRef<HTMLButtonElement>}
        loading={loading}
        iconOnly
        className={cn('inpsrcl-icon-button', className)}
        {...restProps}
      >
        {loading ? null : content}
      </Button>
    );
  }
);

export const IconButton = IconButtonRender as unknown as IconButtonComponent & {
  displayName?: string;
};
IconButton.displayName = 'IconButton';
