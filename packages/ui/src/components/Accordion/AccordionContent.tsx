import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { useAccordionContext, useAccordionItemContext } from './AccordionContext';

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Override parent `Accordion` `keepMounted` behavior for this panel. */
  keepMounted?: boolean;
  /** Alias for `keepMounted` to keep panel contents mounted when collapsed. */
  forceMount?: boolean;
}

export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>(
  function AccordionContent(props, ref) {
    const accordion = useAccordionContext();
    const item = useAccordionItemContext();

    const {
      keepMounted,
      forceMount = false,
      id: idProp,
      role = 'region',
      'aria-labelledby': ariaLabelledBy,
      className,
      children,
      ...restProps
    } = props;

    const isExpanded = item?.isExpanded ?? false;
    const isDisabled = item?.isDisabled ?? false;
    const shouldKeepMounted = Boolean(forceMount || (keepMounted ?? accordion?.keepMounted));
    const shouldRenderChildren = isExpanded || shouldKeepMounted;

    return (
      <div
        ref={ref}
        id={idProp ?? item?.contentId}
        role={role}
        aria-labelledby={ariaLabelledBy ?? item?.triggerId}
        hidden={!isExpanded}
        data-state={isExpanded ? 'open' : 'closed'}
        data-disabled={isDisabled ? 'true' : undefined}
        className={cn(
          'insrcl-accordion__content',
          isExpanded && 'insrcl-accordion__content--open',
          className
        )}
        {...restProps}
      >
        {shouldRenderChildren ? (
          <div className="insrcl-accordion__content-inner">{children}</div>
        ) : null}
      </div>
    );
  }
);

AccordionContent.displayName = 'AccordionContent';
