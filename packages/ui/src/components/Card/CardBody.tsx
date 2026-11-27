import { forwardRef, type ElementType, type ReactElement } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import type { CardPadding } from './CardContext';

export interface CardBodyOwnProps {
  /** Override the parent Card's padding scale for the body section. */
  padding?: CardPadding;
}

export type CardBodyProps<T extends ElementType = 'div'> = PolymorphicComponentProps<
  T,
  CardBodyOwnProps
>;

export type CardBodyComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, CardBodyOwnProps>
) => ReactElement | null;

const CardBodyRender = forwardRef<Element, CardBodyProps<'div'>>(function CardBody(props, ref) {
  const { as, padding, className, children, ...restProps } = props;
  const Component = (as ?? 'div') as ElementType;

  return (
    <Component
      ref={ref}
      className={cn(
        'insrcl-card__body',
        padding !== undefined && `insrcl-card__section--padding-${padding}`,
        className
      )}
      {...restProps}
    >
      {children}
    </Component>
  );
});

export const CardBody = CardBodyRender as unknown as CardBodyComponent & { displayName?: string };
CardBody.displayName = 'CardBody';
