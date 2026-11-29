import { createContext, useContext } from 'react';
import type { ReactNode, RefObject } from 'react';

export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperSize = 'sm' | 'md' | 'lg';
export type StepperLabelPlacement = 'bottom' | 'right';
export type StepperStepStatus = 'completed' | 'active' | 'error' | 'upcoming';
export type StepperContentVisibility = 'active' | 'all';

export interface ResolveStepStatusOptions {
  index: number;
  activeStep: number;
  explicitStatus?: StepperStepStatus | undefined;
  hasError?: boolean | undefined;
}

export function resolveStepStatus({
  index,
  activeStep,
  explicitStatus,
  hasError,
}: ResolveStepStatusOptions): StepperStepStatus {
  if (explicitStatus !== undefined) {
    return explicitStatus;
  }
  if (hasError) {
    return 'error';
  }
  if (index < activeStep) {
    return 'completed';
  }
  if (index === activeStep) {
    return 'active';
  }
  return 'upcoming';
}

export interface IsStepInteractiveOptions {
  index: number;
  activeStep: number;
  highestVisitedStep: number;
  clickable: boolean;
  stepClickable?: boolean | undefined;
  disabled?: boolean | undefined;
  linear?: boolean | undefined;
  status: StepperStepStatus;
}

export function isStepInteractive({
  index,
  activeStep,
  highestVisitedStep,
  clickable,
  stepClickable,
  disabled,
  linear,
  status,
}: IsStepInteractiveOptions): boolean {
  if (disabled) {
    return false;
  }
  const canClick = stepClickable ?? clickable;
  if (!canClick) {
    return false;
  }
  if (linear) {
    const maxReachable = Math.max(activeStep, highestVisitedStep);
    return index <= maxReachable || status === 'completed';
  }
  return true;
}

export interface StepperContextValue {
  activeStep: number;
  highestVisitedStep: number;
  totalSteps: number;
  orientation: StepperOrientation;
  size: StepperSize;
  labelPlacement: StepperLabelPlacement;
  clickable: boolean;
  linear: boolean;
  showNumbers: boolean;
  contentVisibility: StepperContentVisibility;
  completedIcon?: ReactNode;
  errorIcon?: ReactNode;
  listRef: RefObject<HTMLOListElement | null>;
  selectStep: (index: number) => void;
}

export const StepperContext = createContext<StepperContextValue | null>(null);

export function useStepperContext(): StepperContextValue {
  const ctx = useContext(StepperContext);
  if (!ctx) {
    throw new Error('Stepper compound components must be used within a <Stepper> parent.');
  }
  return ctx;
}
