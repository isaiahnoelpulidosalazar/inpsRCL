import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  FormField,
  Switch,
  ThemeProvider,
  type SwitchLabelAlign,
  type SwitchLabelPlacement,
  type SwitchSize,
  type SwitchTone,
} from '../src/index';

describe('Switch component', () => {
  it('supports role="switch", aria-checked, uncontrolled/controlled toggling, Space/Enter keys, and forwarded ref', () => {
    const switchRef = createRef<HTMLButtonElement>();
    const onCheckedChange = vi.fn();

    function ControlledSwitch() {
      const [enabled, setEnabled] = useState(false);
      return (
        <Switch
          checked={enabled}
          onCheckedChange={(next) => {
            setEnabled(next);
            onCheckedChange(next);
          }}
        >
          Two-factor auth
        </Switch>
      );
    }

    const { container } = render(
      <>
        <Switch
          ref={switchRef}
          name="telemetry"
          value="yes"
          defaultChecked
          description="Send anonymized crash reports."
        >
          Crash reports
        </Switch>
        <ControlledSwitch />
      </>
    );

    const reports = screen.getByRole('switch', { name: 'Crash reports' });
    expect(switchRef.current).toBe(reports);
    expect(reports).toHaveAttribute('aria-checked', 'true');
    expect(reports.closest('.inpsrcl-switch')).toHaveClass('inpsrcl-switch--checked');

    const desc = screen.getByText('Send anonymized crash reports.');
    expect(reports).toHaveAttribute('aria-describedby', desc.getAttribute('id')!);
    expect(container.querySelector('input[type="hidden"][name="telemetry"]')).toHaveAttribute(
      'value',
      'yes'
    );

    // Clicking associated label toggles the switch
    fireEvent.click(screen.getByText('Crash reports'));
    expect(reports).toHaveAttribute('aria-checked', 'false');
    expect(container.querySelector('input[type="hidden"][name="telemetry"]')).toBeNull();

    // Space and Enter keyboard toggling
    const twoFactor = screen.getByRole('switch', { name: 'Two-factor auth' });
    expect(twoFactor).toHaveAttribute('aria-checked', 'false');

    fireEvent.keyDown(twoFactor, { key: ' ' });
    expect(twoFactor).toHaveAttribute('aria-checked', 'true');
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);

    fireEvent.keyDown(twoFactor, { key: 'Enter' });
    expect(twoFactor).toHaveAttribute('aria-checked', 'false');
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });

  it('supports label placement, alignment, fullWidth, sizes, tones, invalid, disabled, readOnly, and FormField integration', () => {
    const placements: SwitchLabelPlacement[] = ['end', 'start'];
    const alignments: SwitchLabelAlign[] = ['center', 'start'];
    const sizes: SwitchSize[] = ['sm', 'md', 'lg'];
    const tones: SwitchTone[] = ['accent', 'neutral', 'success', 'danger'];
    const onReadOnlyChange = vi.fn();

    render(
      <>
        <Switch
          label="Full row"
          labelPlacement="start"
          labelAlign="start"
          fullWidth
          checkedIcon={<span data-testid="on-icon">✓</span>}
          defaultChecked
        />
        <Switch invalid label="Invalid switch" />
        <Switch disabled defaultChecked label="Disabled switch" />
        <Switch
          readOnly
          defaultChecked
          onCheckedChange={onReadOnlyChange}
          label="Readonly switch"
        />
        {placements.map((placement) => (
          <Switch key={placement} labelPlacement={placement} label={`place-${placement}`} />
        ))}
        {alignments.map((align) => (
          <Switch key={align} labelAlign={align} label={`align-${align}`} />
        ))}
        {sizes.map((size) => (
          <Switch key={size} size={size} label={`size-${size}`} />
        ))}
        {tones.map((tone) => (
          <Switch key={tone} tone={tone} label={`tone-${tone}`} />
        ))}
        <FormField
          label="Maintenance Mode"
          hint="Pauses background jobs."
          error="Required"
          required
        >
          <Switch />
        </FormField>
      </>
    );

    const fullRow = screen.getByRole('switch', { name: 'Full row' });
    expect(fullRow.closest('.inpsrcl-switch')).toHaveClass(
      'inpsrcl-switch--label-start',
      'inpsrcl-switch--align-start',
      'inpsrcl-switch--full-width'
    );
    expect(screen.getByTestId('on-icon')).toBeInTheDocument();

    const invalidSwitch = screen.getByRole('switch', { name: 'Invalid switch' });
    expect(invalidSwitch).toHaveAttribute('aria-invalid', 'true');
    expect(invalidSwitch.closest('.inpsrcl-switch')).toHaveClass('inpsrcl-switch--invalid');

    const disabledSwitch = screen.getByRole('switch', { name: 'Disabled switch' });
    expect(disabledSwitch).toBeDisabled();
    fireEvent.keyDown(disabledSwitch, { key: ' ' });
    expect(disabledSwitch).toHaveAttribute('aria-checked', 'true');

    const readOnlySwitch = screen.getByRole('switch', { name: 'Readonly switch' });
    expect(readOnlySwitch).toHaveAttribute('aria-readonly', 'true');
    fireEvent.click(readOnlySwitch);
    fireEvent.keyDown(readOnlySwitch, { key: 'Enter' });
    expect(readOnlySwitch).toHaveAttribute('aria-checked', 'true');
    expect(onReadOnlyChange).not.toHaveBeenCalled();

    for (const placement of placements) {
      expect(
        screen.getByRole('switch', { name: `place-${placement}` }).closest('.inpsrcl-switch')
      ).toHaveClass(`inpsrcl-switch--label-${placement}`);
    }
    for (const align of alignments) {
      expect(
        screen.getByRole('switch', { name: `align-${align}` }).closest('.inpsrcl-switch')
      ).toHaveClass(`inpsrcl-switch--align-${align}`);
    }
    for (const size of sizes) {
      expect(
        screen.getByRole('switch', { name: `size-${size}` }).closest('.inpsrcl-switch')
      ).toHaveClass(`inpsrcl-switch--${size}`);
    }
    for (const tone of tones) {
      expect(
        screen.getByRole('switch', { name: `tone-${tone}` }).closest('.inpsrcl-switch')
      ).toHaveClass(`inpsrcl-switch--${tone}`);
    }

    const fieldSwitch = screen.getByRole('switch', { name: /Maintenance Mode/ });
    expect(fieldSwitch).toHaveAttribute('aria-invalid', 'true');
    expect(fieldSwitch).toHaveAttribute('aria-required', 'true');
    expect(fieldSwitch).toHaveAttribute('aria-describedby');
  });

  it('defines smooth token-driven thumb glide, dark neutral contrast, and reduced-motion safeguards in Switch.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Switch tone="neutral" defaultChecked label="Dark neutral switch" />
      </ThemeProvider>
    );

    const sw = screen.getByRole('switch', { name: 'Dark neutral switch' });
    expect(sw.closest('.inpsrcl-switch')).toHaveClass('inpsrcl-switch--checked');
    expect(sw.querySelector('.inpsrcl-switch__thumb')).not.toBeNull();
    expect(sw.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();
    expect(sw.closest('[data-inpsrcl-theme="dark"]')).not.toBeNull();

    const switchCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/Switch/Switch.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(switchCss).toContain('--inpsrcl-switch-thumb-x');
    expect(switchCss).toContain('--inpsrcl-motion-duration-normal');
    expect(switchCss).toContain('--inpsrcl-motion-duration-fast');
    expect(switchCss).toContain('--inpsrcl-motion-easing-standard');
    expect(switchCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(switchCss).toContain(
      "[data-inpsrcl-theme='dark'] .inpsrcl-switch--neutral.inpsrcl-switch--checked"
    );
    expect(switchCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-switch__control");
    expect(switchCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-switch__thumb");
    expect(switchCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
