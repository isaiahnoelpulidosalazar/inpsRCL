import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  FormField,
  Select,
  ThemeProvider,
  type SelectOption,
  type SelectSize,
  type SelectVariant,
} from '../src/index';

const FRUITS: SelectOption[] = [
  { value: 'apple', label: 'Apple', description: 'Crisp orchard fruit' },
  { value: 'apricot', label: 'Apricot', disabled: true },
  { value: 'banana', label: 'Banana' },
  { value: 'blueberry', label: 'Blueberry' },
  { value: 'cherry', label: 'Cherry' },
];

describe('Select component', () => {
  it('opens a Portal listbox, supports controlled/uncontrolled selection, clearable button, and outside click dismissal', () => {
    const triggerRef = createRef<HTMLButtonElement>();
    const onUncontrolledChange = vi.fn();

    function ControlledSelect() {
      const [val, setVal] = useState('banana');
      return (
        <div>
          <span data-testid="controlled-value">{val}</span>
          <Select
            aria-label="Controlled fruit"
            options={FRUITS}
            value={val}
            onChange={(next) => setVal(next)}
          />
        </div>
      );
    }

    const { container } = render(
      <>
        <Select
          ref={triggerRef}
          name="fruit"
          aria-label="Favorite fruit"
          placeholder="Choose fruit..."
          options={FRUITS}
          clearable
          onChange={onUncontrolledChange}
        />
        <ControlledSelect />
      </>
    );

    const trigger = screen.getByRole('combobox', { name: 'Favorite fruit' });
    expect(triggerRef.current).toBe(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('Choose fruit...');
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const listbox = screen.getByRole('listbox', { name: 'Favorite fruit' });
    // Mounted in document.body via Portal, not inside wrapper container
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);

    const disabledOption = within(listbox).getByRole('option', { name: 'Apricot' });
    expect(disabledOption).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(disabledOption);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(onUncontrolledChange).not.toHaveBeenCalled();

    fireEvent.click(within(listbox).getByRole('option', { name: 'Cherry' }));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger).toHaveTextContent('Cherry');
    expect(onUncontrolledChange).toHaveBeenCalledWith('cherry', FRUITS[4]);

    const hiddenInput = container.querySelector(
      'input[type="hidden"][name="fruit"]'
    ) as HTMLInputElement;
    expect(hiddenInput.value).toBe('cherry');

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(trigger).toHaveTextContent('Choose fruit...');
    expect(hiddenInput.value).toBe('');

    // Outside click dismisses open listbox
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();

    // Controlled select
    const controlledTrigger = screen.getByRole('combobox', { name: 'Controlled fruit' });
    expect(controlledTrigger).toHaveTextContent('Banana');
    fireEvent.click(controlledTrigger);
    fireEvent.click(screen.getByRole('option', { name: /Apple/ }));
    expect(screen.getByTestId('controlled-value')).toHaveTextContent('apple');
  });

  it('supports keyboard navigation, disabled option skipping, Escape/Tab close, and typeahead character matching', () => {
    vi.useFakeTimers();

    render(<Select aria-label="Keyboard select" options={FRUITS} />);

    const trigger = screen.getByRole('combobox', { name: 'Keyboard select' });
    act(() => {
      trigger.focus();
    });

    // ArrowDown opens and highlights first enabled option ('apple')
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const listbox = screen.getByRole('listbox');
    const options = within(listbox).getAllByRole('option');
    expect(options[0]).toHaveAttribute('data-highlighted', 'true');
    expect(trigger).toHaveAttribute('aria-activedescendant', options[0]!.id);

    // ArrowDown skips disabled 'apricot' (index 1) and highlights 'banana' (index 2)
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(options[2]).toHaveAttribute('data-highlighted', 'true');
    expect(trigger).toHaveAttribute('aria-activedescendant', options[2]!.id);

    // End jumps to last enabled option ('cherry', index 4), Home jumps back to 'apple' (index 0)
    fireEvent.keyDown(trigger, { key: 'End' });
    expect(options[4]).toHaveAttribute('data-highlighted', 'true');
    fireEvent.keyDown(trigger, { key: 'Home' });
    expect(options[0]).toHaveAttribute('data-highlighted', 'true');

    // Typeahead multi-character match ('bl' -> Blueberry)
    fireEvent.keyDown(trigger, { key: 'b' });
    expect(options[2]).toHaveAttribute('data-highlighted', 'true');
    fireEvent.keyDown(trigger, { key: 'l' });
    expect(options[3]).toHaveAttribute('data-highlighted', 'true');

    // Wait for typeahead buffer reset, then type 'a' (skips disabled Apricot and matches Apple)
    act(() => {
      vi.advanceTimersByTime(600);
    });
    fireEvent.keyDown(trigger, { key: 'a' });
    expect(options[0]).toHaveAttribute('data-highlighted', 'true');

    // Enter commits highlighted option and closes
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger).toHaveTextContent('Apple');

    // Typeahead while closed selects next matching enabled option ('c' -> Cherry)
    act(() => {
      vi.advanceTimersByTime(600);
    });
    fireEvent.keyDown(trigger, { key: 'c' });
    expect(trigger).toHaveTextContent('Cherry');

    // Space opens, Escape closes without mutating selection
    fireEvent.keyDown(trigger, { key: ' ' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger).toHaveTextContent('Cherry');

    vi.useRealTimers();
  });

  it('supports sizes, variants, invalid, disabled, readOnly, emptyMessage, and FormField integration', () => {
    const sizes: SelectSize[] = ['sm', 'md', 'lg'];
    const variants: SelectVariant[] = ['outline', 'filled'];

    render(
      <>
        <Select aria-label="Empty select" options={[]} emptyMessage="Nothing found" />
        <Select aria-label="Invalid select" options={FRUITS} invalid />
        <Select aria-label="Disabled select" options={FRUITS} disabled />
        <Select aria-label="Readonly select" options={FRUITS} defaultValue="banana" readOnly />
        {sizes.map((size) => (
          <Select key={size} aria-label={`size-${size}`} options={FRUITS} size={size} />
        ))}
        {variants.map((variant) => (
          <Select
            key={variant}
            aria-label={`variant-${variant}`}
            options={FRUITS}
            variant={variant}
          />
        ))}
        <FormField label="Country" hint="Select billing country." error="Required field" required>
          <Select options={FRUITS} fullWidth />
        </FormField>
      </>
    );

    const emptyTrigger = screen.getByRole('combobox', { name: 'Empty select' });
    fireEvent.click(emptyTrigger);
    expect(screen.getByText('Nothing found')).toBeInTheDocument();
    fireEvent.keyDown(emptyTrigger, { key: 'Tab' });
    expect(screen.queryByRole('listbox')).toBeNull();

    const invalidTrigger = screen.getByRole('combobox', { name: 'Invalid select' });
    expect(invalidTrigger).toHaveAttribute('aria-invalid', 'true');
    expect(invalidTrigger.closest('.inpsrcl-select')).toHaveClass('inpsrcl-select--invalid');

    const disabledTrigger = screen.getByRole('combobox', { name: 'Disabled select' });
    expect(disabledTrigger).toBeDisabled();

    const readonlyTrigger = screen.getByRole('combobox', { name: 'Readonly select' });
    expect(readonlyTrigger).toHaveAttribute('aria-readonly', 'true');
    fireEvent.click(readonlyTrigger);
    expect(screen.queryByRole('listbox')).toBeNull();

    for (const size of sizes) {
      expect(
        screen.getByRole('combobox', { name: `size-${size}` }).closest('.inpsrcl-select')
      ).toHaveClass(`inpsrcl-select--${size}`);
    }
    for (const variant of variants) {
      expect(
        screen.getByRole('combobox', { name: `variant-${variant}` }).closest('.inpsrcl-select')
      ).toHaveClass(`inpsrcl-select--${variant}`);
    }

    const fieldTrigger = screen.getByRole('combobox', { name: /Country/ });
    expect(fieldTrigger).toHaveAttribute('aria-invalid', 'true');
    expect(fieldTrigger).toHaveAttribute('aria-required', 'true');
    expect(fieldTrigger).toHaveAttribute('aria-describedby');
    expect(fieldTrigger.closest('.inpsrcl-select')).toHaveClass('inpsrcl-select--full-width');
  });

  it('defines motion-token transitions, lightweight menu entrance without option re-animation, dark invalid ring, and reduced-motion safeguards in Select.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Select
          aria-label="Dark invalid select"
          options={FRUITS}
          invalid
          clearable
          defaultValue="apple"
        />
      </ThemeProvider>
    );

    const trigger = screen.getByRole('combobox', { name: 'Dark invalid select' });
    expect(trigger.closest('[data-inpsrcl-theme="dark"]')).not.toBeNull();
    expect(trigger.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();
    expect(trigger.closest('.inpsrcl-select')).toHaveClass('inpsrcl-select--invalid');

    const selectCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/Select/Select.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(selectCss).toContain('--inpsrcl-motion-duration-fast');
    expect(selectCss).toContain('--inpsrcl-motion-easing-standard');
    expect(selectCss).toContain('--inpsrcl-motion-easing-enter');
    expect(selectCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(selectCss).toContain('@keyframes inpsrcl-select-menu-in');
    expect(selectCss).toContain("[data-inpsrcl-theme='dark'] .inpsrcl-select--invalid");

    const optionRuleMatch = selectCss.match(/\.inpsrcl-select__option \{ box-sizing:([^}]+)\}/);
    expect(optionRuleMatch?.[1]).toContain('transition-property: background-color, color;');
    expect(optionRuleMatch?.[1]).not.toContain('animation:');

    expect(selectCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-select__trigger");
    expect(selectCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-select__menu");
    expect(selectCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
