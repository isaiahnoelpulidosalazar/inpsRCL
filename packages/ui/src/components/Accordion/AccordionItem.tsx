import { forwardRef, useCallback, useId, useMemo, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import {
  AccordionItemContext,
  useAccordionContext,
  type AccordionItemContextValue,
} from './AccordionContext';

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Unique identifier value for this item within the parent `Accordion`. */
  value: string;
  /** Disable interactions for this specific item. Defaults to `false`. */
  disabled?: boolean;
}

export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(
  function AccordionItem(props, ref) {
    const { value, disabled = false, id: idProp, className, children, ...restProps } = props;

    const accordion = useAccordionContext();
    const reactId = useId();
    const baseId = idProp ?? `inpsrcl-accordion-item-${reactId}`;
    const triggerId = `${baseId}-trigger`;
    const contentId = `${baseId}-content`;

    const isExpanded = accordion ? accordion.isItemExpanded(value) : false;
    const isDisabled = Boolean(disabled || accordion?.disabled);

    const toggle = useCallback(() => {
      if (isDisabled) {
        return;
      }
      accordion?.toggleItem(value);
    }, [accordion, isDisabled, value]);

    const contextValue = useMemo<AccordionItemContextValue>(
      () => ({
        value,
        isExpanded,
        isDisabled,
        triggerId,
        contentId,
        toggle,
      }),
      [contentId, isDisabled, isExpanded, toggle, triggerId, value]
    );

    return (
      <AccordionItemContext.Provider value={contextValue}>
        <div
          ref={ref}
          id={idProp}
          data-value={value}
          data-state={isExpanded ? 'open' : 'closed'}
          data-disabled={isDisabled ? 'true' : undefined}
          className={cn(
            'inpsrcl-accordion__item',
            isExpanded && 'inpsrcl-accordion__item--open',
            isDisabled && 'inpsrcl-accordion__item--disabled',
            className
          )}
          {...restProps}
        >
          {children}
        </div>
      </AccordionItemContext.Provider>
    );
  }
);

AccordionItem.displayName = 'AccordionItem';
