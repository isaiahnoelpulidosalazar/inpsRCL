import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
} from 'react';
import { getFocusableElements, useFocusTrap } from '../../hooks/useFocusTrap';
import { Portal } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { useFloatingDismiss, useTransitionPresence } from '../../utils/presence';
import { mergeRefs, resolveReturnTarget } from '../../utils/refs';
import { usePopoverContext } from './PopoverContext';
import { getFloatingSurfaceProps, useFloatingPosition } from './popoverPosition';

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
      onTransitionEnd,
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

    const mergedContentRef = useMemo(
      () => mergeRefs(contextContentRef, localContentRef, setContentNode, ref),
      [contextContentRef, ref]
    );

    const presence = useTransitionPresence(isOpen, contentNode);

    useFloatingDismiss(
      isOpen && contentNode !== null,
      closeOnClickOutside,
      closeOnEscape,
      localContentRef,
      triggerRef,
      anchorRef,
      () => popover?.setOpen(false, 'click-outside'),
      () => {
        popover?.setOpen(false, 'escape');
        if (restoreFocus) {
          resolveReturnTarget(returnFocusTo, triggerRef?.current ?? null, true)?.focus({
            preventScroll: true,
          });
        }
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

    const position = useFloatingPosition({
      enabled: isOpen,
      floatingNode: contentNode,
      anchorRef,
      fallbackAnchorRef: triggerRef,
      placement: placementProp,
      offset,
      viewportPadding,
      flip,
      shift,
      matchAnchorWidth,
    });

    if (!presence.isMounted) {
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

    const { activeSide, surfaceProps } = getFloatingSurfaceProps(position, placementProp, style);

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
          tabIndex={presence.isClosing ? -1 : (tabIndex ?? -1)}
          aria-modal={modal && !presence.isClosing ? 'true' : undefined}
          aria-hidden={presence.isClosing ? true : undefined}
          aria-label={ariaLabel}
          aria-labelledby={resolvedAriaLabelledBy}
          aria-describedby={resolvedAriaDescribedBy}
          {...presence.attrs}
          {...surfaceProps}
          className={cn(
            'inpsrcl-popover',
            `inpsrcl-popover--size-${size}`,
            `inpsrcl-popover--side-${activeSide}`,
            presence.isClosing && 'inpsrcl-popover--closing',
            className
          )}
          onTransitionEnd={presence.bindTransitionEnd(onTransitionEnd)}
        >
          {showArrow ? (
            <span
              className={cn('inpsrcl-popover__arrow', arrowClassName)}
              data-inpsrcl-popover-arrow=""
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
