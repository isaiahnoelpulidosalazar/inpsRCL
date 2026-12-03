import {
  createContext,
  useContext,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

export type CardVariant = 'elevated' | 'outlined' | 'filled' | 'ghost';

export type CardElevation = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export type CardRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface CardContextValue {
  variant: CardVariant;
  elevation: CardElevation;
  padding: CardPadding;
  divided: boolean;
  interactive: boolean;
  disabled: boolean;
}

export const CardContext = createContext<CardContextValue | null>(null);

export function useCardContext(): CardContextValue | null {
  return useContext(CardContext);
}

const INTERACTIVE_DESCENDANT_SELECTOR =
  'a[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

function isFromNestedInteractiveElement(
  target: EventTarget | null,
  currentTarget: EventTarget | null
): boolean {
  if (!(target instanceof Element) || !(currentTarget instanceof Element)) {
    return false;
  }
  const closestInteractive = target.closest(INTERACTIVE_DESCENDANT_SELECTOR);
  return closestInteractive !== null && closestInteractive !== currentTarget;
}

export function resolveInteractiveCardSurface<E extends HTMLElement>({
  component,
  interactive,
  disabled,
  href,
  role,
  tabIndex,
  ariaDisabled,
  explicitType,
  onClick,
  onKeyDown,
}: {
  component: ElementType;
  interactive: boolean;
  disabled: boolean;
  href?: unknown;
  role?: string;
  tabIndex?: number;
  ariaDisabled?: boolean | 'true' | 'false';
  explicitType?: string;
  onClick?: (event: MouseEvent<E>) => void;
  onKeyDown?: (event: KeyboardEvent<E>) => void;
}) {
  const isNativeButton = component === 'button';
  const isNativeLink = component === 'a';
  const hasLinkHref = isNativeLink && typeof href === 'string';
  const isNonNativeClickable = !isNativeButton && !isNativeLink && typeof onClick === 'function';
  const isInteractive = Boolean(
    interactive || isNativeButton || hasLinkHref || isNonNativeClickable
  );

  const handleClick = (event: MouseEvent<E>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const handleKeyDown = (event: KeyboardEvent<E>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled || !isNonNativeClickable) {
      return;
    }
    if (isFromNestedInteractiveElement(event.target, event.currentTarget)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (event.key === ' ') {
        event.preventDefault();
      }
      event.currentTarget.click();
    }
  };

  return {
    isInteractive,
    resolvedType: isNativeButton ? (explicitType ?? 'button') : explicitType,
    resolvedDisabled: isNativeButton ? disabled : undefined,
    resolvedRole: role ?? (isNonNativeClickable ? 'button' : undefined),
    resolvedTabIndex:
      disabled && (isNativeLink || isNonNativeClickable)
        ? -1
        : (tabIndex ?? (isNonNativeClickable ? 0 : undefined)),
    resolvedAriaDisabled:
      !isNativeButton && (isNativeLink || isNonNativeClickable || interactive) && disabled
        ? true
        : ariaDisabled,
    handleClick: onClick || disabled ? handleClick : undefined,
    handleKeyDown: onKeyDown || isNonNativeClickable ? handleKeyDown : undefined,
  };
}
