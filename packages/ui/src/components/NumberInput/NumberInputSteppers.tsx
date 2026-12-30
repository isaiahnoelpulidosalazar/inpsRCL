import type { MouseEvent as ReactMouseEvent } from 'react';

function handleStepperMouseDown(event: ReactMouseEvent<HTMLButtonElement>) {
  event.preventDefault();
}

export function NumberInputSplitButton({
  direction,
  label,
  disabled,
  onStep,
}: {
  direction: 'increment' | 'decrement';
  label: string;
  disabled: boolean;
  onStep: (shiftKey: boolean) => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      className={`inpsrcl-number-input__stepper inpsrcl-number-input__stepper--split inpsrcl-number-input__stepper--${direction}`}
      aria-label={label}
      disabled={disabled}
      onMouseDown={handleStepperMouseDown}
      onClick={(event) => onStep(event.shiftKey)}
    >
      <svg
        className="inpsrcl-number-input__stepper-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d={direction === 'increment' ? 'M8 3.5v9M3.5 8h9' : 'M3.5 8h9'} />
      </svg>
    </button>
  );
}

export function NumberInputStackedSteppers({
  incrementLabel,
  decrementLabel,
  incrementDisabled,
  decrementDisabled,
  onIncrement,
  onDecrement,
}: {
  incrementLabel: string;
  decrementLabel: string;
  incrementDisabled: boolean;
  decrementDisabled: boolean;
  onIncrement: (shiftKey: boolean) => void;
  onDecrement: (shiftKey: boolean) => void;
}) {
  return (
    <div className="inpsrcl-number-input__steppers">
      <button
        type="button"
        tabIndex={-1}
        className="inpsrcl-number-input__stepper"
        aria-label={incrementLabel}
        disabled={incrementDisabled}
        onMouseDown={handleStepperMouseDown}
        onClick={(event) => onIncrement(event.shiftKey)}
      >
        <svg
          className="inpsrcl-number-input__stepper-icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4.5 9.75 8 6.25l3.5 3.5" />
        </svg>
      </button>
      <button
        type="button"
        tabIndex={-1}
        className="inpsrcl-number-input__stepper"
        aria-label={decrementLabel}
        disabled={decrementDisabled}
        onMouseDown={handleStepperMouseDown}
        onClick={(event) => onDecrement(event.shiftKey)}
      >
        <svg
          className="inpsrcl-number-input__stepper-icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4.5 6.25 8 9.75l3.5-3.5" />
        </svg>
      </button>
    </div>
  );
}
