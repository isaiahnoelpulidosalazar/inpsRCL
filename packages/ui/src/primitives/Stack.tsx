import { forwardRef, type CSSProperties, type ElementType, type ReactElement } from 'react';
import { cn } from '../utils/cn';
import {
  extractBoxStyleAndRest,
  resolveSpaceValue,
  type BoxStyleProps,
  type PolymorphicComponentProps,
  type PolymorphicComponentPropsWithRef,
  type SpacingPropValue,
} from './styleProps';

export type StackDirection =
  'vertical' | 'horizontal' | 'column' | 'row' | 'column-reverse' | 'row-reverse';

export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';

export type StackJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';

export type StackWrap = boolean | 'wrap' | 'nowrap' | 'wrap-reverse';

export interface StackOwnProps extends BoxStyleProps {
  /** Flex direction for child items. Defaults to `'vertical'`. */
  direction?: StackDirection;
  /** Gap between child items (spacing token key or CSS length). */
  gap?: SpacingPropValue;
  /** Vertical row gap override (spacing token key or CSS length). */
  rowGap?: SpacingPropValue;
  /** Horizontal column gap override (spacing token key or CSS length). */
  columnGap?: SpacingPropValue;
  /** Cross-axis alignment (`align-items`). */
  align?: StackAlign;
  /** Main-axis distribution (`justify-content`). */
  justify?: StackJustify;
  /** Flex wrapping behavior (`true` maps to `'wrap'`, `false` to `'nowrap'`). */
  wrap?: StackWrap;
  /** Render as `inline-flex` instead of `flex`. Defaults to `false`. */
  inline?: boolean;
  /** Stretch stack width to `100%`. Defaults to `false`. */
  fullWidth?: boolean;
}

export type StackProps<T extends ElementType = 'div'> = PolymorphicComponentProps<T, StackOwnProps>;

export type StackComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, StackOwnProps>
) => ReactElement | null;

const ALIGN_STYLE_MAP: Record<StackAlign, CSSProperties['alignItems']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
};

const JUSTIFY_STYLE_MAP: Record<StackJustify, CSSProperties['justifyContent']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};

const DIRECTION_STYLE_MAP: Record<StackDirection, CSSProperties['flexDirection']> = {
  vertical: 'column',
  column: 'column',
  horizontal: 'row',
  row: 'row',
  'column-reverse': 'column-reverse',
  'row-reverse': 'row-reverse',
};

const StackRender = forwardRef<Element, StackProps<'div'>>(function Stack(props, ref) {
  const {
    as,
    direction = 'vertical',
    gap,
    rowGap,
    columnGap,
    align,
    justify,
    wrap,
    inline = false,
    fullWidth = false,
    className,
    style,
    children,
    ...boxAndDomProps
  } = props;

  const { computedStyle, restProps } = extractBoxStyleAndRest(boxAndDomProps);

  const stackStyle: CSSProperties = {
    ...computedStyle,
    display: computedStyle.display ?? (inline ? 'inline-flex' : 'flex'),
    flexDirection: DIRECTION_STYLE_MAP[direction],
  };

  if (align !== undefined) {
    stackStyle.alignItems = ALIGN_STYLE_MAP[align];
  }
  if (justify !== undefined) {
    stackStyle.justifyContent = JUSTIFY_STYLE_MAP[justify];
  }
  if (wrap !== undefined) {
    stackStyle.flexWrap = wrap === true ? 'wrap' : wrap === false ? 'nowrap' : wrap;
  }
  if (fullWidth && stackStyle.width === undefined) {
    stackStyle.width = '100%';
  }

  const resolvedGap = resolveSpaceValue(gap);
  const resolvedRowGap = resolveSpaceValue(rowGap);
  const resolvedColumnGap = resolveSpaceValue(columnGap);

  if (resolvedGap !== undefined) stackStyle.gap = resolvedGap;
  if (resolvedRowGap !== undefined) stackStyle.rowGap = resolvedRowGap;
  if (resolvedColumnGap !== undefined) stackStyle.columnGap = resolvedColumnGap;

  const wrapModifier =
    wrap === true || wrap === 'wrap'
      ? 'inpsrcl-stack--wrap'
      : wrap === false || wrap === 'nowrap'
        ? 'inpsrcl-stack--nowrap'
        : wrap === 'wrap-reverse'
          ? 'inpsrcl-stack--wrap-reverse'
          : undefined;

  const Component = (as ?? 'div') as ElementType;
  const mergedStyle = style ? { ...stackStyle, ...style } : stackStyle;

  return (
    <Component
      ref={ref}
      className={cn(
        'inpsrcl-stack',
        `inpsrcl-stack--${direction}`,
        inline && 'inpsrcl-stack--inline',
        fullWidth && 'inpsrcl-stack--full-width',
        align && `inpsrcl-stack--align-${align}`,
        justify && `inpsrcl-stack--justify-${justify}`,
        wrapModifier,
        className
      )}
      style={mergedStyle}
      {...restProps}
    >
      {children}
    </Component>
  );
});

export const Stack = StackRender as unknown as StackComponent & { displayName?: string };
Stack.displayName = 'Stack';
