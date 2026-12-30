import { type FocusEvent, type KeyboardEvent, type Ref, type RefObject } from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { CalendarTriggerIcon, ClearDateIcon } from './DatePickerParts';

export function DateRangeField({
  startInputRef,
  endInputRef,
  forwardedStartRef,
  forwardedEndRef,
  triggerButtonRef,
  resolvedStartId,
  resolvedEndId,
  startInputLabel,
  endInputLabel,
  startInputValue,
  endInputValue,
  startPlaceholder,
  endPlaceholder,
  resolvedDisabled,
  resolvedReadOnly,
  resolvedRequired,
  allowInput,
  resolvedDescribedBy,
  resolvedAriaInvalid,
  inputClassName,
  isOpen,
  dialogId,
  showInlineClear,
  clearInputLabel,
  calendarButtonLabel,
  onStartDraftChange,
  onEndDraftChange,
  onInputBlur,
  onInputClick,
  onInputKeyDown,
  onClearClick,
  onToggleCalendar,
}: {
  startInputRef: RefObject<HTMLInputElement | null>;
  endInputRef: RefObject<HTMLInputElement | null>;
  forwardedStartRef: Ref<HTMLInputElement>;
  forwardedEndRef?: Ref<HTMLInputElement>;
  triggerButtonRef: RefObject<HTMLButtonElement | null>;
  resolvedStartId?: string;
  resolvedEndId?: string;
  startInputLabel: string;
  endInputLabel: string;
  startInputValue: string;
  endInputValue: string;
  startPlaceholder: string;
  endPlaceholder: string;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  resolvedRequired: boolean;
  allowInput: boolean;
  resolvedDescribedBy?: string;
  resolvedAriaInvalid?: boolean | 'true' | 'false' | 'grammar' | 'spelling';
  inputClassName?: string;
  isOpen: boolean;
  dialogId: string;
  showInlineClear: boolean;
  clearInputLabel: string;
  calendarButtonLabel: string;
  onStartDraftChange: (value: string) => void;
  onEndDraftChange: (value: string) => void;
  onInputBlur: (side: 'start' | 'end', event: FocusEvent<HTMLInputElement>) => void;
  onInputClick: () => void;
  onInputKeyDown: (side: 'start' | 'end', event: KeyboardEvent<HTMLInputElement>) => void;
  onClearClick: () => void;
  onToggleCalendar: () => void;
}) {
  return (
    <div
      className={cn(
        'inpsrcl-date-picker__field',
        'inpsrcl-date-picker__field--range',
        resolvedDisabled && 'inpsrcl-date-picker__field--disabled',
        isOpen && 'inpsrcl-date-picker__field--open'
      )}
    >
      <input
        ref={mergeRefs(startInputRef, forwardedStartRef)}
        id={resolvedStartId}
        type="text"
        aria-label={startInputLabel}
        value={startInputValue}
        placeholder={startPlaceholder}
        disabled={resolvedDisabled}
        readOnly={!allowInput || resolvedReadOnly}
        required={resolvedRequired}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedAriaInvalid}
        aria-required={resolvedRequired ? true : undefined}
        autoComplete="off"
        onChange={(event) => {
          if (!allowInput || resolvedReadOnly || resolvedDisabled) return;
          onStartDraftChange(event.target.value);
        }}
        onBlur={(event) => onInputBlur('start', event)}
        onClick={onInputClick}
        onKeyDown={(event) => onInputKeyDown('start', event)}
        className={cn(
          'inpsrcl-date-picker__input inpsrcl-date-picker__input--range',
          inputClassName
        )}
      />

      <span className="inpsrcl-date-picker__range-separator" aria-hidden="true">
        →
      </span>

      <input
        ref={mergeRefs(endInputRef, forwardedEndRef)}
        id={resolvedEndId}
        type="text"
        aria-label={endInputLabel}
        value={endInputValue}
        placeholder={endPlaceholder}
        disabled={resolvedDisabled}
        readOnly={!allowInput || resolvedReadOnly}
        required={resolvedRequired}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedAriaInvalid}
        aria-required={resolvedRequired ? true : undefined}
        autoComplete="off"
        onChange={(event) => {
          if (!allowInput || resolvedReadOnly || resolvedDisabled) return;
          onEndDraftChange(event.target.value);
        }}
        onBlur={(event) => onInputBlur('end', event)}
        onClick={onInputClick}
        onKeyDown={(event) => onInputKeyDown('end', event)}
        className={cn(
          'inpsrcl-date-picker__input inpsrcl-date-picker__input--range',
          inputClassName
        )}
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
