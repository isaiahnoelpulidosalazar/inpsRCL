import { createContext, useContext, type RefObject } from 'react';

export type TabsOrientation = 'horizontal' | 'vertical';

export type TabsActivationMode = 'automatic' | 'manual';

export type TabsVariant = 'line' | 'enclosed' | 'pills' | 'soft';

export type TabsSize = 'sm' | 'md' | 'lg';

export type TabsRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'full';

export interface TabsContextValue {
  baseId: string;
  value: string | undefined;
  selectTab: (value: string) => void;
  focusedValue: string | undefined;
  setFocusedValue: (value: string | undefined) => void;
  rovingTargetValue: string | undefined;
  orientation: TabsOrientation;
  activationMode: TabsActivationMode;
  variant: TabsVariant;
  size: TabsSize;
  radius: TabsRadius;
  fitted: boolean;
  loop: boolean;
  disabled: boolean;
  keepMounted: boolean;
  lazyMount: boolean;
  tabListRef: RefObject<HTMLDivElement | null>;
  getTabId: (value: string) => string;
  getPanelId: (value: string) => string;
  hasMountedPanel: (value: string) => boolean;
  markPanelMounted: (value: string) => void;
}

export const TabsContext = createContext<TabsContextValue | null>(null);

export function useTabsContext(): TabsContextValue | null {
  return useContext(TabsContext);
}
