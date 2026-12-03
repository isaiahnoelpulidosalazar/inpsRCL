import {
  forwardRef,
  useMemo,
  type CSSProperties,
  type ElementType,
  type ReactElement,
} from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { CardBody, type CardBodyComponent } from './CardBody';
import {
  CardContext,
  resolveInteractiveCardSurface,
  type CardContextValue,
  type CardElevation,
  type CardPadding,
  type CardRadius,
  type CardVariant,
} from './CardContext';
import { CardFooter, type CardFooterComponent } from './CardFooter';
import { CardHeader, type CardHeaderComponent } from './CardHeader';

export interface CardOwnProps {
  /** Surface visual style. Defaults to `'elevated'`. */
  variant?: CardVariant;
  /** Shadow elevation level. Defaults to `'sm'` for `'elevated'` and `'none'` otherwise. */
  elevation?: CardElevation;
  /** Shadow elevation level applied on hover when `interactive` is `true`. */
  hoverElevation?: CardElevation;
  /** Internal section padding scale. Defaults to `'md'`. */
  padding?: CardPadding;
  /** Border radius token scale. Defaults to `'lg'`. */
  radius?: CardRadius;
  /** Enable interactive hover/focus states and keyboard activation when `onClick` is provided. */
  interactive?: boolean;
  /** Highlight card in an active/selected state. Defaults to `false`. */
  selected?: boolean;
  /** Render divider borders between `CardHeader`, `CardBody`, and `CardFooter`. Defaults to `false`. */
  divided?: boolean;
  /** Stretch card width to `100%` of its container. Defaults to `false`. */
  fullWidth?: boolean;
  /** Disable interactive card interactions. Defaults to `false`. */
  disabled?: boolean;
}

export type CardProps<T extends ElementType = 'div'> = PolymorphicComponentProps<T, CardOwnProps>;

export type CardComponent = (<T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, CardOwnProps>
) => ReactElement | null) & {
  displayName?: string;
  Header: CardHeaderComponent;
  Body: CardBodyComponent;
  Footer: CardFooterComponent;
};

const SHADOW_VAR_BY_ELEVATION: Record<CardElevation, string> = {
  none: 'var(--insrcl-shadow-none, none)',
  xs: 'var(--insrcl-shadow-xs)',
  sm: 'var(--insrcl-shadow-sm)',
  md: 'var(--insrcl-shadow-md)',
  lg: 'var(--insrcl-shadow-lg)',
  xl: 'var(--insrcl-shadow-xl)',
};

const CardRender = forwardRef<Element, CardProps<'div'>>(function Card(props, ref) {
  const {
    as,
    variant = 'elevated',
    elevation: elevationProp,
    hoverElevation,
    padding = 'md',
    radius = 'lg',
    interactive = false,
    selected = false,
    divided = false,
    fullWidth = false,
    disabled = false,
    role,
    tabIndex,
    onClick,
    onKeyDown,
    className,
    style,
    children,
    ...restProps
  } = props;

  const { type: explicitType, ...domProps } = restProps as typeof restProps & {
    type?: string;
    href?: unknown;
  };

  const Component = (as ?? 'div') as ElementType;
  const surface = resolveInteractiveCardSurface<HTMLDivElement>({
    component: Component,
    interactive,
    disabled,
    href: domProps.href,
    role,
    tabIndex,
    ariaDisabled: restProps['aria-disabled'],
    explicitType,
    onClick,
    onKeyDown,
  });

  const elevation: CardElevation = elevationProp ?? (variant === 'elevated' ? 'sm' : 'none');

  const contextValue = useMemo<CardContextValue>(
    () => ({
      variant,
      elevation,
      padding,
      divided,
      interactive: surface.isInteractive,
      disabled,
    }),
    [variant, elevation, padding, divided, surface.isInteractive, disabled]
  );

  const mergedStyle: CSSProperties & Record<string, string | number | undefined> =
    hoverElevation !== undefined
      ? {
          '--insrcl-card-hover-shadow': SHADOW_VAR_BY_ELEVATION[hoverElevation],
          ...style,
        }
      : { ...style };

  const hasCustomStyle = Object.keys(mergedStyle).length > 0;

  return (
    <CardContext.Provider value={contextValue}>
      <Component
        ref={ref}
        type={surface.resolvedType}
        disabled={surface.resolvedDisabled}
        role={surface.resolvedRole}
        tabIndex={surface.resolvedTabIndex}
        aria-disabled={surface.resolvedAriaDisabled}
        onClick={surface.handleClick}
        onKeyDown={surface.handleKeyDown}
        style={hasCustomStyle ? mergedStyle : undefined}
        className={cn(
          'insrcl-card',
          `insrcl-card--${variant}`,
          `insrcl-card--elevation-${elevation}`,
          `insrcl-card--padding-${padding}`,
          `insrcl-card--radius-${radius}`,
          surface.isInteractive && 'insrcl-card--interactive',
          selected && 'insrcl-card--selected',
          fullWidth && 'insrcl-card--full-width',
          disabled && 'insrcl-card--disabled',
          className
        )}
        {...domProps}
      >
        {children}
      </Component>
    </CardContext.Provider>
  );
});

export const Card = Object.assign(CardRender, {
  displayName: 'Card',
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
}) as unknown as CardComponent;
