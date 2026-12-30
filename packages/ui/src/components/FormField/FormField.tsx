import {
  Fragment,
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
  useMemo,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/cn';
import {
  FormFieldContext,
  type FormFieldContextValue,
  type FormFieldControlProps,
  type FormFieldOrientation,
  type FormFieldSize,
} from './FormFieldContext';

export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Explicit base ID for the control (`label`, `hint`, and `error` IDs derive from it). */
  id?: string;
  /** Visible `<label>` content associated with the wrapped form control via `htmlFor`. */
  label?: ReactNode;
  /** Optional secondary content aligned beside the label (e.g., character count or status). */
  labelAside?: ReactNode;
  /** Helper text linked to the control via `aria-describedby`. */
  hint?: ReactNode;
  /** Validation error message linked via `aria-describedby` and announced with `role="alert"`. */
  error?: ReactNode;
  /** Mark the field invalid even when `error` message is omitted. Defaults to `Boolean(error)`. */
  invalid?: boolean;
  /** Mark the field required, display a required indicator, and set `aria-required="true"`. */
  required?: boolean;
  /** Custom required indicator glyph or node. Defaults to `'*'`. */
  requiredIndicator?: ReactNode;
  /** Disable the wrapped form control and dim the label. Defaults to `false`. */
  disabled?: boolean;
  /** Propagate read-only state to the wrapped control and context. Defaults to `false`. */
  readOnly?: boolean;
  /** Label typography scale and context size hint. Defaults to `'md'`. */
  size?: FormFieldSize;
  /** Layout arrangement between label and control. Defaults to `'vertical'`. */
  orientation?: FormFieldOrientation;
  /** Preserve vertical message space when no hint or error is present to avoid layout shift. */
  reserveMessageSpace?: boolean;
  /** Control node or render-prop function receiving generated accessibility attributes. */
  children: ReactNode | ((controlProps: FormFieldControlProps) => ReactNode);
}

const FORM_CONTROL_TAGS = new Set(['input', 'select', 'textarea']);

function hasRenderableContent(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false && node !== '';
}

function mergeDescribedBy(existing: unknown, generated: string | undefined): string | undefined {
  const parts: string[] = [];
  for (const source of [typeof existing === 'string' ? existing : undefined, generated]) {
    if (!source) continue;
    for (const token of source.trim().split(/\s+/)) {
      if (token && !parts.includes(token)) {
        parts.push(token);
      }
    }
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
}

export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(function FormField(props, ref) {
  const {
    id: idProp,
    label,
    labelAside,
    hint,
    error,
    invalid: invalidProp,
    required = false,
    requiredIndicator = '*',
    disabled = false,
    readOnly = false,
    size = 'md',
    orientation = 'vertical',
    reserveMessageSpace = false,
    className,
    children,
    ...restProps
  } = props;

  const reactId = useId();
  const childElementId =
    typeof children !== 'function' &&
    isValidElement<{ id?: unknown }>(children) &&
    typeof children.props.id === 'string'
      ? children.props.id
      : undefined;

  const controlId = idProp ?? childElementId ?? `inpsrcl-field-${reactId}`;
  const labelId = `${controlId}-label`;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;

  const hasLabel = hasRenderableContent(label);
  const hasAside = hasRenderableContent(labelAside);
  const hasHint = hasRenderableContent(hint);
  const hasError = hasRenderableContent(error);
  const isInvalid = invalidProp ?? hasError;

  const describedBy =
    [hasError ? errorId : null, hasHint ? hintId : null].filter(Boolean).join(' ') || undefined;

  const controlProps = useMemo<FormFieldControlProps>(
    () => ({
      id: controlId,
      'aria-describedby': describedBy,
      'aria-invalid': isInvalid ? true : undefined,
      'aria-required': required ? true : undefined,
      disabled: disabled ? true : undefined,
      required: required ? true : undefined,
      readOnly: readOnly ? true : undefined,
    }),
    [controlId, describedBy, isInvalid, required, disabled, readOnly]
  );

  const contextValue = useMemo<FormFieldContextValue>(
    () => ({
      id: controlId,
      labelId,
      hintId,
      errorId,
      describedBy,
      invalid: isInvalid,
      required,
      disabled,
      readOnly,
      size,
      hasHint,
      hasError,
    }),
    [
      controlId,
      labelId,
      hintId,
      errorId,
      describedBy,
      isInvalid,
      required,
      disabled,
      readOnly,
      size,
      hasHint,
      hasError,
    ]
  );

  const renderControl = (): ReactNode => {
    if (typeof children === 'function') {
      return children(controlProps);
    }

    if (isValidElement(children) && children.type !== Fragment) {
      const isFormControlElement =
        typeof children.type !== 'string' || FORM_CONTROL_TAGS.has(children.type);

      if (!isFormControlElement) {
        return children;
      }

      const childProps = children.props as Record<string, unknown>;
      const clonedProps: Record<string, unknown> = {
        id: childProps.id ?? controlId,
        'aria-describedby': mergeDescribedBy(childProps['aria-describedby'], describedBy),
      };

      if (childProps['aria-invalid'] !== undefined || isInvalid) {
        clonedProps['aria-invalid'] = childProps['aria-invalid'] ?? (isInvalid ? true : undefined);
      }
      if (childProps['aria-required'] !== undefined || required) {
        clonedProps['aria-required'] = childProps['aria-required'] ?? (required ? true : undefined);
      }
      if (disabled && childProps.disabled === undefined) {
        clonedProps.disabled = true;
      }
      if (required && childProps.required === undefined) {
        clonedProps.required = true;
      }
      if (readOnly && childProps.readOnly === undefined) {
        clonedProps.readOnly = true;
      }

      return cloneElement(children as ReactElement<Record<string, unknown>>, clonedProps);
    }

    return children;
  };

  const showHeader = hasLabel || hasAside;
  const showMessages = hasError || hasHint || reserveMessageSpace;

  return (
    <FormFieldContext.Provider value={contextValue}>
      <div
        ref={ref}
        className={cn(
          'inpsrcl-form-field',
          `inpsrcl-form-field--${size}`,
          `inpsrcl-form-field--${orientation}`,
          isInvalid && 'inpsrcl-form-field--invalid',
          disabled && 'inpsrcl-form-field--disabled',
          required && 'inpsrcl-form-field--required',
          reserveMessageSpace && 'inpsrcl-form-field--reserve-space',
          className
        )}
        {...restProps}
      >
        {showHeader ? (
          <div className="inpsrcl-form-field__header">
            {hasLabel ? (
              <label id={labelId} htmlFor={controlId} className="inpsrcl-form-field__label">
                <span>{label}</span>
                {required && requiredIndicator !== false && requiredIndicator !== null ? (
                  <span className="inpsrcl-form-field__required" aria-hidden="true">
                    {requiredIndicator}
                  </span>
                ) : null}
              </label>
            ) : null}
            {hasAside ? <span className="inpsrcl-form-field__aside">{labelAside}</span> : null}
          </div>
        ) : null}

        <div className="inpsrcl-form-field__control">{renderControl()}</div>

        {showMessages ? (
          <div className="inpsrcl-form-field__messages">
            {hasError ? (
              <p id={errorId} role="alert" className="inpsrcl-form-field__error">
                {error}
              </p>
            ) : null}
            {hasHint ? (
              <p id={hintId} className="inpsrcl-form-field__hint">
                {hint}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </FormFieldContext.Provider>
  );
});

FormField.displayName = 'FormField';
