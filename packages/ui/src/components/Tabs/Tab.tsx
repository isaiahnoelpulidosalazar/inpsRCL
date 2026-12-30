import {
  forwardRef,
  useCallback,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/cn';
import { useTabsContext } from './TabsContext';

export interface TabProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'> {
  /** Unique identifier matching its corresponding `TabPanel`. */
  value: string;
  /** Optional leading icon rendered before the tab label. */
  icon?: ReactNode;
  /** Optional trailing badge or counter slot. */
  badge?: ReactNode;
  /** Disable this tab and skip it during keyboard navigation. Defaults to `false`. */
  disabled?: boolean;
}

export const Tab = forwardRef<HTMLButtonElement, TabProps>(function Tab(props, ref) {
  const tabs = useTabsContext();
  const {
    value,
    icon,
    badge,
    disabled: disabledProp = false,
    type = 'button',
    id: idProp,
    tabIndex: tabIndexProp,
    className,
    onClick,
    onFocus,
    children,
    ...restProps
  } = props;

  const isSelected = tabs ? tabs.value === value : false;
  const isDisabled = Boolean(disabledProp || tabs?.disabled);
  const isRovingTarget = tabs ? tabs.rovingTargetValue === value : isSelected;

  const resolvedTabIndex =
    tabIndexProp !== undefined ? tabIndexProp : isDisabled ? -1 : isRovingTarget ? 0 : -1;

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (event.defaultPrevented || isDisabled) {
        return;
      }
      tabs?.setFocusedValue(value);
      tabs?.selectTab(value);
    },
    [isDisabled, onClick, tabs, value]
  );

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLButtonElement>) => {
      onFocus?.(event);
      if (!isDisabled) {
        tabs?.setFocusedValue(value);
      }
    },
    [isDisabled, onFocus, tabs, value]
  );

  const hasIcon = icon !== undefined && icon !== null && icon !== false;
  const hasBadge = badge !== undefined && badge !== null && badge !== false;

  return (
    <button
      ref={ref}
      id={idProp ?? tabs?.getTabId(value)}
      type={type}
      role="tab"
      disabled={isDisabled}
      aria-selected={isSelected}
      aria-controls={tabs?.getPanelId(value)}
      aria-disabled={isDisabled ? true : undefined}
      tabIndex={resolvedTabIndex}
      data-value={value}
      data-state={isSelected ? 'active' : 'inactive'}
      data-disabled={isDisabled ? 'true' : undefined}
      onClick={handleClick}
      onFocus={handleFocus}
      className={cn(
        'inpsrcl-tabs__tab',
        isSelected && 'inpsrcl-tabs__tab--selected',
        isDisabled && 'inpsrcl-tabs__tab--disabled',
        className
      )}
      {...restProps}
    >
      {hasIcon ? (
        <span className="inpsrcl-tabs__tab-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="inpsrcl-tabs__tab-label">{children}</span>
      {hasBadge ? <span className="inpsrcl-tabs__tab-badge">{badge}</span> : null}
    </button>
  );
});

Tab.displayName = 'Tab';
