import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useTabsContext } from './TabsContext';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface TabListProps extends HTMLAttributes<HTMLDivElement> {
  /** Accessible label for the tablist when no visible label is linked via `aria-labelledby`. */
  'aria-label'?: string;
}

interface TabIndicatorRect {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

const HIDDEN_INDICATOR: TabIndicatorRect = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  visible: false,
};

function getAllScopedTabs(container: HTMLElement | null): HTMLButtonElement[] {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]')).filter(
    (tab) => tab.closest('[role="tablist"]') === container
  );
}

function getScopedTabs(container: HTMLElement | null): HTMLButtonElement[] {
  return getAllScopedTabs(container).filter((tab) => !tab.disabled);
}

function syncRovingTabIndex(
  container: HTMLElement | null,
  focusedValue: string | undefined,
  selectedValue: string | undefined
) {
  const enabledTabs = getScopedTabs(container);
  if (enabledTabs.length === 0) {
    return;
  }

  const targetValue = focusedValue ?? selectedValue;
  const targetTab =
    (targetValue !== undefined
      ? enabledTabs.find((tab) => tab.dataset.value === targetValue)
      : undefined) ?? enabledTabs[0];

  for (const tab of enabledTabs) {
    tab.tabIndex = tab === targetTab ? 0 : -1;
  }
}

function measureActiveTab(
  container: HTMLElement | null,
  selectedValue: string | undefined
): TabIndicatorRect {
  if (!container || selectedValue === undefined) {
    return HIDDEN_INDICATOR;
  }

  const activeTab = getAllScopedTabs(container).find((tab) => tab.dataset.value === selectedValue);
  if (!activeTab) {
    return HIDDEN_INDICATOR;
  }

  const width = activeTab.offsetWidth;
  const height = activeTab.offsetHeight;
  if (width > 0 || height > 0) {
    let x = activeTab.offsetLeft;
    let y = activeTab.offsetTop;
    let parent = activeTab.offsetParent as HTMLElement | null;
    while (parent && parent !== container && container.contains(parent)) {
      x += parent.offsetLeft;
      y += parent.offsetTop;
      parent = parent.offsetParent as HTMLElement | null;
    }
    return { x, y, width, height, visible: true };
  }

  const listRect = container.getBoundingClientRect();
  const tabRect = activeTab.getBoundingClientRect();
  if (tabRect.width > 0 || tabRect.height > 0) {
    return {
      x: tabRect.left - listRect.left - container.clientLeft + container.scrollLeft,
      y: tabRect.top - listRect.top - container.clientTop + container.scrollTop,
      width: tabRect.width,
      height: tabRect.height,
      visible: true,
    };
  }

  return HIDDEN_INDICATOR;
}

export const TabList = forwardRef<HTMLDivElement, TabListProps>(
  function TabList(props, forwardedRef) {
    const tabs = useTabsContext();
    const { className, onKeyDown, onBlur, children, ...restProps } = props;

    const orientation = tabs?.orientation ?? 'horizontal';
    const activationMode = tabs?.activationMode ?? 'automatic';
    const loop = tabs?.loop ?? true;
    const fitted = tabs?.fitted ?? false;
    const variant = tabs?.variant ?? 'line';
    const size = tabs?.size ?? 'md';
    const radius = tabs?.radius ?? 'md';
    const selectedValue = tabs?.value;
    const focusedValue = tabs?.focusedValue;
    const selectTab = tabs?.selectTab;
    const setFocusedValue = tabs?.setFocusedValue;
    const tabListRef = tabs?.tabListRef;

    const localListRef = useRef<HTMLDivElement | null>(null);
    const hasInitialMeasureRef = useRef(false);
    const [indicatorRect, setIndicatorRect] = useState<TabIndicatorRect>(HIDDEN_INDICATOR);
    const [indicatorAnimated, setIndicatorAnimated] = useState(false);

    const combinedRef = useMemo(
      () => mergeRefs(localListRef, tabListRef, forwardedRef),
      [forwardedRef, tabListRef]
    );

    const updateIndicator = useCallback(() => {
      const next = measureActiveTab(localListRef.current, selectedValue);
      setIndicatorRect((prev) => {
        if (
          prev.visible === next.visible &&
          prev.x === next.x &&
          prev.y === next.y &&
          prev.width === next.width &&
          prev.height === next.height
        ) {
          return prev;
        }
        return next;
      });
      if (!next.visible) {
        hasInitialMeasureRef.current = false;
        setIndicatorAnimated(false);
      }
    }, [selectedValue]);

    useIsomorphicLayoutEffect(() => {
      syncRovingTabIndex(localListRef.current, focusedValue, selectedValue);
      updateIndicator();
    }, [
      children,
      fitted,
      focusedValue,
      orientation,
      radius,
      selectedValue,
      size,
      updateIndicator,
      variant,
    ]);

    useEffect(() => {
      if (!indicatorRect.visible || indicatorAnimated) {
        return;
      }
      if (!hasInitialMeasureRef.current) {
        hasInitialMeasureRef.current = true;
      }
      const rafId = window.requestAnimationFrame(() => {
        setIndicatorAnimated(true);
      });
      return () => {
        window.cancelAnimationFrame(rafId);
      };
    }, [indicatorAnimated, indicatorRect.visible]);

    useEffect(() => {
      const container = localListRef.current;
      if (!container) {
        return;
      }

      const handleLayoutChange = () => {
        syncRovingTabIndex(container, focusedValue, selectedValue);
        updateIndicator();
      };

      let resizeObserver: ResizeObserver | undefined;
      const observeTabs = () => {
        if (!resizeObserver) {
          return;
        }
        resizeObserver.disconnect();
        resizeObserver.observe(container);
        for (const tab of getAllScopedTabs(container)) {
          resizeObserver.observe(tab);
        }
      };

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          updateIndicator();
        });
        observeTabs();
      }

      let mutationObserver: MutationObserver | undefined;
      if (typeof MutationObserver !== 'undefined') {
        mutationObserver = new MutationObserver(() => {
          observeTabs();
          handleLayoutChange();
        });
        mutationObserver.observe(container, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['disabled', 'hidden', 'data-value', 'class'],
        });
      }

      window.addEventListener('resize', updateIndicator);
      return () => {
        window.removeEventListener('resize', updateIndicator);
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
      };
    }, [focusedValue, selectedValue, updateIndicator]);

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

        const enabledTabs = getScopedTabs(localListRef.current);
        if (enabledTabs.length === 0) {
          return;
        }

        const target = event.target as HTMLElement | null;
        const currentIndex = target ? enabledTabs.indexOf(target as HTMLButtonElement) : -1;
        if (currentIndex === -1) {
          return;
        }

        let nextIndex = currentIndex;
        if (isNextKey) {
          nextIndex =
            currentIndex === enabledTabs.length - 1 ? (loop ? 0 : currentIndex) : currentIndex + 1;
        } else if (isPrevKey) {
          nextIndex =
            currentIndex === 0 ? (loop ? enabledTabs.length - 1 : currentIndex) : currentIndex - 1;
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
        for (const tab of enabledTabs) {
          tab.tabIndex = tab === nextTab ? 0 : -1;
        }
        nextTab.focus();

        const nextValue = nextTab.dataset.value;
        if (nextValue !== undefined) {
          setFocusedValue?.(nextValue);
          if (activationMode === 'automatic') {
            selectTab?.(nextValue);
          }
        }
      },
      [activationMode, loop, onKeyDown, orientation, selectTab, setFocusedValue]
    );

    const handleBlur = useCallback(
      (event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        const related = event.relatedTarget as Node | null;
        if (!related || !event.currentTarget.contains(related)) {
          setFocusedValue?.(undefined);
        }
      },
      [onBlur, setFocusedValue]
    );

    const indicatorStyle = useMemo<CSSProperties | undefined>(() => {
      if (!indicatorRect.visible) {
        return undefined;
      }
      return {
        '--insrcl-tabs-indicator-x': `${indicatorRect.x}px`,
        '--insrcl-tabs-indicator-y': `${indicatorRect.y}px`,
        '--insrcl-tabs-indicator-w': `${indicatorRect.width}px`,
        '--insrcl-tabs-indicator-h': `${indicatorRect.height}px`,
      } as CSSProperties;
    }, [indicatorRect]);

    return (
      <div
        ref={combinedRef}
        role="tablist"
        aria-orientation={orientation}
        data-orientation={orientation}
        data-indicator-active={indicatorRect.visible ? 'true' : undefined}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={cn(
          'insrcl-tabs__list',
          `insrcl-tabs__list--${orientation}`,
          `insrcl-tabs__list--${variant}`,
          fitted && orientation === 'horizontal' && 'insrcl-tabs__list--fitted',
          className
        )}
        {...restProps}
      >
        <span
          aria-hidden="true"
          className="insrcl-tabs__indicator"
          data-visible={indicatorRect.visible ? 'true' : 'false'}
          data-animated={indicatorAnimated && indicatorRect.visible ? 'true' : undefined}
          style={indicatorStyle}
        />
        {children}
      </div>
    );
  }
);

TabList.displayName = 'TabList';
