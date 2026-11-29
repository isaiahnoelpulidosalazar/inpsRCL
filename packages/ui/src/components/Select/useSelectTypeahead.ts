import { useCallback, useEffect, useRef } from 'react';
import { findTypeaheadIndex } from './selectUtils';
import type { SelectOption } from './selectTypes';

export function useSelectTypeahead({
  options,
  isOpen,
  highlightedIndex,
  selectedIndex,
  resolvedDisabled,
  resolvedReadOnly,
  onHighlight,
  onSelectClosed,
}: {
  options: ReadonlyArray<SelectOption>;
  isOpen: boolean;
  highlightedIndex: number;
  selectedIndex: number;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  onHighlight: (index: number) => void;
  onSelectClosed: (option: SelectOption) => void;
}) {
  const typeaheadBufferRef = useRef('');
  const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTypeahead = useCallback(() => {
    typeaheadBufferRef.current = '';
    if (typeaheadTimerRef.current !== null) {
      clearTimeout(typeaheadTimerRef.current);
      typeaheadTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTypeahead, [clearTypeahead]);

  const handleTypeahead = useCallback(
    (char: string) => {
      if (typeaheadTimerRef.current !== null) {
        clearTimeout(typeaheadTimerRef.current);
      }

      const previousBuffer = typeaheadBufferRef.current;
      const nextBuffer = previousBuffer + char;
      typeaheadBufferRef.current = nextBuffer;

      typeaheadTimerRef.current = setTimeout(() => {
        typeaheadBufferRef.current = '';
        typeaheadTimerRef.current = null;
      }, 500);

      const searchFrom = isOpen
        ? highlightedIndex >= 0
          ? highlightedIndex
          : 0
        : selectedIndex >= 0
          ? selectedIndex
          : 0;

      // Cycle if user repeatedly presses the same single character (e.g. 'a', 'a')
      const allSameChar =
        nextBuffer.length > 1 &&
        nextBuffer.split('').every((c) => c.toLowerCase() === char.toLowerCase());

      let matchIndex: number;
      if (allSameChar) {
        matchIndex = findTypeaheadIndex(
          options,
          char,
          (searchFrom + 1) % Math.max(options.length, 1)
        );
      } else {
        const startIdx =
          nextBuffer.length === 1
            ? (searchFrom + (isOpen || selectedIndex >= 0 ? 1 : 0)) % Math.max(options.length, 1)
            : searchFrom;
        matchIndex = findTypeaheadIndex(options, nextBuffer, startIdx);
        if (matchIndex === -1 && nextBuffer.length > 1) {
          typeaheadBufferRef.current = char;
          matchIndex = findTypeaheadIndex(
            options,
            char,
            (searchFrom + 1) % Math.max(options.length, 1)
          );
        }
      }

      if (matchIndex >= 0) {
        if (isOpen) {
          onHighlight(matchIndex);
        } else if (!resolvedDisabled && !resolvedReadOnly) {
          const matchedOption = options[matchIndex];
          if (matchedOption && !matchedOption.disabled) {
            onSelectClosed(matchedOption);
          }
        }
      }
    },
    [
      highlightedIndex,
      isOpen,
      onHighlight,
      onSelectClosed,
      options,
      resolvedDisabled,
      resolvedReadOnly,
      selectedIndex,
    ]
  );

  return {
    typeaheadBufferRef,
    clearTypeahead,
    handleTypeahead,
  };
}
