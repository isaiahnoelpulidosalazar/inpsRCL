import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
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

function getScopedTabs(container: HTMLElement | null): HTMLButtonElement[] {
  if (!container) {
    return [];
  }
  return Array.from(
    container.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)')
  ).filter((tab) => tab.closest('[role="tablist"]') === container);
}

export const TabList = forwardRef<HTMLDivElement, TabListProps>(
  function TabList(props, forwardedRef) {
    const tabs = useTabsContext();
    const {
      className,
      onKeyDown,
      onBlur,
      children,
      ...restProps
    } = props;

    const orientation = tabs?.orientation ?? 'horizontal';
    const activationMode = tabs?.activationMode ?? 'automatic';
    const loop = tabs?.loop ?? true;
    const fitted = tabs?.fitted ?? false;
    const variant = tabs?.variant ?? 'line';
    const selectedValue = tabs?.value;
    const focusedValue = tabs?.focusedValue;
    const selectTab = tabs?.selectTab;
    const setFocusedValue = tabs?.setFocusedValue;
    const tabListRef = tabs?.tabListRef;

    const combinedRef = useMemo(
      () => mergeRefs(tabListRef, forwardedRef),
      [forwardedRef, tabListRef]
    );

    useIsomorphicLayoutEffect(() => {
      const container = tabListRef?.current ?? null;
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
    }, [children, focusedValue, selectedValue, tabListRef]);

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

        const enabledTabs = getScopedTabs(tabListRef?.current ?? null);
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
            currentIndex === enabledTabs.length - 1
              ? loop
                ? 0
                : currentIndex
              : currentIndex + 1;
        } else if (isPrevKey) {
          nextIndex =
            currentIndex === 0
              ? loop
                ? enabledTabs.length - 1
                : currentIndex
              : currentIndex - 1;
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
      [activationMode, loop, onKeyDown, orientation, selectTab, setFocusedValue, tabListRef]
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

    return (
      <div
        ref={combinedRef}
        role="tablist"
        aria-orientation={orientation}
        data-orientation={orientation}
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
        {children}
      </div>
    );
  }
);

TabList.displayName = 'TabList';
