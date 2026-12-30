import { forwardRef, type ElementType, type ReactElement, type ReactNode } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';

export type BadgeTone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';

export type BadgeVariant = 'subtle' | 'solid' | 'outline';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeOwnProps {
  /** Surface fill style. Defaults to `'subtle'`. */
  variant?: BadgeVariant;
  /** Semantic color tone. Defaults to `'neutral'`. */
  tone?: BadgeTone;
  /** Badge height and font size. Defaults to `'md'`. */
  size?: BadgeSize;
  /** Use fully rounded pill borders. Defaults to `true`. */
  pill?: boolean;
  /** Render a small leading status dot inside the badge. Defaults to `false`. */
  dot?: boolean;
  /** Optional icon rendered before the badge label. */
  leftIcon?: ReactNode;
  /** Optional icon rendered after the badge label. */
  rightIcon?: ReactNode;
}

export type BadgeProps<T extends ElementType = 'span'> = PolymorphicComponentProps<
  T,
  BadgeOwnProps
>;

export type BadgeComponent = <T extends ElementType = 'span'>(
  props: PolymorphicComponentPropsWithRef<T, BadgeOwnProps>
) => ReactElement | null;

const BadgeRender = forwardRef<Element, BadgeProps<'span'>>(function Badge(props, ref) {
  const {
    as,
    variant = 'subtle',
    tone = 'neutral',
    size = 'md',
    pill = true,
    dot = false,
    leftIcon,
    rightIcon,
    className,
    children,
    ...restProps
  } = props;

  const Component = (as ?? 'span') as ElementType;

  return (
    <Component
      ref={ref}
      className={cn(
        'inpsrcl-badge',
        `inpsrcl-badge--${variant}`,
        `inpsrcl-badge--${tone}`,
        `inpsrcl-badge--${size}`,
        pill && 'inpsrcl-badge--pill',
        className
      )}
      {...restProps}
    >
      {dot ? <span className="inpsrcl-badge__dot" aria-hidden="true" /> : null}
      {leftIcon !== undefined && leftIcon !== null ? (
        <span className="inpsrcl-badge__icon inpsrcl-badge__icon--left" aria-hidden="true">
          {leftIcon}
        </span>
      ) : null}
      {children}
      {rightIcon !== undefined && rightIcon !== null ? (
        <span className="inpsrcl-badge__icon inpsrcl-badge__icon--right" aria-hidden="true">
          {rightIcon}
        </span>
      ) : null}
    </Component>
  );
});

export const Badge = BadgeRender as unknown as BadgeComponent & { displayName?: string };
Badge.displayName = 'Badge';
