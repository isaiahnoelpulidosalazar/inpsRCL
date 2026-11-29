import { type CSSProperties, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import type { SelectOption } from './selectTypes';

export function SelectChevronIcon() {
  return (
    <svg
      className="insrcl-select__chevron"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

export function SelectClearIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

export function SelectMenu({
  portalContainer,
  menuRef,
  listboxId,
  ariaLabel,
  resolvedLabelledBy,
  menuStyle,
  menuClassName,
  options,
  selectedValue,
  highlightedIndex,
  emptyMessage,
  optionRefs,
  renderOption,
  onHighlightIndex,
  onSelectOption,
}: {
  portalContainer?: PortalContainer;
  menuRef: RefObject<HTMLDivElement | null>;
  listboxId: string;
  ariaLabel?: string;
  resolvedLabelledBy?: string;
  menuStyle?: CSSProperties;
  menuClassName?: string;
  options: ReadonlyArray<SelectOption>;
  selectedValue?: string;
  highlightedIndex: number;
  emptyMessage: ReactNode;
  optionRefs: MutableRefObject<Array<HTMLDivElement | null>>;
  renderOption?: (
    option: SelectOption,
    state: { selected: boolean; highlighted: boolean; disabled: boolean }
  ) => ReactNode;
  onHighlightIndex: (index: number) => void;
  onSelectOption: (option: SelectOption) => void;
}) {
  return (
    <Portal container={portalContainer}>
      <div
        ref={menuRef}
        id={listboxId}
        role="listbox"
        tabIndex={-1}
        aria-label={ariaLabel}
        aria-labelledby={resolvedLabelledBy}
        style={menuStyle}
        className={cn('insrcl-select__menu', menuClassName)}
      >
        {options.length === 0 ? (
          <div className="insrcl-select__empty">{emptyMessage}</div>
        ) : (
          options.map((option, index) => {
            const isSelected = selectedValue === option.value;
            const isHighlighted = highlightedIndex === index;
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
                  'insrcl-select__option',
                  isSelected && 'insrcl-select__option--selected',
                  isHighlighted && 'insrcl-select__option--highlighted',
                  isOptionDisabled && 'insrcl-select__option--disabled'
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
                    <span className="insrcl-select__option-content">
                      <span className="insrcl-select__option-label">{option.label}</span>
                      {option.description ? (
                        <span className="insrcl-select__option-description">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? (
                      <svg
                        className="insrcl-select__check"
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
