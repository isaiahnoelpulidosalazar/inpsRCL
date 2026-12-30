import {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import { ComboboxMenu } from './ComboboxMenu';
import { ComboboxChevronIcon, ComboboxClearIcon, ComboboxTags } from './ComboboxTags';
import { defaultFilterOption, getOptionText, mergeComboboxDescribedBy } from './comboboxUtils';
import { useComboboxDropdown } from './useComboboxDropdown';
import { useComboboxInteractions } from './useComboboxInteractions';
import type {
  ComboboxComponent,
  ComboboxMultiProps,
  ComboboxOption,
  ComboboxProps,
  ComboboxSingleProps,
} from './comboboxTypes';

export type {
  ComboboxBaseProps,
  ComboboxComponent,
  ComboboxMultiProps,
  ComboboxOption,
  ComboboxProps,
  ComboboxSingleProps,
  ComboboxSize,
  ComboboxVariant,
} from './comboboxTypes';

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
  const inputRef = useRef<HTMLInputElement>(null);
  const combinedInputRef = useMemo(() => mergeRefs(inputRef, ref), [ref]);

  const initialSingleLabel = useMemo(() => {
    if (isMultiple) return defaultInputValue;
    const initialVal = (valueProp ?? defaultValue) as string | undefined;
    if (!initialVal) return defaultInputValue;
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

  const isOpen = Boolean(isOpenState);
  const query = queryState ?? '';

  const resolvedId = idProp ?? field?.id ?? `inpsrcl-combobox-${reactId}`;
  const listboxId = `${resolvedId}-listbox`;

  const resolvedSize = sizeProp ?? field?.size ?? 'md';
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;

  const resolvedAriaLabel = restProps['aria-label'];
  const resolvedLabelledBy =
    restProps['aria-labelledby'] ?? (!resolvedAriaLabel ? field?.labelId : undefined);
  const resolvedDescribedBy = mergeComboboxDescribedBy(
    restProps['aria-describedby'],
    field?.describedBy
  );

  const selectedValues = useMemo<string[]>(() => {
    if (isMultiple) return Array.isArray(rawValue) ? [...rawValue] : [];
    return typeof rawValue === 'string' && rawValue !== '' ? [rawValue] : [];
  }, [isMultiple, rawValue]);

  const optionByValue = useMemo(() => {
    const map = new Map<string, ComboboxOption>();
    for (const option of options) {
      map.set(option.value, option);
    }
    return map;
  }, [options]);

  const selectedOptions = useMemo<ComboboxOption[]>(
    () =>
      selectedValues.map(
        (val) => optionByValue.get(val) ?? { value: val, label: val, textValue: val }
      ),
    [optionByValue, selectedValues]
  );

  const filteredOptions = useMemo(() => {
    if (!query.trim()) return options;
    return options.filter((opt) => filterOption(opt, query));
  }, [filterOption, options, query]);

  const {
    wrapperRef,
    controlRef,
    menuRef,
    optionRefs,
    setHighlightedIndex,
    safeHighlightedIndex,
    openMenu,
    closeMenu,
  } = useComboboxDropdown({
    isOpen,
    setIsOpenState,
    resolvedDisabled,
    resolvedReadOnly,
    filteredOptions,
    selectedCount: selectedValues.length,
    inputRef,
  });

  const shouldCloseOnSelect = closeOnSelect ?? !isMultiple;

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
      if (!isMultiple || resolvedDisabled || resolvedReadOnly) return;
      if (optionByValue.get(targetValue)?.disabled) return;
      emitMultiChange(selectedValues.filter((val) => val !== targetValue));
      inputRef.current?.focus();
    },
    [emitMultiChange, isMultiple, optionByValue, resolvedDisabled, resolvedReadOnly, selectedValues]
  );

  const handleSelectOption = useCallback(
    (option: ComboboxOption) => {
      if (option.disabled || resolvedDisabled || resolvedReadOnly) return;

      if (isMultiple) {
        const exists = selectedValues.includes(option.value);
        if (!exists && maxSelections !== undefined && selectedValues.length >= maxSelections) {
          return;
        }
        const nextValues = exists
          ? selectedValues.filter((val) => val !== option.value)
          : [...selectedValues, option.value];

        emitMultiChange(nextValues);
        if (clearInputOnSelect) setQueryState('');
        if (shouldCloseOnSelect) closeMenu();
      } else {
        emitSingleChange(option.value, option);
        setQueryState(getOptionText(option));
        if (shouldCloseOnSelect) closeMenu();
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

  const {
    handleClearAll,
    handleInputChange,
    handleInputKeyDown,
    handleControlClick,
    handleToggleMenu,
  } = useComboboxInteractions({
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
  });

  const handleInputFocus = (event: FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    onFocus?.(event);
  };

  const handleInputBlur = (event: FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    onBlur?.(event);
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
        'inpsrcl-combobox',
        `inpsrcl-combobox--${resolvedSize}`,
        `inpsrcl-combobox--${variant}`,
        fullWidth && 'inpsrcl-combobox--full-width',
        isFocused && 'inpsrcl-combobox--focused',
        isOpen && 'inpsrcl-combobox--open',
        resolvedInvalid && 'inpsrcl-combobox--invalid',
        resolvedDisabled && 'inpsrcl-combobox--disabled',
        resolvedReadOnly && 'inpsrcl-combobox--readonly',
        className
      )}
    >
      <div ref={controlRef} className="inpsrcl-combobox__control" onClick={handleControlClick}>
        <div className="inpsrcl-combobox__values">
          {isMultiple ? (
            <ComboboxTags
              selectedOptions={selectedOptions}
              resolvedDisabled={resolvedDisabled}
              resolvedReadOnly={resolvedReadOnly}
              tagSize={tagSize}
              tagVariant={tagVariant}
              tagTone={tagTone}
              tagPill={tagPill}
              renderTag={renderTag}
              onRemove={removeMultiValue}
            />
          ) : null}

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
            className={cn('inpsrcl-combobox__input', inputClassName)}
          />
        </div>

        <div className="inpsrcl-combobox__actions">
          {showClearButton ? (
            <button
              type="button"
              className="inpsrcl-combobox__clear"
              aria-label={clearLabel}
              onMouseDown={(event) => event.preventDefault()}
              onClick={handleClearAll}
            >
              <ComboboxClearIcon />
            </button>
          ) : null}

          <button
            type="button"
            tabIndex={-1}
            disabled={resolvedDisabled}
            aria-label={isOpen ? 'Close options' : 'Open options'}
            aria-expanded={isOpen}
            className="inpsrcl-combobox__toggle"
            onMouseDown={(event) => event.preventDefault()}
            onClick={handleToggleMenu}
          >
            <ComboboxChevronIcon />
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
        <ComboboxMenu
          portalContainer={portalContainer}
          menuRef={menuRef}
          listboxId={listboxId}
          isMultiple={isMultiple}
          resolvedAriaLabel={resolvedAriaLabel}
          resolvedLabelledBy={resolvedLabelledBy}
          menuStyle={menuStyle}
          menuClassName={menuClassName}
          totalOptionsCount={options.length}
          filteredOptions={filteredOptions}
          selectedValues={selectedValues}
          safeHighlightedIndex={safeHighlightedIndex}
          emptyMessage={emptyMessage}
          noMatchesMessage={noMatchesMessage}
          optionRefs={optionRefs}
          renderOption={renderOption}
          onHighlightIndex={setHighlightedIndex}
          onSelectOption={handleSelectOption}
        />
      ) : null}
    </div>
  );
});

export const Combobox = ComboboxRender as unknown as ComboboxComponent;
Combobox.displayName = 'Combobox';
