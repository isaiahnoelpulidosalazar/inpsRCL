import type {
  ChangeEvent,
  Dispatch,
  KeyboardEvent,
  MouseEvent,
  RefObject,
  SetStateAction,
} from 'react';
import type { ComboboxOption } from './comboboxTypes';
import { findFirstEnabledIndex, findLastEnabledIndex, findNextEnabledIndex } from './comboboxUtils';

export function useComboboxInteractions({
  inputRef,
  options,
  filteredOptions,
  isMultiple,
  isOpen,
  setIsOpenState,
  query,
  setQueryState,
  selectedValues,
  optionByValue,
  safeHighlightedIndex,
  resolvedDisabled,
  resolvedReadOnly,
  filterOption,
  setHighlightedIndex,
  openMenu,
  closeMenu,
  emitMultiChange,
  emitSingleChange,
  handleSelectOption,
  onKeyDown,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  options: ReadonlyArray<ComboboxOption>;
  filteredOptions: ReadonlyArray<ComboboxOption>;
  isMultiple: boolean;
  isOpen: boolean;
  setIsOpenState: (next: boolean) => void;
  query: string;
  setQueryState: (next: string) => void;
  selectedValues: string[];
  optionByValue: Map<string, ComboboxOption>;
  safeHighlightedIndex: number;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  filterOption: (option: ComboboxOption, query: string) => boolean;
  setHighlightedIndex: Dispatch<SetStateAction<number>>;
  openMenu: (focusTarget?: 'first' | 'last') => void;
  closeMenu: () => void;
  emitMultiChange: (nextValues: string[]) => void;
  emitSingleChange: (nextValue: string, option: ComboboxOption | undefined) => void;
  handleSelectOption: (option: ComboboxOption) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}) {
  const handleClearAll = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled || resolvedReadOnly) return;

    if (isMultiple) {
      emitMultiChange(selectedValues.filter((val) => optionByValue.get(val)?.disabled));
    } else {
      emitSingleChange('', undefined);
    }
    setQueryState('');
    inputRef.current?.focus();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (resolvedDisabled || resolvedReadOnly) return;
    const nextQuery = event.target.value;
    setQueryState(nextQuery);

    const nextFiltered = !nextQuery.trim()
      ? options
      : options.filter((opt) => filterOption(opt, nextQuery));
    setHighlightedIndex(findFirstEnabledIndex(nextFiltered));

    if (!isOpen) setIsOpenState(true);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || resolvedDisabled) return;

    if (event.key === 'Tab') {
      if (isOpen) closeMenu();
      return;
    }
    if (resolvedReadOnly) return;

    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        closeMenu();
      } else if (query.length > 0) {
        event.preventDefault();
        setQueryState('');
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) openMenu('first');
      else setHighlightedIndex((prev) => findNextEnabledIndex(filteredOptions, prev, 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) openMenu('last');
      else {
        setHighlightedIndex((prev) =>
          prev < 0
            ? findLastEnabledIndex(filteredOptions)
            : findNextEnabledIndex(filteredOptions, prev, -1)
        );
      }
      return;
    }

    if (event.key === 'Home' && isOpen) {
      event.preventDefault();
      setHighlightedIndex(findFirstEnabledIndex(filteredOptions));
      return;
    }

    if (event.key === 'End' && isOpen) {
      event.preventDefault();
      setHighlightedIndex(findLastEnabledIndex(filteredOptions));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (isOpen) {
        const highlighted =
          safeHighlightedIndex >= 0 ? filteredOptions[safeHighlightedIndex] : undefined;
        if (highlighted && !highlighted.disabled) {
          handleSelectOption(highlighted);
        }
      } else {
        openMenu('first');
      }
      return;
    }

    if (
      event.key === 'Backspace' &&
      isMultiple &&
      query.length === 0 &&
      selectedValues.length > 0
    ) {
      for (let i = selectedValues.length - 1; i >= 0; i -= 1) {
        const candidateValue = selectedValues[i];
        if (candidateValue !== undefined && !optionByValue.get(candidateValue)?.disabled) {
          event.preventDefault();
          emitMultiChange(selectedValues.filter((_, index) => index !== i));
          break;
        }
      }
    }
  };

  const handleControlClick = () => {
    if (resolvedDisabled) return;
    inputRef.current?.focus();
    if (!resolvedReadOnly && !isOpen) openMenu('first');
  };

  const handleToggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled || resolvedReadOnly) return;
    inputRef.current?.focus();
    if (isOpen) closeMenu();
    else openMenu('first');
  };

  return {
    handleClearAll,
    handleInputChange,
    handleInputKeyDown,
    handleControlClick,
    handleToggleMenu,
  };
}
