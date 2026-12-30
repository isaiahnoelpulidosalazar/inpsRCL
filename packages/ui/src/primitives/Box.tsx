import { forwardRef, type ElementType, type ReactElement } from 'react';
import { cn } from '../utils/cn';
import {
  extractBoxStyleAndRest,
  type BoxStyleProps,
  type PolymorphicComponentProps,
  type PolymorphicComponentPropsWithRef,
} from './styleProps';

export type BoxOwnProps = BoxStyleProps;

export type BoxProps<T extends ElementType = 'div'> = PolymorphicComponentProps<T, BoxOwnProps>;

export type BoxComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, BoxOwnProps>
) => ReactElement | null;

const BoxRender = forwardRef<Element, BoxProps<'div'>>(function Box(props, ref) {
  const { as, className, style, children, ...boxAndDomProps } = props;
  const { computedStyle, restProps } = extractBoxStyleAndRest(boxAndDomProps);

  const Component = (as ?? 'div') as ElementType;
  const mergedStyle =
    Object.keys(computedStyle).length > 0 ? { ...computedStyle, ...style } : style;

  return (
    <Component
      ref={ref}
      className={cn('inpsrcl-box', className)}
      style={mergedStyle}
      {...restProps}
    >
      {children}
    </Component>
  );
});

export const Box = BoxRender as unknown as BoxComponent & { displayName?: string };
Box.displayName = 'Box';
