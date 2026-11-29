import {
  Children,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { Tab } from './Tab';
import { TabIndexContext, useTabsContext, type TabsAlign } from './TabsContext';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface TabListProps extends HTMLAttributes<HTMLDivElement> {
  /** Horizontal or vertical alignment of tabs inside the list. Defaults to `'stretch'` when `fitted`, otherwise `'start'`. */
  align?: TabsAlign;
}

const ENABLED_TAB_SELECTOR = '[role="tab"]:not(:disabled):not([aria-disabled="true"])';

function getEnabledTabs(container: HTMLElement | null): HTMLButtonElement[] {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll<HTMLButtonElement>(ENABLED_TAB_SELECTOR)).filter(
    (element) => element.getAttribute('aria-hidden') !== 'true'
  );
}

function syncRovingTabIndex(tabs: HTMLButtonElement[], targetTab: HTMLButtonElement | null): void {
  if (tabs.length === 0) {
    return;
  }

  const resolvedTarget = targetTab && tabs.includes(targetTab) ? targetTab : tabs[0];
  for (const tab of tabs) {
    tab.tabIndex = tab === resolvedTarget ? 0 : -1;
  }
}

function isTabElement(child: unknown): boolean {
  if (!isValidElement(child)) {
    return false;
  }
  if (child.type === Tab) {
    return true;
  }
  const typeMeta = child.type as { displayName?: string };
  return typeMeta?.displayName === 'Tab';
}

export const TabList = forwardRef<HTMLDivElement, TabListProps>(
  function TabList(props, forwardedRef) {
    const { align, onKeyDown, onBlur, className, children, ...restProps } = props;

    const tabs = useTabsContext();
    const listRef = useRef<HTMLDivElement | null>(null);
    const combinedRef = useMemo(() => mergeRefs(listRef, forwardedRef), [forwardedRef]);

    const orientation = tabs?.orientation ?? 'horizontal';
    const activationMode = tabs?.activationMode ?? 'automatic';
    const variant = tabs?.variant ?? 'line';
    const size = tabs?.size ?? 'md';
    const fitted = tabs?.fitted ?? false;
    const loop = tabs?.loop ?? true;
    const selectedValue = tabs?.selectedValue;
    const focusedValue = tabs?.focusedValue;
    const isControlled = tabs?.isControlled ?? false;
    const hasExplicitUncontrolledValue = tabs?.hasExplicitUncontrolledValue ?? false;
    const initializeTab = tabs?.initializeTab;
    const selectTab = tabs?.selectTab;
    const setFocusedValue = tabs?.setFocusedValue;

    const resolvedAlign: TabsAlign = align ?? (fitted ? 'stretch' : 'start');

    useIsomorphicLayoutEffect(() => {
      const enabledTabs = getEnabledTabs(listRef.current);
      if (enabledTabs.length === 0) {
        return;
      }

      if (!isControlled && !hasExplicitUncontrolledValue && initializeTab) {
        const currentSelectedExists =
          selectedValue !== undefined &&
          enabledTabs.some((tab) => tab.dataset.tabValue === selectedValue);

        if (!currentSelectedExists) {
          const firstValue = enabledTabs[0]?.dataset.tabValue;
          if (firstValue !== undefined) {
            initializeTab(firstValue);
          }
        }
      }

      const rovingValue = focusedValue ?? selectedValue;
      const targetTab =
        (rovingValue !== undefined
          ? enabledTabs.find((tab) => tab.dataset.tabValue === rovingValue)
          : undefined) ?? enabledTabs[0];

      syncRovingTabIndex(enabledTabs, targetTab);
    }, [
      children,
      focusedValue,
      hasExplicitUncontrolledValue,
      initializeTab,
      isControlled,
      selectedValue,
    ]);

    const handleKeyDown = useCallback(
      (event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
          return;
        }

        const isNextKey =
          orientation === 'horizontal' ? event.key === 'ArrowRight' : event.key === 'ArrowDown';
        const isPrevKey =
          orientation === 'horizontal' ? event.key === 'ArrowLeft' : event.key === 'ArrowUp';
        const isHomeKey = event.key === 'Home';
        const isEndKey = event.key === 'End';

        if (!isNextKey && !isPrevKey && !isHomeKey && !isEndKey) {
          return;
        }

        const enabledTabs = getEnabledTabs(listRef.current);
        if (enabledTabs.length === 0) {
          return;
        }

        const target = event.target as HTMLElement | null;
        const currentTab = target?.closest('[role="tab"]') as HTMLButtonElement | null;
        const currentIndex = currentTab ? enabledTabs.indexOf(currentTab) : -1;
        if (currentIndex === -1) {
          return;
        }

        let nextIndex = currentIndex;
        if (isNextKey) {
          if (currentIndex === enabledTabs.length - 1) {
            nextIndex = loop ? 0 : currentIndex;
          } else {
            nextIndex = currentIndex + 1;
          }
        } else if (isPrevKey) {
          if (currentIndex === 0) {
            nextIndex = loop ? enabledTabs.length - 1 : currentIndex;
          } else {
            nextIndex = currentIndex - 1;
          }
        } else if (isHomeKey) {
          nextIndex = 0;
        } else if (isEndKey) {
          nextIndex = enabledTabs.length - 1;
        }

        const nextTab = enabledTabs[nextIndex];
        if (!nextTab) {
          return;
        }

        event.preventDefault();
        syncRovingTabIndex(enabledTabs, nextTab);

        const nextValue = nextTab.dataset.tabValue;
        if (nextValue !== undefined) {
          setFocusedValue?.(nextValue);
          if (activationMode === 'automatic') {
            selectTab?.(nextValue);
          }
        }

        nextTab.focus();
      },
      [activationMode, loop, onKeyDown, orientation, selectTab, setFocusedValue]
    );

    const handleBlur = useCallback(
      (event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        const related = event.relatedTarget as Node | null;
        if (!related || !listRef.current?.contains(related)) {
          setFocusedValue?.(undefined);
        }
      },
      [onBlur, setFocusedValue]
    );

    let tabCounter = 0;
    const indexedChildren = Children.map(children, (child) => {
      if (isTabElement(child)) {
        const index = tabCounter++;
        return <TabIndexContext.Provider value={index}>{child}</TabIndexContext.Provider>;
      }
      return child;
    });

    return (
      <div
        {...restProps}
        ref={combinedRef}
        role="tablist"
        aria-orientation={orientation}
        data-orientation={orientation}
        data-variant={variant}
        data-size={size}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={cn(
          'insrcl-tab-list',
          `insrcl-tab-list--${orientation}`,
          `insrcl-tab-list--variant-${variant}`,
          `insrcl-tab-list--size-${size}`,
          `insrcl-tab-list--align-${resolvedAlign}`,
          fitted && 'insrcl-tab-list--fitted',
          className
        )}
      >
        {indexedChildren}
      </div>
    );
  }
);

TabList.displayName = 'TabList';
