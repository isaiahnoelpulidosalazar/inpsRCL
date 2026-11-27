import {
  forwardRef,
  useMemo,
  type CSSProperties,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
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

const INTERACTIVE_DESCENDANT_SELECTOR =
  'a[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

function isFromNestedInteractiveElement(
  target: EventTarget | null,
  currentTarget: EventTarget | null
): boolean {
  if (!(target instanceof Element) || !(currentTarget instanceof Element)) {
    return false;
  }
  const closestInteractive = target.closest(INTERACTIVE_DESCENDANT_SELECTOR);
  return closestInteractive !== null && closestInteractive !== currentTarget;
}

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

  const { type: explicitType, ...domProps } = restProps as typeof restProps & { type?: string };

  const Component = (as ?? 'div') as ElementType;
  const isNativeButton = Component === 'button';
  const isNativeLink = Component === 'a';
  const isNonNativeClickable = !isNativeButton && !isNativeLink && typeof onClick === 'function';
  const isInteractive = Boolean(interactive || isNativeButton || isNonNativeClickable);

  const elevation: CardElevation = elevationProp ?? (variant === 'elevated' ? 'sm' : 'none');

  const contextValue = useMemo<CardContextValue>(
    () => ({
      variant,
      elevation,
      padding,
      divided,
      interactive: isInteractive,
      disabled,
    }),
    [variant, elevation, padding, divided, isInteractive, disabled]
  );

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event as MouseEvent<HTMLDivElement>);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event as KeyboardEvent<HTMLDivElement>);
    if (event.defaultPrevented || disabled || !isNonNativeClickable) {
      return;
    }
    if (isFromNestedInteractiveElement(event.target, event.currentTarget)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (event.key === ' ') {
        event.preventDefault();
      }
      event.currentTarget.click();
    }
  };

  const mergedStyle: CSSProperties & Record<string, string | number | undefined> =
    hoverElevation !== undefined
      ? {
          '--insrcl-card-hover-shadow': SHADOW_VAR_BY_ELEVATION[hoverElevation],
          ...style,
        }
      : { ...style };

  const hasCustomStyle = Object.keys(mergedStyle).length > 0;

  const resolvedRole = role ?? (isNonNativeClickable ? 'button' : undefined);
  const resolvedTabIndex =
    disabled && (isNativeLink || isNonNativeClickable)
      ? -1
      : (tabIndex ?? (isNonNativeClickable ? 0 : undefined));
  const resolvedAriaDisabled =
    !isNativeButton && (isNativeLink || isNonNativeClickable || interactive) && disabled
      ? true
      : restProps['aria-disabled'];

  return (
    <CardContext.Provider value={contextValue}>
      <Component
        ref={ref}
        type={isNativeButton ? (explicitType ?? 'button') : explicitType}
        disabled={isNativeButton ? disabled : undefined}
        role={resolvedRole}
        tabIndex={resolvedTabIndex}
        aria-disabled={resolvedAriaDisabled}
        onClick={onClick || disabled ? handleClick : undefined}
        onKeyDown={onKeyDown || isNonNativeClickable ? handleKeyDown : undefined}
        style={hasCustomStyle ? mergedStyle : undefined}
        className={cn(
          'insrcl-card',
          `insrcl-card--${variant}`,
          `insrcl-card--elevation-${elevation}`,
          `insrcl-card--padding-${padding}`,
          `insrcl-card--radius-${radius}`,
          isInteractive && 'insrcl-card--interactive',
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
