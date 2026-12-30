import { forwardRef, type ElementType, type ReactElement } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { resolveInteractiveCardSurface, type CardPadding } from './CardContext';

export interface CardBodyOwnProps {
  /** Override the parent Card's padding scale for the body section. */
  padding?: CardPadding;
  /** Enable subtle interactive surface transitions and keyboard activation when clickable. */
  interactive?: boolean;
  /** Disable interactive body interactions. Defaults to `false`. */
  disabled?: boolean;
}

export type CardBodyProps<T extends ElementType = 'div'> = PolymorphicComponentProps<
  T,
  CardBodyOwnProps
>;

export type CardBodyComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, CardBodyOwnProps>
) => ReactElement | null;

const CardBodyRender = forwardRef<Element, CardBodyProps<'div'>>(function CardBody(props, ref) {
  const {
    as,
    padding,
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
        'inpsrcl-card__body',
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
});

export const CardBody = CardBodyRender as unknown as CardBodyComponent & { displayName?: string };
CardBody.displayName = 'CardBody';
