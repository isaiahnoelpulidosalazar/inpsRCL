import { type CSSProperties, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { cn } from '../../utils/cn';
import type { ComboboxOption } from './comboboxTypes';

export function ComboboxMenu({
  portalContainer,
  menuRef,
  listboxId,
  isMultiple,
  resolvedAriaLabel,
  resolvedLabelledBy,
  menuStyle,
  menuClassName,
  totalOptionsCount,
  filteredOptions,
  selectedValues,
  safeHighlightedIndex,
  emptyMessage,
  noMatchesMessage,
  optionRefs,
  renderOption,
  onHighlightIndex,
  onSelectOption,
}: {
  portalContainer?: PortalContainer;
  menuRef: RefObject<HTMLDivElement | null>;
  listboxId: string;
  isMultiple: boolean;
  resolvedAriaLabel?: string;
  resolvedLabelledBy?: string;
  menuStyle?: CSSProperties;
  menuClassName?: string;
  totalOptionsCount: number;
  filteredOptions: ReadonlyArray<ComboboxOption>;
  selectedValues: ReadonlyArray<string>;
  safeHighlightedIndex: number;
  emptyMessage: ReactNode;
  noMatchesMessage: ReactNode;
  optionRefs: MutableRefObject<Array<HTMLDivElement | null>>;
  renderOption?: (
    option: ComboboxOption,
    state: { selected: boolean; highlighted: boolean; disabled: boolean }
  ) => ReactNode;
  onHighlightIndex: (index: number) => void;
  onSelectOption: (option: ComboboxOption) => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <Portal container={portalContainer}>
      <div
        ref={menuRef}
        id={listboxId}
        role="listbox"
        tabIndex={-1}
        aria-multiselectable={isMultiple ? true : undefined}
        aria-label={resolvedAriaLabel}
        aria-labelledby={resolvedLabelledBy}
        data-insrcl-reduced-motion={prefersReducedMotion ? 'reduce' : undefined}
        style={menuStyle}
        className={cn('insrcl-combobox__menu', menuClassName)}
      >
        {totalOptionsCount === 0 ? (
          <div className="insrcl-combobox__empty">{emptyMessage}</div>
        ) : filteredOptions.length === 0 ? (
          <div className="insrcl-combobox__empty">{noMatchesMessage}</div>
        ) : (
          filteredOptions.map((option, index) => {
            const isSelected = selectedValues.includes(option.value);
            const isHighlighted = safeHighlightedIndex === index;
            const isOptionDisabled = Boolean(option.disabled);

            return (
              <div
                key={option.value}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                aria-disabled={isOptionDisabled ? true : undefined}
                data-value={option.value}
                data-highlighted={isHighlighted ? 'true' : undefined}
                onMouseDown={(event) => {
                  event.preventDefault();
                }}
                onMouseEnter={() => {
                  if (!isOptionDisabled) {
                    onHighlightIndex(index);
                  }
                }}
                onClick={() => {
                  if (!isOptionDisabled) {
                    onSelectOption(option);
                  }
                }}
                className={cn(
                  'insrcl-combobox__option',
                  isSelected && 'insrcl-combobox__option--selected',
                  isHighlighted && 'insrcl-combobox__option--highlighted',
                  isOptionDisabled && 'insrcl-combobox__option--disabled'
                )}
              >
                {renderOption ? (
                  renderOption(option, {
                    selected: isSelected,
                    highlighted: isHighlighted,
                    disabled: isOptionDisabled,
                  })
                ) : (
                  <>
                    <span className="insrcl-combobox__option-content">
                      <span className="insrcl-combobox__option-label">{option.label}</span>
                      {option.description ? (
                        <span className="insrcl-combobox__option-description">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? (
                      <svg
                        className="insrcl-combobox__check"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path d="M3.5 8.5l3 3 6-6.5" />
                      </svg>
                    ) : null}
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </Portal>
  );
}
