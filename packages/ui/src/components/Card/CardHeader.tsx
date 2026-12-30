import { forwardRef, type ElementType, type ReactElement, type ReactNode } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { resolveInteractiveCardSurface, useCardContext, type CardPadding } from './CardContext';

export interface CardHeaderOwnProps {
  /** Optional primary header title node. */
  title?: ReactNode;
  /** Optional secondary subtitle node rendered below `title`. */
  subtitle?: ReactNode;
  /** Optional trailing action slot aligned to the header's end edge. */
  action?: ReactNode;
  /** Override the parent Card's padding scale for the header section. */
  padding?: CardPadding;
  /** Render a bottom divider border below the header (inherits from `Card` `divided`). */
  divider?: boolean;
  /** Enable subtle interactive surface transitions and keyboard activation when clickable. */
  interactive?: boolean;
  /** Disable interactive header interactions. Defaults to `false`. */
  disabled?: boolean;
}

export type CardHeaderProps<T extends ElementType = 'div'> = PolymorphicComponentProps<
  T,
  CardHeaderOwnProps
>;

export type CardHeaderComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, CardHeaderOwnProps>
) => ReactElement | null;

const CardHeaderRender = forwardRef<Element, CardHeaderProps<'div'>>(
  function CardHeader(props, ref) {
    const card = useCardContext();
    const {
      as,
      title,
      subtitle,
      action,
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
    const hasTitle = title !== undefined && title !== null;
    const hasSubtitle = subtitle !== undefined && subtitle !== null;
    const hasAction = action !== undefined && action !== null;
    const hasChildren = children !== undefined && children !== null;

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
          'inpsrcl-card__header',
          showDivider && 'inpsrcl-card__header--divided',
          padding !== undefined && `inpsrcl-card__section--padding-${padding}`,
          surface.isInteractive && 'inpsrcl-card__section--interactive',
          disabled && 'inpsrcl-card__section--disabled',
          className
        )}
        {...domProps}
      >
        <div className="inpsrcl-card__header-content">
          {hasTitle ? <div className="inpsrcl-card__title">{title}</div> : null}
          {hasSubtitle ? <div className="inpsrcl-card__subtitle">{subtitle}</div> : null}
          {hasChildren ? children : null}
        </div>
        {hasAction ? <div className="inpsrcl-card__header-action">{action}</div> : null}
      </Component>
    );
  }
);

export const CardHeader = CardHeaderRender as unknown as CardHeaderComponent & {
  displayName?: string;
};
CardHeader.displayName = 'CardHeader';
