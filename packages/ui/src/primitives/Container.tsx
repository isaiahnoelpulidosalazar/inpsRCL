import { forwardRef, type CSSProperties, type ElementType, type ReactElement } from 'react';
import { cn } from '../utils/cn';
import {
  extractBoxStyleAndRest,
  resolveDimensionValue,
  resolveSpaceValue,
  type BoxStyleProps,
  type PolymorphicComponentProps,
  type PolymorphicComponentPropsWithRef,
} from './styleProps';

export type ContainerBreakpointSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full' | 'prose';

export type ContainerMaxWidth = ContainerBreakpointSize | (string & {}) | number;

export const CONTAINER_MAX_WIDTHS: Record<ContainerBreakpointSize, string> = {
  xs: 'var(--inpsrcl-container-xs, 480px)',
  sm: 'var(--inpsrcl-container-sm, 640px)',
  md: 'var(--inpsrcl-container-md, 768px)',
  lg: 'var(--inpsrcl-container-lg, 1024px)',
  xl: 'var(--inpsrcl-container-xl, 1280px)',
  '2xl': 'var(--inpsrcl-container-2xl, 1536px)',
  full: '100%',
  prose: '65ch',
};

export interface ContainerOwnProps extends Omit<BoxStyleProps, 'maxW'> {
  /** Max-width breakpoint token (`'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full' | 'prose'`) or CSS width. Defaults to `'xl'`. */
  maxWidth?: ContainerMaxWidth;
  /** Alias for `maxWidth` matching `Box` sizing shorthand. */
  maxW?: ContainerMaxWidth;
  /** Center the container horizontally with `margin-inline: auto`. Defaults to `true`. */
  centered?: boolean;
  /** Span `100%` width regardless of `maxWidth`. Defaults to `false`. */
  fluid?: boolean;
  /** Center child elements vertically in a flex column. Defaults to `false`. */
  centerContent?: boolean;
}

export type ContainerProps<T extends ElementType = 'div'> = PolymorphicComponentProps<
  T,
  ContainerOwnProps
>;

export type ContainerComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, ContainerOwnProps>
) => ReactElement | null;

export function resolveContainerMaxWidth(
  value: ContainerMaxWidth | undefined,
  fluid = false
): string {
  if (fluid) {
    return '100%';
  }

  const target = value ?? 'xl';
  if (
    typeof target === 'string' &&
    Object.prototype.hasOwnProperty.call(CONTAINER_MAX_WIDTHS, target)
  ) {
    return CONTAINER_MAX_WIDTHS[target as ContainerBreakpointSize];
  }

  return resolveDimensionValue(target) ?? CONTAINER_MAX_WIDTHS.xl;
}

const ContainerRender = forwardRef<Element, ContainerProps<'div'>>(function Container(props, ref) {
  const {
    as,
    maxWidth,
    maxW,
    centered = true,
    fluid = false,
    centerContent = false,
    className,
    style,
    children,
    ...boxAndDomProps
  } = props;

  const hasExplicitHorizontalPadding =
    boxAndDomProps.p !== undefined ||
    boxAndDomProps.px !== undefined ||
    boxAndDomProps.pl !== undefined ||
    boxAndDomProps.pr !== undefined;

  const { computedStyle, restProps } = extractBoxStyleAndRest(boxAndDomProps);

  const resolvedMaxWidth = resolveContainerMaxWidth(maxW ?? maxWidth, fluid);
  const defaultGutter = resolveSpaceValue('4');

  const containerStyle: CSSProperties = {
    ...computedStyle,
    width: computedStyle.width ?? '100%',
    maxWidth: resolvedMaxWidth,
  };

  if (centered) {
    if (containerStyle.marginLeft === undefined) {
      containerStyle.marginLeft = 'auto';
    }
    if (containerStyle.marginRight === undefined) {
      containerStyle.marginRight = 'auto';
    }
  }

  if (!hasExplicitHorizontalPadding && defaultGutter !== undefined) {
    containerStyle.paddingLeft = defaultGutter;
    containerStyle.paddingRight = defaultGutter;
  }

  if (centerContent) {
    containerStyle.display = containerStyle.display ?? 'flex';
    containerStyle.flexDirection = 'column';
    containerStyle.alignItems = 'center';
  }

  const sizeModifier =
    !fluid &&
    typeof (maxW ?? maxWidth ?? 'xl') === 'string' &&
    Object.prototype.hasOwnProperty.call(CONTAINER_MAX_WIDTHS, String(maxW ?? maxWidth ?? 'xl'))
      ? `inpsrcl-container--${String(maxW ?? maxWidth ?? 'xl')}`
      : undefined;

  const Component = (as ?? 'div') as ElementType;
  const mergedStyle = style ? { ...containerStyle, ...style } : containerStyle;

  return (
    <Component
      ref={ref}
      className={cn(
        'inpsrcl-container',
        centered && 'inpsrcl-container--centered',
        fluid && 'inpsrcl-container--fluid',
        centerContent && 'inpsrcl-container--center-content',
        sizeModifier,
        className
      )}
      style={mergedStyle}
      {...restProps}
    >
      {children}
    </Component>
  );
});

export const Container = ContainerRender as unknown as ContainerComponent & {
  displayName?: string;
};
Container.displayName = 'Container';
