import { Children, forwardRef, isValidElement, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { TabPanel } from './TabPanel';
import { TabPanelIndexContext, useTabsContext } from './TabsContext';

export interface TabPanelsProps extends HTMLAttributes<HTMLDivElement> {
  /** One or more `TabPanel` elements. */
  children?: ReactNode;
}

function isTabPanelElement(child: unknown): boolean {
  if (!isValidElement(child)) {
    return false;
  }
  if (child.type === TabPanel) {
    return true;
  }
  const typeMeta = child.type as { displayName?: string };
  return typeMeta?.displayName === 'TabPanel';
}

export const TabPanels = forwardRef<HTMLDivElement, TabPanelsProps>(function TabPanels(props, ref) {
  const { className, children, ...restProps } = props;
  const tabs = useTabsContext();
  const orientation = tabs?.orientation ?? 'horizontal';

  let panelCounter = 0;
  const indexedChildren = Children.map(children, (child) => {
    if (isTabPanelElement(child)) {
      const index = panelCounter++;
      return <TabPanelIndexContext.Provider value={index}>{child}</TabPanelIndexContext.Provider>;
    }
    return child;
  });

  return (
    <div
      {...restProps}
      ref={ref}
      data-orientation={orientation}
      className={cn('insrcl-tab-panels', `insrcl-tab-panels--${orientation}`, className)}
    >
      {indexedChildren}
    </div>
  );
});

TabPanels.displayName = 'TabPanels';
