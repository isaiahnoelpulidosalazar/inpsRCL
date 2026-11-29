import { createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  Stepper,
  StepperStep,
  Wizard,
  isStepInteractive,
  resolveStepStatus,
  type StepperStepItem,
} from '../src';

const sampleSteps: StepperStepItem[] = [
  {
    id: 'account',
    title: 'Account',
    description: 'Create login credentials',
  },
  {
    id: 'profile',
    title: 'Profile',
    description: 'Add personal details',
    optional: 'Optional',
  },
  {
    id: 'review',
    title: 'Review',
    description: 'Confirm and submit',
  },
];

describe('Stepper helpers', () => {
  it('resolves default statuses from activeStep and supports explicit error/status overrides', () => {
    expect(resolveStepStatus({ index: 0, activeStep: 1 })).toBe('completed');
    expect(resolveStepStatus({ index: 1, activeStep: 1 })).toBe('active');
    expect(resolveStepStatus({ index: 2, activeStep: 1 })).toBe('upcoming');
    expect(resolveStepStatus({ index: 2, activeStep: 1, hasError: true })).toBe('error');
    expect(
      resolveStepStatus({
        index: 0,
        activeStep: 1,
        explicitStatus: 'error',
        hasError: false,
      })
    ).toBe('error');
  });

  it('determines interactivity with clickable, disabled, and linear constraints', () => {
    expect(
      isStepInteractive({
        index: 2,
        activeStep: 0,
        highestVisitedStep: 0,
        clickable: false,
        status: 'upcoming',
      })
    ).toBe(false);

    expect(
      isStepInteractive({
        index: 2,
        activeStep: 0,
        highestVisitedStep: 0,
        clickable: true,
        status: 'upcoming',
      })
    ).toBe(true);

    expect(
      isStepInteractive({
        index: 2,
        activeStep: 0,
        highestVisitedStep: 1,
        clickable: true,
        linear: true,
        status: 'upcoming',
      })
    ).toBe(false);

    expect(
      isStepInteractive({
        index: 1,
        activeStep: 0,
        highestVisitedStep: 1,
        clickable: true,
        linear: true,
        status: 'upcoming',
      })
    ).toBe(true);

    expect(
      isStepInteractive({
        index: 0,
        activeStep: 1,
        highestVisitedStep: 1,
        clickable: true,
        disabled: true,
        status: 'completed',
      })
    ).toBe(false);
  });
});

describe('Stepper / Wizard', () => {
  it('renders declarative steps inside a semantic nav and ordered list with active/completed/upcoming states', () => {
    render(<Stepper steps={sampleSteps} activeStep={1} aria-label="Checkout progress" />);

    const nav = screen.getByRole('navigation', { name: 'Checkout progress' });
    expect(nav).toHaveAttribute('data-orientation', 'horizontal');
    expect(nav).toHaveAttribute('data-label-placement', 'right');
    expect(nav).toHaveAttribute('data-size', 'md');

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveAttribute('data-status', 'completed');
    expect(items[1]).toHaveAttribute('data-status', 'active');
    expect(items[2]).toHaveAttribute('data-status', 'upcoming');

    expect(screen.getByText('Optional')).toBeInTheDocument();
    expect(screen.getByText('Add personal details')).toBeInTheDocument();

    const activeTrigger = nav.querySelector('[aria-current="step"]');
    expect(activeTrigger).not.toBeNull();
    expect(activeTrigger).toHaveTextContent('Profile');
  });

  it('supports compound Stepper.Step children, Wizard alias, orientations, labelPlacement, and sizes', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Wizard
        ref={ref}
        orientation="vertical"
        labelPlacement="bottom"
        size="lg"
        defaultActiveStep={1}
      >
        <Stepper.Step title="Step One" description="First">
          <p>Content One</p>
        </Stepper.Step>
        <StepperStep title="Step Two" status="error" description="Fix validation issues">
          <p>Fix form errors</p>
        </StepperStep>
        <Stepper.Step title="Step Three" optional />
      </Wizard>
    );

    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(ref.current).toHaveAttribute('data-orientation', 'vertical');
    expect(ref.current).toHaveAttribute('data-size', 'lg');

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveAttribute('data-status', 'completed');
    expect(items[1]).toHaveAttribute('data-status', 'error');
    expect(items[2]).toHaveAttribute('data-status', 'upcoming');

    const invalidStep = ref.current?.querySelector('[aria-invalid="true"]');
    expect(invalidStep).toHaveTextContent('Step Two');
    expect(screen.getByText('Optional')).toBeInTheDocument();
    expect(screen.queryByText('Content One')).not.toBeInTheDocument();
  });

  it('renders vertical step content when active or when contentVisibility="all"', () => {
    const { rerender } = render(
      <Stepper orientation="vertical" activeStep={0}>
        <Stepper.Step title="First">
          <div>First panel</div>
        </Stepper.Step>
        <Stepper.Step title="Second">
          <div>Second panel</div>
        </Stepper.Step>
      </Stepper>
    );

    expect(screen.getByText('First panel')).toBeInTheDocument();
    expect(screen.queryByText('Second panel')).not.toBeInTheDocument();

    rerender(
      <Stepper orientation="vertical" activeStep={0} contentVisibility="all">
        <Stepper.Step title="First">
          <div>First panel</div>
        </Stepper.Step>
        <Stepper.Step title="Second">
          <div>Second panel</div>
        </Stepper.Step>
      </Stepper>
    );

    expect(screen.getByText('First panel')).toBeInTheDocument();
    expect(screen.getByText('Second panel')).toBeInTheDocument();
  });

  it('renders horizontal wizard panel content for the active step', () => {
    render(
      <Stepper
        clickable
        defaultActiveStep={0}
        steps={[
          { title: 'Details', content: <p>Step 1 form</p> },
          { title: 'Billing', content: <p>Step 2 billing</p> },
        ]}
      />
    );

    expect(screen.getByText('Step 1 form')).toBeInTheDocument();
    expect(screen.queryByText('Step 2 billing')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /billing/i }));
    expect(screen.queryByText('Step 1 form')).not.toBeInTheDocument();
    expect(screen.getByText('Step 2 billing')).toBeInTheDocument();
  });

  it('supports uncontrolled and controlled clickable step navigation', () => {
    const onStepChange = vi.fn();
    const onStepClick = vi.fn();

    function ControlledWizard() {
      const [step, setStep] = useState(0);
      return (
        <Stepper
          clickable
          activeStep={step}
          onStepChange={(next) => {
            onStepChange(next);
            setStep(next);
          }}
          onStepClick={onStepClick}
          steps={sampleSteps}
        />
      );
    }

    render(<ControlledWizard />);

    const profileBtn = screen.getByRole('button', { name: /profile/i });
    const reviewBtn = screen.getByRole('button', { name: /review/i });
    const accountBtn = screen.getByRole('button', { name: /account/i });

    expect(accountBtn).toHaveAttribute('aria-current', 'step');

    fireEvent.click(reviewBtn);
    expect(onStepClick).toHaveBeenCalledWith(2);
    expect(onStepChange).toHaveBeenCalledWith(2);
    expect(reviewBtn).toHaveAttribute('aria-current', 'step');

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveAttribute('data-status', 'completed');
    expect(items[1]).toHaveAttribute('data-status', 'completed');
    expect(items[2]).toHaveAttribute('data-status', 'active');

    fireEvent.click(profileBtn);
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(profileBtn).toHaveAttribute('aria-current', 'step');
  });

  it('enforces linear mode and disabled steps when clickable', () => {
    const onStepChange = vi.fn();
    const { rerender } = render(
      <Stepper clickable linear activeStep={1} onStepChange={onStepChange}>
        <Stepper.Step title="One" />
        <Stepper.Step title="Two" />
        <Stepper.Step title="Three" />
        <Stepper.Step title="Four" disabled />
      </Stepper>
    );

    const btnOne = screen.getByRole('button', { name: /one/i });
    const btnTwo = screen.getByRole('button', { name: /two/i });
    const btnThree = screen.getByRole('button', { name: /three/i });
    const btnFour = screen.getByRole('button', { name: /four/i });

    expect(btnOne).not.toBeDisabled();
    expect(btnTwo).not.toBeDisabled();
    expect(btnThree).toBeDisabled();
    expect(btnFour).toBeDisabled();

    fireEvent.click(btnThree);
    expect(onStepChange).not.toHaveBeenCalled();

    fireEvent.click(btnOne);
    expect(onStepChange).toHaveBeenCalledWith(0);

    // After having reached step 1 earlier, step 1 remains clickable even when returning to step 0
    rerender(
      <Stepper clickable linear activeStep={0} onStepChange={onStepChange}>
        <Stepper.Step title="One" />
        <Stepper.Step title="Two" />
        <Stepper.Step title="Three" />
        <Stepper.Step title="Four" disabled />
      </Stepper>
    );

    expect(screen.getByRole('button', { name: /two/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /three/i })).toBeDisabled();
  });

  it('supports keyboard ArrowLeft/ArrowRight, ArrowUp/ArrowDown, Home, and End navigation skipping disabled buttons', () => {
    const { rerender } = render(
      <Stepper clickable orientation="horizontal" defaultActiveStep={0}>
        <Stepper.Step title="Step 1" />
        <Stepper.Step title="Step 2" disabled />
        <Stepper.Step title="Step 3" />
      </Stepper>
    );

    const btn1 = screen.getByRole('button', { name: /step 1/i });
    const btn3 = screen.getByRole('button', { name: /step 3/i });

    btn1.focus();
    expect(document.activeElement).toBe(btn1);

    fireEvent.keyDown(btn1, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(btn3);

    fireEvent.keyDown(btn3, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(btn1);

    fireEvent.keyDown(btn1, { key: 'End' });
    expect(document.activeElement).toBe(btn3);

    fireEvent.keyDown(btn3, { key: 'Home' });
    expect(document.activeElement).toBe(btn1);

    rerender(
      <Stepper clickable orientation="vertical" defaultActiveStep={0}>
        <Stepper.Step title="Step 1" />
        <Stepper.Step title="Step 2" disabled />
        <Stepper.Step title="Step 3" />
      </Stepper>
    );

    const vBtn1 = screen.getByRole('button', { name: /step 1/i });
    const vBtn3 = screen.getByRole('button', { name: /step 3/i });

    vBtn1.focus();
    fireEvent.keyDown(vBtn1, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(vBtn3);

    fireEvent.keyDown(vBtn3, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(vBtn1);
  });

  it('renders custom icons, completedIcon, errorIcon, and error shorthand prop', () => {
    render(
      <Stepper
        activeStep={1}
        completedIcon={<span data-testid="custom-done">OK</span>}
        errorIcon={<span data-testid="custom-err">!</span>}
      >
        <Stepper.Step title="Done" />
        <Stepper.Step title="Current" icon={<span data-testid="custom-step">★</span>} />
        <Stepper.Step title="Broken" error />
      </Stepper>
    );

    expect(screen.getByTestId('custom-done')).toBeInTheDocument();
    expect(screen.getByTestId('custom-step')).toBeInTheDocument();
    expect(screen.getByTestId('custom-err')).toBeInTheDocument();
  });
});
