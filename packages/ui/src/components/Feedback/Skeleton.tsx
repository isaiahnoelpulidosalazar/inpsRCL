import { forwardRef, type CSSProperties, type ElementType, type ReactElement } from 'react';
import {
  resolveDimensionValue,
  resolveRadiusValue,
  resolveSpaceValue,
  type DimensionPropValue,
  type PolymorphicComponentProps,
  type PolymorphicComponentPropsWithRef,
  type RadiusPropValue,
  type SpacingPropValue,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';

export type SkeletonVariant = 'text' | 'circle' | 'rect';

export type SkeletonAnimation = 'shimmer' | 'pulse' | 'none';

export interface SkeletonOwnProps {
  /** Geometric placeholder shape. Defaults to `'text'`. */
  variant?: SkeletonVariant;
  /** Explicit width (number in `px`, `'full'`, or CSS length). */
  width?: DimensionPropValue;
  /** Explicit height (number in `px`, `'full'`, or CSS length). */
  height?: DimensionPropValue;
  /** Border radius token key or CSS length override. */
  radius?: RadiusPropValue;
  /** Enable shimmer/pulse loading animation. Defaults to `true`. */
  animated?: boolean;
  /** Calm loading animation mode when `animated` is enabled. Defaults to `'shimmer'`. */
  animation?: SkeletonAnimation;
  /** Number of text lines to render when `variant` is `'text'`. Defaults to `1`. */
  lines?: number;
  /** Gap between lines when `lines > 1` (spacing token key or CSS length). */
  lineGap?: SpacingPropValue;
  /** Optional accessible status label; when omitted, skeleton is hidden from assistive tech. */
  label?: string;
}

export type SkeletonProps<T extends ElementType = 'span'> = PolymorphicComponentProps<
  T,
  SkeletonOwnProps
>;

export type SkeletonComponent = <T extends ElementType = 'span'>(
  props: PolymorphicComponentPropsWithRef<T, SkeletonOwnProps>
) => ReactElement | null;

const SkeletonRender = forwardRef<Element, SkeletonProps<'span'>>(function Skeleton(props, ref) {
  const {
    as,
    variant = 'text',
    width,
    height,
    radius,
    animated = true,
    animation = 'shimmer',
    lines = 1,
    lineGap,
    label,
    className,
    style,
    'aria-label': ariaLabel,
    'aria-hidden': ariaHidden,
    ...restProps
  } = props;

  const Component = (as ?? 'span') as ElementType;
  const resolvedWidth = resolveDimensionValue(width);
  const resolvedHeight = resolveDimensionValue(height);
  const resolvedRadius = resolveRadiusValue(radius);

  const itemStyle: CSSProperties = {};
  if (resolvedWidth !== undefined) itemStyle.width = resolvedWidth;
  if (resolvedHeight !== undefined) itemStyle.height = resolvedHeight;
  if (resolvedRadius !== undefined) itemStyle.borderRadius = resolvedRadius;

  const accessibleLabel = label ?? ariaLabel;
  const isAccessible = Boolean(accessibleLabel);

  const resolvedAnimation: SkeletonAnimation =
    !animated || animation === 'none' ? 'none' : animation;
  const isAnimated = resolvedAnimation !== 'none';

  const lineCount =
    variant === 'text' && Number.isFinite(lines) ? Math.max(1, Math.floor(lines)) : 1;

  if (lineCount > 1) {
    const resolvedGap = resolveSpaceValue(lineGap);
    const groupStyle: CSSProperties =
      resolvedGap !== undefined ? { gap: resolvedGap, ...style } : { ...style };

    return (
      <Component
        ref={ref}
        role={isAccessible ? 'status' : undefined}
        aria-label={accessibleLabel}
        aria-busy={isAccessible ? true : undefined}
        aria-hidden={ariaHidden ?? (isAccessible ? undefined : true)}
        className={cn('inpsrcl-skeleton-group', className)}
        style={Object.keys(groupStyle).length > 0 ? groupStyle : undefined}
        {...restProps}
      >
        {Array.from({ length: lineCount }, (_, index) => (
          <span
            key={index}
            className={cn(
              'inpsrcl-skeleton',
              'inpsrcl-skeleton--text',
              isAnimated && 'inpsrcl-skeleton--animated',
              isAnimated && `inpsrcl-skeleton--${resolvedAnimation}`
            )}
            style={
              Object.keys(itemStyle).length > 0
                ? index === lineCount - 1 && resolvedWidth !== undefined
                  ? itemStyle
                  : {
                      ...(resolvedHeight !== undefined ? { height: resolvedHeight } : {}),
                      ...(resolvedRadius !== undefined ? { borderRadius: resolvedRadius } : {}),
                      ...(index < lineCount - 1 && resolvedWidth !== undefined
                        ? { width: resolvedWidth }
                        : {}),
                    }
                : undefined
            }
          />
        ))}
      </Component>
    );
  }

  const mergedStyle = Object.keys(itemStyle).length > 0 ? { ...itemStyle, ...style } : style;

  return (
    <Component
      ref={ref}
      role={isAccessible ? 'status' : undefined}
      aria-label={accessibleLabel}
      aria-busy={isAccessible ? true : undefined}
      aria-hidden={ariaHidden ?? (isAccessible ? undefined : true)}
      className={cn(
        'inpsrcl-skeleton',
        `inpsrcl-skeleton--${variant}`,
        isAnimated && 'inpsrcl-skeleton--animated',
        isAnimated && `inpsrcl-skeleton--${resolvedAnimation}`,
        className
      )}
      style={mergedStyle}
      {...restProps}
    />
  );
});

export const Skeleton = SkeletonRender as unknown as SkeletonComponent & { displayName?: string };
Skeleton.displayName = 'Skeleton';
