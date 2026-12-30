import type {
  ChangeEvent,
  FocusEvent,
  ForwardedRef,
  InputHTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  RefObject,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { CalendarTriggerIcon, ClearDateIcon } from './DatePickerParts';

export function DatePickerField({
  inputRef,
  forwardedRef,
  triggerButtonRef,
  resolvedId,
  displayedInputValue,
  placeholder,
  resolvedDisabled,
  resolvedReadOnly,
  resolvedRequired,
  allowInput,
  resolvedDescribedBy,
  resolvedAriaInvalid,
  resolvedAriaRequired,
  inputClassName,
  isOpen,
  dialogId,
  showInlineClear,
  clearInputLabel,
  calendarButtonLabel,
  restInputProps,
  onInputFocus,
  onInputChange,
  onInputBlur,
  onInputClick,
  onInputKeyDown,
  onClearClick,
  onToggleCalendar,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  forwardedRef: ForwardedRef<HTMLInputElement>;
  triggerButtonRef: RefObject<HTMLButtonElement | null>;
  resolvedId?: string;
  displayedInputValue: string;
  placeholder: string;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  resolvedRequired: boolean;
  allowInput: boolean;
  resolvedDescribedBy?: string;
  resolvedAriaInvalid?: boolean | 'false' | 'true' | 'grammar' | 'spelling';
  resolvedAriaRequired?: boolean | 'false' | 'true';
  inputClassName?: string;
  isOpen: boolean;
  dialogId: string;
  showInlineClear: boolean;
  clearInputLabel: string;
  calendarButtonLabel: string;
  restInputProps: Omit<
    InputHTMLAttributes<HTMLInputElement>,
    | 'value'
    | 'defaultValue'
    | 'onChange'
    | 'size'
    | 'type'
    | 'id'
    | 'placeholder'
    | 'disabled'
    | 'readOnly'
    | 'required'
    | 'aria-describedby'
    | 'aria-invalid'
    | 'aria-required'
    | 'autoComplete'
    | 'onFocus'
    | 'onBlur'
    | 'onClick'
    | 'onKeyDown'
    | 'className'
  >;
  onInputFocus: (event: FocusEvent<HTMLInputElement>) => void;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onInputBlur: (event: FocusEvent<HTMLInputElement>) => void;
  onInputClick: (event: MouseEvent<HTMLInputElement>) => void;
  onInputKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onClearClick: () => void;
  onToggleCalendar: () => void;
}) {
  return (
    <div
      className={cn(
        'inpsrcl-date-picker__field',
        resolvedDisabled && 'inpsrcl-date-picker__field--disabled',
        isOpen && 'inpsrcl-date-picker__field--open'
      )}
    >
      <input
        ref={mergeRefs(inputRef, forwardedRef)}
        id={resolvedId}
        type="text"
        value={displayedInputValue}
        placeholder={placeholder}
        disabled={resolvedDisabled}
        readOnly={!allowInput || resolvedReadOnly}
        required={resolvedRequired}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedAriaInvalid}
        aria-required={resolvedAriaRequired}
        autoComplete="off"
        onFocus={onInputFocus}
        onChange={onInputChange}
        onBlur={onInputBlur}
        onClick={onInputClick}
        onKeyDown={onInputKeyDown}
        className={cn('inpsrcl-date-picker__input', inputClassName)}
        {...restInputProps}
      />

      {showInlineClear ? (
        <button
          type="button"
          className="inpsrcl-date-picker__clear"
          aria-label={clearInputLabel}
          onClick={onClearClick}
        >
          <ClearDateIcon />
        </button>
      ) : null}

      <button
        ref={triggerButtonRef}
        type="button"
        className="inpsrcl-date-picker__trigger"
        disabled={resolvedDisabled || resolvedReadOnly}
        aria-label={calendarButtonLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? dialogId : undefined}
        onClick={onToggleCalendar}
      >
        <CalendarTriggerIcon />
      </button>
    </div>
  );
}
