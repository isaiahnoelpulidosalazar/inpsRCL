import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { useTabsContext } from './TabsContext';

export type TabPanelsProps = HTMLAttributes<HTMLDivElement>;

export const TabPanels = forwardRef<HTMLDivElement, TabPanelsProps>(
  function TabPanels(props, ref) {
    const tabs = useTabsContext();
    const { className, children, ...restProps } = props;
    const orientation = tabs?.orientation ?? 'horizontal';

    return (
      <div
        ref={ref}
        data-orientation={orientation}
        className={cn('insrcl-tabs__panels', `insrcl-tabs__panels--${orientation}`, className)}
        {...restProps}
      >
        {children}
      </div>
    );
  }
);

TabPanels.displayName = 'TabPanels';
