import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { FormField, Input, ThemeProvider, type InputSize, type InputVariant } from '../src/index';

describe('Input component', () => {
  it('renders sizes, variants, invalid state, fullWidth, addons, prefix/suffix, and forwards ref to input', () => {
    const inputRef = createRef<HTMLInputElement>();
    const sizes: InputSize[] = ['sm', 'md', 'lg'];
    const variants: InputVariant[] = ['outline', 'filled', 'underline'];

    render(
      <>
        <Input
          ref={inputRef}
          aria-label="Domain name"
          placeholder="example"
          leftAddon="https://"
          rightAddon=".dev"
          prefix={<span data-testid="prefix-icon">@</span>}
          suffix={<span data-testid="suffix-label">TLS</span>}
          invalid
          fullWidth={false}
          htmlSize={18}
          inputClassName="custom-input-el"
          data-testid="domain-input"
        />
        {sizes.map((size) => (
          <Input key={size} aria-label={`size-${size}`} size={size} />
        ))}
        {variants.map((variant) => (
          <Input key={variant} aria-label={`variant-${variant}`} variant={variant} />
        ))}
      </>
    );

    const input = screen.getByLabelText('Domain name');
    expect(inputRef.current).toBe(input);
    expect(input).toHaveClass('insrcl-input', 'custom-input-el');
    expect(input).toHaveAttribute('size', '18');
    expect(input).toHaveAttribute('aria-invalid', 'true');

    const group = input.closest('.insrcl-input-group');
    expect(group).toHaveClass(
      'insrcl-input-group--md',
      'insrcl-input-group--outline',
      'insrcl-input-group--invalid',
      'insrcl-input-group--has-left-addon',
      'insrcl-input-group--has-right-addon'
    );
    expect(group).not.toHaveClass('insrcl-input-group--full-width');

    expect(screen.getByText('https://')).toHaveClass(
      'insrcl-input-addon',
      'insrcl-input-addon--left'
    );
    expect(screen.getByText('.dev')).toHaveClass('insrcl-input-addon', 'insrcl-input-addon--right');
    expect(screen.getByTestId('prefix-icon').parentElement).toHaveClass(
      'insrcl-input-affix',
      'insrcl-input-affix--prefix'
    );
    expect(screen.getByTestId('suffix-label').parentElement).toHaveClass(
      'insrcl-input-affix',
      'insrcl-input-affix--suffix'
    );

    for (const size of sizes) {
      expect(screen.getByLabelText(`size-${size}`).closest('.insrcl-input-group')).toHaveClass(
        `insrcl-input-group--${size}`
      );
    }
    for (const variant of variants) {
      expect(
        screen.getByLabelText(`variant-${variant}`).closest('.insrcl-input-group')
      ).toHaveClass(`insrcl-input-group--${variant}`);
    }
  });

  it('supports clearable button in uncontrolled and controlled modes and hides when disabled/readOnly', () => {
    const onUncontrolledChange = vi.fn();
    const onUncontrolledClear = vi.fn();
    const onControlledClear = vi.fn();

    function ControlledInput() {
      const [val, setVal] = useState('react');
      return (
        <Input
          aria-label="Controlled search"
          value={val}
          onChange={(event) => setVal(event.target.value)}
          clearable
          clearLabel="Reset search"
          onClear={onControlledClear}
        />
      );
    }

    render(
      <>
        <Input
          aria-label="Uncontrolled query"
          defaultValue="hello"
          clearable
          onChange={onUncontrolledChange}
          onClear={onUncontrolledClear}
        />
        <ControlledInput />
        <Input aria-label="Disabled clearable" defaultValue="locked" clearable disabled />
        <Input aria-label="Readonly clearable" defaultValue="fixed" clearable readOnly />
      </>
    );

    const uncontrolled = screen.getByLabelText('Uncontrolled query') as HTMLInputElement;
    const clearBtn = screen.getByRole('button', { name: 'Clear input' });
    fireEvent.click(clearBtn);

    expect(uncontrolled.value).toBe('');
    expect(onUncontrolledClear).toHaveBeenCalledTimes(1);
    expect(onUncontrolledChange).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(uncontrolled);
    expect(screen.queryByRole('button', { name: 'Clear input' })).not.toBeInTheDocument();

    fireEvent.change(uncontrolled, { target: { value: 'typed' } });
    expect(screen.getByRole('button', { name: 'Clear input' })).toBeInTheDocument();

    const controlled = screen.getByLabelText('Controlled search') as HTMLInputElement;
    expect(controlled.value).toBe('react');
    fireEvent.click(screen.getByRole('button', { name: 'Reset search' }));
    expect(controlled.value).toBe('');
    expect(onControlledClear).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(controlled);
    expect(screen.queryByRole('button', { name: 'Reset search' })).not.toBeInTheDocument();

    expect(screen.getByLabelText('Disabled clearable')).toBeDisabled();
    expect(screen.getByLabelText('Readonly clearable')).toHaveAttribute('readonly');
  });

  it('inherits id, size, required, invalid, and aria-describedby from FormField', () => {
    render(
      <FormField
        id="username-field"
        label="Username"
        hint="Use lowercase letters."
        error="Username is already taken."
        size="lg"
        required
      >
        <Input placeholder="ada_lovelace" />
      </FormField>
    );

    const input = screen.getByLabelText(/Username/);
    expect(input).toHaveAttribute('id', 'username-field');
    expect(input).toHaveAttribute('aria-describedby', 'username-field-error username-field-hint');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toBeRequired();
    expect(input.closest('.insrcl-input-group')).toHaveClass(
      'insrcl-input-group--lg',
      'insrcl-input-group--invalid'
    );
  });

  it('defines token-driven focus transitions, dark invalid shadow, and reduced-motion safeguards in Input.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Input aria-label="Reduced input" invalid defaultValue="hello" clearable />
      </ThemeProvider>
    );

    const input = screen.getByLabelText('Reduced input');
    expect(input.closest('[data-insrcl-reduced-motion="reduce"]')).not.toBeNull();
    expect(input.closest('[data-insrcl-theme="dark"]')).not.toBeNull();

    const inputCss = fs
      .readFileSync(path.resolve(import.meta.dirname, '../src/components/Input/Input.css'), 'utf8')
      .replace(/\s+/g, ' ');

    expect(inputCss).toContain('--insrcl-motion-duration-fast');
    expect(inputCss).toContain('--insrcl-motion-easing-standard');
    expect(inputCss).toContain('--insrcl-motion-offset-press-scale');
    expect(inputCss).toContain("[data-insrcl-theme='dark'] .insrcl-input-group--invalid");
    expect(inputCss).toContain("[data-insrcl-reduced-motion='reduce'] .insrcl-input-field");
    expect(inputCss).toContain("[data-insrcl-reduced-motion='reduce'] .insrcl-input-clear");
    expect(inputCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
