import { forwardRef, useEffect, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { useTabsContext } from './TabsContext';

export interface TabPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Unique identifier matching its corresponding `Tab`. */
  value: string;
  /** Keep panel content mounted in the DOM inside its `hidden` container when inactive. */
  keepMounted?: boolean;
  /** Alias for `keepMounted`. */
  forceMount?: boolean;
  /** Defer mounting panel contents until the tab is selected at least once when `keepMounted` is enabled. */
  lazyMount?: boolean;
}

export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(
  function TabPanel(props, ref) {
    const tabs = useTabsContext();
    const {
      value,
      keepMounted,
      forceMount = false,
      lazyMount,
      id: idProp,
      tabIndex: tabIndexProp,
      'aria-labelledby': ariaLabelledBy,
      className,
      children,
      ...restProps
    } = props;

    const isSelected = tabs ? tabs.value === value : false;
    const shouldKeepMounted = Boolean(forceMount || (keepMounted ?? tabs?.keepMounted));
    const shouldLazyMount = Boolean(lazyMount ?? tabs?.lazyMount);
    const hasBeenMounted = tabs ? tabs.hasMountedPanel(value) : isSelected;

    useEffect(() => {
      if (isSelected) {
        tabs?.markPanelMounted(value);
      }
    }, [isSelected, tabs, value]);

    const shouldRenderChildren = isSelected || (shouldKeepMounted && (!shouldLazyMount || hasBeenMounted));

    return (
      <div
        ref={ref}
        id={idProp ?? tabs?.getPanelId(value)}
        role="tabpanel"
        aria-labelledby={ariaLabelledBy ?? tabs?.getTabId(value)}
        tabIndex={tabIndexProp ?? (isSelected ? 0 : -1)}
        hidden={!isSelected}
        data-value={value}
        data-state={isSelected ? 'active' : 'inactive'}
        className={cn(
          'insrcl-tabs__panel',
          isSelected && 'insrcl-tabs__panel--active',
          className
        )}
        {...restProps}
      >
        {shouldRenderChildren ? children : null}
      </div>
    );
  }
);

TabPanel.displayName = 'TabPanel';
