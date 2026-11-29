import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { findFirstEnabledIndex, findLastEnabledIndex, positionComboboxMenu } from './comboboxUtils';
import type { ComboboxOption } from './comboboxTypes';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useComboboxDropdown({
  isOpen,
  setIsOpenState,
  resolvedDisabled,
  resolvedReadOnly,
  filteredOptions,
  selectedCount,
  inputRef,
}: {
  isOpen: boolean;
  setIsOpenState: (next: boolean) => void;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  filteredOptions: ReadonlyArray<ComboboxOption>;
  selectedCount: number;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const safeHighlightedIndex =
    isOpen && filteredOptions.length > 0
      ? Math.min(highlightedIndex, filteredOptions.length - 1)
      : -1;

  const closeMenu = useCallback(() => {
    setIsOpenState(false);
    setHighlightedIndex(-1);
  }, [setIsOpenState]);

  const openMenu = useCallback(
    (initialDirection: 'first' | 'last' = 'first') => {
      if (resolvedDisabled || resolvedReadOnly) {
        return;
      }

      const nextIndex =
        initialDirection === 'last'
          ? findLastEnabledIndex(filteredOptions)
          : findFirstEnabledIndex(filteredOptions);

      setHighlightedIndex(nextIndex);
      setIsOpenState(true);
    },
    [filteredOptions, resolvedDisabled, resolvedReadOnly, setIsOpenState]
  );

  useClickOutside([wrapperRef, menuRef], closeMenu, { enabled: isOpen });

  useEscapeKey(
    () => {
      closeMenu();
      inputRef.current?.focus();
    },
    { enabled: isOpen, preventDefault: true, stopPropagation: true }
  );

  const updateMenuPosition = useCallback(() => {
    positionComboboxMenu(controlRef.current, menuRef.current);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    updateMenuPosition();
    const handleReposition = () => updateMenuPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, filteredOptions.length, selectedCount, updateMenuPosition]);

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || safeHighlightedIndex < 0) {
      return;
    }
    const optionEl = optionRefs.current[safeHighlightedIndex];
    if (optionEl && typeof optionEl.scrollIntoView === 'function') {
      optionEl.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, safeHighlightedIndex]);

  return {
    wrapperRef,
    controlRef,
    menuRef,
    optionRefs,
    setHighlightedIndex,
    safeHighlightedIndex,
    openMenu,
    closeMenu,
  };
}
