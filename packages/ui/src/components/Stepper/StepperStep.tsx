import { forwardRef, useCallback } from 'react';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { isStepInteractive, resolveStepStatus, useStepperContext } from './StepperContext';
import type { StepperStepStatus } from './StepperContext';

export interface StepperStepProps extends Omit<HTMLAttributes<HTMLLIElement>, 'title' | 'onClick'> {
  /** Zero-based step index. Injected automatically when rendered inside Stepper. */
  index?: number;
  /** Primary step heading or label. */
  title: ReactNode;
  /** Optional secondary helper text displayed under the title. */
  description?: ReactNode;
  /** Optional supplementary label (e.g., "Optional") displayed beside the title. */
  optional?: ReactNode;
  /** Custom icon displayed inside the step indicator instead of the step number. */
  icon?: ReactNode;
  /** Explicit status override for this step. */
  status?: StepperStepStatus;
  /** Shorthand to mark this step in an error state when `status` is omitted. */
  error?: boolean;
  /** Disables interaction with this step. */
  disabled?: boolean;
  /** Overrides parent `Stepper` `clickable` flag for this individual step. */
  clickable?: boolean;
  /** Callback fired when an interactive step button is clicked. */
  onClick?: (event: MouseEvent<HTMLButtonElement>, index: number) => void;
  /** Optional panel content associated with this step. */
  children?: ReactNode;
  /** Accessible label for the step trigger element. */
  'aria-label'?: string;
  /** Internal flag indicating whether this is the final step in the sequence. */
  isLast?: boolean;
}

function DefaultCheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.5L6.5 11.5L12.5 4.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DefaultErrorIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 4.5V8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="8" cy="11.5" r="1" fill="currentColor" />
    </svg>
  );
}

export const StepperStep = forwardRef<HTMLLIElement, StepperStepProps>(function StepperStep(
  {
    index = 0,
    title,
    description,
    optional,
    icon,
    status: explicitStatus,
    error = false,
    disabled = false,
    clickable: stepClickable,
    onClick,
    children,
    className,
    'aria-label': ariaLabel,
    isLast,
    onKeyDown,
    ...rest
  },
  ref
) {
  const {
    activeStep,
    highestVisitedStep,
    totalSteps,
    orientation,
    clickable,
    linear,
    showNumbers,
    contentVisibility,
    completedIcon,
    errorIcon,
    listRef,
    selectStep,
  } = useStepperContext();

  const resolvedIsLast = isLast ?? index >= totalSteps - 1;
  const status = resolveStepStatus({
    index,
    activeStep,
    explicitStatus,
    hasError: error,
  });

  const interactive = isStepInteractive({
    index,
    activeStep,
    highestVisitedStep,
    clickable,
    stepClickable,
    disabled,
    linear,
    status,
  });

  const isButtonRendered = (stepClickable ?? clickable) === true;

  const handleTriggerClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (!interactive) {
        event.preventDefault();
        return;
      }
      onClick?.(event, index);
      if (!event.defaultPrevented) {
        selectStep(index);
      }
    },
    [index, interactive, onClick, selectStep]
  );

  const handleButtonKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      const listEl = listRef.current;
      if (!listEl) {
        return;
      }

      const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
      const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';

      if (
        event.key !== prevKey &&
        event.key !== nextKey &&
        event.key !== 'Home' &&
        event.key !== 'End'
      ) {
        return;
      }

      const enabledButtons = Array.from(
        listEl.querySelectorAll<HTMLButtonElement>('button.insrcl-stepper__trigger:not(:disabled)')
      ).filter((btn) => btn.closest('ol.insrcl-stepper__list') === listEl);

      if (enabledButtons.length === 0) {
        return;
      }

      const currentIdx = enabledButtons.indexOf(event.currentTarget);
      if (currentIdx === -1) {
        return;
      }

      let targetIndex = currentIdx;
      if (event.key === nextKey) {
        targetIndex = (currentIdx + 1) % enabledButtons.length;
      } else if (event.key === prevKey) {
        targetIndex = (currentIdx - 1 + enabledButtons.length) % enabledButtons.length;
      } else if (event.key === 'Home') {
        targetIndex = 0;
      } else if (event.key === 'End') {
        targetIndex = enabledButtons.length - 1;
      }

      event.preventDefault();
      enabledButtons[targetIndex]?.focus();
    },
    [listRef, orientation]
  );

  const renderIndicatorContent = () => {
    if (status === 'error') {
      return errorIcon ?? icon ?? <DefaultErrorIcon />;
    }
    if (status === 'completed') {
      return completedIcon ?? icon ?? <DefaultCheckIcon />;
    }
    if (icon !== undefined) {
      return icon;
    }
    return showNumbers ? <span aria-hidden="true">{index + 1}</span> : null;
  };

  const indicatorNode = (
    <span className="insrcl-stepper__indicator" aria-hidden="true">
      {renderIndicatorContent()}
    </span>
  );

  const textNode = (
    <span className="insrcl-stepper__text">
      <span className="insrcl-stepper__title-row">
        <span className="insrcl-stepper__title">{title}</span>
        {optional !== undefined && optional !== null && optional !== false && (
          <span className="insrcl-stepper__optional">
            {optional === true ? 'Optional' : optional}
          </span>
        )}
      </span>
      {description !== undefined && description !== null && description !== false && (
        <span className="insrcl-stepper__description">{description}</span>
      )}
    </span>
  );

  const triggerProps = {
    className: 'insrcl-stepper__trigger',
    'data-interactive': interactive ? 'true' : 'false',
    'aria-current': status === 'active' ? ('step' as const) : undefined,
    'aria-invalid': status === 'error' ? ('true' as const) : undefined,
    'aria-label': ariaLabel,
  };

  const triggerElement = isButtonRendered ? (
    <button
      type="button"
      {...triggerProps}
      disabled={!interactive}
      aria-disabled={!interactive ? 'true' : undefined}
      onClick={handleTriggerClick}
      onKeyDown={handleButtonKeyDown}
    >
      {indicatorNode}
      {textNode}
    </button>
  ) : (
    <div {...triggerProps} aria-disabled={disabled ? 'true' : undefined}>
      {indicatorNode}
      {textNode}
    </div>
  );

  const showVerticalContent =
    orientation === 'vertical' &&
    children !== undefined &&
    children !== null &&
    children !== false &&
    (contentVisibility === 'all' || status === 'active');

  return (
    <li
      ref={ref}
      className={cn('insrcl-stepper__item', className)}
      data-step-index={index}
      data-status={status}
      data-disabled={disabled || (isButtonRendered && !interactive) ? 'true' : undefined}
      data-last={resolvedIsLast ? 'true' : 'false'}
      onKeyDown={onKeyDown}
      {...rest}
    >
      <div className="insrcl-stepper__item-row">
        {triggerElement}
        {showVerticalContent && <div className="insrcl-stepper__step-content">{children}</div>}
        {!resolvedIsLast && <span className="insrcl-stepper__connector" aria-hidden="true" />}
      </div>
    </li>
  );
});

StepperStep.displayName = 'StepperStep';
