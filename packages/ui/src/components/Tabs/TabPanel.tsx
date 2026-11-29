import { forwardRef, useId, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { useTabPanelIndex, useTabsContext } from './TabsContext';

export interface TabPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Unique identifier matching a `Tab`. Defaults to the zero-based panel index string when omitted inside `TabPanels`. */
  value?: string;
  /** Override `Tabs` `lazy` setting to defer mounting content until first selected. */
  lazy?: boolean;
  /** Override `Tabs` `unmountOnExit` setting to unmount content when deselected. */
  unmountOnExit?: boolean;
}

export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(function TabPanel(props, ref) {
  const {
    value: valueProp,
    lazy: lazyProp,
    unmountOnExit: unmountOnExitProp,
    id: idProp,
    tabIndex: tabIndexProp,
    className,
    children,
    ...restProps
  } = props;

  const tabs = useTabsContext();
  const panelIndexContext = useTabPanelIndex();
  const reactId = useId();

  const resolvedValue =
    valueProp ?? (panelIndexContext !== null ? String(panelIndexContext) : `panel-${reactId}`);

  const isSelected = tabs ? tabs.selectedValue === resolvedValue : true;
  const orientation = tabs?.orientation ?? 'horizontal';
  const lazy = lazyProp ?? tabs?.lazy ?? false;
  const unmountOnExit = unmountOnExitProp ?? tabs?.unmountOnExit ?? false;
  const hasBeenVisited = tabs ? tabs.isPanelVisited(resolvedValue) : isSelected;

  if (!isSelected) {
    if (unmountOnExit) {
      return null;
    }
    if (lazy && !hasBeenVisited) {
      return null;
    }
  }

  const resolvedId = idProp ?? (tabs ? tabs.getPanelId(resolvedValue) : `insrcl-panel-${reactId}`);
  const labelledById = tabs ? tabs.getTabId(resolvedValue) : undefined;

  return (
    <div
      {...restProps}
      ref={ref}
      id={resolvedId}
      role="tabpanel"
      aria-labelledby={labelledById}
      tabIndex={tabIndexProp ?? (isSelected ? 0 : -1)}
      hidden={!isSelected}
      data-tab-value={resolvedValue}
      data-state={isSelected ? 'active' : 'inactive'}
      data-orientation={orientation}
      className={cn(
        'insrcl-tab-panel',
        `insrcl-tab-panel--${orientation}`,
        isSelected && 'insrcl-tab-panel--active',
        className
      )}
    >
      {children}
    </div>
  );
});

TabPanel.displayName = 'TabPanel';
