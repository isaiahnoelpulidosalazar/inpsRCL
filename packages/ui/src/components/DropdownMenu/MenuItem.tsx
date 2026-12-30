import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { cn } from '../../utils/cn';
import { useDropdownMenuContext } from './DropdownMenuContext';

export type MenuItemRole = 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';
export type MenuItemTone = 'default' | 'danger';

export interface MenuItemProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onSelect' | 'role'
> {
  /** WAI-ARIA item role. Defaults to `'menuitem'`. */
  role?: MenuItemRole;
  /** Checked state for `'menuitemcheckbox'` and `'menuitemradio'` items. */
  checked?: boolean;
  /** Disable interaction and exclude item from keyboard navigation. Defaults to `false`. */
  disabled?: boolean;
  /** Visual emphasis tone for the item. Defaults to `'default'`. */
  tone?: MenuItemTone;
  /** Optional leading icon slot. */
  icon?: ReactNode;
  /** Optional trailing keyboard shortcut label. */
  shortcut?: ReactNode;
  /** Optional secondary helper description displayed below the label. */
  description?: ReactNode;
  /** Override whether selecting this item closes the menu. Defaults to `DropdownMenu`'s `closeOnSelect`. */
  closeOnSelect?: boolean;
  /** Explicit text string matched during keyboard typeahead navigation. */
  textValue?: string;
  /** Callback fired when the menu item is activated via click, Enter, or Space. */
  onSelect?: (event: SyntheticEvent<HTMLButtonElement>) => void;
}

export const MenuItem = forwardRef<HTMLButtonElement, MenuItemProps>(function MenuItem(props, ref) {
  const menu = useDropdownMenuContext();
  const {
    role = 'menuitem',
    checked,
    disabled = false,
    tone = 'default',
    icon,
    shortcut,
    description,
    closeOnSelect: closeOnSelectProp,
    textValue,
    onSelect,
    onClick,
    onKeyDown,
    onFocus,
    id: idProp,
    className,
    children,
    ...restProps
  } = props;

  const reactId = useId();
  const itemId = idProp ?? `inpsrcl-menu-item-${reactId}`;

  const isCheckable = role === 'menuitemcheckbox' || role === 'menuitemradio';
  const shouldCloseOnSelect = closeOnSelectProp ?? menu?.closeOnSelect ?? true;
  const isActive = !disabled && menu?.activeItemId === itemId;

  const isBlocked = disabled || (menu !== null && !menu.isOpen);

  const activateItem = (event: SyntheticEvent<HTMLButtonElement>) => {
    if (isBlocked) {
      event.preventDefault();
      return;
    }

    onSelect?.(event);

    if (event.defaultPrevented || !shouldCloseOnSelect || !menu) {
      return;
    }

    menu.setOpen(false, 'select');

    if (menu.restoreFocus) {
      const doc = event.currentTarget.ownerDocument;
      const activeElement = doc.activeElement;
      const focusStillInMenu =
        activeElement === null ||
        activeElement === doc.body ||
        menu.menuRef.current?.contains(activeElement);

      if (focusStillInMenu) {
        menu.triggerRef.current?.focus({ preventScroll: true });
      }
    }
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isBlocked) {
      event.preventDefault();
      return;
    }

    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }

    activateItem(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || isBlocked) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      onClick?.(event as unknown as MouseEvent<HTMLButtonElement>);
      if (!event.defaultPrevented) {
        activateItem(event);
      }
      event.preventDefault();
    }
  };

  const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
    onFocus?.(event);
    if (!disabled) {
      menu?.setActiveItemId(itemId);
    }
  };

  return (
    <button
      {...restProps}
      ref={ref}
      id={itemId}
      type="button"
      role={role}
      tabIndex={disabled ? -1 : isActive ? 0 : -1}
      aria-disabled={disabled ? 'true' : undefined}
      aria-checked={isCheckable ? Boolean(checked) : undefined}
      data-disabled={disabled ? 'true' : undefined}
      data-text-value={textValue}
      className={cn(
        'inpsrcl-menu-item',
        `inpsrcl-menu-item--tone-${tone}`,
        disabled && 'inpsrcl-menu-item--disabled',
        isCheckable && checked && 'inpsrcl-menu-item--checked',
        className
      )}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
    >
      {isCheckable ? (
        <span className="inpsrcl-menu-item__indicator" aria-hidden="true">
          {checked ? (
            role === 'menuitemradio' ? (
              <span className="inpsrcl-menu-item__radio-dot" />
            ) : (
              <svg
                className="inpsrcl-menu-item__check-icon"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3.5 8.5L6.5 11.5L12.5 4.5" />
              </svg>
            )
          ) : null}
        </span>
      ) : null}

      {icon ? (
        <span className="inpsrcl-menu-item__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}

      <span className="inpsrcl-menu-item__content">
        <span className="inpsrcl-menu-item__label">{children}</span>
        {description ? <span className="inpsrcl-menu-item__description">{description}</span> : null}
      </span>

      {shortcut ? (
        <span className="inpsrcl-menu-item__shortcut" aria-hidden="true">
          {shortcut}
        </span>
      ) : null}
    </button>
  );
});

MenuItem.displayName = 'MenuItem';
