import { forwardRef, useMemo, useRef, type HTMLAttributes, type TransitionEvent } from 'react';
import { cn } from '../../utils/cn';
import { useTransitionPresence } from '../../utils/presence';
import { mergeRefs } from '../../utils/refs';
import { useAccordionContext, useAccordionItemContext } from './AccordionContext';

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Override parent `Accordion` `keepMounted` behavior for this panel. */
  keepMounted?: boolean;
  /** Alias for `keepMounted` to keep panel contents mounted when collapsed. */
  forceMount?: boolean;
}

const ACCORDION_TRANSITION_PROPERTIES = ['grid-template-rows'] as const;

export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>(
  function AccordionContent(props, forwardedRef) {
    const accordion = useAccordionContext();
    const item = useAccordionItemContext();

    const {
      keepMounted,
      forceMount = false,
      id: idProp,
      role = 'region',
      'aria-labelledby': ariaLabelledBy,
      className,
      onTransitionEnd,
      children,
      ...restProps
    } = props;

    const isExpanded = item?.isExpanded ?? false;
    const isDisabled = item?.isDisabled ?? false;
    const shouldKeepMounted = Boolean(forceMount || (keepMounted ?? accordion?.keepMounted));

    const contentRef = useRef<HTMLDivElement | null>(null);
    const mergedRef = useMemo(() => mergeRefs(contentRef, forwardedRef), [forwardedRef]);
    const {
      phase,
      isClosing,
      handleTransitionEnd: handlePresenceTransitionEnd,
    } = useTransitionPresence(isExpanded, contentRef, ACCORDION_TRANSITION_PROPERTIES);

    const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
      onTransitionEnd?.(event);
      handlePresenceTransitionEnd(event);
    };

    const isVisible = isExpanded || phase === 'opening' || phase === 'closing';

    return (
      <div
        ref={mergedRef}
        id={idProp ?? item?.contentId}
        role={role}
        aria-labelledby={ariaLabelledBy ?? item?.triggerId}
        hidden={!isVisible}
        aria-hidden={isClosing ? true : undefined}
        data-state={isExpanded ? 'open' : 'closed'}
        data-presence={phase}
        data-disabled={isDisabled ? 'true' : undefined}
        onTransitionEnd={handleTransitionEnd}
        className={cn(
          'inpsrcl-accordion__content',
          phase === 'open' && 'inpsrcl-accordion__content--open',
          isClosing && 'inpsrcl-accordion__content--closing',
          className
        )}
        {...restProps}
      >
        {isVisible || shouldKeepMounted ? (
          <div className="inpsrcl-accordion__content-viewport">
            <div className="inpsrcl-accordion__content-inner">{children}</div>
          </div>
        ) : null}
      </div>
    );
  }
);

AccordionContent.displayName = 'AccordionContent';
