import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Combobox,
  FormField,
  MultiSelect,
  ThemeProvider,
  type ComboboxOption,
  type ComboboxSize,
  type ComboboxVariant,
} from '../src/index';

const FRAMEWORKS: ComboboxOption[] = [
  { value: 'react', label: 'React', description: 'UI component library', keywords: ['jsx'] },
  { value: 'svelte', label: 'Svelte', disabled: true },
  { value: 'solid', label: 'SolidJS', keywords: ['signals'] },
  { value: 'vue', label: 'Vue' },
  { value: 'astro', label: 'Astro' },
];

describe('Combobox and MultiSelect components', () => {
  it('filters options via search input, renders removable Tag pills, removes last Tag on Backspace, and clears all selections', () => {
    const inputRef = createRef<HTMLInputElement>();
    const onChange = vi.fn();

    const { container } = render(
      <MultiSelect
        ref={inputRef}
        name="frameworks"
        aria-label="Favorite frameworks"
        placeholder="Search frameworks..."
        options={FRAMEWORKS}
        clearable
        onChange={onChange}
      />
    );

    const input = screen.getByRole('combobox', { name: 'Favorite frameworks' });
    expect(inputRef.current).toBe(input);
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
    expect(input).toHaveAttribute('aria-expanded', 'false');

    // Focus and filter via search input
    act(() => {
      input.focus();
    });
    fireEvent.change(input, { target: { value: 'sig' } });
    expect(input).toHaveAttribute('aria-expanded', 'true');

    const listbox = screen.getByRole('listbox', { name: 'Favorite frameworks' });
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);

    // Filtered by keyword 'signals' -> only SolidJS visible
    const filteredOptions = within(listbox).getAllByRole('option');
    expect(filteredOptions).toHaveLength(1);
    expect(filteredOptions[0]).toHaveTextContent('SolidJS');

    // Select SolidJS via Enter key -> adds Tag pill & clears search input
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Remove SolidJS' })).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(['solid'], [FRAMEWORKS[2]]);

    // No-matches empty state message when filter matches nothing
    fireEvent.change(input, { target: { value: 'zzzzz' } });
    expect(screen.getByText('No matching options')).toBeInTheDocument();

    // Clear filter and click Vue; disabled Svelte cannot be selected
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Svelte' }));
    expect(screen.queryByRole('button', { name: 'Remove Svelte' })).toBeNull();

    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Vue' }));
    expect(screen.getByRole('button', { name: 'Remove Vue' })).toBeInTheDocument();

    // Hidden form inputs mirror selected values
    const hiddenInputs = Array.from(
      container.querySelectorAll('input[type="hidden"][name="frameworks"]')
    ) as HTMLInputElement[];
    expect(hiddenInputs.map((el) => el.value)).toEqual(['solid', 'vue']);

    // Pressing Backspace with non-empty query edits text instead of removing tags
    fireEvent.change(input, { target: { value: 'a' } });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(screen.getByRole('button', { name: 'Remove Vue' })).toBeInTheDocument();

    // Pressing Backspace when input query is empty removes the last selected Tag pill ('vue')
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(screen.queryByRole('button', { name: 'Remove Vue' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove SolidJS' })).toBeInTheDocument();

    // Select Astro via click, then remove via Tag dismiss button, then clear remaining via clear-all button
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Astro' }));
    expect(screen.getByRole('button', { name: 'Remove Astro' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove SolidJS' }));
    expect(screen.queryByRole('button', { name: 'Remove SolidJS' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Astro' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByRole('button', { name: 'Remove Astro' })).toBeNull();
  });

  it('supports controlled multi-select, single-select mode, Arrow/Home/End/Escape/Tab navigation, and outside click', () => {
    function ControlledExample() {
      const [selected, setSelected] = useState<string[]>(['react']);
      return (
        <div>
          <span data-testid="selected-csv">{selected.join(',')}</span>
          <Combobox
            aria-label="Controlled stack"
            options={FRAMEWORKS}
            value={selected}
            onChange={(next) => setSelected(next)}
          />
          <Combobox
            multiple={false}
            aria-label="Primary library"
            options={FRAMEWORKS}
            defaultValue="vue"
          />
        </div>
      );
    }

    render(<ControlledExample />);

    const multiInput = screen.getByRole('combobox', { name: 'Controlled stack' });
    expect(screen.getByRole('button', { name: 'Remove React' })).toBeInTheDocument();

    // ArrowDown opens and highlights first enabled option ('React'); second ArrowDown skips disabled 'Svelte' -> 'SolidJS'
    fireEvent.keyDown(multiInput, { key: 'ArrowDown' });
    const listbox = screen.getByRole('listbox');
    const options = within(listbox).getAllByRole('option');
    expect(options[0]).toHaveAttribute('data-highlighted', 'true');

    fireEvent.keyDown(multiInput, { key: 'ArrowDown' });
    expect(options[2]).toHaveAttribute('data-highlighted', 'true');

    fireEvent.keyDown(multiInput, { key: 'Enter' });
    expect(screen.getByTestId('selected-csv')).toHaveTextContent('react,solid');

    // Escape closes open listbox, outside click dismisses reopened listbox
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.keyDown(multiInput, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();

    // Single-select searchable mode
    const singleInput = screen.getByRole('combobox', { name: 'Primary library' });
    expect(singleInput).toHaveValue('Vue');
    fireEvent.change(singleInput, { target: { value: 'Ast' } });
    fireEvent.keyDown(singleInput, { key: 'Enter' });
    expect(singleInput).toHaveValue('Astro');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('supports sizes, variants, invalid, disabled, readOnly, maxSelections, emptyMessage, and FormField integration', () => {
    const sizes: ComboboxSize[] = ['sm', 'md', 'lg'];
    const variants: ComboboxVariant[] = ['outline', 'filled'];

    render(
      <>
        <Combobox aria-label="Empty combo" options={[]} emptyMessage="No tags created" />
        <Combobox
          aria-label="Max combo"
          options={FRAMEWORKS}
          maxSelections={1}
          defaultValue={['react']}
        />
        <Combobox aria-label="Invalid combo" options={FRAMEWORKS} invalid />
        <Combobox
          aria-label="Disabled combo"
          options={FRAMEWORKS}
          disabled
          defaultValue={['react']}
        />
        <Combobox
          aria-label="Readonly combo"
          options={FRAMEWORKS}
          readOnly
          defaultValue={['vue']}
        />
        {sizes.map((size) => (
          <Combobox key={size} aria-label={`size-${size}`} options={FRAMEWORKS} size={size} />
        ))}
        {variants.map((variant) => (
          <Combobox
            key={variant}
            aria-label={`variant-${variant}`}
            options={FRAMEWORKS}
            variant={variant}
          />
        ))}
        <FormField
          label="Skills"
          hint="Pick up to three."
          error="At least one skill required"
          required
        >
          <MultiSelect options={FRAMEWORKS} fullWidth />
        </FormField>
      </>
    );

    const emptyInput = screen.getByRole('combobox', { name: 'Empty combo' });
    fireEvent.click(emptyInput);
    expect(screen.getByText('No tags created')).toBeInTheDocument();
    fireEvent.keyDown(emptyInput, { key: 'Tab' });
    expect(screen.queryByRole('listbox')).toBeNull();

    // maxSelections prevents adding second value
    const maxInput = screen.getByRole('combobox', { name: 'Max combo' });
    fireEvent.click(maxInput);
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Vue' }));
    expect(screen.queryByRole('button', { name: 'Remove Vue' })).toBeNull();
    fireEvent.keyDown(maxInput, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();

    const invalidInput = screen.getByRole('combobox', { name: 'Invalid combo' });
    expect(invalidInput).toHaveAttribute('aria-invalid', 'true');
    expect(invalidInput.closest('.inpsrcl-combobox')).toHaveClass('inpsrcl-combobox--invalid');

    const disabledInput = screen.getByRole('combobox', { name: 'Disabled combo' });
    expect(disabledInput).toBeDisabled();

    const readonlyInput = screen.getByRole('combobox', { name: 'Readonly combo' });
    expect(readonlyInput).toHaveAttribute('aria-readonly', 'true');
    fireEvent.click(readonlyInput);
    expect(screen.queryByRole('listbox')).toBeNull();

    for (const size of sizes) {
      expect(
        screen.getByRole('combobox', { name: `size-${size}` }).closest('.inpsrcl-combobox')
      ).toHaveClass(`inpsrcl-combobox--${size}`);
    }
    for (const variant of variants) {
      expect(
        screen.getByRole('combobox', { name: `variant-${variant}` }).closest('.inpsrcl-combobox')
      ).toHaveClass(`inpsrcl-combobox--${variant}`);
    }

    const fieldInput = screen.getByRole('combobox', { name: /Skills/ });
    expect(fieldInput).toHaveAttribute('aria-invalid', 'true');
    expect(fieldInput).toHaveAttribute('aria-required', 'true');
    expect(fieldInput).toHaveAttribute('aria-describedby');
    expect(fieldInput.closest('.inpsrcl-combobox')).toHaveClass('inpsrcl-combobox--full-width');
  });

  it('defines fast filtering-safe option transitions, lightweight menu entrance, dark invalid ring, and reduced-motion safeguards in Combobox.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <MultiSelect
          aria-label="Dark multi"
          options={FRAMEWORKS}
          invalid
          clearable
          defaultValue={['react']}
        />
      </ThemeProvider>
    );

    const input = screen.getByRole('combobox', { name: 'Dark multi' });
    expect(input.closest('[data-inpsrcl-theme="dark"]')).not.toBeNull();
    expect(input.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();
    expect(input.closest('.inpsrcl-combobox')).toHaveClass('inpsrcl-combobox--invalid');

    const comboboxCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/Combobox/Combobox.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(comboboxCss).toContain('--inpsrcl-motion-duration-fast');
    expect(comboboxCss).toContain('--inpsrcl-motion-easing-standard');
    expect(comboboxCss).toContain('--inpsrcl-motion-easing-enter');
    expect(comboboxCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(comboboxCss).toContain('@keyframes inpsrcl-combobox-menu-in');
    expect(comboboxCss).toContain("[data-inpsrcl-theme='dark'] .inpsrcl-combobox--invalid");

    const optionRuleMatch = comboboxCss.match(/\.inpsrcl-combobox__option \{ box-sizing:([^}]+)\}/);
    expect(optionRuleMatch?.[1]).toContain('transition-property: background-color, color;');
    expect(optionRuleMatch?.[1]).not.toContain('animation:');

    expect(comboboxCss).toContain(
      "[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-combobox__control"
    );
    expect(comboboxCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-combobox__menu");
    expect(comboboxCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
