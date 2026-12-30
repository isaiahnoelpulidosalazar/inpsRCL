import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Checkbox,
  CheckboxGroup,
  FormField,
  ThemeProvider,
  type CheckboxGroupOrientation,
  type CheckboxSize,
  type CheckboxTone,
} from '../src/index';

describe('Checkbox component', () => {
  it('supports uncontrolled and controlled states, description linking, and forwarded ref', () => {
    const inputRef = createRef<HTMLInputElement>();
    const onCheckedChange = vi.fn();

    function ControlledCheckbox() {
      const [checked, setChecked] = useState(false);
      return (
        <Checkbox
          checked={checked}
          onCheckedChange={(next, event) => {
            setChecked(next);
            onCheckedChange(next, event.target.checked);
          }}
        >
          Controlled option
        </Checkbox>
      );
    }

    render(
      <>
        <Checkbox ref={inputRef} defaultChecked description="Receive weekly release summaries.">
          Email digest
        </Checkbox>
        <ControlledCheckbox />
      </>
    );

    const digest = screen.getByRole('checkbox', { name: /Email digest/ }) as HTMLInputElement;
    expect(inputRef.current).toBe(digest);
    expect(digest.checked).toBe(true);
    expect(digest.closest('.inpsrcl-checkbox')).toHaveClass('inpsrcl-checkbox--checked');

    const desc = screen.getByText('Receive weekly release summaries.');
    expect(digest).toHaveAttribute('aria-describedby', desc.getAttribute('id')!);

    fireEvent.click(digest);
    expect(digest.checked).toBe(false);
    expect(digest.closest('.inpsrcl-checkbox')).not.toHaveClass('inpsrcl-checkbox--checked');

    const controlled = screen.getByRole('checkbox', {
      name: 'Controlled option',
    }) as HTMLInputElement;
    expect(controlled.checked).toBe(false);
    fireEvent.click(controlled);
    expect(controlled.checked).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledWith(true, true);
  });

  it('supports indeterminate mixed visuals, sizes, tones, invalid, disabled, and readOnly', () => {
    const sizes: CheckboxSize[] = ['sm', 'md', 'lg'];
    const tones: CheckboxTone[] = ['accent', 'neutral', 'danger'];
    const onReadOnlyChange = vi.fn();

    render(
      <>
        <Checkbox indeterminate label="Select all" />
        <Checkbox invalid label="Required consent" />
        <Checkbox disabled defaultChecked label="Locked option" />
        <Checkbox
          readOnly
          defaultChecked
          onCheckedChange={onReadOnlyChange}
          label="Readonly option"
        />
        {sizes.map((size) => (
          <Checkbox key={size} size={size} label={`size-${size}`} />
        ))}
        {tones.map((tone) => (
          <Checkbox key={tone} tone={tone} label={`tone-${tone}`} />
        ))}
      </>
    );

    const selectAll = screen.getByRole('checkbox', { name: 'Select all' }) as HTMLInputElement;
    expect(selectAll.indeterminate).toBe(true);
    expect(selectAll).toHaveAttribute('aria-checked', 'mixed');
    expect(selectAll.closest('.inpsrcl-checkbox')).toHaveClass('inpsrcl-checkbox--indeterminate');

    const invalidBox = screen.getByRole('checkbox', { name: 'Required consent' });
    expect(invalidBox).toHaveAttribute('aria-invalid', 'true');
    expect(invalidBox.closest('.inpsrcl-checkbox')).toHaveClass('inpsrcl-checkbox--invalid');

    const disabledBox = screen.getByRole('checkbox', { name: 'Locked option' });
    expect(disabledBox).toBeDisabled();

    const readOnlyBox = screen.getByRole('checkbox', {
      name: 'Readonly option',
    }) as HTMLInputElement;
    expect(readOnlyBox).toHaveAttribute('aria-readonly', 'true');
    fireEvent.click(readOnlyBox);
    expect(readOnlyBox.checked).toBe(true);
    expect(onReadOnlyChange).not.toHaveBeenCalled();

    for (const size of sizes) {
      expect(
        screen.getByRole('checkbox', { name: `size-${size}` }).closest('.inpsrcl-checkbox')
      ).toHaveClass(`inpsrcl-checkbox--${size}`);
    }
    for (const tone of tones) {
      expect(
        screen.getByRole('checkbox', { name: `tone-${tone}` }).closest('.inpsrcl-checkbox')
      ).toHaveClass(`inpsrcl-checkbox--${tone}`);
    }
  });
});

describe('CheckboxGroup component', () => {
  it('manages uncontrolled and controlled value arrays and propagates shared group props', () => {
    const groupRef = createRef<HTMLDivElement>();
    const onUncontrolledChange = vi.fn();
    const orientations: CheckboxGroupOrientation[] = ['vertical', 'horizontal'];

    function ControlledGroup() {
      const [values, setValues] = useState<string[]>(['ts']);
      return (
        <div>
          <span data-testid="controlled-values">{values.join(',')}</span>
          <CheckboxGroup
            label="Languages"
            value={values}
            onChange={setValues}
            orientation="horizontal"
            gap={4}
            size="lg"
            tone="neutral"
          >
            <Checkbox value="ts">TypeScript</Checkbox>
            <Checkbox value="py">Python</Checkbox>
            <Checkbox value="rs">Rust</Checkbox>
          </CheckboxGroup>
        </div>
      );
    }

    render(
      <>
        <CheckboxGroup
          ref={groupRef}
          name="channels"
          label="Notification Channels"
          defaultValue={['email']}
          onChange={onUncontrolledChange}
        >
          <Checkbox value="email">Email</Checkbox>
          <Checkbox value="sms">SMS</Checkbox>
          <Checkbox value="push">Push</Checkbox>
        </CheckboxGroup>

        <ControlledGroup />

        {orientations.map((orientation) => (
          <CheckboxGroup
            key={orientation}
            aria-label={`orient-${orientation}`}
            orientation={orientation}
            data-testid={`cg-${orientation}`}
          >
            <Checkbox value="a">Option A</Checkbox>
          </CheckboxGroup>
        ))}

        <FormField label="Permissions" error="Choose at least one." required>
          <CheckboxGroup name="perms">
            <Checkbox value="read">Read</Checkbox>
            <Checkbox value="write" disabled>
              Write
            </Checkbox>
          </CheckboxGroup>
        </FormField>
      </>
    );

    const channelsGroup = screen.getByRole('group', { name: 'Notification Channels' });
    expect(groupRef.current).toBe(channelsGroup);

    const email = screen.getByRole('checkbox', { name: 'Email' }) as HTMLInputElement;
    const sms = screen.getByRole('checkbox', { name: 'SMS' }) as HTMLInputElement;
    expect(email).toHaveAttribute('name', 'channels');
    expect(email.checked).toBe(true);
    expect(sms.checked).toBe(false);

    fireEvent.click(sms);
    expect(sms.checked).toBe(true);
    expect(onUncontrolledChange).toHaveBeenLastCalledWith(['email', 'sms']);

    fireEvent.click(email);
    expect(email.checked).toBe(false);
    expect(onUncontrolledChange).toHaveBeenLastCalledWith(['sms']);

    const langGroup = screen.getByRole('group', { name: 'Languages' });
    expect(langGroup).toHaveClass('inpsrcl-checkbox-group--horizontal');
    expect(langGroup.style.getPropertyValue('--inpsrcl-checkbox-group-gap')).toBe(
      'var(--inpsrcl-space-4, 1rem)'
    );

    const ts = screen.getByRole('checkbox', { name: 'TypeScript' });
    const py = screen.getByRole('checkbox', { name: 'Python' });
    expect(ts.closest('.inpsrcl-checkbox')).toHaveClass(
      'inpsrcl-checkbox--lg',
      'inpsrcl-checkbox--neutral'
    );

    fireEvent.click(py);
    expect(screen.getByTestId('controlled-values')).toHaveTextContent('ts,py');

    for (const orientation of orientations) {
      expect(screen.getByTestId(`cg-${orientation}`)).toHaveClass(
        `inpsrcl-checkbox-group--${orientation}`
      );
    }

    const permsGroup = screen.getByRole('group', { name: /Permissions/ });
    expect(permsGroup).toHaveAttribute('aria-invalid', 'true');
    expect(permsGroup).toHaveAttribute('aria-required', 'true');
    expect(screen.getByRole('checkbox', { name: 'Read' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('checkbox', { name: 'Write' })).toBeDisabled();
  });

  it('transitions cleanly between unchecked, checked, and mixed indicator states with reduced-motion safeguards', () => {
    const { rerender } = render(
      <ThemeProvider reducedMotion="reduce">
        <Checkbox aria-label="State box" checked={false} onChange={() => {}} />
      </ThemeProvider>
    );

    const root = screen.getByRole('checkbox', { name: 'State box' }).closest('.inpsrcl-checkbox')!;
    expect(root.querySelector('.inpsrcl-checkbox__icon')).toBeNull();
    expect(root.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();

    rerender(
      <ThemeProvider reducedMotion="reduce">
        <Checkbox aria-label="State box" checked indeterminate onChange={() => {}} />
      </ThemeProvider>
    );
    expect(root.querySelector('.inpsrcl-checkbox__icon--mixed')).not.toBeNull();

    rerender(
      <ThemeProvider reducedMotion="reduce">
        <Checkbox aria-label="State box" checked indeterminate={false} onChange={() => {}} />
      </ThemeProvider>
    );
    expect(root.querySelector('.inpsrcl-checkbox__icon--check')).not.toBeNull();

    const checkboxCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/Checkbox/Checkbox.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(checkboxCss).toContain('--inpsrcl-motion-duration-fast');
    expect(checkboxCss).toContain('--inpsrcl-motion-easing-standard');
    expect(checkboxCss).toContain('--inpsrcl-motion-easing-enter');
    expect(checkboxCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(checkboxCss).toContain('@keyframes inpsrcl-checkbox-indicator-in');
    expect(checkboxCss).toContain(
      "[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-checkbox__control"
    );
    expect(checkboxCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-checkbox__icon");
    expect(checkboxCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
