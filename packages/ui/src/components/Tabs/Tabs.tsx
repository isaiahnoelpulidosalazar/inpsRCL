import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { Tab } from './Tab';
import { TabList } from './TabList';
import { TabPanel } from './TabPanel';
import { TabPanels } from './TabPanels';
import {
  TabsContext,
  type TabsActivationMode,
  type TabsContextValue,
  type TabsOrientation,
  type TabsRadius,
  type TabsSize,
  type TabsVariant,
} from './TabsContext';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface TabsProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  /** Controlled active tab value. */
  value?: string;
  /** Initial active tab value for uncontrolled usage. Defaults to the first enabled tab when omitted. */
  defaultValue?: string;
  /** Callback fired when the active tab value changes. */
  onValueChange?: (value: string) => void;
  /** Layout direction and arrow-key navigation axis. Defaults to `'horizontal'`. */
  orientation?: TabsOrientation;
  /** Whether arrow keys immediately activate focused tabs (`'automatic'`) or require Enter/Space (`'manual'`). Defaults to `'automatic'`. */
  activationMode?: TabsActivationMode;
  /** Visual tab strip variant. Defaults to `'line'`. */
  variant?: TabsVariant;
  /** Spacing and typography scale. Defaults to `'md'`. */
  size?: TabsSize;
  /** Border radius token scale for pill/enclosed/soft variants. Defaults to `'md'`. */
  radius?: TabsRadius;
  /** Stretch horizontal tabs equally across the `TabList` width. Defaults to `false`. */
  fitted?: boolean;
  /** Wrap keyboard arrow navigation from last to first tab and vice versa. Defaults to `true`. */
  loop?: boolean;
  /** Disable all tabs in the group. Defaults to `false`. */
  disabled?: boolean;
  /** Keep inactive `TabPanel` contents mounted inside hidden regions. Defaults to `false`. */
  keepMounted?: boolean;
  /** When `keepMounted` is `true`, wait until a tab is selected at least once before mounting its content. Defaults to `false`. */
  lazyMount?: boolean;
}

export type TabsComponent = typeof TabsRender & {
  displayName?: string;
  List: typeof TabList;
  Tab: typeof Tab;
  Panels: typeof TabPanels;
  Panel: typeof TabPanel;
};

function sanitizeIdSegment(segment: string): string {
  return segment.replace(/[^a-zA-Z0-9_-]/g, (char) => `_${char.charCodeAt(0).toString(16)}_`);
}

const TabsRender = forwardRef<HTMLDivElement, TabsProps>(function Tabs(props, ref) {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    orientation = 'horizontal',
    activationMode = 'automatic',
    variant = 'line',
    size = 'md',
    radius = 'md',
    fitted = false,
    loop = true,
    disabled = false,
    keepMounted = false,
    lazyMount = false,
    id: idProp,
    className,
    children,
    ...restProps
  } = props;

  const reactId = useId();
  const baseId = idProp ?? `insrcl-tabs-${reactId}`;

  const tabListRef = useRef<HTMLDivElement | null>(null);
  const [fallbackDefaultValue, setFallbackDefaultValue] = useState<string | undefined>(undefined);
  const [focusedValue, setFocusedValue] = useState<string | undefined>(undefined);
  const [mountedPanels, setMountedPanels] = useState<ReadonlySet<string>>(() => {
    const initial = valueProp ?? defaultValue;
    return initial !== undefined ? new Set([initial]) : new Set();
  });

  const isControlled = valueProp !== undefined;

  const [selectedValue, setSelectedValue] = useControllableState<string | undefined>({
    value: valueProp,
    defaultValue: defaultValue ?? fallbackDefaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next);
      }
    },
  });

  const resolvedValue = isControlled ? valueProp : (selectedValue ?? fallbackDefaultValue);

  const hadValidTabRef = useRef(false);

  useIsomorphicLayoutEffect(() => {
    if (isControlled) {
      return;
    }

    const container = tabListRef.current;
    if (!container) {
      return;
    }

    const scopedTabs = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    ).filter((tab) => tab.closest('[role="tablist"]') === container);
    if (scopedTabs.length === 0) {
      return;
    }

    const currentValue = selectedValue ?? fallbackDefaultValue;
    const hasCurrentTab =
      currentValue !== undefined && scopedTabs.some((tab) => tab.dataset.value === currentValue);
    if (hasCurrentTab) {
      hadValidTabRef.current = true;
      return;
    }

    const firstEnabledValue = scopedTabs.find((tab) => !tab.disabled)?.dataset.value;
    if (firstEnabledValue === undefined) {
      return;
    }

    if (selectedValue === undefined && defaultValue === undefined) {
      setFallbackDefaultValue(firstEnabledValue);
      hadValidTabRef.current = true;
    } else if (selectedValue !== undefined && hadValidTabRef.current) {
      setSelectedValue(firstEnabledValue);
    }
  }, [children, defaultValue, fallbackDefaultValue, isControlled, selectedValue, setSelectedValue]);

  const selectTab = useCallback(
    (nextValue: string) => {
      if (disabled) {
        return;
      }
      setSelectedValue(nextValue);
      setMountedPanels((prev) => {
        if (prev.has(nextValue)) {
          return prev;
        }
        const next = new Set(prev);
        next.add(nextValue);
        return next;
      });
    },
    [disabled, setSelectedValue]
  );

  const getTabId = useCallback(
    (tabValue: string) => `${baseId}-tab-${sanitizeIdSegment(tabValue)}`,
    [baseId]
  );

  const getPanelId = useCallback(
    (panelValue: string) => `${baseId}-panel-${sanitizeIdSegment(panelValue)}`,
    [baseId]
  );

  const hasMountedPanel = useCallback(
    (panelValue: string) => mountedPanels.has(panelValue),
    [mountedPanels]
  );

  const markPanelMounted = useCallback((panelValue: string) => {
    setMountedPanels((prev) => {
      if (prev.has(panelValue)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(panelValue);
      return next;
    });
  }, []);

  const rovingTargetValue = focusedValue ?? resolvedValue;

  const contextValue = useMemo<TabsContextValue>(
    () => ({
      baseId,
      value: resolvedValue,
      selectTab,
      focusedValue,
      setFocusedValue,
      rovingTargetValue,
      orientation,
      activationMode,
      variant,
      size,
      radius,
      fitted,
      loop,
      disabled,
      keepMounted,
      lazyMount,
      tabListRef,
      getTabId,
      getPanelId,
      hasMountedPanel,
      markPanelMounted,
    }),
    [
      activationMode,
      baseId,
      disabled,
      fitted,
      focusedValue,
      getPanelId,
      getTabId,
      hasMountedPanel,
      keepMounted,
      lazyMount,
      loop,
      markPanelMounted,
      orientation,
      radius,
      resolvedValue,
      rovingTargetValue,
      selectTab,
      size,
      variant,
    ]
  );

  return (
    <TabsContext.Provider value={contextValue}>
      <div
        ref={ref}
        id={idProp}
        data-orientation={orientation}
        data-activation-mode={activationMode}
        data-disabled={disabled ? 'true' : undefined}
        className={cn(
          'insrcl-tabs',
          `insrcl-tabs--${orientation}`,
          `insrcl-tabs--${variant}`,
          `insrcl-tabs--size-${size}`,
          `insrcl-tabs--radius-${radius}`,
          disabled && 'insrcl-tabs--disabled',
          className
        )}
        {...restProps}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
});

export const Tabs = Object.assign(TabsRender, {
  displayName: 'Tabs',
  List: TabList,
  Tab,
  Panels: TabPanels,
  Panel: TabPanel,
}) as TabsComponent;
