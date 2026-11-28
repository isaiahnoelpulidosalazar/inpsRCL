import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type SelectSize = 'sm' | 'md' | 'lg';

export type SelectVariant = 'outline' | 'filled';

export interface SelectOption {
  /** Unique string value for the option. */
  value: string;
  /** Display content for the option and selected trigger label. */
  label: ReactNode;
  /** Optional plain-text string used for typeahead character matching when `label` is JSX. */
  textValue?: string;
  /** Optional secondary description line shown beneath the option label. */
  description?: ReactNode;
  /** Prevent selecting or highlighting this option. Defaults to `false`. */
  disabled?: boolean;
}

export interface SelectProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'defaultValue' | 'onChange'
> {
  /** Available select options. */
  options: ReadonlyArray<SelectOption>;
  /** Controlled selected option value. */
  value?: string;
  /** Initial selected option value for uncontrolled usage. */
  defaultValue?: string;
  /** Callback fired with the selected value and matching option object (or `''`/`undefined` when cleared). */
  onChange?: (value: string, option: SelectOption | undefined) => void;
  /** Convenience callback receiving only the next string value. */
  onValueChange?: (value: string) => void;
  /** Controlled open state of the listbox popup. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired when the listbox opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Placeholder text shown when no option is selected. Defaults to `'Select an option...'`. */
  placeholder?: string;
  /** Text rendered in the listbox when `options` is empty. Defaults to `'No options available'`. */
  emptyMessage?: ReactNode;
  /** Optional field name emitted via a hidden `<input>` for HTML form submission. */
  name?: string;
  /** Trigger height and typography size. Inherits from `FormField` or defaults to `'md'`. */
  size?: SelectSize;
  /** Visual surface variant. Defaults to `'outline'`. */
  variant?: SelectVariant;
  /** Mark control invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Prevent opening/changing value while keeping focusable. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark control required (`aria-required="true"`). */
  required?: boolean;
  /** Show a clear button when a value is selected. Defaults to `false`. */
  clearable?: boolean;
  /** Accessible label for the clear button. Defaults to `'Clear selection'`. */
  clearLabel?: string;
  /** Stretch control width to `100%`. Defaults to `false`. */
  fullWidth?: boolean;
  /** Maximum height of the Portal listbox menu. Defaults to `'16rem'`. */
  maxMenuHeight?: number | string;
  /** Custom Portal mount container for the listbox popup. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Optional custom renderer for each option row. */
  renderOption?: (
    option: SelectOption,
    state: { selected: boolean; highlighted: boolean; disabled: boolean }
  ) => ReactNode;
  /** Optional custom renderer for the selected trigger text. */
  renderValue?: (option: SelectOption | undefined) => ReactNode;
  /** Optional class name applied directly to the `<button role="combobox">` trigger. */
  triggerClassName?: string;
  /** Optional class name applied to the Portal listbox menu. */
  menuClassName?: string;
}

function mergeDescribedBy(...sources: Array<string | undefined>): string | undefined {
  const tokens: string[] = [];
  for (const source of sources) {
    if (!source) continue;
    for (const part of source.trim().split(/\s+/)) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

function getOptionText(option: SelectOption): string {
  if (option.textValue !== undefined) {
    return option.textValue;
  }
  if (typeof option.label === 'string' || typeof option.label === 'number') {
    return String(option.label);
  }
  return option.value;
}

function findFirstEnabledIndex(options: ReadonlyArray<SelectOption>): number {
  return options.findIndex((opt) => !opt.disabled);
}

function findLastEnabledIndex(options: ReadonlyArray<SelectOption>): number {
  for (let i = options.length - 1; i >= 0; i -= 1) {
    if (!options[i]?.disabled) {
      return i;
    }
  }
  return -1;
}

function findNextEnabledIndex(
  options: ReadonlyArray<SelectOption>,
  currentIndex: number,
  step: 1 | -1
): number {
  if (options.length === 0) {
    return -1;
  }

  let index = currentIndex + step;
  while (index >= 0 && index < options.length) {
    if (!options[index]?.disabled) {
      return index;
    }
    index += step;
  }

  return currentIndex >= 0 && !options[currentIndex]?.disabled
    ? currentIndex
    : findFirstEnabledIndex(options);
}

function findTypeaheadIndex(
  options: ReadonlyArray<SelectOption>,
  query: string,
  startFromIndex: number
): number {
  const normalized = query.toLowerCase();
  if (!normalized || options.length === 0) {
    return -1;
  }

  const total = options.length;
  for (let offset = 0; offset < total; offset += 1) {
    const idx = (startFromIndex + offset) % total;
    const option = options[idx];
    if (!option || option.disabled) {
      continue;
    }
    const text = getOptionText(option).trim().toLowerCase();
    if (text.startsWith(normalized)) {
      return idx;
    }
  }

  return -1;
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(props, ref) {
  const {
    id: idProp,
    options,
    value: valueProp,
    defaultValue,
    onChange,
    onValueChange,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    placeholder = 'Select an option...',
    emptyMessage = 'No options available',
    name,
    size: sizeProp,
    variant = 'outline',
    invalid: invalidProp,
    disabled: disabledProp,
    readOnly: readOnlyProp,
    required: requiredProp,
    clearable = false,
    clearLabel = 'Clear selection',
    fullWidth = false,
    maxMenuHeight,
    portalContainer,
    renderOption,
    renderValue,
    className,
    triggerClassName,
    menuClassName,
    style,
    onKeyDown,
    onClick,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-readonly': ariaReadOnly,
    ...restProps
  } = props;

  const field = useFormField();
  const reactId = useId();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const typeaheadBufferRef = useRef('');
  const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const combinedTriggerRef = useMemo(() => mergeRefs(triggerRef, ref), [ref]);

  const [selectedValue, setSelectedValue] = useControllableState<string | undefined>({
    value: valueProp,
    defaultValue,
  });

  const [isOpenState, setIsOpenState] = useControllableState<boolean>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const isOpen = Boolean(isOpenState);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const resolvedId = idProp ?? field?.id ?? `insrcl-select-${reactId}`;
  const listboxId = `${resolvedId}-listbox`;

  const resolvedSize = sizeProp ?? field?.size ?? 'md';
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;

  const resolvedLabelledBy = ariaLabelledBy ?? (!ariaLabel ? field?.labelId : undefined);
  const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);

  const selectedIndex = useMemo(
    () =>
      selectedValue !== undefined ? options.findIndex((opt) => opt.value === selectedValue) : -1,
    [options, selectedValue]
  );

  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const clearTypeahead = useCallback(() => {
    typeaheadBufferRef.current = '';
    if (typeaheadTimerRef.current !== null) {
      clearTimeout(typeaheadTimerRef.current);
      typeaheadTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTypeahead, [clearTypeahead]);

  const closeMenu = useCallback(() => {
    clearTypeahead();
    setIsOpenState(false);
    setHighlightedIndex(-1);
  }, [clearTypeahead, setIsOpenState]);

  const openMenu = useCallback(
    (initialDirection: 'first' | 'last' | 'selected' = 'selected') => {
      if (resolvedDisabled || resolvedReadOnly) {
        return;
      }

      clearTypeahead();

      let nextIndex: number;
      if (
        initialDirection === 'selected' &&
        selectedIndex >= 0 &&
        !options[selectedIndex]?.disabled
      ) {
        nextIndex = selectedIndex;
      } else if (initialDirection === 'last') {
        nextIndex = findLastEnabledIndex(options);
      } else {
        nextIndex = findFirstEnabledIndex(options);
      }

      setHighlightedIndex(nextIndex);
      setIsOpenState(true);
    },
    [clearTypeahead, options, resolvedDisabled, resolvedReadOnly, selectedIndex, setIsOpenState]
  );

  const commitSelection = useCallback(
    (option: SelectOption) => {
      if (option.disabled || resolvedDisabled || resolvedReadOnly) {
        return;
      }
      setSelectedValue(option.value);
      onChange?.(option.value, option);
      onValueChange?.(option.value);
      closeMenu();
      triggerRef.current?.focus();
    },
    [closeMenu, onChange, onValueChange, resolvedDisabled, resolvedReadOnly, setSelectedValue]
  );

  const handleClear = () => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    setSelectedValue('');
    onChange?.('', undefined);
    onValueChange?.('');
    triggerRef.current?.focus();
  };

  useClickOutside([wrapperRef, menuRef], closeMenu, { enabled: isOpen });

  useEscapeKey(
    () => {
      closeMenu();
      triggerRef.current?.focus();
    },
    { enabled: isOpen, preventDefault: true }
  );

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const gap = 4;

    menu.style.minWidth = `${Math.max(rect.width, 0)}px`;
    menu.style.left = `${Math.max(8, Math.min(rect.left, viewportWidth - rect.width - 8))}px`;

    const menuHeight = menu.offsetHeight || 240;
    const spaceBelow = viewportHeight - rect.bottom - gap;
    const spaceAbove = rect.top - gap;

    if (spaceBelow < menuHeight && spaceAbove > spaceBelow) {
      menu.style.top = `${Math.max(8, rect.top - menuHeight - gap)}px`;
    } else {
      menu.style.top = `${rect.bottom + gap}px`;
    }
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
  }, [isOpen, options.length, updateMenuPosition]);

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || highlightedIndex < 0) {
      return;
    }
    const optionEl = optionRefs.current[highlightedIndex];
    if (optionEl && typeof optionEl.scrollIntoView === 'function') {
      optionEl.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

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
          setHighlightedIndex(matchIndex);
        } else if (!resolvedDisabled && !resolvedReadOnly) {
          const matchedOption = options[matchIndex];
          if (matchedOption && !matchedOption.disabled) {
            setSelectedValue(matchedOption.value);
            onChange?.(matchedOption.value, matchedOption);
            onValueChange?.(matchedOption.value);
          }
        }
      }
    },
    [
      highlightedIndex,
      isOpen,
      onChange,
      onValueChange,
      options,
      resolvedDisabled,
      resolvedReadOnly,
      selectedIndex,
      setSelectedValue,
    ]
  );

  const handleTriggerClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || resolvedDisabled || resolvedReadOnly) {
      return;
    }

    if (isOpen) {
      closeMenu();
    } else {
      openMenu('selected');
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || resolvedDisabled) {
      return;
    }

    if (event.key === 'Tab') {
      if (isOpen) {
        closeMenu();
      }
      return;
    }

    if (resolvedReadOnly) {
      return;
    }

    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        closeMenu();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        openMenu('selected');
      } else {
        setHighlightedIndex((prev) => findNextEnabledIndex(options, prev, 1));
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        openMenu(selectedIndex >= 0 ? 'selected' : 'last');
      } else {
        setHighlightedIndex((prev) =>
          prev < 0 ? findLastEnabledIndex(options) : findNextEnabledIndex(options, prev, -1)
        );
      }
      return;
    }

    if (event.key === 'Home' || event.key === 'PageUp') {
      event.preventDefault();
      if (!isOpen) {
        openMenu('first');
      } else {
        setHighlightedIndex(findFirstEnabledIndex(options));
      }
      return;
    }

    if (event.key === 'End' || event.key === 'PageDown') {
      event.preventDefault();
      if (!isOpen) {
        openMenu('last');
      } else {
        setHighlightedIndex(findLastEnabledIndex(options));
      }
      return;
    }

    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      if (
        isOpen &&
        (event.key === ' ' || event.key === 'Spacebar') &&
        typeaheadBufferRef.current.length > 0
      ) {
        event.preventDefault();
        handleTypeahead(' ');
        return;
      }

      event.preventDefault();
      if (!isOpen) {
        openMenu('selected');
      } else if (
        highlightedIndex >= 0 &&
        options[highlightedIndex] &&
        !options[highlightedIndex].disabled
      ) {
        commitSelection(options[highlightedIndex]);
      } else {
        closeMenu();
      }
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      handleTypeahead(event.key);
    }
  };

  const showClearButton =
    clearable && Boolean(selectedValue) && !resolvedDisabled && !resolvedReadOnly;

  const menuStyle: CSSProperties | undefined =
    maxMenuHeight !== undefined
      ? { maxHeight: typeof maxMenuHeight === 'number' ? `${maxMenuHeight}px` : maxMenuHeight }
      : undefined;

  const activeDescendantId =
    isOpen && highlightedIndex >= 0 ? `${listboxId}-option-${highlightedIndex}` : undefined;

  return (
    <div
      ref={wrapperRef}
      style={style}
      className={cn(
        'insrcl-select',
        `insrcl-select--${resolvedSize}`,
        `insrcl-select--${variant}`,
        fullWidth && 'insrcl-select--full-width',
        isOpen && 'insrcl-select--open',
        resolvedInvalid && 'insrcl-select--invalid',
        resolvedDisabled && 'insrcl-select--disabled',
        resolvedReadOnly && 'insrcl-select--readonly',
        showClearButton && 'insrcl-select--clearable',
        className
      )}
    >
      <button
        ref={combinedTriggerRef}
        id={resolvedId}
        type="button"
        role="combobox"
        disabled={resolvedDisabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={activeDescendantId}
        aria-label={ariaLabel}
        aria-labelledby={resolvedLabelledBy}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
        aria-required={ariaRequired ?? (resolvedRequired ? true : undefined)}
        aria-readonly={ariaReadOnly ?? (resolvedReadOnly ? true : undefined)}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        className={cn('insrcl-select__trigger', triggerClassName)}
        {...restProps}
      >
        <span className="insrcl-select__value">
          {renderValue ? (
            renderValue(selectedOption)
          ) : selectedOption ? (
            selectedOption.label
          ) : (
            <span className="insrcl-select__placeholder">{placeholder}</span>
          )}
        </span>

        <span className="insrcl-select__indicators" aria-hidden="true">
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
        </span>
      </button>

      {showClearButton ? (
        <button
          type="button"
          className="insrcl-select__clear"
          aria-label={clearLabel}
          onClick={handleClear}
        >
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
        </button>
      ) : null}

      {name !== undefined ? (
        <input type="hidden" name={name} value={selectedValue ?? ''} disabled={resolvedDisabled} />
      ) : null}

      {isOpen ? (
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
                        setHighlightedIndex(index);
                      }
                    }}
                    onClick={() => {
                      if (!isOptionDisabled) {
                        commitSelection(option);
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
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';
