import {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { resolveSpaceValue, type SpacingPropValue } from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { useFormField } from '../FormField/FormFieldContext';
import {
  CheckboxGroupContext,
  type CheckboxGroupContextValue,
  type CheckboxSize,
  type CheckboxTone,
} from './CheckboxGroupContext';

export type CheckboxGroupOrientation = 'vertical' | 'horizontal';

export interface CheckboxGroupProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'defaultValue'
> {
  /** Shared HTML `name` attribute applied to child checkboxes. */
  name?: string;
  /** Controlled array of checked checkbox values. */
  value?: ReadonlyArray<string>;
  /** Initial checked values array for uncontrolled usage. Defaults to `[]`. */
  defaultValue?: ReadonlyArray<string>;
  /** Callback fired with the updated array of selected values. */
  onChange?: (values: string[]) => void;
  /** Optional visible group label linked via `aria-labelledby`. */
  label?: ReactNode;
  /** Stack or inline layout for child checkboxes. Defaults to `'vertical'`. */
  orientation?: CheckboxGroupOrientation;
  /** Spacing gap between child checkboxes (spacing token key or CSS length). */
  gap?: SpacingPropValue;
  /** Size scale propagated to child checkboxes. */
  size?: CheckboxSize;
  /** Color tone propagated to child checkboxes. */
  tone?: CheckboxTone;
  /** Disable all child checkboxes in the group. Defaults to `false`. */
  disabled?: boolean;
  /** Prevent toggling while keeping checkboxes focusable. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark the group invalid and propagate invalid styling to children. */
  invalid?: boolean;
  /** Mark the group as required (`aria-required="true"`). */
  required?: boolean;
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

export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(
  function CheckboxGroup(props, ref) {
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
      className,
      style,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      children,
      ...restProps
    } = props;

    const field = useFormField();
    const reactId = useId();
    const labelId = `inpsrcl-checkbox-group-${reactId}-label`;

    const [selectedValues, setSelectedValues] = useControllableState<ReadonlyArray<string>>({
      value: valueProp,
      defaultValue: defaultValue ?? [],
      onChange: (next) => {
        onChange?.([...next]);
      },
    });

    const resolvedValues = useMemo(() => selectedValues ?? [], [selectedValues]);

    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedSize = sizeProp ?? field?.size;

    const toggleValue = useCallback(
      (itemValue: string, nextChecked: boolean) => {
        setSelectedValues((prev = []) => {
          const exists = prev.includes(itemValue);
          if (nextChecked && !exists) {
            return [...prev, itemValue];
          }
          if (!nextChecked && exists) {
            return prev.filter((item) => item !== itemValue);
          }
          return prev;
        });
      },
      [setSelectedValues]
    );

    const contextValue = useMemo<CheckboxGroupContextValue>(
      () => ({
        name,
        value: resolvedValues,
        disabled: resolvedDisabled,
        readOnly: resolvedReadOnly,
        invalid: resolvedInvalid,
        size: resolvedSize,
        tone,
        toggleValue,
      }),
      [
        name,
        resolvedValues,
        resolvedDisabled,
        resolvedReadOnly,
        resolvedInvalid,
        resolvedSize,
        tone,
        toggleValue,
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
            '--inpsrcl-checkbox-group-gap': resolvedGap,
            ...style,
          } as CSSProperties)
        : style;

    return (
      <CheckboxGroupContext.Provider value={contextValue}>
        <div
          ref={ref}
          role="group"
          aria-label={ariaLabel}
          aria-labelledby={resolvedLabelledBy}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
          aria-required={ariaRequired ?? (resolvedRequired ? true : undefined)}
          aria-disabled={resolvedDisabled ? true : undefined}
          style={mergedStyle}
          className={cn(
            'inpsrcl-checkbox-group',
            `inpsrcl-checkbox-group--${orientation}`,
            resolvedInvalid && 'inpsrcl-checkbox-group--invalid',
            resolvedDisabled && 'inpsrcl-checkbox-group--disabled',
            className
          )}
          {...restProps}
        >
          {hasLabel ? (
            <span id={labelId} className="inpsrcl-checkbox-group__label">
              {label}
            </span>
          ) : null}
          <div className="inpsrcl-checkbox-group__items">{children}</div>
        </div>
      </CheckboxGroupContext.Provider>
    );
  }
);

CheckboxGroup.displayName = 'CheckboxGroup';
