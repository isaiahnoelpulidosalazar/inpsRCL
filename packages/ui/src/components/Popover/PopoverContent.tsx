import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type RefObject,
} from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { getFocusableElements, useFocusTrap } from '../../hooks/useFocusTrap';
import { Portal } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { usePopoverContext } from './PopoverContext';
import { computePopoverPosition, type PopoverPlacement, type PopoverSide } from './popoverPosition';

export type PopoverSize = 'xs' | 'sm' | 'md' | 'lg' | 'auto';
export type PopoverRole = 'dialog' | 'region' | 'menu';

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  /** WAI-ARIA role for the floating popover container. Defaults to `'dialog'`. */
  role?: PopoverRole;
  /** Preset width scale for the popover surface. Defaults to `'sm'`. */
  size?: PopoverSize;
  /** Optional class name applied to the directional arrow indicator. */
  arrowClassName?: string;
}

interface PopoverPositionState {
  top: number;
  left: number;
  placement: PopoverPlacement;
  side: PopoverSide;
  flipped: boolean;
  arrowLeft: number;
  arrowTop: number;
  minWidth?: number;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function resolveReturnFocusTarget(
  explicitTarget: HTMLElement | RefObject<HTMLElement | null> | null | undefined,
  fallbackTarget: HTMLElement | null
): HTMLElement | null {
  if (explicitTarget) {
    if ('current' in explicitTarget) {
      return explicitTarget.current ?? fallbackTarget;
    }
    return explicitTarget;
  }
  return explicitTarget === null ? null : fallbackTarget;
}

export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(
  function PopoverContent(props, ref) {
    const popover = usePopoverContext();
    const {
      role = 'dialog',
      size = 'sm',
      arrowClassName,
      className,
      style,
      id: idProp,
      tabIndex,
      children,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      ...restProps
    } = props;

    const isOpen = popover?.isOpen ?? false;
    const placementProp = popover?.placement ?? 'bottom';
    const offset = popover?.offset ?? 8;
    const viewportPadding = popover?.viewportPadding ?? 8;
    const flip = popover?.flip ?? true;
    const shift = popover?.shift ?? true;
    const closeOnEscape = popover?.closeOnEscape ?? true;
    const closeOnClickOutside = popover?.closeOnClickOutside ?? true;
    const matchAnchorWidth = popover?.matchAnchorWidth ?? false;
    const showArrow = popover?.showArrow ?? false;
    const portalContainer = popover?.portalContainer;
    const disablePortal = popover?.disablePortal ?? false;
    const modal = popover?.modal ?? false;
    const trapFocus = popover?.trapFocus ?? false;
    const autoFocus = popover?.autoFocus ?? true;
    const restoreFocus = popover?.restoreFocus ?? true;
    const initialFocusRef = popover?.initialFocusRef;
    const returnFocusTo = popover?.returnFocusTo;
    const triggerRef = popover?.triggerRef;
    const anchorRef = popover?.anchorRef;
    const contextContentRef = popover?.contentRef;

    const localContentRef = useRef<HTMLDivElement>(null);
    const [contentNode, setContentNode] = useState<HTMLDivElement | null>(null);
    const [position, setPosition] = useState<PopoverPositionState | null>(null);

    const mergedContentRef = useMemo(
      () => mergeRefs(contextContentRef, localContentRef, setContentNode, ref),
      [contextContentRef, ref]
    );

    const clickOutsideTargets = useMemo(() => {
      const targets: Array<RefObject<HTMLElement | null>> = [localContentRef];
      if (triggerRef) {
        targets.push(triggerRef);
      }
      if (anchorRef) {
        targets.push(anchorRef);
      }
      return targets;
    }, [anchorRef, triggerRef]);

    useClickOutside(
      clickOutsideTargets,
      () => {
        popover?.setOpen(false, 'click-outside');
      },
      {
        enabled: isOpen && closeOnClickOutside && contentNode !== null,
      }
    );

    useEscapeKey(
      () => {
        popover?.setOpen(false, 'escape');
        if (restoreFocus) {
          const focusTarget = resolveReturnFocusTarget(returnFocusTo, triggerRef?.current ?? null);
          focusTarget?.focus({ preventScroll: true });
        }
      },
      {
        enabled: isOpen && closeOnEscape && contentNode !== null,
        capture: true,
        preventDefault: true,
      }
    );

    useFocusTrap(localContentRef, {
      enabled: isOpen && trapFocus && contentNode !== null,
      initialFocusRef,
      autoFocus,
      restoreFocus,
      returnFocusTo: returnFocusTo === undefined ? triggerRef : returnFocusTo,
    });

    useEffect(() => {
      if (!isOpen || trapFocus || !autoFocus || !contentNode) {
        return;
      }

      const explicitInitial = initialFocusRef?.current ?? null;
      if (explicitInitial && contentNode.contains(explicitInitial)) {
        explicitInitial.focus({ preventScroll: true });
        return;
      }

      const activeElement = contentNode.ownerDocument.activeElement;
      if (contentNode.contains(activeElement)) {
        return;
      }

      const focusable = getFocusableElements(contentNode);
      if (focusable.length > 0) {
        focusable[0]?.focus({ preventScroll: true });
      } else {
        contentNode.focus({ preventScroll: true });
      }
    }, [autoFocus, contentNode, initialFocusRef, isOpen, trapFocus]);

    useIsomorphicLayoutEffect(() => {
      if (!isOpen || !contentNode) {
        return undefined;
      }

      const anchor = anchorRef?.current ?? triggerRef?.current ?? null;

      const updatePosition = () => {
        if (!anchor || !contentNode) {
          return;
        }

        const anchorRect = anchor.getBoundingClientRect();
        const contentRect = contentNode.getBoundingClientRect();
        const floatingWidth =
          contentNode.offsetWidth > 0 ? contentNode.offsetWidth : contentRect.width;
        const floatingHeight =
          contentNode.offsetHeight > 0 ? contentNode.offsetHeight : contentRect.height;

        const minWidth = matchAnchorWidth ? anchorRect.width : undefined;
        const effectiveWidth =
          minWidth !== undefined ? Math.max(floatingWidth, minWidth) : floatingWidth;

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
            width: effectiveWidth,
            height: floatingHeight,
          },
          viewport: {
            width: window.innerWidth,
            height: window.innerHeight,
          },
          placement: placementProp,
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
          minWidth,
        });
      };

      updatePosition();

      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition, true);

      let resizeObserver: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(updatePosition);
        resizeObserver.observe(contentNode);
        if (anchor) {
          resizeObserver.observe(anchor);
        }
      }

      return () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition, true);
        resizeObserver?.disconnect();
      };
    }, [
      anchorRef,
      contentNode,
      flip,
      isOpen,
      matchAnchorWidth,
      offset,
      placementProp,
      shift,
      triggerRef,
      viewportPadding,
    ]);

    if (!isOpen) {
      return null;
    }

    const contentId = idProp ?? popover?.contentId;
    const resolvedAriaLabelledBy =
      ariaLabelledBy ??
      (!ariaLabel && popover?.hasTitle
        ? popover.titleId
        : !ariaLabel
          ? popover?.triggerId
          : undefined);
    const resolvedAriaDescribedBy =
      ariaDescribedBy ?? (popover?.hasDescription ? popover.descriptionId : undefined);

    const activePlacement = position?.placement ?? placementProp;
    const activeSide =
      position?.side ?? (placementProp.split('-')[0] as PopoverSide | undefined) ?? 'bottom';

    const positionStyle: CSSProperties = {
      top: `${position?.top ?? 0}px`,
      left: `${position?.left ?? 0}px`,
      ...(position?.minWidth !== undefined ? { minWidth: `${position.minWidth}px` } : undefined),
    };

    const arrowStyle: CSSProperties | undefined = showArrow
      ? activeSide === 'top' || activeSide === 'bottom'
        ? { left: `${position?.arrowLeft ?? 16}px` }
        : { top: `${position?.arrowTop ?? 16}px` }
      : undefined;

    return (
      <Portal container={portalContainer} disabled={disablePortal}>
        <div
          {...restProps}
          ref={mergedContentRef}
          id={contentId}
          role={role}
          tabIndex={tabIndex ?? -1}
          aria-modal={modal ? 'true' : undefined}
          aria-label={ariaLabel}
          aria-labelledby={resolvedAriaLabelledBy}
          aria-describedby={resolvedAriaDescribedBy}
          data-state="open"
          data-placement={activePlacement}
          data-side={activeSide}
          data-flipped={String(position?.flipped ?? false)}
          style={style ? { ...positionStyle, ...style } : positionStyle}
          className={cn(
            'insrcl-popover',
            `insrcl-popover--size-${size}`,
            `insrcl-popover--side-${activeSide}`,
            className
          )}
        >
          {showArrow ? (
            <span
              className={cn('insrcl-popover__arrow', arrowClassName)}
              data-insrcl-popover-arrow=""
              data-side={activeSide}
              style={arrowStyle}
              aria-hidden="true"
            />
          ) : null}
          {children}
        </div>
      </Portal>
    );
  }
);

PopoverContent.displayName = 'PopoverContent';
