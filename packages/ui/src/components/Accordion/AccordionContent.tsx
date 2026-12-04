import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type TransitionEvent,
} from 'react';
import { cn } from '../../utils/cn';
import { getElementMotionDurationMs, useIsomorphicLayoutEffect } from '../../utils/motion';
import { mergeRefs } from '../../utils/refs';
import { useAccordionContext, useAccordionItemContext } from './AccordionContext';

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Override parent `Accordion` `keepMounted` behavior for this panel. */
  keepMounted?: boolean;
  /** Alias for `keepMounted` to keep panel contents mounted when collapsed. */
  forceMount?: boolean;
}

type AccordionPresencePhase = 'closed' | 'opening' | 'open' | 'closing';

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
    const prevExpandedRef = useRef(isExpanded);
    const rafRef = useRef<number | null>(null);
    const closeTimerRef = useRef<number | null>(null);

    const [phase, setPhase] = useState<AccordionPresencePhase>(() =>
      isExpanded ? 'open' : 'closed'
    );
    const phaseRef = useRef<AccordionPresencePhase>(phase);
    phaseRef.current = phase;

    const clearPendingMotion = useCallback(() => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    }, []);

    useIsomorphicLayoutEffect(() => {
      if (prevExpandedRef.current === isExpanded) {
        return;
      }
      prevExpandedRef.current = isExpanded;
      clearPendingMotion();

      const durationMs = getElementMotionDurationMs(contentRef.current);

      if (isExpanded) {
        if (durationMs <= 0 || phaseRef.current === 'closing') {
          setPhase('open');
          return;
        }
        setPhase('opening');
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          setPhase('open');
        });
        return;
      }

      if (durationMs <= 0) {
        setPhase('closed');
        return;
      }

      setPhase('closing');
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        setPhase('closed');
      }, durationMs + 60);
    }, [clearPendingMotion, isExpanded]);

    useEffect(() => clearPendingMotion, [clearPendingMotion]);

    const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
      onTransitionEnd?.(event);
      if (
        event.target === event.currentTarget &&
        phase === 'closing' &&
        event.propertyName === 'grid-template-rows'
      ) {
        clearPendingMotion();
        setPhase('closed');
      }
    };

    const isVisible = isExpanded || phase === 'opening' || phase === 'closing';
    const isClosing = !isExpanded && phase === 'closing';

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
          'insrcl-accordion__content',
          phase === 'open' && 'insrcl-accordion__content--open',
          isClosing && 'insrcl-accordion__content--closing',
          className
        )}
        {...restProps}
      >
        {isVisible || shouldKeepMounted ? (
          <div className="insrcl-accordion__content-viewport">
            <div className="insrcl-accordion__content-inner">{children}</div>
          </div>
        ) : null}
      </div>
    );
  }
);

AccordionContent.displayName = 'AccordionContent';
