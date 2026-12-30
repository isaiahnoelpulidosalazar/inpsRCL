import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Alert, Callout, ThemeProvider, type AlertStatus } from '../src/index';

describe('Alert and Callout components', () => {
  it.each<AlertStatus>(['info', 'success', 'warning', 'error'])(
    'renders Alert with status="%s", default icon, ARIA linking, and forwarded ref',
    (status) => {
      const ref = createRef<HTMLDivElement>();

      render(
        <Alert
          ref={ref}
          status={status}
          title={`${status} heading`}
          description={`Detailed ${status} description`}
        />
      );

      const alert = screen.getByRole('alert', { name: `${status} heading` });
      expect(ref.current).toBe(alert);
      expect(alert).toHaveAttribute('data-status', status);
      expect(alert).toHaveClass(
        'inpsrcl-alert',
        `inpsrcl-alert--status-${status}`,
        'inpsrcl-alert--variant-subtle',
        'inpsrcl-alert--size-md'
      );
      expect(alert).toHaveAccessibleDescription(`Detailed ${status} description`);
      expect(alert.querySelector('.inpsrcl-alert__status-svg')).toBeInTheDocument();
    }
  );

  it('supports Alert banner mode, variants, sizes, custom actions, and suppressed icons', () => {
    const onRetry = vi.fn();

    render(
      <Alert
        status="error"
        variant="solid"
        size="lg"
        banner={true}
        icon={false}
        actions={
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        }
      >
        Service outage detected across EU-West.
      </Alert>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('data-banner', 'true');
    expect(alert).toHaveClass(
      'inpsrcl-alert--status-error',
      'inpsrcl-alert--variant-solid',
      'inpsrcl-alert--size-lg',
      'inpsrcl-alert--banner'
    );
    expect(alert.querySelector('.inpsrcl-alert__icon')).not.toBeInTheDocument();
    expect(screen.getByText('Service outage detected across EU-West.')).toBeInTheDocument();

    screen.getByRole('button', { name: 'Retry' }).click();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('supports uncontrolled and controlled Alert dismissal with keyboard accessibility', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    const { unmount } = render(
      <Alert status="warning" title="Expiring key" dismissible={true} onDismiss={onDismiss}>
        Rotate your API secret soon.
      </Alert>
    );

    const dismissButton = screen.getByRole('button', { name: 'Dismiss alert' });
    dismissButton.focus();
    await user.keyboard('{Enter}');

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    unmount();

    function ControlledAlertHarness() {
      const [open, setOpen] = useState(true);
      return (
        <div>
          <Alert
            status="success"
            open={open}
            onOpenChange={setOpen}
            dismissLabel="Close banner"
            title="Saved"
          />
          {!open ? (
            <button type="button" onClick={() => setOpen(true)}>
              Reopen
            </button>
          ) : null}
        </div>
      );
    }

    render(<ControlledAlertHarness />);
    await user.click(screen.getByRole('button', { name: 'Close banner' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reopen' }));
    expect(screen.getByRole('alert', { name: 'Saved' })).toBeInTheDocument();
  });

  it('prevents uncontrolled dismissal when onDismiss calls event.preventDefault()', async () => {
    const user = userEvent.setup();

    render(
      <Alert
        status="info"
        onDismiss={(event) => {
          event.preventDefault();
        }}
      >
        Persistent notice
      </Alert>
    );

    await user.click(screen.getByRole('button', { name: 'Dismiss alert' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('renders Callout with note role, inline mode, custom icon, statuses, and dismissible action', async () => {
    const user = userEvent.setup();
    const calloutRef = createRef<HTMLDivElement>();
    const onDismiss = vi.fn();

    render(
      <Callout
        ref={calloutRef}
        status="warning"
        variant="outline"
        size="sm"
        inline={true}
        icon={<span data-testid="custom-callout-icon">!</span>}
        title="Deprecation Notice"
        description="Use v2 tokens before upgrading."
        actions={<a href="#migration">Migration guide</a>}
        onDismiss={onDismiss}
      />
    );

    const callout = screen.getByRole('note', { name: 'Deprecation Notice' });
    expect(calloutRef.current).toBe(callout);
    expect(callout).toHaveAttribute('data-status', 'warning');
    expect(callout).toHaveAttribute('data-inline', 'true');
    expect(callout).toHaveClass(
      'inpsrcl-callout',
      'inpsrcl-alert--status-warning',
      'inpsrcl-alert--variant-outline',
      'inpsrcl-alert--size-sm',
      'inpsrcl-callout--inline'
    );
    expect(callout).toHaveAccessibleDescription('Use v2 tokens before upgrading.');
    expect(screen.getByTestId('custom-callout-icon')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Migration guide' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Dismiss callout' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('defines gentle entrance/dismiss motion tokens, solid dark contrast, and reduced-motion safeguards in Alert.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Alert status="success" variant="solid" title="Deployed" description="All nodes healthy" />
        <Callout
          status="info"
          variant="subtle"
          title="Tip"
          description="Keyboard shortcuts enabled"
        />
      </ThemeProvider>
    );

    const alert = screen.getByRole('alert', { name: 'Deployed' });
    const callout = screen.getByRole('note', { name: 'Tip' });
    expect(alert.closest('[data-inpsrcl-theme]')).toHaveAttribute('data-inpsrcl-theme', 'dark');
    expect(callout.closest('[data-inpsrcl-reduced-motion]')).toHaveAttribute(
      'data-inpsrcl-reduced-motion',
      'reduce'
    );

    const alertCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Alert/Alert.css'),
      'utf8'
    );
    expect(alertCss).toContain('@keyframes inpsrcl-alert-in');
    expect(alertCss).toContain('--inpsrcl-motion-duration-normal');
    expect(alertCss).toContain('--inpsrcl-motion-easing-enter');
    expect(alertCss).toContain('--inpsrcl-motion-duration-fast');
    expect(alertCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(alertCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-alert");
    expect(alertCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
