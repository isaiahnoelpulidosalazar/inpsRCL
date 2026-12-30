import { forwardRef, type ElementType, type ReactElement } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import {
  extractTypographyStyleAndRest,
  type TypographyFontFamily,
  type TypographyLetterSpacing,
  type TypographyLineHeight,
  type TypographySize,
  type TypographyStyleProps,
  type TypographyWeight,
} from './typographyProps';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingElement = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

export interface HeadingOwnProps extends TypographyStyleProps {
  /** Semantic heading rank (`1` through `6`), mapping to `<h1>`–`<h6>` and typographic scale defaults. Defaults to `2`. */
  level?: HeadingLevel;
}

export type HeadingProps<T extends ElementType = HeadingElement> = PolymorphicComponentProps<
  T,
  HeadingOwnProps
>;

export type HeadingComponent = <T extends ElementType = HeadingElement>(
  props: PolymorphicComponentPropsWithRef<T, HeadingOwnProps>
) => ReactElement | null;

interface HeadingScaleDefaults {
  tag: HeadingElement;
  size: TypographySize;
  weight: TypographyWeight;
  lineHeight: TypographyLineHeight;
  letterSpacing: TypographyLetterSpacing;
  fontFamily: TypographyFontFamily;
}

export const HEADING_LEVEL_DEFAULTS: Readonly<Record<HeadingLevel, HeadingScaleDefaults>> = {
  1: {
    tag: 'h1',
    size: '3xl',
    weight: 'bold',
    lineHeight: 'tight',
    letterSpacing: 'tight',
    fontFamily: 'sans',
  },
  2: {
    tag: 'h2',
    size: '2xl',
    weight: 'bold',
    lineHeight: 'tight',
    letterSpacing: 'tight',
    fontFamily: 'sans',
  },
  3: {
    tag: 'h3',
    size: 'xl',
    weight: 'semibold',
    lineHeight: 'snug',
    letterSpacing: 'tight',
    fontFamily: 'sans',
  },
  4: {
    tag: 'h4',
    size: 'lg',
    weight: 'semibold',
    lineHeight: 'snug',
    letterSpacing: 'normal',
    fontFamily: 'sans',
  },
  5: {
    tag: 'h5',
    size: 'base',
    weight: 'semibold',
    lineHeight: 'normal',
    letterSpacing: 'normal',
    fontFamily: 'sans',
  },
  6: {
    tag: 'h6',
    size: 'sm',
    weight: 'semibold',
    lineHeight: 'normal',
    letterSpacing: 'wide',
    fontFamily: 'sans',
  },
};

const HeadingRender = forwardRef<Element, HeadingProps<HeadingElement>>(
  function Heading(props, ref) {
    const { as, level = 2, className, style, children, ...typographyAndDomProps } = props;

    const defaults = HEADING_LEVEL_DEFAULTS[level];
    const { computedStyle, restProps, isTruncated, isLineClamped } = extractTypographyStyleAndRest(
      typographyAndDomProps,
      {
        size: defaults.size,
        weight: defaults.weight,
        lineHeight: defaults.lineHeight,
        letterSpacing: defaults.letterSpacing,
        fontFamily: defaults.fontFamily,
        color: 'text',
      }
    );

    const Component = (as ?? defaults.tag) as ElementType;
    const mergedStyle = style ? { ...computedStyle, ...style } : computedStyle;

    return (
      <Component
        ref={ref}
        className={cn(
          'inpsrcl-heading',
          `inpsrcl-heading--h${level}`,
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
  }
);

export const Heading = HeadingRender as unknown as HeadingComponent & { displayName?: string };
Heading.displayName = 'Heading';
