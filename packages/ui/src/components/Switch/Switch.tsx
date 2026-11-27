import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { useFormField } from '../FormField/FormFieldContext';

export type SwitchSize = 'sm' | 'md' | 'lg';

export type SwitchTone = 'accent' | 'neutral' | 'success' | 'danger';

export type SwitchLabelPlacement = 'end' | 'start';

export type SwitchLabelAlign = 'center' | 'start';

export interface SwitchProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange' | 'defaultChecked'
> {
  /** Controlled toggled state. */
  checked?: boolean;
  /** Initial toggled state for uncontrolled usage. Defaults to `false`. */
  defaultChecked?: boolean;
  /** Callback fired with the next boolean toggled state on user interaction. */
  onCheckedChange?: (checked: boolean, event: SyntheticEvent) => void;
  /** Alias callback fired with the next boolean toggled state on user interaction. */
  onChange?: (checked: boolean, event: SyntheticEvent) => void;
  /** Field name used when emitting a hidden form input while checked. */
  name?: string;
  /** Submitted form value when checked. Defaults to `'on'`. */
  value?: string;
  /** Visible label text or node (alternative to `children`). */
  label?: ReactNode;
  /** Optional helper description linked via `aria-describedby`. */
  description?: ReactNode;
  /** Place the label after (`'end'`) or before (`'start'`) the switch track. Defaults to `'end'`. */
  labelPlacement?: SwitchLabelPlacement;
  /** Vertical alignment between the switch control and label block. Defaults to `'center'`. */
  labelAlign?: SwitchLabelAlign;
  /** Stretch row width to `100%` with space-between alignment. Defaults to `false`. */
  fullWidth?: boolean;
  /** Switch track and label size scale. Inherits from `FormField` or defaults to `'md'`. */
  size?: SwitchSize;
  /** Color tone when checked. Defaults to `'accent'`. */
  tone?: SwitchTone;
  /** Mark switch invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Prevent toggling while keeping the switch focusable. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark switch as required (`aria-required="true"`). */
  required?: boolean;
  /** Optional icon or indicator rendered inside the thumb when checked. */
  checkedIcon?: ReactNode;
  /** Optional icon or indicator rendered inside the thumb when unchecked. */
  uncheckedIcon?: ReactNode;
  /** Optional class name applied directly to the `<button role="switch">` element. */
  controlClassName?: string;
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

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(props, ref) {
  const {
    id: idProp,
    name,
    value = 'on',
    checked: checkedProp,
    defaultChecked = false,
    onCheckedChange,
    onChange,
    onClick,
    onKeyDown,
    label,
    description,
    children,
    labelPlacement = 'end',
    labelAlign,
    fullWidth = false,
    size: sizeProp,
    tone = 'accent',
    invalid: invalidProp,
    disabled: disabledProp,
    readOnly: readOnlyProp,
    required: requiredProp,
    checkedIcon,
    uncheckedIcon,
    className,
    controlClassName,
    style,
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

  const [checkedState, setCheckedState] = useControllableState<boolean>({
    value: checkedProp,
    defaultValue: defaultChecked,
  });

  const isChecked = Boolean(checkedState);

  const resolvedId = idProp ?? field?.id ?? `insrcl-switch-${reactId}`;
  const labelId = `${resolvedId}-label`;
  const descriptionId = `${resolvedId}-description`;

  const resolvedSize = sizeProp ?? field?.size ?? 'md';
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;

  const visibleLabel = children ?? label;
  const hasVisibleLabel =
    visibleLabel !== undefined && visibleLabel !== null && visibleLabel !== false;
  const hasDescription =
    description !== undefined &&
    description !== null &&
    description !== false &&
    description !== '';

  const resolvedLabelAlign: SwitchLabelAlign = labelAlign ?? (hasDescription ? 'start' : 'center');

  const resolvedLabelledBy =
    ariaLabelledBy ?? (hasVisibleLabel ? labelId : !ariaLabel ? field?.labelId : undefined);
  const resolvedDescribedBy = mergeDescribedBy(
    ariaDescribedBy,
    field?.describedBy,
    hasDescription ? descriptionId : undefined
  );

  const toggleSwitch = (event: SyntheticEvent) => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }
    const nextChecked = !isChecked;
    setCheckedState(nextChecked);
    onCheckedChange?.(nextChecked, event);
    onChange?.(nextChecked, event);
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }
    toggleSwitch(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) {
      return;
    }

    if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter') {
      event.preventDefault();
      toggleSwitch(event);
    }
  };

  const thumbIcon = isChecked ? checkedIcon : uncheckedIcon;

  return (
    <div
      style={style}
      className={cn(
        'insrcl-switch',
        `insrcl-switch--${resolvedSize}`,
        `insrcl-switch--${tone}`,
        `insrcl-switch--label-${labelPlacement}`,
        `insrcl-switch--align-${resolvedLabelAlign}`,
        fullWidth && 'insrcl-switch--full-width',
        isChecked && 'insrcl-switch--checked',
        resolvedInvalid && 'insrcl-switch--invalid',
        resolvedDisabled && 'insrcl-switch--disabled',
        resolvedReadOnly && 'insrcl-switch--readonly',
        className
      )}
    >
      <button
        ref={ref}
        id={resolvedId}
        type="button"
        role="switch"
        disabled={resolvedDisabled}
        aria-checked={isChecked}
        aria-label={ariaLabel}
        aria-labelledby={resolvedLabelledBy}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
        aria-required={ariaRequired ?? (resolvedRequired ? true : undefined)}
        aria-readonly={ariaReadOnly ?? (resolvedReadOnly ? true : undefined)}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={cn('insrcl-switch__control', controlClassName)}
        {...restProps}
      >
        <span className="insrcl-switch__thumb" aria-hidden="true">
          {thumbIcon ?? null}
        </span>
      </button>

      {name !== undefined && isChecked ? (
        <input type="hidden" name={name} value={value} disabled={resolvedDisabled} />
      ) : null}

      {hasVisibleLabel || hasDescription ? (
        <span className="insrcl-switch__content">
          {hasVisibleLabel ? (
            <label id={labelId} htmlFor={resolvedId} className="insrcl-switch__label">
              {visibleLabel}
            </label>
          ) : null}
          {hasDescription ? (
            <span id={descriptionId} className="insrcl-switch__description">
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
});

Switch.displayName = 'Switch';
