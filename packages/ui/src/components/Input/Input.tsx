import {
  forwardRef,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';

export type InputSize = 'sm' | 'md' | 'lg';

export type InputVariant = 'outline' | 'filled' | 'underline';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> {
  /** Control height and typography scale. Inherits from `FormField` when omitted. */
  size?: InputSize;
  /** Visual surface treatment. Defaults to `'outline'`. */
  variant?: InputVariant;
  /** Mark the input invalid and set `aria-invalid="true"`. Inherits from `FormField`. */
  invalid?: boolean;
  /** Stretch input container to `100%` width. Defaults to `true`. */
  fullWidth?: boolean;
  /** Attached addon cap rendered outside the left side of the input border. */
  leftAddon?: ReactNode;
  /** Attached addon cap rendered outside the right side of the input border. */
  rightAddon?: ReactNode;
  /** Inline prefix icon or label rendered inside the left side of the input field. */
  prefix?: ReactNode;
  /** Inline suffix icon or label rendered inside the right side of the input field. */
  suffix?: ReactNode;
  /** Render an accessible clear button when the input has a non-empty value. */
  clearable?: boolean;
  /** Accessible `aria-label` for the clear button. Defaults to `'Clear input'`. */
  clearLabel?: string;
  /** Callback fired when the clear button is activated. */
  onClear?: () => void;
  /** Native HTML `size` attribute (character width) when needed. */
  htmlSize?: number;
  /** Optional class name applied directly to the inner `<input>` element. */
  inputClassName?: string;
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

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(props, ref) {
  const {
    id: idProp,
    size: sizeProp,
    variant = 'outline',
    invalid: invalidProp,
    fullWidth = true,
    leftAddon,
    rightAddon,
    prefix,
    suffix,
    clearable = false,
    clearLabel = 'Clear input',
    onClear,
    htmlSize,
    disabled: disabledProp,
    readOnly: readOnlyProp,
    required: requiredProp,
    value,
    defaultValue,
    onChange,
    className,
    inputClassName,
    style,
    type = 'text',
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    ...restProps
  } = props;

  const field = useFormField();
  const internalInputRef = useRef<HTMLInputElement>(null);

  const isControlled = value !== undefined;
  const [uncontrolledHasValue, setUncontrolledHasValue] = useState<boolean>(() => {
    if (defaultValue === undefined || defaultValue === null) {
      return false;
    }
    return String(defaultValue).length > 0;
  });

  const hasValue = isControlled ? String(value ?? '').length > 0 : uncontrolledHasValue;

  const resolvedId = idProp ?? field?.id;
  const resolvedSize = sizeProp ?? field?.size ?? 'md';
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;

  const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);
  const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);
  const resolvedAriaRequired = ariaRequired ?? (resolvedRequired ? true : undefined);

  const hasLeftAddon = leftAddon !== undefined && leftAddon !== null && leftAddon !== false;
  const hasRightAddon = rightAddon !== undefined && rightAddon !== null && rightAddon !== false;
  const hasPrefix = prefix !== undefined && prefix !== null && prefix !== false;
  const hasSuffix = suffix !== undefined && suffix !== null && suffix !== false;
  const showClearButton = clearable && hasValue && !resolvedDisabled && !resolvedReadOnly;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) {
      setUncontrolledHasValue(event.target.value.length > 0);
    }
    onChange?.(event);
  };

  const handleClear = () => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }

    const inputEl = internalInputRef.current;
    if (inputEl) {
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      if (valueSetter) {
        valueSetter.call(inputEl, '');
      } else {
        inputEl.value = '';
      }
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.focus();
    }

    if (!isControlled) {
      setUncontrolledHasValue(false);
    }

    onClear?.();
  };

  return (
    <div
      style={style}
      className={cn(
        'inpsrcl-input-group',
        `inpsrcl-input-group--${resolvedSize}`,
        `inpsrcl-input-group--${variant}`,
        fullWidth && 'inpsrcl-input-group--full-width',
        resolvedInvalid && 'inpsrcl-input-group--invalid',
        resolvedDisabled && 'inpsrcl-input-group--disabled',
        hasLeftAddon && 'inpsrcl-input-group--has-left-addon',
        hasRightAddon && 'inpsrcl-input-group--has-right-addon',
        className
      )}
    >
      {hasLeftAddon ? (
        <span className="inpsrcl-input-addon inpsrcl-input-addon--left">{leftAddon}</span>
      ) : null}

      <div
        className={cn(
          'inpsrcl-input-field',
          resolvedDisabled && 'inpsrcl-input-field--disabled',
          resolvedInvalid && 'inpsrcl-input-field--invalid'
        )}
      >
        {hasPrefix ? (
          <span className="inpsrcl-input-affix inpsrcl-input-affix--prefix">{prefix}</span>
        ) : null}

        <input
          ref={mergeRefs(internalInputRef, ref)}
          id={resolvedId}
          type={type}
          size={htmlSize}
          value={value}
          defaultValue={defaultValue}
          disabled={resolvedDisabled}
          readOnly={resolvedReadOnly}
          required={resolvedRequired}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={resolvedAriaInvalid}
          aria-required={resolvedAriaRequired}
          onChange={handleChange}
          className={cn('inpsrcl-input', inputClassName)}
          {...restProps}
        />

        {showClearButton ? (
          <button
            type="button"
            className="inpsrcl-input-clear"
            aria-label={clearLabel}
            onClick={handleClear}
          >
            <svg
              className="inpsrcl-input-clear-icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        ) : null}

        {hasSuffix ? (
          <span className="inpsrcl-input-affix inpsrcl-input-affix--suffix">{suffix}</span>
        ) : null}
      </div>

      {hasRightAddon ? (
        <span className="inpsrcl-input-addon inpsrcl-input-addon--right">{rightAddon}</span>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
