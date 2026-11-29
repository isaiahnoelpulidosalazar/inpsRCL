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
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import { SelectChevronIcon, SelectClearIcon, SelectMenu } from './SelectMenu';
import {
  findFirstEnabledIndex,
  findLastEnabledIndex,
  findNextEnabledIndex,
  mergeSelectDescribedBy,
  positionSelectMenu,
} from './selectUtils';
import { useSelectTypeahead } from './useSelectTypeahead';
import type { SelectOption, SelectProps } from './selectTypes';

export type { SelectOption, SelectProps, SelectSize, SelectVariant } from './selectTypes';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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
  const resolvedDescribedBy = mergeSelectDescribedBy(ariaDescribedBy, field?.describedBy);

  const selectedIndex = useMemo(
    () =>
      selectedValue !== undefined ? options.findIndex((opt) => opt.value === selectedValue) : -1,
    [options, selectedValue]
  );

  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const { typeaheadBufferRef, clearTypeahead, handleTypeahead } = useSelectTypeahead({
    options,
    isOpen,
    highlightedIndex,
    selectedIndex,
    resolvedDisabled,
    resolvedReadOnly,
    onHighlight: setHighlightedIndex,
    onSelectClosed: (matchedOption) => {
      setSelectedValue(matchedOption.value);
      onChange?.(matchedOption.value, matchedOption);
      onValueChange?.(matchedOption.value);
    },
  });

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
    positionSelectMenu(triggerRef.current, menuRef.current);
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

  const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || resolvedDisabled || resolvedReadOnly) {
      return;
    }

    if (isOpen) closeMenu();
    else openMenu('selected');
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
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
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) openMenu('selected');
      else setHighlightedIndex((prev) => findNextEnabledIndex(options, prev, 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) openMenu(selectedIndex >= 0 ? 'selected' : 'last');
      else {
        setHighlightedIndex((prev) =>
          prev < 0 ? findLastEnabledIndex(options) : findNextEnabledIndex(options, prev, -1)
        );
      }
      return;
    }

    if (event.key === 'Home' || event.key === 'PageUp') {
      event.preventDefault();
      if (!isOpen) openMenu('first');
      else setHighlightedIndex(findFirstEnabledIndex(options));
      return;
    }

    if (event.key === 'End' || event.key === 'PageDown') {
      event.preventDefault();
      if (!isOpen) openMenu('last');
      else setHighlightedIndex(findLastEnabledIndex(options));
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
          <SelectChevronIcon />
        </span>
      </button>

      {showClearButton ? (
        <button
          type="button"
          className="insrcl-select__clear"
          aria-label={clearLabel}
          onClick={handleClear}
        >
          <SelectClearIcon />
        </button>
      ) : null}

      {name !== undefined ? (
        <input type="hidden" name={name} value={selectedValue ?? ''} disabled={resolvedDisabled} />
      ) : null}

      {isOpen ? (
        <SelectMenu
          portalContainer={portalContainer}
          menuRef={menuRef}
          listboxId={listboxId}
          ariaLabel={ariaLabel}
          resolvedLabelledBy={resolvedLabelledBy}
          menuStyle={menuStyle}
          menuClassName={menuClassName}
          options={options}
          selectedValue={selectedValue}
          highlightedIndex={highlightedIndex}
          emptyMessage={emptyMessage}
          optionRefs={optionRefs}
          renderOption={renderOption}
          onHighlightIndex={setHighlightedIndex}
          onSelectOption={commitSelection}
        />
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';
