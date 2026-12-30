import { forwardRef, type ElementType, type ReactElement } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { resolveInteractiveCardSurface, useCardContext, type CardPadding } from './CardContext';

export type CardFooterAlign = 'start' | 'center' | 'end' | 'between';

export type CardFooterGap = 'none' | 'xs' | 'sm' | 'md' | 'lg';

export interface CardFooterOwnProps {
  /** Horizontal alignment of footer actions/items. Defaults to `'start'`. */
  align?: CardFooterAlign;
  /** Spacing gap between footer items. Defaults to `'sm'`. */
  gap?: CardFooterGap;
  /** Allow footer items to wrap onto multiple lines. Defaults to `true`. */
  wrap?: boolean;
  /** Override the parent Card's padding scale for the footer section. */
  padding?: CardPadding;
  /** Render a top divider border above the footer (inherits from `Card` `divided`). */
  divider?: boolean;
  /** Enable subtle interactive surface transitions and keyboard activation when clickable. */
  interactive?: boolean;
  /** Disable interactive footer interactions. Defaults to `false`. */
  disabled?: boolean;
}

export type CardFooterProps<T extends ElementType = 'div'> = PolymorphicComponentProps<
  T,
  CardFooterOwnProps
>;

export type CardFooterComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, CardFooterOwnProps>
) => ReactElement | null;

const CardFooterRender = forwardRef<Element, CardFooterProps<'div'>>(
  function CardFooter(props, ref) {
    const card = useCardContext();
    const {
      as,
      align = 'start',
      gap = 'sm',
      wrap = true,
      padding,
      divider,
      interactive = false,
      disabled = false,
      role,
      tabIndex,
      onClick,
      onKeyDown,
      className,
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

    const showDivider = divider ?? card?.divided ?? false;

    return (
      <Component
        ref={ref}
        type={surface.resolvedType}
        disabled={surface.resolvedDisabled}
        role={surface.resolvedRole}
        tabIndex={surface.resolvedTabIndex}
        aria-disabled={surface.resolvedAriaDisabled}
        onClick={surface.handleClick}
        onKeyDown={surface.handleKeyDown}
        className={cn(
          'inpsrcl-card__footer',
          `inpsrcl-card__footer--align-${align}`,
          `inpsrcl-card__footer--gap-${gap}`,
          wrap && 'inpsrcl-card__footer--wrap',
          showDivider && 'inpsrcl-card__footer--divided',
          padding !== undefined && `inpsrcl-card__section--padding-${padding}`,
          surface.isInteractive && 'inpsrcl-card__section--interactive',
          disabled && 'inpsrcl-card__section--disabled',
          className
        )}
        {...domProps}
      >
        {children}
      </Component>
    );
  }
);

export const CardFooter = CardFooterRender as unknown as CardFooterComponent & {
  displayName?: string;
};
CardFooter.displayName = 'CardFooter';
