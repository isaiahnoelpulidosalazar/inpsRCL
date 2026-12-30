import { forwardRef, type ElementType, type ReactElement } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { extractTypographyStyleAndRest, type TypographyStyleProps } from './typographyProps';

export type TextOwnProps = TypographyStyleProps;

export type TextProps<T extends ElementType = 'p'> = PolymorphicComponentProps<T, TextOwnProps>;

export type TextComponent = <T extends ElementType = 'p'>(
  props: PolymorphicComponentPropsWithRef<T, TextOwnProps>
) => ReactElement | null;

const TextRender = forwardRef<Element, TextProps<'p'>>(function Text(props, ref) {
  const { as, className, style, children, ...typographyAndDomProps } = props;

  const isMuted = Boolean(typographyAndDomProps.muted && typographyAndDomProps.color === undefined);
  const { computedStyle, restProps, isTruncated, isLineClamped } = extractTypographyStyleAndRest(
    typographyAndDomProps,
    {
      size: 'base',
      weight: 'regular',
      lineHeight: 'normal',
      fontFamily: 'sans',
      color: 'text',
    }
  );

  const Component = (as ?? 'p') as ElementType;
  const mergedStyle = style ? { ...computedStyle, ...style } : computedStyle;

  return (
    <Component
      ref={ref}
      className={cn(
        'inpsrcl-text',
        isMuted && 'inpsrcl-text--muted',
        isTruncated && 'inpsrcl-typography--truncate',
        isLineClamped && 'inpsrcl-typography--clamp',
        className
      )}
      style={mergedStyle}
      {...restProps}
    >
      {children}
    </Component>
  );
});

export const Text = TextRender as unknown as TextComponent & { displayName?: string };
Text.displayName = 'Text';
