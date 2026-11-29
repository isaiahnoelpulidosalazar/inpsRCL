import {
  Children,
  Fragment,
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  ForwardRefExoticComponent,
  HTMLAttributes,
  ReactElement,
  ReactNode,
  RefAttributes,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { StepperContext } from './StepperContext';
import type {
  StepperContentVisibility,
  StepperContextValue,
  StepperLabelPlacement,
  StepperOrientation,
  StepperSize,
  StepperStepStatus,
} from './StepperContext';
import { StepperStep } from './StepperStep';
import type { StepperStepProps } from './StepperStep';

export interface StepperStepItem {
  /** Optional unique identifier for key generation. */
  id?: string;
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
  /** Optional wizard panel content associated with this step. */
  content?: ReactNode;
  /** Accessible label for the step trigger element. */
  'aria-label'?: string;
}

export interface StepperProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Controlled zero-based index of the active step. */
  activeStep?: number;
  /** Initial zero-based step index for uncontrolled usage. */
  defaultActiveStep?: number;
  /** Callback fired whenever the active step changes. */
  onStepChange?: (stepIndex: number) => void;
  /** Declarative list of steps. When provided, overrides compound children. */
  steps?: ReadonlyArray<StepperStepItem>;
  /** Layout orientation of the stepper. */
  orientation?: StepperOrientation;
  /** Placement of step labels relative to the indicator in horizontal orientation. */
  labelPlacement?: StepperLabelPlacement;
  /** Visual sizing scale. */
  size?: StepperSize;
  /** Enables clicking steps to navigate. */
  clickable?: boolean;
  /** In clickable mode, restricts forward navigation to already-visited or completed steps. */
  linear?: boolean;
  /** Controls whether numeric step indices render inside indicators when no icon is provided. */
  showNumbers?: boolean;
  /** Controls whether vertical step content renders only for the active step or for all steps. */
  contentVisibility?: StepperContentVisibility;
  /** Custom icon rendered inside completed step indicators. */
  completedIcon?: ReactNode;
  /** Custom icon rendered inside error step indicators. */
  errorIcon?: ReactNode;
  /** Callback fired whenever an interactive step is clicked. */
  onStepClick?: (stepIndex: number) => void;
  /** Accessible label for the `<nav>` landmark. */
  'aria-label'?: string;
  /** Compound `<Stepper.Step>` children. */
  children?: ReactNode;
}

export type WizardProps = StepperProps;
export type WizardStepProps = StepperStepProps;

function flattenStepElements(children: ReactNode): ReactElement<StepperStepProps>[] {
  const result: ReactElement<StepperStepProps>[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) {
      return;
    }
    if (child.type === Fragment) {
      const fragmentProps = child.props as { children?: ReactNode };
      result.push(...flattenStepElements(fragmentProps.children));
      return;
    }
    result.push(child as ReactElement<StepperStepProps>);
  });
  return result;
}

const StepperRender = forwardRef<HTMLElement, StepperProps>(function Stepper(
  {
    activeStep: controlledActiveStep,
    defaultActiveStep = 0,
    onStepChange,
    steps,
    orientation = 'horizontal',
    labelPlacement = 'right',
    size = 'md',
    clickable = false,
    linear = false,
    showNumbers = true,
    contentVisibility = 'active',
    completedIcon,
    errorIcon,
    onStepClick,
    'aria-label': ariaLabel = 'Progress',
    className,
    children,
    ...rest
  },
  ref
) {
  const listRef = useRef<HTMLOListElement | null>(null);

  const [rawActiveStep, setActiveStep] = useControllableState<number>({
    value: controlledActiveStep,
    defaultValue: defaultActiveStep,
    onChange: onStepChange,
  });

  const activeStep = Number.isFinite(rawActiveStep) ? Math.max(0, rawActiveStep) : 0;

  const [highestVisited, setHighestVisited] = useState<number>(() => activeStep);
  if (activeStep > highestVisited) {
    setHighestVisited(activeStep);
  }
  const highestVisitedStep = Math.max(highestVisited, activeStep);

  const childElements = useMemo(
    () => (steps ? [] : flattenStepElements(children)),
    [steps, children]
  );

  const totalSteps = steps ? steps.length : childElements.length;

  const selectStep = useCallback(
    (index: number) => {
      onStepClick?.(index);
      if (index !== activeStep) {
        setActiveStep(index);
      }
    },
    [activeStep, onStepClick, setActiveStep]
  );

  const contextValue = useMemo<StepperContextValue>(
    () => ({
      activeStep,
      highestVisitedStep,
      totalSteps,
      orientation,
      size,
      labelPlacement,
      clickable,
      linear,
      showNumbers,
      contentVisibility,
      completedIcon,
      errorIcon,
      listRef,
      selectStep,
    }),
    [
      activeStep,
      highestVisitedStep,
      totalSteps,
      orientation,
      size,
      labelPlacement,
      clickable,
      linear,
      showNumbers,
      contentVisibility,
      completedIcon,
      errorIcon,
      selectStep,
    ]
  );

  const horizontalPanelContent = useMemo<ReactNode>(() => {
    if (orientation !== 'horizontal') {
      return null;
    }
    if (steps) {
      if (contentVisibility === 'all') {
        const items = steps
          .map((item, idx) =>
            item.content !== undefined && item.content !== null ? (
              <div
                key={item.id ?? idx}
                className="insrcl-stepper__panel-item"
                data-step-index={idx}
                hidden={idx !== activeStep}
              >
                {item.content}
              </div>
            ) : null
          )
          .filter(Boolean);
        return items.length > 0 ? items : null;
      }
      const activeItem = steps[activeStep];
      return activeItem?.content ?? null;
    }

    if (contentVisibility === 'all') {
      const items = childElements
        .map((el, idx) => {
          const stepIndex = el.props.index ?? idx;
          const content = el.props.children;
          return content !== undefined && content !== null ? (
            <div
              key={el.key ?? stepIndex}
              className="insrcl-stepper__panel-item"
              data-step-index={stepIndex}
              hidden={stepIndex !== activeStep}
            >
              {content}
            </div>
          ) : null;
        })
        .filter(Boolean);
      return items.length > 0 ? items : null;
    }

    const activeChild = childElements.find((el, idx) => (el.props.index ?? idx) === activeStep);
    return activeChild?.props.children ?? null;
  }, [activeStep, childElements, contentVisibility, orientation, steps]);

  return (
    <StepperContext.Provider value={contextValue}>
      <nav
        ref={ref}
        aria-label={ariaLabel}
        className={cn('insrcl-stepper', className)}
        data-orientation={orientation}
        data-label-placement={labelPlacement}
        data-size={size}
        data-linear={linear ? 'true' : undefined}
        {...rest}
      >
        <ol ref={listRef} className="insrcl-stepper__list">
          {steps
            ? steps.map((step, idx) => (
                <StepperStep
                  key={step.id ?? idx}
                  index={idx}
                  isLast={idx === steps.length - 1}
                  title={step.title}
                  description={step.description}
                  optional={step.optional}
                  icon={step.icon}
                  status={step.status}
                  error={step.error}
                  disabled={step.disabled}
                  clickable={step.clickable}
                  aria-label={step['aria-label']}
                >
                  {step.content}
                </StepperStep>
              ))
            : childElements.map((child, idx) =>
                cloneElement(child, {
                  key: child.key ?? idx,
                  index: child.props.index ?? idx,
                  isLast: child.props.isLast ?? idx === childElements.length - 1,
                })
              )}
        </ol>
        {horizontalPanelContent !== null &&
          horizontalPanelContent !== undefined &&
          horizontalPanelContent !== false && (
            <div className="insrcl-stepper__panel">{horizontalPanelContent}</div>
          )}
      </nav>
    </StepperContext.Provider>
  );
});

StepperRender.displayName = 'Stepper';

export interface StepperComponent extends ForwardRefExoticComponent<
  StepperProps & RefAttributes<HTMLElement>
> {
  Step: typeof StepperStep;
}

export const Stepper: StepperComponent = Object.assign(StepperRender, {
  Step: StepperStep,
});

export const Wizard: StepperComponent = Stepper;
export const WizardStep: typeof StepperStep = StepperStep;
