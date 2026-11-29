import { createContext, useContext } from 'react';

export type TabsOrientation = 'horizontal' | 'vertical';

export type TabsActivationMode = 'automatic' | 'manual';

export type TabsVariant = 'line' | 'enclosed' | 'pills';

export type TabsSize = 'sm' | 'md' | 'lg';

export type TabsAlign = 'start' | 'center' | 'end' | 'stretch';

export interface TabsContextValue {
  baseId: string;
  selectedValue: string | undefined;
  focusedValue: string | undefined;
  isControlled: boolean;
  hasExplicitUncontrolledValue: boolean;
  selectTab: (value: string) => void;
  initializeTab: (value: string) => void;
  setFocusedValue: (value: string | undefined) => void;
  isPanelVisited: (value: string) => boolean;
  orientation: TabsOrientation;
  activationMode: TabsActivationMode;
  variant: TabsVariant;
  size: TabsSize;
  fitted: boolean;
  loop: boolean;
  lazy: boolean;
  unmountOnExit: boolean;
  getTabId: (value: string) => string;
  getPanelId: (value: string) => string;
}

export const TabsContext = createContext<TabsContextValue | null>(null);

export function useTabsContext(): TabsContextValue | null {
  return useContext(TabsContext);
}

export const TabIndexContext = createContext<number | null>(null);

export function useTabIndex(): number | null {
  return useContext(TabIndexContext);
}

export const TabPanelIndexContext = createContext<number | null>(null);

export function useTabPanelIndex(): number | null {
  return useContext(TabPanelIndexContext);
}

export function encodeTabValue(value: string): string {
  return value.replace(/[^a-zA-Z0-9-]/g, (ch) => `_${ch.charCodeAt(0).toString(16)}_`);
}
