import {
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs, type PossibleRef } from '../../utils/refs';
import {
  computePopoverPosition,
  type PopoverAlign,
  type PopoverPlacement,
  type PopoverSide,
} from '../Popover/popoverPosition';

export type TooltipPlacement = PopoverPlacement;
export type TooltipSide = PopoverSide;
export type TooltipAlign = PopoverAlign;
export type TooltipVariant = 'dark' | 'light' | 'accent';
export type TooltipSize = 'sm' | 'md' | 'lg';

export interface TooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'content' | 'children'> {
  /** Content displayed inside the floating tooltip surface. */
  content: ReactNode;
  /** Single interactive trigger element or inline content wrapped by the tooltip. */
  children: ReactNode;
  /** Preferred placement relative to the trigger element. Defaults to `'top'`. */
  placement?: TooltipPlacement;
  /** Visual surface theme of the tooltip. Defaults to `'dark'`. */
  variant?: TooltipVariant;
  /** Typography and padding scale of the tooltip. Defaults to `'md'`. */
  size?: TooltipSize;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired whenever open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Delay in milliseconds before opening on hover (and focus unless `focusOpenDelay` is set). Defaults to `200`. */
  openDelay?: number;
  /** Delay in milliseconds before closing on pointer leave (and blur unless `focusCloseDelay` is set). Defaults to `100`. */
  closeDelay?: number;
  /** Optional override for open delay in milliseconds when triggered by keyboard/element focus. */
  focusOpenDelay?: number;
  /** Optional override for close delay in milliseconds when the trigger blurs. */
  focusCloseDelay?: number;
  /** Open tooltip when hovering the trigger. Defaults to `true`. */
  openOnHover?: boolean;
  /** Open tooltip when focusing the trigger. Defaults to `true`. */
  openOnFocus?: boolean;
  /** Keep tooltip open while hovering over the tooltip surface itself. Defaults to `true`. */
  interactive?: boolean;
  /** Close tooltip immediately when clicking the trigger. Defaults to `false`. */
  closeOnClick?: boolean;
  /** Close tooltip immediately when pressing Escape. Defaults to `true`. */
  closeOnEscape?: boolean;
  /** Disable tooltip opening and omit `aria-describedby` linkage. Defaults to `false`. */
  disabled?: boolean;
  /** Gap in pixels between trigger and tooltip surface. Defaults to `8`. */
  offset?: number;
  /** Minimum clearance in pixels from viewport edges when flipping or shifting. Defaults to `8`. */
  viewportPadding?: number;
  /** Flip to the opposite side when overflowing the viewport. Defaults to `true`. */
  flip?: boolean;
  /** Shift along the cross-axis to stay within the viewport. Defaults to `true`. */
  shift?: boolean;
  /** Render a directional arrow pointing toward the trigger. Defaults to `true`. */
  showArrow?: boolean;
  /** Allow multi-line wrapping inside the tooltip surface. Defaults to `true`. */
  multiline?: boolean;
  /** Optional CSS `max-width` override for the tooltip surface. */
  maxWidth?: number | string;
  /** Clone ARIA and event props directly onto a single React element child. Defaults to `true`. */
  asChild?: boolean;
  /** Custom class name applied to the fallback or cloned trigger element. */
  triggerClassName?: string;
  /** Custom class name applied to the directional arrow indicator. */
  arrowClassName?: string;
  /** Optional external ref merged onto the trigger element. */
  triggerRef?: RefObject<HTMLElement | null>;
  /** Custom mount container passed to `Portal`. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Render tooltip inline instead of inside a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
}

interface TooltipPositionState {
  top: number;
  left: number;
  placement: TooltipPlacement;
  side: TooltipSide;
  flipped: boolean;
  arrowLeft: number;
  arrowTop: number;
}

interface ClonedTooltipTriggerProps {
  ref?: Ref<HTMLElement>;
  className?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
  onMouseEnter?: (event: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (event: MouseEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function mergeDescribedBy(
  existing: string | undefined,
  tooltipId: string | undefined
): string | undefined {
  const parts: string[] = [];

  if (existing) {
    for (const token of existing.split(/\s+/)) {
      if (token && !parts.includes(token)) {
        parts.push(token);
      }
    }
  }

  if (tooltipId && !parts.includes(tooltipId)) {
    parts.push(tooltipId);
  }

  return parts.length > 0 ? parts.join(' ') : undefined;
}

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(function Tooltip(props, ref) {
  const {
    content,
    children,
    placement = 'top',
    variant = 'dark',
    size = 'md',
    open,
    defaultOpen = false,
    onOpenChange,
    openDelay = 200,
    closeDelay = 100,
    focusOpenDelay,
    focusCloseDelay,
    openOnHover = true,
    openOnFocus = true,
    interactive = true,
    closeOnClick = false,
    closeOnEscape = true,
    disabled = false,
    offset = 8,
    viewportPadding = 8,
    flip = true,
    shift = true,
    showArrow = true,
    multiline = true,
    maxWidth,
    asChild = true,
    triggerClassName,
    arrowClassName,
    triggerRef: externalTriggerRef,
    portalContainer,
    disablePortal = false,
    id: idProp,
    className,
    style,
    ...restProps
  } = props;

  const reactId = useId();
  const tooltipId = idProp ?? `insrcl-tooltip-${reactId}`;

  const hasContent =
    content !== undefined && content !== null && content !== false && content !== '';
  const isDisabled = disabled || !hasContent;

  const [isOpenState, setIsOpenState] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const isOpen = !isDisabled && isOpenState;

  const localTriggerRef = useRef<HTMLElement | null>(null);
  const localTooltipRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [tooltipNode, setTooltipNode] = useState<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<TooltipPositionState | null>(null);

  const mergedTooltipRef = useMemo(() => mergeRefs(localTooltipRef, setTooltipNode, ref), [ref]);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleOpen = useCallback(
    (delay: number) => {
      if (isDisabled) {
        return;
      }

      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      if (delay <= 0) {
        setIsOpenState(true);
        return;
      }

      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        setIsOpenState(true);
      }, delay);
    },
    [isDisabled, setIsOpenState]
  );

  const scheduleClose = useCallback(
    (delay: number) => {
      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (delay <= 0) {
        setIsOpenState(false);
        return;
      }

      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null;
        setIsOpenState(false);
      }, delay);
    },
    [setIsOpenState]
  );

  const closeImmediately = useCallback(() => {
    clearTimers();
    setIsOpenState(false);
  }, [clearTimers, setIsOpenState]);

  useEffect(() => {
    if (isDisabled) {
      clearTimers();
    }
  }, [clearTimers, isDisabled]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  useEscapeKey(
    () => {
      closeImmediately();
    },
    {
      enabled: isOpen && closeOnEscape,
      capture: true,
      preventDefault: false,
    }
  );

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || !tooltipNode) {
      return undefined;
    }

    const trigger = localTriggerRef.current;

    const updatePosition = () => {
      if (!trigger || !tooltipNode) {
        return;
      }

      const anchorRect = trigger.getBoundingClientRect();
      const tooltipRect = tooltipNode.getBoundingClientRect();
      const floatingWidth =
        tooltipNode.offsetWidth > 0 ? tooltipNode.offsetWidth : tooltipRect.width;
      const floatingHeight =
        tooltipNode.offsetHeight > 0 ? tooltipNode.offsetHeight : tooltipRect.height;

      const computed = computePopoverPosition({
        anchorRect: {
          top: anchorRect.top,
          left: anchorRect.left,
          right: anchorRect.right,
          bottom: anchorRect.bottom,
          width: anchorRect.width,
          height: anchorRect.height,
        },
        floatingSize: {
          width: floatingWidth,
          height: floatingHeight,
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        placement,
        offset,
        viewportPadding,
        flip,
        shift,
      });

      setPosition({
        top: computed.top,
        left: computed.left,
        placement: computed.placement,
        side: computed.side,
        flipped: computed.flipped,
        arrowLeft: computed.arrowLeft,
        arrowTop: computed.arrowTop,
      });
    };

    updatePosition();

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(tooltipNode);
      if (trigger) {
        resizeObserver.observe(trigger);
      }
    }

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      resizeObserver?.disconnect();
    };
  }, [flip, isOpen, offset, placement, shift, tooltipNode, viewportPadding]);

  const handleTriggerMouseEnter = useCallback(() => {
    if (openOnHover) {
      scheduleOpen(openDelay);
    }
  }, [openDelay, openOnHover, scheduleOpen]);

  const handleTriggerMouseLeave = useCallback(() => {
    if (openOnHover) {
      scheduleClose(closeDelay);
    }
  }, [closeDelay, openOnHover, scheduleClose]);

  const handleTriggerFocus = useCallback(() => {
    if (openOnFocus) {
      scheduleOpen(focusOpenDelay ?? openDelay);
    }
  }, [focusOpenDelay, openDelay, openOnFocus, scheduleOpen]);

  const handleTriggerBlur = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      if (!openOnFocus) {
        return;
      }

      const nextFocusTarget = event.relatedTarget;
      if (
        interactive &&
        nextFocusTarget instanceof Node &&
        localTooltipRef.current?.contains(nextFocusTarget)
      ) {
        return;
      }

      scheduleClose(focusCloseDelay ?? closeDelay);
    },
    [closeDelay, focusCloseDelay, interactive, openOnFocus, scheduleClose]
  );

  const handleTriggerClick = useCallback(() => {
    if (closeOnClick) {
      closeImmediately();
    }
  }, [closeImmediately, closeOnClick]);

  const isClonableElement = asChild && isValidElement<ClonedTooltipTriggerProps>(children);
  const childElement = isClonableElement
    ? (children as ReactElement<ClonedTooltipTriggerProps>)
    : null;
  const childRef = childElement?.props.ref as PossibleRef<HTMLElement>;

  const mergedTriggerRef = useMemo(
    () => mergeRefs<HTMLElement>(localTriggerRef, externalTriggerRef, childRef),
    [childRef, externalTriggerRef]
  );

  const triggerNode = childElement ? (
    cloneElement(childElement, {
      ref: mergedTriggerRef,
      className: cn(childElement.props.className, triggerClassName),
      'aria-describedby': mergeDescribedBy(
        childElement.props['aria-describedby'],
        isOpen ? tooltipId : undefined
      ),
      onMouseEnter: (event: MouseEvent<HTMLElement>) => {
        childElement.props.onMouseEnter?.(event);
        handleTriggerMouseEnter();
      },
      onMouseLeave: (event: MouseEvent<HTMLElement>) => {
        childElement.props.onMouseLeave?.(event);
        handleTriggerMouseLeave();
      },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        childElement.props.onFocus?.(event);
        handleTriggerFocus();
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        childElement.props.onBlur?.(event);
        handleTriggerBlur(event);
      },
      onClick: (event: MouseEvent<HTMLElement>) => {
        childElement.props.onClick?.(event);
        handleTriggerClick();
      },
    })
  ) : (
    <span
      ref={mergedTriggerRef as Ref<HTMLSpanElement>}
      tabIndex={isDisabled ? undefined : 0}
      aria-describedby={isOpen ? tooltipId : undefined}
      className={cn('insrcl-tooltip__trigger', triggerClassName)}
      onMouseEnter={handleTriggerMouseEnter}
      onMouseLeave={handleTriggerMouseLeave}
      onFocus={handleTriggerFocus}
      onBlur={handleTriggerBlur}
      onClick={handleTriggerClick}
    >
      {children}
    </span>
  );

  const activePlacement = position?.placement ?? placement;
  const activeSide =
    position?.side ?? (placement.split('-')[0] as TooltipSide | undefined) ?? 'top';

  const positionStyle: CSSProperties = {
    top: `${position?.top ?? 0}px`,
    left: `${position?.left ?? 0}px`,
    ...(maxWidth !== undefined
      ? { maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth }
      : undefined),
  };

  const arrowStyle: CSSProperties | undefined = showArrow
    ? activeSide === 'top' || activeSide === 'bottom'
      ? { left: `${position?.arrowLeft ?? 12}px` }
      : { top: `${position?.arrowTop ?? 12}px` }
    : undefined;

  return (
    <>
      {triggerNode}
      {isOpen ? (
        <Portal container={portalContainer} disabled={disablePortal}>
          <div
            {...restProps}
            ref={mergedTooltipRef}
            id={tooltipId}
            role="tooltip"
            data-state="open"
            data-placement={activePlacement}
            data-side={activeSide}
            data-flipped={String(position?.flipped ?? false)}
            style={style ? { ...positionStyle, ...style } : positionStyle}
            className={cn(
              'insrcl-tooltip',
              `insrcl-tooltip--variant-${variant}`,
              `insrcl-tooltip--size-${size}`,
              !multiline && 'insrcl-tooltip--nowrap',
              !interactive && 'insrcl-tooltip--non-interactive',
              className
            )}
            onMouseEnter={interactive && openOnHover ? handleTriggerMouseEnter : undefined}
            onMouseLeave={interactive && openOnHover ? handleTriggerMouseLeave : undefined}
          >
            {showArrow ? (
              <span
                className={cn('insrcl-tooltip__arrow', arrowClassName)}
                data-insrcl-tooltip-arrow=""
                data-side={activeSide}
                style={arrowStyle}
                aria-hidden="true"
              />
            ) : null}
            <div className="insrcl-tooltip__content">{content}</div>
          </div>
        </Portal>
      ) : null}
    </>
  );
});

Tooltip.displayName = 'Tooltip';
