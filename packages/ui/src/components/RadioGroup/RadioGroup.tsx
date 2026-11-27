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
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { resolveSpaceValue, type SpacingPropValue } from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import {
  RadioGroupContext,
  type RadioGroupContextValue,
  type RadioSize,
  type RadioTone,
} from './RadioGroupContext';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type RadioGroupOrientation = 'vertical' | 'horizontal';

export interface RadioGroupProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'defaultValue'
> {
  /** Shared field name used when emitting a hidden form input for form submissions. */
  name?: string;
  /** Controlled selected radio value. */
  value?: string;
  /** Initial selected radio value for uncontrolled usage. */
  defaultValue?: string;
  /** Callback fired with the newly selected radio value. */
  onChange?: (value: string, event?: SyntheticEvent) => void;
  /** Optional visible group label linked via `aria-labelledby`. */
  label?: ReactNode;
  /** Stack or inline layout for child radio items. Defaults to `'vertical'`. */
  orientation?: RadioGroupOrientation;
  /** Spacing gap between child radio items (spacing token key or CSS length). */
  gap?: SpacingPropValue;
  /** Size scale propagated to child radio items. */
  size?: RadioSize;
  /** Accent color tone propagated to child radio items. */
  tone?: RadioTone;
  /** Disable all child radio items in the group. Defaults to `false`. */
  disabled?: boolean;
  /** Prevent value changes while keeping arrow-key roving focus active. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark the group invalid and propagate invalid styling to children. */
  invalid?: boolean;
  /** Mark the group as required (`aria-required="true"`). */
  required?: boolean;
  /** Wrap Arrow-key navigation from last to first item and vice versa. Defaults to `true`. */
  loop?: boolean;
}

const ENABLED_RADIO_SELECTOR = '[role="radio"]:not(:disabled):not([aria-disabled="true"])';

function getEnabledRadios(container: HTMLElement | null): HTMLElement[] {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll<HTMLElement>(ENABLED_RADIO_SELECTOR)).filter(
    (element) => element.getAttribute('aria-hidden') !== 'true'
  );
}

function syncRovingTabIndex(radios: HTMLElement[], activeRadio: HTMLElement | null): void {
  if (radios.length === 0) {
    return;
  }

  const target = activeRadio && radios.includes(activeRadio) ? activeRadio : radios[0];
  for (const radio of radios) {
    radio.tabIndex = radio === target ? 0 : -1;
  }
}

function mergeDescribedBy(a: string | undefined, b: string | undefined): string | undefined {
  const tokens: string[] = [];
  for (const source of [a, b]) {
    if (!source) continue;
    for (const part of source.trim().split(/\s+/)) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  function RadioGroup(props, forwardedRef) {
    const {
      name,
      value: valueProp,
      defaultValue,
      onChange,
      label,
      orientation = 'vertical',
      gap,
      size: sizeProp,
      tone,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      invalid: invalidProp,
      required: requiredProp,
      loop = true,
      role = 'radiogroup',
      className,
      style,
      onKeyDown,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      'aria-readonly': ariaReadOnly,
      children,
      ...restProps
    } = props;

    const field = useFormField();
    const reactId = useId();
    const labelId = `insrcl-radio-group-${reactId}-label`;

    const groupRef = useRef<HTMLDivElement>(null);
    const activeRadioRef = useRef<HTMLElement | null>(null);
    const combinedRef = useMemo(() => mergeRefs(groupRef, forwardedRef), [forwardedRef]);

    const [selectedValue, setSelectedValue] = useControllableState<string | undefined>({
      value: valueProp,
      defaultValue,
    });

    const [focusedValue, setFocusedValue] = useState<string | undefined>(selectedValue);

    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedSize = sizeProp ?? field?.size;

    const selectValue = useCallback(
      (nextValue: string, event?: SyntheticEvent) => {
        if (resolvedDisabled || resolvedReadOnly) {
          return;
        }
        setSelectedValue(nextValue);
        setFocusedValue(nextValue);
        if (nextValue !== selectedValue) {
          onChange?.(nextValue, event);
        }
      },
      [onChange, resolvedDisabled, resolvedReadOnly, selectedValue, setSelectedValue]
    );

    useIsomorphicLayoutEffect(() => {
      const radios = getEnabledRadios(groupRef.current);
      if (radios.length === 0) {
        activeRadioRef.current = null;
        return;
      }

      const activeElement =
        typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
      const focusedRadio =
        activeElement && radios.includes(activeElement) ? activeElement : undefined;
      const selectedRadio =
        selectedValue !== undefined
          ? radios.find((radio) => radio.dataset.value === selectedValue)
          : undefined;
      const previousRadio =
        activeRadioRef.current && radios.includes(activeRadioRef.current)
          ? activeRadioRef.current
          : undefined;

      const resolved = focusedRadio ?? selectedRadio ?? previousRadio ?? radios[0];
      activeRadioRef.current = resolved;
      syncRovingTabIndex(radios, resolved);
    }, [children, focusedValue, resolvedDisabled, selectedValue]);

    const activeValue = focusedValue ?? selectedValue;

    const handleKeyDown = useCallback(
      (event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);

        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
          return;
        }

        const isNextKey = event.key === 'ArrowDown' || event.key === 'ArrowRight';
        const isPrevKey = event.key === 'ArrowUp' || event.key === 'ArrowLeft';
        const isHomeKey = event.key === 'Home';
        const isEndKey = event.key === 'End';

        if (!isNextKey && !isPrevKey && !isHomeKey && !isEndKey) {
          return;
        }

        const radios = getEnabledRadios(groupRef.current);
        if (radios.length === 0) {
          return;
        }

        const target = event.target as HTMLElement | null;
        const currentIndex = target ? radios.indexOf(target) : -1;
        if (currentIndex === -1) {
          return;
        }

        let nextIndex = currentIndex;
        if (isNextKey) {
          if (currentIndex === radios.length - 1) {
            nextIndex = loop ? 0 : currentIndex;
          } else {
            nextIndex = currentIndex + 1;
          }
        } else if (isPrevKey) {
          if (currentIndex === 0) {
            nextIndex = loop ? radios.length - 1 : currentIndex;
          } else {
            nextIndex = currentIndex - 1;
          }
        } else if (isHomeKey) {
          nextIndex = 0;
        } else if (isEndKey) {
          nextIndex = radios.length - 1;
        }

        const nextRadio = radios[nextIndex];
        if (!nextRadio) {
          return;
        }

        event.preventDefault();
        activeRadioRef.current = nextRadio;
        syncRovingTabIndex(radios, nextRadio);

        const nextValue = nextRadio.dataset.value;
        if (nextValue !== undefined) {
          setFocusedValue(nextValue);
          if (!resolvedReadOnly) {
            selectValue(nextValue, event);
          }
        }
        nextRadio.focus();
      },
      [loop, onKeyDown, resolvedReadOnly, selectValue]
    );

    const contextValue = useMemo<RadioGroupContextValue>(
      () => ({
        name,
        value: selectedValue,
        activeValue,
        disabled: resolvedDisabled,
        readOnly: resolvedReadOnly,
        invalid: resolvedInvalid,
        size: resolvedSize,
        tone,
        selectValue,
        setActiveValue: setFocusedValue,
      }),
      [
        activeValue,
        name,
        resolvedDisabled,
        resolvedInvalid,
        resolvedReadOnly,
        resolvedSize,
        selectValue,
        selectedValue,
        tone,
      ]
    );

    const hasLabel = label !== undefined && label !== null && label !== false;
    const resolvedLabelledBy =
      ariaLabelledBy ?? (hasLabel ? labelId : !ariaLabel ? field?.labelId : undefined);
    const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);

    const resolvedGap = resolveSpaceValue(gap);
    const mergedStyle: CSSProperties | undefined =
      resolvedGap !== undefined
        ? ({
            '--insrcl-radio-group-gap': resolvedGap,
            ...style,
          } as CSSProperties)
        : style;

    return (
      <RadioGroupContext.Provider value={contextValue}>
        <div
          ref={combinedRef}
          role={role}
          aria-orientation={orientation}
          aria-label={ariaLabel}
          aria-labelledby={resolvedLabelledBy}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
          aria-required={ariaRequired ?? (resolvedRequired ? true : undefined)}
          aria-disabled={resolvedDisabled ? true : undefined}
          aria-readonly={ariaReadOnly ?? (resolvedReadOnly ? true : undefined)}
          onKeyDown={handleKeyDown}
          style={mergedStyle}
          className={cn(
            'insrcl-radio-group',
            `insrcl-radio-group--${orientation}`,
            resolvedInvalid && 'insrcl-radio-group--invalid',
            resolvedDisabled && 'insrcl-radio-group--disabled',
            className
          )}
          {...restProps}
        >
          {hasLabel ? (
            <span id={labelId} className="insrcl-radio-group__label">
              {label}
            </span>
          ) : null}
          {name !== undefined ? (
            <input
              type="hidden"
              name={name}
              value={selectedValue ?? ''}
              disabled={resolvedDisabled}
            />
          ) : null}
          <div className="insrcl-radio-group__items">{children}</div>
        </div>
      </RadioGroupContext.Provider>
    );
  }
);

RadioGroup.displayName = 'RadioGroup';
