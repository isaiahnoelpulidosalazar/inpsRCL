import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/cn';
import { useTabIndex, useTabsContext } from './TabsContext';

export interface TabProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'> {
  /** Unique identifier matching a `TabPanel`. Defaults to the zero-based tab index string when omitted inside `TabList`. */
  value?: string;
  /** Disable tab interaction and exclude from keyboard navigation. Defaults to `false`. */
  disabled?: boolean;
  /** Optional leading icon slot rendered before the tab label. */
  icon?: ReactNode;
  /** Optional trailing badge or counter slot rendered after the tab label. */
  badge?: ReactNode;
}

export const Tab = forwardRef<HTMLButtonElement, TabProps>(function Tab(props, ref) {
  const {
    value: valueProp,
    disabled = false,
    icon,
    badge,
    id: idProp,
    tabIndex: tabIndexProp,
    onClick,
    onKeyDown,
    onFocus,
    className,
    children,
    ...restProps
  } = props;

  const tabs = useTabsContext();
  const tabIndexContext = useTabIndex();
  const reactId = useId();

  const resolvedValue =
    valueProp ?? (tabIndexContext !== null ? String(tabIndexContext) : `tab-${reactId}`);

  const isSelected = tabs ? tabs.selectedValue === resolvedValue : false;
  const rovingTarget = tabs?.focusedValue ?? tabs?.selectedValue;
  const isTabFocusable = !disabled && (tabs ? rovingTarget === resolvedValue : true);

  const orientation = tabs?.orientation ?? 'horizontal';
  const variant = tabs?.variant ?? 'line';
  const size = tabs?.size ?? 'md';
  const fitted = tabs?.fitted ?? false;

  const resolvedId = idProp ?? (tabs ? tabs.getTabId(resolvedValue) : `insrcl-tab-${reactId}`);
  const controlsId = tabs ? tabs.getPanelId(resolvedValue) : undefined;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }

    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }

    tabs?.setFocusedValue(resolvedValue);
    tabs?.selectTab(resolvedValue);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      tabs?.setFocusedValue(resolvedValue);
      tabs?.selectTab(resolvedValue);
    }
  };

  const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
    onFocus?.(event);
    if (!disabled) {
      tabs?.setFocusedValue(resolvedValue);
    }
  };

  return (
    <button
      {...restProps}
      ref={ref}
      id={resolvedId}
      type="button"
      role="tab"
      disabled={disabled}
      tabIndex={tabIndexProp ?? (disabled ? -1 : isTabFocusable ? 0 : -1)}
      aria-selected={isSelected}
      aria-controls={controlsId}
      aria-disabled={disabled ? true : undefined}
      data-tab-value={resolvedValue}
      data-state={isSelected ? 'active' : 'inactive'}
      data-orientation={orientation}
      data-disabled={disabled ? 'true' : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      className={cn(
        'insrcl-tab',
        `insrcl-tab--${orientation}`,
        `insrcl-tab--variant-${variant}`,
        `insrcl-tab--size-${size}`,
        isSelected && 'insrcl-tab--selected',
        disabled && 'insrcl-tab--disabled',
        fitted && 'insrcl-tab--fitted',
        className
      )}
    >
      {icon ? (
        <span className="insrcl-tab__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="insrcl-tab__label">{children}</span>
      {badge !== undefined && badge !== null && badge !== false ? (
        <span className="insrcl-tab__badge">{badge}</span>
      ) : null}
    </button>
  );
});

Tab.displayName = 'Tab';
