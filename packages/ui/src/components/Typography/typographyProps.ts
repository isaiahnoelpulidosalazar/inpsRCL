import type { CSSProperties } from 'react';
import {
  extractBoxStyleAndRest,
  resolveColorValue,
  type BoxStyleProps,
  type ColorPropValue,
} from '../../primitives/styleProps';
import {
  typographyTokens,
  type InpsRclTypographyFontFamilyTokens,
  type InpsRclTypographyFontSizeTokens,
  type InpsRclTypographyFontWeightTokens,
  type InpsRclTypographyLetterSpacingTokens,
  type InpsRclTypographyLineHeightTokens,
} from '../../tokens/tokens';

export type TypographySize = keyof InpsRclTypographyFontSizeTokens | (string & {}) | number;
export type TypographyWeight = keyof InpsRclTypographyFontWeightTokens | (string & {}) | number;
export type TypographyLineHeight = keyof InpsRclTypographyLineHeightTokens | (string & {}) | number;
export type TypographyLetterSpacing = keyof InpsRclTypographyLetterSpacingTokens | (string & {});
export type TypographyFontFamily = keyof InpsRclTypographyFontFamilyTokens | (string & {});
export type TypographyAlign = 'left' | 'center' | 'right' | 'justify' | 'start' | 'end';
export type TypographyTransform = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

export interface TypographyStyleProps extends BoxStyleProps {
  /** Font size token (`'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl'`) or CSS length. */
  size?: TypographySize;
  /** Font weight token (`'regular' | 'medium' | 'semibold' | 'bold'`) or CSS weight. */
  weight?: TypographyWeight;
  /** Line height token (`'tight' | 'snug' | 'normal' | 'relaxed'`) or CSS line-height. */
  lineHeight?: TypographyLineHeight;
  /** Letter spacing token (`'tight' | 'normal' | 'wide'`) or CSS letter-spacing. */
  letterSpacing?: TypographyLetterSpacing;
  /** Font family token (`'sans' | 'mono'`) or CSS font-family stack. */
  fontFamily?: TypographyFontFamily;
  /** CSS `text-align` alignment. */
  align?: TypographyAlign;
  /** CSS `text-transform` modifier. */
  transform?: TypographyTransform;
  /** Render italic text (`font-style: italic`). */
  italic?: boolean;
  /** Render underlined text. */
  underline?: boolean;
  /** Render strikethrough text (`line-through`). */
  strikethrough?: boolean;
  /** Truncate overflowing single-line text with an ellipsis. */
  truncate?: boolean;
  /** Clamp multi-line text to `N` lines with an ellipsis. */
  lineClamp?: number;
  /** Apply muted foreground color (`--inpsrcl-color-muted`) when `color` is omitted. */
  muted?: boolean;
}

export function resolveFontSizeValue(value: TypographySize | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const key = String(value);
  if (Object.prototype.hasOwnProperty.call(typographyTokens.fontSize, key)) {
    const tokenKey = key as keyof InpsRclTypographyFontSizeTokens;
    return `var(--inpsrcl-text-${tokenKey}, ${typographyTokens.fontSize[tokenKey]})`;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? `${value}px` : undefined;
  }
  return value;
}

export function resolveFontWeightValue(
  value: TypographyWeight | undefined
): string | number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(typographyTokens.fontWeight, value)
  ) {
    const tokenKey = value as keyof InpsRclTypographyFontWeightTokens;
    return `var(--inpsrcl-weight-${tokenKey}, ${typographyTokens.fontWeight[tokenKey]})`;
  }
  return value;
}

export function resolveLineHeightValue(
  value: TypographyLineHeight | undefined
): string | number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(typographyTokens.lineHeight, value)
  ) {
    const tokenKey = value as keyof InpsRclTypographyLineHeightTokens;
    return `var(--inpsrcl-leading-${tokenKey}, ${typographyTokens.lineHeight[tokenKey]})`;
  }
  return value;
}

export function resolveLetterSpacingValue(
  value: TypographyLetterSpacing | undefined
): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (Object.prototype.hasOwnProperty.call(typographyTokens.letterSpacing, value)) {
    const tokenKey = value as keyof InpsRclTypographyLetterSpacingTokens;
    return `var(--inpsrcl-tracking-${tokenKey}, ${typographyTokens.letterSpacing[tokenKey]})`;
  }
  return value;
}

export function resolveFontFamilyValue(
  value: TypographyFontFamily | undefined
): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (Object.prototype.hasOwnProperty.call(typographyTokens.fontFamily, value)) {
    const tokenKey = value as keyof InpsRclTypographyFontFamilyTokens;
    return `var(--inpsrcl-font-${tokenKey}, ${typographyTokens.fontFamily[tokenKey]})`;
  }
  return value;
}

export function extractTypographyStyleAndRest<T extends TypographyStyleProps>(
  props: T,
  defaults?: {
    size?: TypographySize;
    weight?: TypographyWeight;
    lineHeight?: TypographyLineHeight;
    letterSpacing?: TypographyLetterSpacing;
    fontFamily?: TypographyFontFamily;
    color?: ColorPropValue;
  }
): {
  computedStyle: CSSProperties & Record<string, string | number | undefined>;
  restProps: Omit<T, keyof TypographyStyleProps>;
  isTruncated: boolean;
  isLineClamped: boolean;
} {
  const {
    size,
    weight,
    lineHeight,
    letterSpacing,
    fontFamily,
    align,
    transform,
    italic,
    underline,
    strikethrough,
    truncate = false,
    lineClamp,
    muted = false,
    ...boxAndDomProps
  } = props;

  const { computedStyle: boxStyle, restProps } = extractBoxStyleAndRest(boxAndDomProps);
  const computedStyle: CSSProperties & Record<string, string | number | undefined> = {
    ...boxStyle,
  };

  const resolvedFontFamily = resolveFontFamilyValue(fontFamily ?? defaults?.fontFamily);
  const resolvedFontSize = resolveFontSizeValue(size ?? defaults?.size);
  const resolvedFontWeight = resolveFontWeightValue(weight ?? defaults?.weight);
  const resolvedLineHeight = resolveLineHeightValue(lineHeight ?? defaults?.lineHeight);
  const resolvedLetterSpacing = resolveLetterSpacingValue(letterSpacing ?? defaults?.letterSpacing);

  if (resolvedFontFamily !== undefined) computedStyle.fontFamily = resolvedFontFamily;
  if (resolvedFontSize !== undefined) computedStyle.fontSize = resolvedFontSize;
  if (resolvedFontWeight !== undefined) computedStyle.fontWeight = resolvedFontWeight;
  if (resolvedLineHeight !== undefined) computedStyle.lineHeight = resolvedLineHeight;
  if (resolvedLetterSpacing !== undefined) computedStyle.letterSpacing = resolvedLetterSpacing;

  if (computedStyle.color === undefined) {
    const fallbackColor = muted ? 'muted' : defaults?.color;
    const resolvedDefaultColor = resolveColorValue(fallbackColor);
    if (resolvedDefaultColor !== undefined) {
      computedStyle.color = resolvedDefaultColor;
    }
  }

  if (align !== undefined) computedStyle.textAlign = align;
  if (transform !== undefined) computedStyle.textTransform = transform;
  if (italic) computedStyle.fontStyle = 'italic';

  if (underline && strikethrough) {
    computedStyle.textDecoration = 'underline line-through';
  } else if (underline) {
    computedStyle.textDecoration = 'underline';
  } else if (strikethrough) {
    computedStyle.textDecoration = 'line-through';
  }

  const isTruncated = Boolean(truncate);
  const hasValidClamp =
    !isTruncated && typeof lineClamp === 'number' && Number.isFinite(lineClamp) && lineClamp > 0;

  if (isTruncated) {
    computedStyle.overflow = 'hidden';
    computedStyle.textOverflow = 'ellipsis';
    computedStyle.whiteSpace = 'nowrap';
  } else if (hasValidClamp) {
    const clampedLines = Math.max(1, Math.floor(lineClamp));
    computedStyle.display = computedStyle.display ?? '-webkit-box';
    computedStyle.WebkitBoxOrient = 'vertical';
    computedStyle.WebkitLineClamp = clampedLines;
    computedStyle.overflow = 'hidden';
    computedStyle['--inpsrcl-line-clamp'] = clampedLines;
  }

  return {
    computedStyle,
    restProps: restProps as Omit<T, keyof TypographyStyleProps>,
    isTruncated,
    isLineClamped: hasValidClamp,
  };
}
