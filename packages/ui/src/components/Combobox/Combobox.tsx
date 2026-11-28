import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { Tag, type TagTone, type TagVariant } from '../Badge/Tag';
import { useFormField } from '../FormField/FormFieldContext';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type ComboboxSize = 'sm' | 'md' | 'lg';

export type ComboboxVariant = 'outline' | 'filled';

export interface ComboboxOption {
  /** Unique string value for the option. */
  value: string;
  /** Display content rendered in the listbox and inside selected Tag pills. */
  label: ReactNode;
  /** Optional plain-text string matched during filtering when `label` is JSX. */
  textValue?: string;
  /** Optional secondary description line shown beneath the option label. */
  description?: ReactNode;
  /** Optional extra keywords indexed by the default search filter. */
  keywords?: ReadonlyArray<string>;
  /** Prevent selecting, highlighting, or removing this option. Defaults to `false`. */
  disabled?: boolean;
}

export interface ComboboxBaseProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'defaultValue' | 'onChange'
> {
  /** Available selectable options. */
  options: ReadonlyArray<ComboboxOption>;
  /** Controlled search filter query value. */
  inputValue?: string;
  /** Initial search filter query for uncontrolled usage. */
  defaultInputValue?: string;
  /** Callback fired when the search input value changes. */
  onInputChange?: (inputValue: string) => void;
  /** Controlled open state of the listbox popup. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired when the listbox opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Placeholder shown inside the search input when empty. Defaults to `'Search options...'`. */
  placeholder?: string;
  /** Text rendered in the listbox when `options` is empty. Defaults to `'No options available'`. */
  emptyMessage?: ReactNode;
  /** Text rendered when search filtering yields zero matching options. Defaults to `'No matching options'`. */
  noMatchesMessage?: ReactNode;
  /** Optional field name emitted via hidden `<input>` elements for form submission. */
  name?: string;
  /** Control height and typography scale. Inherits from `FormField` or defaults to `'md'`. */
  size?: ComboboxSize;
  /** Visual surface variant. Defaults to `'outline'`. */
  variant?: ComboboxVariant;
  /** Mark control invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Prevent opening or mutating selections while keeping the input focusable. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark control required (`aria-required="true"`). */
  required?: boolean;
  /** Show a clear-all button when any value or search query is active. Defaults to `false`. */
  clearable?: boolean;
  /** Accessible label for the clear-all button. Defaults to `'Clear selection'`. */
  clearLabel?: string;
  /** Stretch control width to `100%`. Defaults to `false`. */
  fullWidth?: boolean;
  /** Maximum height of the Portal listbox menu. Defaults to `'16rem'`. */
  maxMenuHeight?: number | string;
  /** Maximum number of selectable options allowed when `multiple` is enabled. */
  maxSelections?: number;
  /** Close the listbox immediately after selecting an option. Defaults to `false` in multi mode and `true` in single mode. */
  closeOnSelect?: boolean;
  /** Clear the search query after selecting an option in multi mode. Defaults to `true`. */
  clearInputOnSelect?: boolean;
  /** Visual tone for selected `Tag` pills. Defaults to `'accent'`. */
  tagTone?: TagTone;
  /** Visual fill variant for selected `Tag` pills. Defaults to `'subtle'`. */
  tagVariant?: TagVariant;
  /** Render selected `Tag` pills with fully rounded pill corners. Defaults to `false`. */
  tagPill?: boolean;
  /** Custom filter predicate used to match `options` against the current search input. */
  filterOption?: (option: ComboboxOption, inputValue: string) => boolean;
  /** Custom Portal mount container for the listbox popup. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Optional custom renderer for each option row in the listbox. */
  renderOption?: (
    option: ComboboxOption,
    state: { selected: boolean; highlighted: boolean; disabled: boolean }
  ) => ReactNode;
  /** Optional custom renderer for selected `Tag` pills in multi-select mode. */
  renderTag?: (
    option: ComboboxOption,
    helpers: { onRemove: () => void; disabled: boolean }
  ) => ReactNode;
  /** Optional class name applied directly to the search `<input>` element. */
  inputClassName?: string;
  /** Optional class name applied to the Portal listbox menu. */
  menuClassName?: string;
}

export interface ComboboxMultiProps extends ComboboxBaseProps {
  /** Enable multi-select mode with removable `Tag` pills and Backspace deletion. Defaults to `true`. */
  multiple?: true;
  /** Controlled array of selected option values. */
  value?: ReadonlyArray<string>;
  /** Initial selected option values for uncontrolled usage. */
  defaultValue?: ReadonlyArray<string>;
  /** Callback fired with updated selected value array and matching option objects. */
  onChange?: (value: string[], selectedOptions: ComboboxOption[]) => void;
  /** Convenience callback receiving only the updated selected string values array. */
  onValueChange?: (value: string[]) => void;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  /** Enable single-select searchable combobox mode. */
  multiple: false;
  /** Controlled selected option value. */
  value?: string;
  /** Initial selected option value for uncontrolled usage. */
  defaultValue?: string;
  /** Callback fired with the selected value and matching option object (or `''`/`undefined`). */
  onChange?: (value: string, selectedOption: ComboboxOption | undefined) => void;
  /** Convenience callback receiving only the next string value. */
  onValueChange?: (value: string) => void;
}

export type ComboboxProps = ComboboxMultiProps | ComboboxSingleProps;

export type ComboboxComponent = {
  (props: ComboboxMultiProps & { ref?: Ref<HTMLInputElement> }): ReactElement | null;
  (props: ComboboxSingleProps & { ref?: Ref<HTMLInputElement> }): ReactElement | null;
  displayName?: string;
};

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

function getOptionText(option: ComboboxOption): string {
  if (option.textValue !== undefined) {
    return option.textValue;
  }
  if (typeof option.label === 'string' || typeof option.label === 'number') {
    return String(option.label);
  }
  return option.value;
}

function defaultFilterOption(option: ComboboxOption, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  if (getOptionText(option).toLowerCase().includes(normalized)) {
    return true;
  }
  if (option.value.toLowerCase().includes(normalized)) {
    return true;
  }
  if (
    (typeof option.description === 'string' || typeof option.description === 'number') &&
    String(option.description).toLowerCase().includes(normalized)
  ) {
    return true;
  }
  if (option.keywords?.some((kw) => kw.toLowerCase().includes(normalized))) {
    return true;
  }
  return false;
}

function findFirstEnabledIndex(options: ReadonlyArray<ComboboxOption>): number {
  return options.findIndex((opt) => !opt.disabled);
}

function findLastEnabledIndex(options: ReadonlyArray<ComboboxOption>): number {
  for (let i = options.length - 1; i >= 0; i -= 1) {
    if (!options[i]?.disabled) {
      return i;
    }
  }
  return -1;
}

function findNextEnabledIndex(
  options: ReadonlyArray<ComboboxOption>,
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

const ComboboxRender = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(props, ref) {
  const {
    id: idProp,
    options,
    multiple = true,
    value: valueProp,
    defaultValue,
    onChange,
    onValueChange,
    inputValue: inputValueProp,
    defaultInputValue = '',
    onInputChange,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    placeholder = 'Search options...',
    emptyMessage = 'No options available',
    noMatchesMessage = 'No matching options',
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
    maxSelections,
    closeOnSelect,
    clearInputOnSelect = true,
    tagTone = 'accent',
    tagVariant = 'subtle',
    tagPill = false,
    filterOption = defaultFilterOption,
    portalContainer,
    renderOption,
    renderTag,
    className,
    inputClassName,
    menuClassName,
    style,
    onFocus,
    onBlur,
    onKeyDown,
    ...restProps
  } = props;

  const isMultiple = multiple !== false;

  const field = useFormField();
  const reactId = useId();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

  const combinedInputRef = useMemo(() => mergeRefs(inputRef, ref), [ref]);

  const initialSingleLabel = useMemo(() => {
    if (isMultiple) {
      return defaultInputValue;
    }
    const initialVal = (valueProp ?? defaultValue) as string | undefined;
    if (!initialVal) {
      return defaultInputValue;
    }
    const matched = options.find((opt) => opt.value === initialVal);
    return matched ? getOptionText(matched) : defaultInputValue;
  }, [defaultInputValue, defaultValue, isMultiple, options, valueProp]);

  const [rawValue, setRawValue] = useControllableState<ReadonlyArray<string> | string | undefined>({
    value: valueProp,
    defaultValue: defaultValue ?? (isMultiple ? [] : ''),
  });

  const [queryState, setQueryState] = useControllableState<string>({
    value: inputValueProp,
    defaultValue: initialSingleLabel,
    onChange: onInputChange,
  });

  const [isOpenState, setIsOpenState] = useControllableState<boolean>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const [isFocused, setIsFocused] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const isOpen = Boolean(isOpenState);
  const query = queryState ?? '';

  const resolvedId = idProp ?? field?.id ?? `insrcl-combobox-${reactId}`;
  const listboxId = `${resolvedId}-listbox`;

  const resolvedSize = sizeProp ?? field?.size ?? 'md';
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;

  const resolvedAriaLabel = restProps['aria-label'];
  const resolvedLabelledBy =
    restProps['aria-labelledby'] ?? (!resolvedAriaLabel ? field?.labelId : undefined);
  const resolvedDescribedBy = mergeDescribedBy(restProps['aria-describedby'], field?.describedBy);

  const selectedValues = useMemo<string[]>(() => {
    if (isMultiple) {
      return Array.isArray(rawValue) ? [...rawValue] : [];
    }
    return typeof rawValue === 'string' && rawValue !== '' ? [rawValue] : [];
  }, [isMultiple, rawValue]);

  const optionByValue = useMemo(() => {
    const map = new Map<string, ComboboxOption>();
    for (const option of options) {
      map.set(option.value, option);
    }
    return map;
  }, [options]);

  const selectedOptions = useMemo<ComboboxOption[]>(() => {
    return selectedValues.map(
      (val) => optionByValue.get(val) ?? { value: val, label: val, textValue: val }
    );
  }, [optionByValue, selectedValues]);

  const filteredOptions = useMemo(() => {
    if (!query.trim()) {
      return options;
    }
    return options.filter((opt) => filterOption(opt, query));
  }, [filterOption, options, query]);

  const safeHighlightedIndex =
    isOpen && filteredOptions.length > 0
      ? Math.min(highlightedIndex, filteredOptions.length - 1)
      : -1;

  const shouldCloseOnSelect = closeOnSelect ?? !isMultiple;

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

  const emitMultiChange = useCallback(
    (nextValues: string[]) => {
      const nextOptions = nextValues.map(
        (val) => optionByValue.get(val) ?? { value: val, label: val, textValue: val }
      );
      setRawValue(nextValues);
      (onChange as ComboboxMultiProps['onChange'] | undefined)?.(nextValues, nextOptions);
      (onValueChange as ComboboxMultiProps['onValueChange'] | undefined)?.(nextValues);
    },
    [onChange, onValueChange, optionByValue, setRawValue]
  );

  const emitSingleChange = useCallback(
    (nextValue: string, option: ComboboxOption | undefined) => {
      setRawValue(nextValue);
      (onChange as ComboboxSingleProps['onChange'] | undefined)?.(nextValue, option);
      (onValueChange as ComboboxSingleProps['onValueChange'] | undefined)?.(nextValue);
    },
    [onChange, onValueChange, setRawValue]
  );

  const removeMultiValue = useCallback(
    (targetValue: string) => {
      if (!isMultiple || resolvedDisabled || resolvedReadOnly) {
        return;
      }
      const targetOption = optionByValue.get(targetValue);
      if (targetOption?.disabled) {
        return;
      }
      const nextValues = selectedValues.filter((val) => val !== targetValue);
      emitMultiChange(nextValues);
      inputRef.current?.focus();
    },
    [emitMultiChange, isMultiple, optionByValue, resolvedDisabled, resolvedReadOnly, selectedValues]
  );

  const handleSelectOption = useCallback(
    (option: ComboboxOption) => {
      if (option.disabled || resolvedDisabled || resolvedReadOnly) {
        return;
      }

      if (isMultiple) {
        const exists = selectedValues.includes(option.value);
        let nextValues: string[];

        if (exists) {
          nextValues = selectedValues.filter((val) => val !== option.value);
        } else {
          if (maxSelections !== undefined && selectedValues.length >= maxSelections) {
            return;
          }
          nextValues = [...selectedValues, option.value];
        }

        emitMultiChange(nextValues);
        if (clearInputOnSelect) {
          setQueryState('');
        }
        if (shouldCloseOnSelect) {
          closeMenu();
        }
      } else {
        emitSingleChange(option.value, option);
        setQueryState(getOptionText(option));
        if (shouldCloseOnSelect) {
          closeMenu();
        }
      }

      inputRef.current?.focus();
    },
    [
      clearInputOnSelect,
      closeMenu,
      emitMultiChange,
      emitSingleChange,
      isMultiple,
      maxSelections,
      resolvedDisabled,
      resolvedReadOnly,
      selectedValues,
      setQueryState,
      shouldCloseOnSelect,
    ]
  );

  const handleClearAll = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }

    if (isMultiple) {
      const preservedDisabled = selectedValues.filter((val) => optionByValue.get(val)?.disabled);
      emitMultiChange(preservedDisabled);
    } else {
      emitSingleChange('', undefined);
    }

    setQueryState('');
    inputRef.current?.focus();
  };

  useClickOutside([wrapperRef, menuRef], closeMenu, { enabled: isOpen });

  useEscapeKey(
    () => {
      closeMenu();
      inputRef.current?.focus();
    },
    { enabled: isOpen, preventDefault: true, stopPropagation: true }
  );

  const updateMenuPosition = useCallback(() => {
    const anchor = controlRef.current;
    const menu = menuRef.current;
    if (!anchor || !menu) {
      return;
    }

    const rect = anchor.getBoundingClientRect();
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
  }, [isOpen, filteredOptions.length, selectedValues.length, updateMenuPosition]);

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || safeHighlightedIndex < 0) {
      return;
    }
    const optionEl = optionRefs.current[safeHighlightedIndex];
    if (optionEl && typeof optionEl.scrollIntoView === 'function') {
      optionEl.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, safeHighlightedIndex]);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    const nextQuery = event.target.value;
    setQueryState(nextQuery);

    const nextFiltered = !nextQuery.trim()
      ? options
      : options.filter((opt) => filterOption(opt, nextQuery));
    setHighlightedIndex(findFirstEnabledIndex(nextFiltered));

    if (!isOpen) {
      setIsOpenState(true);
    }
  };

  const handleInputFocus = (event: FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    onFocus?.(event);
  };

  const handleInputBlur = (event: FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    onBlur?.(event);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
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
      } else if (query.length > 0) {
        event.preventDefault();
        setQueryState('');
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        openMenu('first');
      } else {
        setHighlightedIndex((prev) => findNextEnabledIndex(filteredOptions, prev, 1));
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        openMenu('last');
      } else {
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
      if (isOpen) {
        event.preventDefault();
        const highlighted =
          safeHighlightedIndex >= 0 ? filteredOptions[safeHighlightedIndex] : undefined;
        if (highlighted && !highlighted.disabled) {
          handleSelectOption(highlighted);
        }
      } else {
        event.preventDefault();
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
          const nextValues = selectedValues.filter((_, index) => index !== i);
          emitMultiChange(nextValues);
          break;
        }
      }
    }
  };

  const handleControlClick = () => {
    if (resolvedDisabled) {
      return;
    }
    inputRef.current?.focus();
    if (!resolvedReadOnly && !isOpen) {
      openMenu('first');
    }
  };

  const handleToggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    inputRef.current?.focus();
    if (isOpen) {
      closeMenu();
    } else {
      openMenu('first');
    }
  };

  const hasSelection = selectedValues.length > 0;
  const showClearButton =
    clearable && (hasSelection || query.length > 0) && !resolvedDisabled && !resolvedReadOnly;

  const menuStyle: CSSProperties | undefined =
    maxMenuHeight !== undefined
      ? { maxHeight: typeof maxMenuHeight === 'number' ? `${maxMenuHeight}px` : maxMenuHeight }
      : undefined;

  const activeDescendantId =
    isOpen && safeHighlightedIndex >= 0 ? `${listboxId}-option-${safeHighlightedIndex}` : undefined;

  const resolvedPlaceholder = isMultiple && selectedOptions.length > 0 ? '' : placeholder;
  const tagSize = resolvedSize === 'lg' ? 'md' : 'sm';

  return (
    <div
      ref={wrapperRef}
      style={style}
      className={cn(
        'insrcl-combobox',
        `insrcl-combobox--${resolvedSize}`,
        `insrcl-combobox--${variant}`,
        fullWidth && 'insrcl-combobox--full-width',
        isFocused && 'insrcl-combobox--focused',
        isOpen && 'insrcl-combobox--open',
        resolvedInvalid && 'insrcl-combobox--invalid',
        resolvedDisabled && 'insrcl-combobox--disabled',
        resolvedReadOnly && 'insrcl-combobox--readonly',
        className
      )}
    >
      <div ref={controlRef} className="insrcl-combobox__control" onClick={handleControlClick}>
        <div className="insrcl-combobox__values">
          {isMultiple
            ? selectedOptions.map((option) => {
                const isTagDisabled =
                  resolvedDisabled || resolvedReadOnly || Boolean(option.disabled);
                if (renderTag) {
                  return (
                    <span key={option.value} className="insrcl-combobox__tag">
                      {renderTag(option, {
                        onRemove: () => removeMultiValue(option.value),
                        disabled: isTagDisabled,
                      })}
                    </span>
                  );
                }

                return (
                  <Tag
                    key={option.value}
                    size={tagSize}
                    variant={tagVariant}
                    tone={tagTone}
                    pill={tagPill}
                    disabled={isTagDisabled}
                    dismissible={!isTagDisabled}
                    dismissLabel={`Remove ${getOptionText(option)}`}
                    onDismiss={(event) => {
                      event.stopPropagation();
                      removeMultiValue(option.value);
                    }}
                    className="insrcl-combobox__tag"
                  >
                    {option.label}
                  </Tag>
                );
              })
            : null}

          <input
            {...restProps}
            ref={combinedInputRef}
            id={resolvedId}
            type="text"
            role="combobox"
            autoComplete="off"
            value={query}
            placeholder={resolvedPlaceholder}
            disabled={resolvedDisabled}
            readOnly={resolvedReadOnly}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-activedescendant={activeDescendantId}
            aria-labelledby={resolvedLabelledBy}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={restProps['aria-invalid'] ?? (resolvedInvalid ? true : undefined)}
            aria-required={restProps['aria-required'] ?? (resolvedRequired ? true : undefined)}
            aria-readonly={restProps['aria-readonly'] ?? (resolvedReadOnly ? true : undefined)}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleInputKeyDown}
            className={cn('insrcl-combobox__input', inputClassName)}
          />
        </div>

        <div className="insrcl-combobox__actions">
          {showClearButton ? (
            <button
              type="button"
              className="insrcl-combobox__clear"
              aria-label={clearLabel}
              onMouseDown={(event) => event.preventDefault()}
              onClick={handleClearAll}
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

          <button
            type="button"
            tabIndex={-1}
            disabled={resolvedDisabled}
            aria-label={isOpen ? 'Close options' : 'Open options'}
            aria-expanded={isOpen}
            className="insrcl-combobox__toggle"
            onMouseDown={(event) => event.preventDefault()}
            onClick={handleToggleMenu}
          >
            <svg
              className="insrcl-combobox__chevron"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M4 6l4 4 4-4" />
            </svg>
          </button>
        </div>
      </div>

      {name !== undefined ? (
        selectedValues.length > 0 ? (
          selectedValues.map((val, idx) => (
            <input
              key={`${val}-${idx}`}
              type="hidden"
              name={name}
              value={val}
              disabled={resolvedDisabled}
            />
          ))
        ) : (
          <input type="hidden" name={name} value="" disabled={resolvedDisabled} />
        )
      ) : null}

      {isOpen ? (
        <Portal container={portalContainer}>
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-multiselectable={isMultiple ? true : undefined}
            aria-label={resolvedAriaLabel}
            aria-labelledby={resolvedLabelledBy}
            style={menuStyle}
            className={cn('insrcl-combobox__menu', menuClassName)}
          >
            {options.length === 0 ? (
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
                        setHighlightedIndex(index);
                      }
                    }}
                    onClick={() => {
                      if (!isOptionDisabled) {
                        handleSelectOption(option);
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
      ) : null}
    </div>
  );
});

export const Combobox = ComboboxRender as unknown as ComboboxComponent;
Combobox.displayName = 'Combobox';
