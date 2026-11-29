import {
  forwardRef,
  useCallback,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/cn';
import {
  useAccordionContext,
  useAccordionItemContext,
  type AccordionChevronPlacement,
} from './AccordionContext';

export type AccordionHeaderElement = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'div';

export interface AccordionTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Optional leading icon rendered alongside the trigger label. */
  icon?: ReactNode;
  /** Optional secondary description line rendered below the trigger label. */
  subtitle?: ReactNode;
  /** Optional custom chevron/indicator node replacing the default chevron icon. */
  chevron?: ReactNode;
  /** Hide the expand/collapse chevron indicator. Defaults to `false`. */
  hideChevron?: boolean;
  /** Placement of the chevron indicator inside the trigger button. Inherits from `Accordion`. */
  chevronPlacement?: AccordionChevronPlacement;
  /** Semantic heading wrapper element around the trigger button. Defaults to `'h3'`. */
  headerAs?: AccordionHeaderElement;
  /** Optional class name applied to the wrapper heading element. */
  headerClassName?: string;
}

function getScopedTriggers(root: HTMLElement | null): HTMLButtonElement[] {
  if (!root) {
    return [];
  }

  return Array.from(
    root.querySelectorAll<HTMLButtonElement>('button.insrcl-accordion__trigger:not(:disabled)')
  ).filter((button) => button.closest('.insrcl-accordion') === root);
}

export const AccordionTrigger = forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  function AccordionTrigger(props, ref) {
    const accordion = useAccordionContext();
    const item = useAccordionItemContext();

    const {
      icon,
      subtitle,
      chevron,
      hideChevron = false,
      chevronPlacement = accordion?.chevronPlacement ?? 'end',
      headerAs: HeaderTag = 'h3',
      headerClassName,
      disabled: disabledProp,
      type = 'button',
      id: idProp,
      className,
      onClick,
      onKeyDown,
      children,
      ...restProps
    } = props;

    const isExpanded = item?.isExpanded ?? false;
    const isDisabled = Boolean(disabledProp || item?.isDisabled);
    const loop = accordion?.loop ?? true;

    const handleClick = useCallback(
      (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented || isDisabled) {
          return;
        }
        item?.toggle();
      },
      [isDisabled, item, onClick]
    );

    const handleKeyDown = useCallback(
      (event: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
          return;
        }

        const isNext = event.key === 'ArrowDown';
        const isPrev = event.key === 'ArrowUp';
        const isHome = event.key === 'Home';
        const isEnd = event.key === 'End';

        if (!isNext && !isPrev && !isHome && !isEnd) {
          return;
        }

        const triggers = getScopedTriggers(accordion?.rootRef.current ?? null);
        if (triggers.length === 0) {
          return;
        }

        const currentIndex = triggers.indexOf(event.currentTarget);
        if (currentIndex === -1) {
          return;
        }

        let nextIndex = currentIndex;
        if (isNext) {
          nextIndex =
            currentIndex === triggers.length - 1
              ? loop
                ? 0
                : currentIndex
              : currentIndex + 1;
        } else if (isPrev) {
          nextIndex =
            currentIndex === 0
              ? loop
                ? triggers.length - 1
                : currentIndex
              : currentIndex - 1;
        } else if (isHome) {
          nextIndex = 0;
        } else if (isEnd) {
          nextIndex = triggers.length - 1;
        }

        const targetTrigger = triggers[nextIndex];
        if (!targetTrigger) {
          return;
        }

        event.preventDefault();
        targetTrigger.focus();
      },
      [accordion, loop, onKeyDown]
    );

    const chevronNode =
      hideChevron || chevron === null ? null : (
        <span
          className={cn(
            'insrcl-accordion__chevron',
            isExpanded && 'insrcl-accordion__chevron--open'
          )}
          aria-hidden="true"
        >
          {chevron !== undefined ? (
            chevron
          ) : (
            <svg
              className="insrcl-accordion__chevron-svg"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      );

    const hasIcon = icon !== undefined && icon !== null && icon !== false;
    const hasSubtitle = subtitle !== undefined && subtitle !== null && subtitle !== false;

    return (
      <HeaderTag className={cn('insrcl-accordion__header', headerClassName)}>
        <button
          ref={ref}
          id={idProp ?? item?.triggerId}
          type={type}
          disabled={isDisabled}
          aria-expanded={isExpanded}
          aria-controls={item?.contentId}
          data-state={isExpanded ? 'open' : 'closed'}
          data-disabled={isDisabled ? 'true' : undefined}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={cn(
            'insrcl-accordion__trigger',
            `insrcl-accordion__trigger--chevron-${chevronPlacement}`,
            isExpanded && 'insrcl-accordion__trigger--open',
            isDisabled && 'insrcl-accordion__trigger--disabled',
            className
          )}
          {...restProps}
        >
          {chevronPlacement === 'start' ? chevronNode : null}
          {hasIcon ? (
            <span className="insrcl-accordion__trigger-icon" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <span className="insrcl-accordion__trigger-text">
            <span className="insrcl-accordion__trigger-label">{children}</span>
            {hasSubtitle ? (
              <span className="insrcl-accordion__trigger-subtitle">{subtitle}</span>
            ) : null}
          </span>
          {chevronPlacement === 'end' ? chevronNode : null}
        </button>
      </HeaderTag>
    );
  }
);

AccordionTrigger.displayName = 'AccordionTrigger';
