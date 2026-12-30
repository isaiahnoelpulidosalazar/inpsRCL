import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  FormField,
  NumberInput,
  ThemeProvider,
  type NumberInputSize,
  type NumberInputVariant,
} from '../src/index';

describe('NumberInput component', () => {
  it('supports increment/decrement stepper buttons, min/max clamping, decimal precision, and ArrowUp/Down navigation', () => {
    const ref = createRef<HTMLInputElement>();
    const onChange = vi.fn();

    render(
      <NumberInput
        ref={ref}
        aria-label="Unit price"
        defaultValue={1.1}
        min={0}
        max={2}
        step={0.1}
        precision={2}
        prefix="$"
        suffix="USD"
        onChange={onChange}
      />
    );

    const spinbutton = screen.getByRole('spinbutton', { name: 'Unit price' });
    const incBtn = screen.getByRole('button', { name: 'Increment' });
    const decBtn = screen.getByRole('button', { name: 'Decrement' });

    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(spinbutton).toHaveValue('1.10');
    expect(spinbutton).toHaveAttribute('aria-valuemin', '0');
    expect(spinbutton).toHaveAttribute('aria-valuemax', '2');
    expect(spinbutton).toHaveAttribute('aria-valuenow', '1.1');
    expect(screen.getByText('$')).toBeInTheDocument();
    expect(screen.getByText('USD')).toBeInTheDocument();

    // Decimal precision without IEEE-754 float drift (1.1 + 0.1 = 1.2, formatted '1.20')
    fireEvent.click(incBtn);
    expect(onChange).toHaveBeenLastCalledWith(1.2);
    expect(spinbutton).toHaveValue('1.20');

    // Keyboard ArrowUp / ArrowDown / Shift+ArrowUp / Home / End
    fireEvent.keyDown(spinbutton, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(1.3);
    expect(spinbutton).toHaveValue('1.30');

    fireEvent.keyDown(spinbutton, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(1.2);

    // End clamps to max (2) and disables Increment button
    fireEvent.keyDown(spinbutton, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(spinbutton).toHaveValue('2.00');
    expect(incBtn).toBeDisabled();

    // Home clamps to min (0) and disables Decrement button
    fireEvent.keyDown(spinbutton, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(spinbutton).toHaveValue('0.00');
    expect(decBtn).toBeDisabled();

    // Manual typed out-of-range input clamps cleanly on blur
    fireEvent.focus(spinbutton);
    fireEvent.change(spinbutton, { target: { value: '99' } });
    fireEvent.blur(spinbutton);
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(spinbutton).toHaveValue('2.00');
  });

  it('supports controlled values, split stepper layout, clearing to null, and formatValue', () => {
    function ControlledNumber() {
      const [val, setVal] = useState<number | null>(5);
      return (
        <div>
          <span data-testid="num-out">{val === null ? 'empty' : val}</span>
          <NumberInput
            aria-label="Quantity"
            stepperLayout="split"
            min={1}
            max={20}
            value={val}
            formatValue={(n) => `${n} pcs`}
            onChange={setVal}
          />
        </div>
      );
    }

    render(<ControlledNumber />);

    const input = screen.getByRole('spinbutton', { name: 'Quantity' });
    expect(input).toHaveValue('5 pcs');

    fireEvent.click(screen.getByRole('button', { name: 'Increment' }));
    expect(screen.getByTestId('num-out')).toHaveTextContent('6');

    fireEvent.click(screen.getByRole('button', { name: 'Decrement' }));
    expect(screen.getByTestId('num-out')).toHaveTextContent('5');

    // Focusing shows editable raw number; clearing emits null
    fireEvent.focus(input);
    expect(input).toHaveValue('5');
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByTestId('num-out')).toHaveTextContent('empty');
    fireEvent.blur(input);
    expect(input).toHaveValue('');
  });

  it('supports sizes, variants, invalid/disabled/readOnly states, and FormField integration', () => {
    const sizes: NumberInputSize[] = ['sm', 'md', 'lg'];
    const variants: NumberInputVariant[] = ['outline', 'filled', 'underline'];

    render(
      <>
        {sizes.map((size) => (
          <NumberInput key={size} aria-label={`size-${size}`} size={size} defaultValue={1} />
        ))}
        {variants.map((variant) => (
          <NumberInput
            key={variant}
            aria-label={`variant-${variant}`}
            variant={variant}
            defaultValue={2}
          />
        ))}
        <NumberInput aria-label="Disabled num" disabled defaultValue={4} />
        <NumberInput aria-label="Readonly num" readOnly defaultValue={8} />
        <FormField label="Retry limit" hint="Up to 10 retries." error="Value required" required>
          <NumberInput min={1} max={10} />
        </FormField>
      </>
    );

    for (const size of sizes) {
      expect(
        screen.getByRole('spinbutton', { name: `size-${size}` }).closest('.inpsrcl-number-input')
      ).toHaveClass(`inpsrcl-number-input--${size}`);
    }
    for (const variant of variants) {
      expect(
        screen
          .getByRole('spinbutton', { name: `variant-${variant}` })
          .closest('.inpsrcl-number-input')
      ).toHaveClass(`inpsrcl-number-input--${variant}`);
    }

    const disabledInput = screen.getByRole('spinbutton', { name: 'Disabled num' });
    expect(disabledInput).toBeDisabled();

    const readonlyInput = screen.getByRole('spinbutton', { name: 'Readonly num' });
    expect(readonlyInput).toHaveAttribute('readonly');
    fireEvent.keyDown(readonlyInput, { key: 'ArrowUp' });
    expect(readonlyInput).toHaveValue('8');

    const fieldInput = screen.getByRole('spinbutton', { name: /Retry limit/ });
    expect(fieldInput).toHaveAttribute('aria-invalid', 'true');
    expect(fieldInput).toHaveAttribute('aria-required', 'true');
    expect(fieldInput).toHaveAttribute('aria-describedby');
  });

  it('defines token-driven focus and stepper transitions, dark invalid shadow, and reduced-motion safeguards in NumberInput.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <NumberInput aria-label="Reduced counter" invalid defaultValue={3} />
      </ThemeProvider>
    );

    const spin = screen.getByRole('spinbutton', { name: 'Reduced counter' });
    expect(spin.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();
    expect(spin.closest('[data-inpsrcl-theme="dark"]')).not.toBeNull();

    const numCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/NumberInput/NumberInput.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(numCss).toContain('--inpsrcl-motion-duration-fast');
    expect(numCss).toContain('--inpsrcl-motion-easing-standard');
    expect(numCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(numCss).toContain("[data-inpsrcl-theme='dark'] .inpsrcl-number-input--invalid");
    expect(numCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-number-input");
    expect(numCss).toContain(
      "[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-number-input__stepper"
    );
    expect(numCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
