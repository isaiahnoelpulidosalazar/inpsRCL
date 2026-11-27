import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';

export type TextareaSize = 'sm' | 'md' | 'lg';

export type TextareaVariant = 'outline' | 'filled';

export type TextareaResize = 'none' | 'vertical' | 'horizontal' | 'both';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Padding and typography scale. Inherits from `FormField` when omitted. */
  size?: TextareaSize;
  /** Visual surface treatment. Defaults to `'outline'`. */
  variant?: TextareaVariant;
  /** Mark the textarea invalid and set `aria-invalid="true"`. Inherits from `FormField`. */
  invalid?: boolean;
  /** Stretch textarea wrapper to `100%` width. Defaults to `true`. */
  fullWidth?: boolean;
  /** Automatically grow/shrink textarea height to fit its content. Defaults to `false`. */
  autoResize?: boolean;
  /** CSS resize handle behavior. Defaults to `'none'` when `autoResize` is `true`, otherwise `'vertical'`. */
  resize?: TextareaResize;
  /** Maximum height cap (number in `px` or CSS length), useful alongside `autoResize`. */
  maxHeight?: number | string;
  /** Show character counter below the textarea. Defaults to `true` when `maxLength` is set. */
  showCount?: boolean;
  /** Custom formatter for the character counter readout. */
  formatCount?: (count: number, maxLength?: number) => ReactNode;
  /** Optional class name applied directly to the inner `<textarea>` element. */
  textareaClassName?: string;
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

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(props, ref) {
    const {
      id: idProp,
      size: sizeProp,
      variant = 'outline',
      invalid: invalidProp,
      fullWidth = true,
      autoResize = false,
      resize: resizeProp,
      maxHeight,
      showCount: showCountProp,
      formatCount,
      rows = 3,
      maxLength,
      value,
      defaultValue,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      required: requiredProp,
      onChange,
      className,
      textareaClassName,
      style,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      ...restProps
    } = props;

    const field = useFormField();
    const internalRef = useRef<HTMLTextAreaElement>(null);
    const reactId = useId();

    const isControlled = value !== undefined;
    const [uncontrolledLength, setUncontrolledLength] = useState<number>(() => {
      if (defaultValue === undefined || defaultValue === null) {
        return 0;
      }
      return String(defaultValue).length;
    });

    const charCount = isControlled ? String(value ?? '').length : uncontrolledLength;

    const resolvedId = idProp ?? field?.id;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedResize: TextareaResize = resizeProp ?? (autoResize ? 'none' : 'vertical');

    const shouldShowCount = showCountProp ?? maxLength !== undefined;
    const countId = `${resolvedId ?? `insrcl-textarea-${reactId}`}-count`;

    const resolvedDescribedBy = mergeDescribedBy(
      ariaDescribedBy,
      field?.describedBy,
      shouldShowCount ? countId : undefined
    );
    const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);
    const resolvedAriaRequired = ariaRequired ?? (resolvedRequired ? true : undefined);

    const adjustHeight = useCallback(() => {
      const el = internalRef.current;
      if (!el) return;

      if (!autoResize) {
        el.style.height = '';
        return;
      }

      el.style.height = 'auto';
      const nextHeight = el.scrollHeight;
      if (nextHeight > 0) {
        el.style.height = `${nextHeight}px`;
      }
    }, [autoResize]);

    useIsomorphicLayoutEffect(() => {
      adjustHeight();
    }, [adjustHeight, value, charCount]);

    const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
      if (!isControlled) {
        setUncontrolledLength(event.target.value.length);
      }
      if (autoResize) {
        adjustHeight();
      }
      onChange?.(event);
    };

    const resolvedMaxHeight = typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight;
    const textareaInlineStyle: CSSProperties | undefined =
      resolvedMaxHeight !== undefined || autoResize
        ? {
            ...(resolvedMaxHeight !== undefined ? { maxHeight: resolvedMaxHeight } : {}),
            ...(autoResize
              ? { overflowY: resolvedMaxHeight !== undefined ? 'auto' : 'hidden' }
              : {}),
          }
        : undefined;

    const isAtOrOverLimit = maxLength !== undefined && charCount >= maxLength;
    const countLabel = formatCount
      ? formatCount(charCount, maxLength)
      : maxLength !== undefined
        ? `${charCount} / ${maxLength}`
        : `${charCount}`;

    return (
      <div
        style={style}
        className={cn(
          'insrcl-textarea-group',
          `insrcl-textarea-group--${resolvedSize}`,
          `insrcl-textarea-group--${variant}`,
          fullWidth && 'insrcl-textarea-group--full-width',
          resolvedInvalid && 'insrcl-textarea-group--invalid',
          resolvedDisabled && 'insrcl-textarea-group--disabled',
          className
        )}
      >
        <textarea
          ref={mergeRefs(internalRef, ref)}
          id={resolvedId}
          rows={rows}
          maxLength={maxLength}
          value={value}
          defaultValue={defaultValue}
          disabled={resolvedDisabled}
          readOnly={resolvedReadOnly}
          required={resolvedRequired}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={resolvedAriaInvalid}
          aria-required={resolvedAriaRequired}
          onChange={handleChange}
          style={textareaInlineStyle}
          className={cn(
            'insrcl-textarea',
            `insrcl-textarea--resize-${resolvedResize}`,
            textareaClassName
          )}
          {...restProps}
        />

        {shouldShowCount ? (
          <div className="insrcl-textarea__footer">
            <span
              id={countId}
              aria-live="polite"
              className={cn(
                'insrcl-textarea__count',
                isAtOrOverLimit && 'insrcl-textarea__count--limit'
              )}
            >
              {countLabel}
            </span>
          </div>
        ) : null}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
