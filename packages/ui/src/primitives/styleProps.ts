import type {
  ComponentPropsWithoutRef,
  ComponentPropsWithRef,
  CSSProperties,
  ElementType,
} from 'react';
import {
  lightColors,
  lightShadows,
  radiiTokens,
  spacingTokens,
  type InpsRclColorTokens,
  type InpsRclRadiiTokens,
  type InpsRclShadowTokens,
  type InpsRclSpacingTokens,
} from '../tokens/tokens';

export type SpaceTokenKey = keyof InpsRclSpacingTokens;
export type SpaceNumericTokenKey =
  0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
export type SpacingPropValue = SpaceTokenKey | SpaceNumericTokenKey | (string & {}) | (number & {});
export type ColorPropValue = keyof InpsRclColorTokens | (string & {});
export type RadiusPropValue = keyof InpsRclRadiiTokens | (string & {});
export type ShadowPropValue = keyof InpsRclShadowTokens | (string & {});
export type DimensionPropValue = 'full' | 'auto' | 'fit-content' | (string & {}) | number;

export type PolymorphicRef<T extends ElementType> = ComponentPropsWithRef<T>['ref'];

export type PolymorphicComponentProps<T extends ElementType, OwnProps = object> = OwnProps &
  Omit<ComponentPropsWithoutRef<T>, keyof OwnProps | 'as'> & {
    as?: T;
  };

export type PolymorphicComponentPropsWithRef<
  T extends ElementType,
  OwnProps = object,
> = PolymorphicComponentProps<T, OwnProps> & {
  ref?: PolymorphicRef<T>;
};

export interface BoxStyleProps {
  /** Padding on all sides (token key or CSS length). */
  p?: SpacingPropValue;
  /** Horizontal padding (left and right). */
  px?: SpacingPropValue;
  /** Vertical padding (top and bottom). */
  py?: SpacingPropValue;
  /** Top padding. */
  pt?: SpacingPropValue;
  /** Right padding. */
  pr?: SpacingPropValue;
  /** Bottom padding. */
  pb?: SpacingPropValue;
  /** Left padding. */
  pl?: SpacingPropValue;
  /** Margin on all sides (token key, CSS length, or `'auto'`). */
  m?: SpacingPropValue;
  /** Horizontal margin (left and right). */
  mx?: SpacingPropValue;
  /** Vertical margin (top and bottom). */
  my?: SpacingPropValue;
  /** Top margin. */
  mt?: SpacingPropValue;
  /** Right margin. */
  mr?: SpacingPropValue;
  /** Bottom margin. */
  mb?: SpacingPropValue;
  /** Left margin. */
  ml?: SpacingPropValue;
  /** CSS display property. */
  display?: CSSProperties['display'];
  /** Width (`'full'` -> `'100%'`, number -> `px`, or CSS value). */
  w?: DimensionPropValue;
  /** Height (`'full'` -> `'100%'`, number -> `px`, or CSS value). */
  h?: DimensionPropValue;
  /** Minimum width. */
  minW?: DimensionPropValue;
  /** Maximum width. */
  maxW?: DimensionPropValue;
  /** Minimum height. */
  minH?: DimensionPropValue;
  /** Maximum height. */
  maxH?: DimensionPropValue;
  /** Background color (semantic color token key or CSS color). */
  bg?: ColorPropValue;
  /** Foreground text color (semantic color token key or CSS color). */
  color?: ColorPropValue;
  /** Border shorthand or boolean (`true` applies `1px solid var(--inpsrcl-color-border)`). */
  border?: boolean | string;
  /** Border color (semantic color token key or CSS color). */
  borderColor?: ColorPropValue;
  /** Border radius (radii token key or CSS radius). */
  radius?: RadiusPropValue;
  /** Box shadow (shadow token key or CSS box-shadow). */
  shadow?: ShadowPropValue;
}

function toKebabCase(value: string): string {
  return value.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

export function resolveSpaceValue(value: SpacingPropValue | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  const stringKey = String(value);
  if (Object.prototype.hasOwnProperty.call(spacingTokens, stringKey)) {
    const tokenKey = stringKey as SpaceTokenKey;
    const varSuffix = toKebabCase(tokenKey).replace(/\./g, '_');
    return `var(--inpsrcl-space-${varSuffix}, ${spacingTokens[tokenKey]})`;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? `${value}px` : undefined;
  }

  return value;
}

export function resolveDimensionValue(value: DimensionPropValue | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === 'full') {
    return '100%';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? `${value}px` : undefined;
  }
  return value;
}

export function resolveColorValue(value: ColorPropValue | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (Object.prototype.hasOwnProperty.call(lightColors, value)) {
    const tokenKey = value as keyof InpsRclColorTokens;
    return `var(--inpsrcl-color-${toKebabCase(tokenKey)}, ${lightColors[tokenKey]})`;
  }
  return value;
}

export function resolveRadiusValue(value: RadiusPropValue | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (Object.prototype.hasOwnProperty.call(radiiTokens, value)) {
    const tokenKey = value as keyof InpsRclRadiiTokens;
    return `var(--inpsrcl-radius-${toKebabCase(tokenKey)}, ${radiiTokens[tokenKey]})`;
  }
  return value;
}

export function resolveShadowValue(value: ShadowPropValue | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (Object.prototype.hasOwnProperty.call(lightShadows, value)) {
    const tokenKey = value as keyof InpsRclShadowTokens;
    return `var(--inpsrcl-shadow-${toKebabCase(tokenKey)}, ${lightShadows[tokenKey]})`;
  }
  return value;
}

export function extractBoxStyleAndRest<T extends BoxStyleProps>(
  props: T
): {
  computedStyle: CSSProperties;
  restProps: Omit<T, keyof BoxStyleProps>;
} {
  const {
    p,
    px,
    py,
    pt,
    pr,
    pb,
    pl,
    m,
    mx,
    my,
    mt,
    mr,
    mb,
    ml,
    display,
    w,
    h,
    minW,
    maxW,
    minH,
    maxH,
    bg,
    color,
    border,
    borderColor,
    radius,
    shadow,
    ...restProps
  } = props;

  const computedStyle: CSSProperties = {};

  const paddingTop = resolveSpaceValue(pt ?? py ?? p);
  const paddingRight = resolveSpaceValue(pr ?? px ?? p);
  const paddingBottom = resolveSpaceValue(pb ?? py ?? p);
  const paddingLeft = resolveSpaceValue(pl ?? px ?? p);

  if (paddingTop !== undefined) computedStyle.paddingTop = paddingTop;
  if (paddingRight !== undefined) computedStyle.paddingRight = paddingRight;
  if (paddingBottom !== undefined) computedStyle.paddingBottom = paddingBottom;
  if (paddingLeft !== undefined) computedStyle.paddingLeft = paddingLeft;

  const marginTop = resolveSpaceValue(mt ?? my ?? m);
  const marginRight = resolveSpaceValue(mr ?? mx ?? m);
  const marginBottom = resolveSpaceValue(mb ?? my ?? m);
  const marginLeft = resolveSpaceValue(ml ?? mx ?? m);

  if (marginTop !== undefined) computedStyle.marginTop = marginTop;
  if (marginRight !== undefined) computedStyle.marginRight = marginRight;
  if (marginBottom !== undefined) computedStyle.marginBottom = marginBottom;
  if (marginLeft !== undefined) computedStyle.marginLeft = marginLeft;

  if (display !== undefined) computedStyle.display = display;

  const width = resolveDimensionValue(w);
  const height = resolveDimensionValue(h);
  const minWidth = resolveDimensionValue(minW);
  const maxWidth = resolveDimensionValue(maxW);
  const minHeight = resolveDimensionValue(minH);
  const maxHeight = resolveDimensionValue(maxH);

  if (width !== undefined) computedStyle.width = width;
  if (height !== undefined) computedStyle.height = height;
  if (minWidth !== undefined) computedStyle.minWidth = minWidth;
  if (maxWidth !== undefined) computedStyle.maxWidth = maxWidth;
  if (minHeight !== undefined) computedStyle.minHeight = minHeight;
  if (maxHeight !== undefined) computedStyle.maxHeight = maxHeight;

  const backgroundColor = resolveColorValue(bg);
  const textColor = resolveColorValue(color);
  const resolvedBorderColor = resolveColorValue(borderColor);
  const borderRadius = resolveRadiusValue(radius);
  const boxShadow = resolveShadowValue(shadow);

  if (backgroundColor !== undefined) computedStyle.backgroundColor = backgroundColor;
  if (textColor !== undefined) computedStyle.color = textColor;
  if (border === true) {
    computedStyle.border = `1px solid ${resolvedBorderColor ?? 'var(--inpsrcl-color-border, #e2e8f0)'}`;
  } else if (typeof border === 'string') {
    computedStyle.border = border;
  }
  if (resolvedBorderColor !== undefined) {
    computedStyle.borderColor = resolvedBorderColor;
  }
  if (borderRadius !== undefined) computedStyle.borderRadius = borderRadius;
  if (boxShadow !== undefined) computedStyle.boxShadow = boxShadow;

  return { computedStyle, restProps };
}
