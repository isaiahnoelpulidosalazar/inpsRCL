import { forwardRef, type CSSProperties, type ElementType, type ReactElement } from 'react';
import { cn } from '../utils/cn';
import type { PolymorphicComponentProps, PolymorphicComponentPropsWithRef } from './styleProps';

export interface VisuallyHiddenOwnProps {
  /** When `true`, reveals the content visually on keyboard focus (useful for skip links). Defaults to `false`. */
  focusable?: boolean;
}

export type VisuallyHiddenProps<T extends ElementType = 'span'> = PolymorphicComponentProps<
  T,
  VisuallyHiddenOwnProps
>;

export type VisuallyHiddenComponent = <T extends ElementType = 'span'>(
  props: PolymorphicComponentPropsWithRef<T, VisuallyHiddenOwnProps>
) => ReactElement | null;

export const VISUALLY_HIDDEN_STYLE: Readonly<CSSProperties> = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
};

const VisuallyHiddenRender = forwardRef<Element, VisuallyHiddenProps<'span'>>(
  function VisuallyHidden(props, ref) {
    const { as, focusable = false, className, style, children, ...restProps } = props;

    const Component = (as ?? 'span') as ElementType;
    const mergedStyle = focusable
      ? style
      : style
        ? { ...VISUALLY_HIDDEN_STYLE, ...style }
        : VISUALLY_HIDDEN_STYLE;

    return (
      <Component
        ref={ref}
        className={cn(
          'inpsrcl-visually-hidden',
          focusable && 'inpsrcl-visually-hidden--focusable',
          className
        )}
        style={mergedStyle}
        {...restProps}
      >
        {children}
      </Component>
    );
  }
);

export const VisuallyHidden = VisuallyHiddenRender as unknown as VisuallyHiddenComponent & {
  displayName?: string;
};
VisuallyHidden.displayName = 'VisuallyHidden';
