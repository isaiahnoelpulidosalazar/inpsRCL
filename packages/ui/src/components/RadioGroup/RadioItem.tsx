import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/cn';
import { useFormField } from '../FormField/FormFieldContext';
import { useRadioGroup, type RadioSize, type RadioTone } from './RadioGroupContext';

export interface RadioItemProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'onChange'
> {
  /** Unique option value representing this radio item within its `RadioGroup`. */
  value: string;
  /** Visible label text or node (alternative to `children`). */
  label?: ReactNode;
  /** Optional helper description linked via `aria-describedby`. */
  description?: ReactNode;
  /** Explicit checked override when rendered standalone outside `RadioGroup`. */
  checked?: boolean;
  /** Prevent changing selection while keeping the item focusable. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark radio item invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Size scale. Inherits from `RadioGroup` or `FormField`. */
  size?: RadioSize;
  /** Accent color tone. Inherits from `RadioGroup` or defaults to `'accent'`. */
  tone?: RadioTone;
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

export const RadioItem = forwardRef<HTMLButtonElement, RadioItemProps>(
  function RadioItem(props, ref) {
    const {
      id: idProp,
      value,
      label,
      description,
      children,
      checked: checkedProp,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      invalid: invalidProp,
      size: sizeProp,
      tone: toneProp,
      tabIndex: tabIndexProp,
      onClick,
      onFocus,
      className,
      style,
      'aria-checked': ariaChecked,
      'aria-describedby': ariaDescribedBy,
      'aria-disabled': ariaDisabled,
      'aria-invalid': ariaInvalid,
      'aria-readonly': ariaReadOnly,
      ...restProps
    } = props;

    const group = useRadioGroup();
    const field = useFormField();
    const reactId = useId();

    const resolvedId = idProp ?? `inpsrcl-radio-${reactId}`;
    const descriptionId = `${resolvedId}-description`;

    const resolvedDisabled =
      disabledProp ?? group?.disabled ?? (!group ? field?.disabled : undefined) ?? false;
    const resolvedReadOnly =
      readOnlyProp ?? group?.readOnly ?? (!group ? field?.readOnly : undefined) ?? false;
    const resolvedInvalid =
      invalidProp ?? group?.invalid ?? (!group ? field?.invalid : undefined) ?? false;
    const resolvedSize = sizeProp ?? group?.size ?? field?.size ?? 'md';
    const resolvedTone = toneProp ?? group?.tone ?? 'accent';

    const isChecked = checkedProp ?? (group ? group.value === value : false);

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

    const resolvedTabIndex =
      tabIndexProp ?? (resolvedDisabled ? -1 : group ? (group.activeValue === value ? 0 : -1) : 0);

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (event.defaultPrevented || resolvedDisabled) {
        return;
      }

      if (group) {
        group.setActiveValue(value);
        if (!resolvedReadOnly) {
          group.selectValue(value, event);
        }
      }
    };

    const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
      if (group && !resolvedDisabled) {
        group.setActiveValue(value);
      }
      onFocus?.(event);
    };

    return (
      <button
        ref={ref}
        id={resolvedId}
        type="button"
        role="radio"
        data-value={value}
        disabled={resolvedDisabled}
        tabIndex={resolvedTabIndex}
        aria-checked={ariaChecked ?? isChecked}
        aria-disabled={ariaDisabled ?? (resolvedDisabled ? true : undefined)}
        aria-readonly={ariaReadOnly ?? (resolvedReadOnly ? true : undefined)}
        aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
        aria-describedby={resolvedDescribedBy}
        onClick={handleClick}
        onFocus={handleFocus}
        style={style}
        className={cn(
          'inpsrcl-radio',
          `inpsrcl-radio--${resolvedSize}`,
          `inpsrcl-radio--${resolvedTone}`,
          isChecked && 'inpsrcl-radio--checked',
          resolvedInvalid && 'inpsrcl-radio--invalid',
          resolvedDisabled && 'inpsrcl-radio--disabled',
          resolvedReadOnly && 'inpsrcl-radio--readonly',
          className
        )}
        {...restProps}
      >
        <span className="inpsrcl-radio__control" aria-hidden="true">
          <span className="inpsrcl-radio__dot" />
        </span>

        {hasVisibleLabel || hasDescription ? (
          <span className="inpsrcl-radio__content">
            {hasVisibleLabel ? <span className="inpsrcl-radio__label">{visibleLabel}</span> : null}
            {hasDescription ? (
              <span id={descriptionId} className="inpsrcl-radio__description">
                {description}
              </span>
            ) : null}
          </span>
        ) : null}
      </button>
    );
  }
);

RadioItem.displayName = 'RadioItem';
