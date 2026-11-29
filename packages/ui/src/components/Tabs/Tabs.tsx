import {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
} from 'react';
import { cn } from '../../utils/cn';
import { Tab } from './Tab';
import { TabList } from './TabList';
import { TabPanel } from './TabPanel';
import { TabPanels } from './TabPanels';
import {
  TabsContext,
  encodeTabValue,
  type TabsActivationMode,
  type TabsContextValue,
  type TabsOrientation,
  type TabsSize,
  type TabsVariant,
} from './TabsContext';

export interface TabsProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'defaultValue'
> {
  /** Controlled active tab value matching a `Tab` and `TabPanel` `value`. */
  value?: string;
  /** Initial active tab value for uncontrolled usage. Defaults to the first enabled tab. */
  defaultValue?: string;
  /** Callback fired when the active tab changes. */
  onChange?: (value: string) => void;
  /** Layout and arrow-key navigation axis. Defaults to `'horizontal'`. */
  orientation?: TabsOrientation;
  /** Whether arrow/Home/End navigation activates tabs immediately (`'automatic'`) or requires Enter/Space (`'manual'`). Defaults to `'automatic'`. */
  activationMode?: TabsActivationMode;
  /** Visual styling variant for tabs and tab list. Defaults to `'line'`. */
  variant?: TabsVariant;
  /** Size scale for tabs. Defaults to `'md'`. */
  size?: TabsSize;
  /** Stretch tabs evenly to fill the `TabList` space. Defaults to `false`. */
  fitted?: boolean;
  /** Wrap keyboard arrow navigation from last tab to first and vice versa. Defaults to `true`. */
  loop?: boolean;
  /** Defer rendering inactive `TabPanel` content until first activated. Defaults to `false`. */
  lazy?: boolean;
  /** Unmount inactive `TabPanel` content whenever deselected. Defaults to `false`. */
  unmountOnExit?: boolean;
  /** Custom ID prefix for generated tab and panel ARIA IDs. */
  id?: string;
  /** Compound tab layout (`TabList`, `TabPanels`). */
  children?: ReactNode;
}

export interface TabsComponent extends ForwardRefExoticComponent<
  TabsProps & RefAttributes<HTMLDivElement>
> {
  List: typeof TabList;
  Tab: typeof Tab;
  Panels: typeof TabPanels;
  Panel: typeof TabPanel;
}

const TabsRender = forwardRef<HTMLDivElement, TabsProps>(function Tabs(props, ref) {
  const {
    value: valueProp,
    defaultValue,
    onChange,
    orientation = 'horizontal',
    activationMode = 'automatic',
    variant = 'line',
    size = 'md',
    fitted = false,
    loop = true,
    lazy = false,
    unmountOnExit = false,
    id: idProp,
    className,
    children,
    ...restProps
  } = props;

  const reactId = useId();
  const baseId = idProp ?? `insrcl-tabs-${reactId}`;

  const isControlled = valueProp !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string | undefined>(defaultValue);
  const [autoInitialValue, setAutoInitialValue] = useState<string | undefined>(undefined);
  const [focusedValue, setFocusedValue] = useState<string | undefined>(undefined);

  const selectedValue = isControlled ? valueProp : (uncontrolledValue ?? autoInitialValue);

  const [visitedValues, setVisitedValues] = useState<string[]>(() =>
    selectedValue !== undefined ? [selectedValue] : []
  );

  const selectTab = useCallback(
    (nextValue: string) => {
      setVisitedValues((prev) => (prev.includes(nextValue) ? prev : [...prev, nextValue]));

      if (!isControlled) {
        setUncontrolledValue(nextValue);
      }

      if (!Object.is(selectedValue, nextValue)) {
        onChange?.(nextValue);
      }
    },
    [isControlled, onChange, selectedValue]
  );

  const initializeTab = useCallback((initialValue: string) => {
    setAutoInitialValue((prev) => (prev === initialValue ? prev : initialValue));
    setVisitedValues((prev) => (prev.includes(initialValue) ? prev : [...prev, initialValue]));
  }, []);

  const isPanelVisited = useCallback(
    (panelValue: string) => selectedValue === panelValue || visitedValues.includes(panelValue),
    [selectedValue, visitedValues]
  );

  const getTabId = useCallback(
    (tabValue: string) => `${baseId}-tab-${encodeTabValue(tabValue)}`,
    [baseId]
  );

  const getPanelId = useCallback(
    (panelValue: string) => `${baseId}-panel-${encodeTabValue(panelValue)}`,
    [baseId]
  );

  const contextValue = useMemo<TabsContextValue>(
    () => ({
      baseId,
      selectedValue,
      focusedValue,
      isControlled,
      hasExplicitUncontrolledValue: uncontrolledValue !== undefined,
      selectTab,
      initializeTab,
      setFocusedValue,
      isPanelVisited,
      orientation,
      activationMode,
      variant,
      size,
      fitted,
      loop,
      lazy,
      unmountOnExit,
      getTabId,
      getPanelId,
    }),
    [
      activationMode,
      baseId,
      fitted,
      focusedValue,
      getPanelId,
      getTabId,
      initializeTab,
      isControlled,
      isPanelVisited,
      lazy,
      loop,
      orientation,
      selectTab,
      selectedValue,
      size,
      uncontrolledValue,
      unmountOnExit,
      variant,
    ]
  );

  return (
    <TabsContext.Provider value={contextValue}>
      <div
        {...restProps}
        ref={ref}
        id={idProp}
        data-orientation={orientation}
        data-variant={variant}
        data-size={size}
        className={cn(
          'insrcl-tabs',
          `insrcl-tabs--${orientation}`,
          `insrcl-tabs--variant-${variant}`,
          `insrcl-tabs--size-${size}`,
          fitted && 'insrcl-tabs--fitted',
          className
        )}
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
}) as unknown as TabsComponent;
