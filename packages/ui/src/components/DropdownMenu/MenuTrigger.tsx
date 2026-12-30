import {
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useMemo,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs, type PossibleRef } from '../../utils/refs';
import { useDropdownMenuContext } from './DropdownMenuContext';

export interface MenuTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Single interactive element to clone with WAI-ARIA menu trigger props, or fallback button label. */
  children: ReactNode;
  /** When `true` and `children` is a single React element, clones props onto that element. Defaults to `true`. */
  asChild?: boolean;
}

interface ClonedMenuTriggerElementProps {
  id?: string;
  ref?: Ref<HTMLElement>;
  disabled?: boolean;
  className?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-haspopup'?: 'menu' | boolean;
  'aria-disabled'?: boolean;
  'data-state'?: 'open' | 'closed';
}

function getEnabledItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) {
    return [];
  }
  return Array.from(
    menu.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"]):not(:disabled), [role="menuitemcheckbox"]:not([aria-disabled="true"]):not(:disabled), [role="menuitemradio"]:not([aria-disabled="true"]):not(:disabled)'
    )
  );
}

export const MenuTrigger = forwardRef<HTMLElement, MenuTriggerProps>(
  function MenuTrigger(props, ref) {
    const menu = useDropdownMenuContext();
    const {
      children,
      asChild = true,
      disabled: disabledProp,
      className,
      onClick,
      onKeyDown,
      id: idProp,
      type = 'button',
      ...restProps
    } = props;

    const isDisabled = Boolean(disabledProp ?? menu?.disabled);
    const isOpen = menu?.isOpen ?? false;
    const triggerId = idProp ?? menu?.triggerId;

    const handleTriggerClick = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        onClick?.(event as MouseEvent<HTMLButtonElement>);
        if (event.defaultPrevented || isDisabled) {
          return;
        }
        menu?.toggle('first');
      },
      [isDisabled, menu, onClick]
    );

    const handleTriggerKeyDown = useCallback(
      (event: KeyboardEvent<HTMLElement>) => {
        onKeyDown?.(event as KeyboardEvent<HTMLButtonElement>);
        if (event.defaultPrevented || isDisabled || !menu) {
          return;
        }

        if (event.key === 'ArrowDown') {
          event.preventDefault();
          if (menu.isOpen) {
            const items = getEnabledItems(menu.menuRef.current);
            const first = items[0];
            if (first) {
              menu.setActiveItemId(first.id || null);
              first.focus({ preventScroll: true });
            }
          } else {
            menu.setOpen(true, 'trigger', 'first');
          }
          return;
        }

        if (event.key === 'ArrowUp') {
          event.preventDefault();
          if (menu.isOpen) {
            const items = getEnabledItems(menu.menuRef.current);
            const last = items[items.length - 1];
            if (last) {
              menu.setActiveItemId(last.id || null);
              last.focus({ preventScroll: true });
            }
          } else {
            menu.setOpen(true, 'trigger', 'last');
          }
          return;
        }

        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          menu.toggle('first');
        }
      },
      [isDisabled, menu, onKeyDown]
    );

    const isClonableElement = asChild && isValidElement<ClonedMenuTriggerElementProps>(children);
    const childElement = isClonableElement
      ? (children as ReactElement<ClonedMenuTriggerElementProps>)
      : null;
    const childRef = childElement?.props.ref as PossibleRef<HTMLElement>;

    const mergedTriggerRef = useMemo(
      () => mergeRefs<HTMLElement>(menu?.triggerRef, ref, childRef),
      [childRef, menu?.triggerRef, ref]
    );

    if (childElement) {
      const childProps = childElement.props;
      const childDisabled = Boolean(childProps.disabled || isDisabled);

      return cloneElement(childElement, {
        ...restProps,
        id: childProps.id ?? triggerId,
        ref: mergedTriggerRef,
        className: cn(childProps.className, className),
        ...(childDisabled && childElement.type !== 'a' ? { disabled: true } : undefined),
        'aria-haspopup': 'menu',
        'aria-expanded': isOpen,
        'aria-controls': isOpen ? menu?.menuId : undefined,
        'aria-disabled': childDisabled ? true : childProps['aria-disabled'],
        'data-state': isOpen ? 'open' : 'closed',
        onClick: (event: MouseEvent<HTMLElement>) => {
          childProps.onClick?.(event);
          handleTriggerClick(event);
        },
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
          childProps.onKeyDown?.(event);
          handleTriggerKeyDown(event);
        },
      });
    }

    return (
      <button
        {...restProps}
        id={triggerId}
        ref={mergedTriggerRef as Ref<HTMLButtonElement>}
        type={type}
        disabled={isDisabled}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menu?.menuId : undefined}
        data-state={isOpen ? 'open' : 'closed'}
        className={cn('inpsrcl-menu-trigger', className)}
        onClick={handleTriggerClick as (event: MouseEvent<HTMLButtonElement>) => void}
        onKeyDown={handleTriggerKeyDown as (event: KeyboardEvent<HTMLButtonElement>) => void}
      >
        {children}
      </button>
    );
  }
);

MenuTrigger.displayName = 'MenuTrigger';
