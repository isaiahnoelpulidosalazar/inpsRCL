import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type InputHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import { useCheckboxGroup, type CheckboxSize, type CheckboxTone } from './CheckboxGroupContext';

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'type' | 'value'
> {
  /** Controlled checked state. */
  checked?: boolean;
  /** Initial checked state for uncontrolled usage. */
  defaultChecked?: boolean;
  /** Visually and semantically mark the checkbox as mixed/indeterminate (`aria-checked="mixed"`). */
  indeterminate?: boolean;
  /** Option value used when rendered inside a `CheckboxGroup`. */
  value?: string;
  /** Visible label text or node (alternative to `children`). */
  label?: ReactNode;
  /** Optional helper description rendered below the checkbox label. */
  description?: ReactNode;
  /** Checkbox box and label size scale. Inherits from `CheckboxGroup` or `FormField`. */
  size?: CheckboxSize;
  /** Accent color tone. Defaults to `'accent'`. */
  tone?: CheckboxTone;
  /** Mark checkbox invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Callback fired with the next boolean checked state on user interaction. */
  onCheckedChange?: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
  /** Optional class name applied directly to the underlying `<input>` element. */
  inputClassName?: string;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(props, ref) {
  const {
    id: idProp,
    name: nameProp,
    value,
    checked: checkedProp,
    defaultChecked,
    indeterminate = false,
    label,
    description,
    children,
    size: sizeProp,
    tone: toneProp,
    invalid: invalidProp,
    disabled: disabledProp,
    readOnly: readOnlyProp,
    required: requiredProp,
    onChange,
    onCheckedChange,
    onClick,
    className,
    inputClassName,
    style,
    'aria-checked': ariaChecked,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    ...restProps
  } = props;

  const group = useCheckboxGroup();
  const field = useFormField();
  const reactId = useId();
  const internalRef = useRef<HTMLInputElement>(null);

  const isGrouped = Boolean(group && value !== undefined && checkedProp === undefined);

  const [standaloneChecked, setStandaloneChecked] = useControllableState<boolean>({
    value: checkedProp,
    defaultValue: defaultChecked ?? false,
  });

  const isChecked = isGrouped ? group!.value.includes(value!) : Boolean(standaloneChecked);

  const resolvedId = idProp ?? (!group ? field?.id : undefined) ?? `insrcl-checkbox-${reactId}`;
  const descriptionId = `${resolvedId}-description`;

  const resolvedName = nameProp ?? group?.name;
  const resolvedSize = sizeProp ?? group?.size ?? field?.size ?? 'md';
  const resolvedTone = toneProp ?? group?.tone ?? 'accent';
  const resolvedInvalid =
    invalidProp ?? group?.invalid ?? (!group ? field?.invalid : undefined) ?? false;
  const resolvedDisabled =
    disabledProp ?? group?.disabled ?? (!group ? field?.disabled : undefined) ?? false;
  const resolvedReadOnly =
    readOnlyProp ?? group?.readOnly ?? (!group ? field?.readOnly : undefined) ?? false;
  const resolvedRequired = requiredProp ?? (!group ? field?.required : undefined) ?? false;

  const visibleLabel = children ?? label;
  const hasVisibleLabel =
    visibleLabel !== undefined && visibleLabel !== null && visibleLabel !== false;
  const hasDescription =
    description !== undefined &&
    description !== null &&
    description !== false &&
    description !== '';

  const resolvedDescribedBy = mergeDescribedBy(
    ariaDescribedBy,
    !group ? field?.describedBy : undefined,
    hasDescription ? descriptionId : undefined
  );

  useIsomorphicLayoutEffect(() => {
    if (internalRef.current) {
      internalRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate, isChecked]);

  const handleClick = (event: MouseEvent<HTMLInputElement>) => {
    if (resolvedReadOnly && internalRef.current) {
      internalRef.current.indeterminate = indeterminate;
    }
    onClick?.(event);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (resolvedDisabled || resolvedReadOnly) {
      if (internalRef.current) {
        internalRef.current.indeterminate = indeterminate;
      }
      return;
    }

    const nextChecked = event.target.checked;

    if (isGrouped && value !== undefined) {
      group!.toggleValue(value, nextChecked, event);
    } else {
      setStandaloneChecked(nextChecked);
    }

    onCheckedChange?.(nextChecked, event);
    onChange?.(event);
  };

  return (
    <label
      htmlFor={resolvedId}
      style={style}
      className={cn(
        'insrcl-checkbox',
        `insrcl-checkbox--${resolvedSize}`,
        `insrcl-checkbox--${resolvedTone}`,
        isChecked && 'insrcl-checkbox--checked',
        indeterminate && 'insrcl-checkbox--indeterminate',
        resolvedInvalid && 'insrcl-checkbox--invalid',
        resolvedDisabled && 'insrcl-checkbox--disabled',
        resolvedReadOnly && 'insrcl-checkbox--readonly',
        className
      )}
    >
      <input
        ref={mergeRefs(internalRef, ref)}
        id={resolvedId}
        type="checkbox"
        name={resolvedName}
        value={value}
        checked={isChecked}
        disabled={resolvedDisabled}
        readOnly={resolvedReadOnly}
        required={resolvedRequired}
        aria-checked={ariaChecked ?? (indeterminate ? 'mixed' : undefined)}
        aria-readonly={resolvedReadOnly ? true : undefined}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
        aria-required={ariaRequired ?? (resolvedRequired ? true : undefined)}
        onClick={handleClick}
        onChange={handleChange}
        className={cn('insrcl-checkbox__input', inputClassName)}
        {...restProps}
      />

      <span className="insrcl-checkbox__control" aria-hidden="true">
        {indeterminate ? (
          <svg
            key="mixed"
            className="insrcl-checkbox__icon insrcl-checkbox__icon--mixed"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            focusable="false"
          >
            <path d="M3.5 8h9" />
          </svg>
        ) : isChecked ? (
          <svg
            key="checked"
            className="insrcl-checkbox__icon insrcl-checkbox__icon--check"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            <path d="M3.5 8.5l3 3 6-6.5" />
          </svg>
        ) : null}
      </span>

      {hasVisibleLabel || hasDescription ? (
        <span className="insrcl-checkbox__content">
          {hasVisibleLabel ? <span className="insrcl-checkbox__label">{visibleLabel}</span> : null}
          {hasDescription ? (
            <span id={descriptionId} className="insrcl-checkbox__description">
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
});

Checkbox.displayName = 'Checkbox';
