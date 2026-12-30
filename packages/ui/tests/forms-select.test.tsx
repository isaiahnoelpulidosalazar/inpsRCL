import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Combobox,
  FormField,
  MultiSelect,
  Select,
  type ComboboxOption,
  type ComboboxSize,
  type ComboboxVariant,
  type SelectOption,
  type SelectSize,
  type SelectVariant,
} from '../src/index';

const SELECT_FRUITS: SelectOption[] = [
  { value: 'apple', label: 'Apple', description: 'Crisp orchard fruit' },
  { value: 'apricot', label: 'Apricot', disabled: true },
  { value: 'banana', label: 'Banana' },
  { value: 'blueberry', label: 'Blueberry' },
  { value: 'blue-plum', label: <span>Blue Plum</span>, textValue: 'Blue Plum' },
  { value: 'cherry', label: 'Cherry' },
];

const COMBO_FRAMEWORKS: ComboboxOption[] = [
  {
    value: 'react',
    label: 'React',
    description: 'Declarative UI component library',
    keywords: ['jsx', 'hooks'],
  },
  { value: 'svelte', label: 'Svelte', disabled: true },
  { value: 'solid', label: 'SolidJS', keywords: ['signals', 'fine-grained'] },
  { value: 'vue', label: 'Vue', description: 'Progressive framework' },
  { value: 'astro', label: <span>Astro Island</span>, textValue: 'Astro Island' },
];

describe('forms-select test suite', () => {
  describe('Select', () => {
    it('supports Portal mounting, custom renderers, controlled/uncontrolled selection, clearable, and outside dismissal', () => {
      const triggerRef = createRef<HTMLButtonElement>();
      const onChange = vi.fn();
      const onValueChange = vi.fn();
      const onOpenChange = vi.fn();

      function ControlledSelect() {
        const [val, setVal] = useState('banana');
        return (
          <div>
            <span data-testid="select-controlled-val">{val}</span>
            <Select
              aria-label="Controlled select"
              options={SELECT_FRUITS}
              value={val}
              onValueChange={setVal}
            />
          </div>
        );
      }

      const customPortalRoot = document.createElement('div');
      customPortalRoot.setAttribute('data-testid', 'custom-select-portal');
      document.body.appendChild(customPortalRoot);

      try {
        const { container } = render(
          <>
            <Select
              ref={triggerRef}
              name="fruit"
              aria-label="Favorite fruit"
              placeholder="Choose a fruit..."
              options={SELECT_FRUITS}
              clearable
              clearLabel="Reset fruit"
              portalContainer={customPortalRoot}
              maxMenuHeight={220}
              renderValue={(opt) => (opt ? `Picked: ${opt.value}` : 'Nothing picked')}
              renderOption={(opt, state) => (
                <span data-testid={`opt-${opt.value}`}>
                  {opt.label}
                  {state.selected ? ' [selected]' : ''}
                  {state.highlighted ? ' [active]' : ''}
                </span>
              )}
              onChange={onChange}
              onValueChange={onValueChange}
              onOpenChange={onOpenChange}
            />
            <ControlledSelect />
          </>
        );

        const trigger = screen.getByRole('combobox', { name: 'Favorite fruit' });
        expect(triggerRef.current).toBe(trigger);
        expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveTextContent('Nothing picked');
        expect(screen.queryByRole('listbox')).toBeNull();

        fireEvent.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(onOpenChange).toHaveBeenCalledWith(true);

        const listbox = screen.getByRole('listbox', { name: 'Favorite fruit' });
        expect(container.contains(listbox)).toBe(false);
        expect(customPortalRoot.contains(listbox)).toBe(true);
        expect(listbox.style.maxHeight).toBe('220px');

        // Disabled option cannot be selected
        const apricotOpt = within(listbox).getByRole('option', { name: /Apricot/ });
        expect(apricotOpt).toHaveAttribute('aria-disabled', 'true');
        fireEvent.click(apricotOpt);
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByRole('listbox')).toBeInTheDocument();

        // Click Cherry option
        fireEvent.click(within(listbox).getByRole('option', { name: /Cherry/ }));
        expect(screen.queryByRole('listbox')).toBeNull();
        expect(onOpenChange).toHaveBeenLastCalledWith(false);
        expect(onChange).toHaveBeenCalledWith('cherry', SELECT_FRUITS[5]);
        expect(onValueChange).toHaveBeenCalledWith('cherry');
        expect(trigger).toHaveTextContent('Picked: cherry');
        expect(document.activeElement).toBe(trigger);

        const hiddenInput = container.querySelector(
          'input[type="hidden"][name="fruit"]'
        ) as HTMLInputElement;
        expect(hiddenInput.value).toBe('cherry');

        // Clearable resets selection and focuses trigger
        fireEvent.click(screen.getByRole('button', { name: 'Reset fruit' }));
        expect(onChange).toHaveBeenLastCalledWith('', undefined);
        expect(onValueChange).toHaveBeenLastCalledWith('');
        expect(hiddenInput.value).toBe('');
        expect(trigger).toHaveTextContent('Nothing picked');
        expect(document.activeElement).toBe(trigger);

        // Outside pointerDown closes open listbox
        fireEvent.click(trigger);
        expect(screen.getByRole('listbox')).toBeInTheDocument();
        fireEvent.pointerDown(document.body);
        expect(screen.queryByRole('listbox')).toBeNull();

        // Controlled select updates external state
        const controlled = screen.getByRole('combobox', { name: 'Controlled select' });
        expect(controlled).toHaveTextContent('Banana');
        fireEvent.click(controlled);
        fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /Apple/ }));
        expect(screen.getByTestId('select-controlled-val')).toHaveTextContent('apple');
        expect(controlled).toHaveTextContent('Apple');
      } finally {
        customPortalRoot.remove();
      }
    });

    it('supports full WAI-ARIA keyboard navigation, disabled skipping, Escape/Tab close, and typeahead matching', () => {
      vi.useFakeTimers();

      const onChange = vi.fn();
      render(<Select aria-label="Keyboard select" options={SELECT_FRUITS} onChange={onChange} />);

      const trigger = screen.getByRole('combobox', { name: 'Keyboard select' });
      act(() => {
        trigger.focus();
      });

      // ArrowDown opens and highlights first enabled option (Apple, index 0)
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
      const listbox = screen.getByRole('listbox');
      const options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveAttribute('data-highlighted', 'true');
      expect(trigger).toHaveAttribute('aria-activedescendant', options[0]!.id);

      // ArrowDown skips disabled Apricot (index 1) -> Banana (index 2)
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
      expect(options[2]).toHaveAttribute('data-highlighted', 'true');
      expect(trigger).toHaveAttribute('aria-activedescendant', options[2]!.id);

      // ArrowUp skips disabled Apricot (index 1) -> Apple (index 0)
      fireEvent.keyDown(trigger, { key: 'ArrowUp' });
      expect(options[0]).toHaveAttribute('data-highlighted', 'true');

      // End / PageDown jump to last enabled option (Cherry, index 5)
      fireEvent.keyDown(trigger, { key: 'End' });
      expect(options[5]).toHaveAttribute('data-highlighted', 'true');

      // Home / PageUp jump to first enabled option (Apple, index 0)
      fireEvent.keyDown(trigger, { key: 'Home' });
      expect(options[0]).toHaveAttribute('data-highlighted', 'true');

      fireEvent.keyDown(trigger, { key: 'PageDown' });
      expect(options[5]).toHaveAttribute('data-highlighted', 'true');
      fireEvent.keyDown(trigger, { key: 'PageUp' });
      expect(options[0]).toHaveAttribute('data-highlighted', 'true');

      // Multi-character typeahead with space matching textValue ("blue ") -> Blue Plum (index 4)
      fireEvent.keyDown(trigger, { key: 'b' });
      expect(options[2]).toHaveAttribute('data-highlighted', 'true'); // Banana
      fireEvent.keyDown(trigger, { key: 'l' });
      expect(options[3]).toHaveAttribute('data-highlighted', 'true'); // Blueberry
      fireEvent.keyDown(trigger, { key: 'u' });
      fireEvent.keyDown(trigger, { key: 'e' });
      fireEvent.keyDown(trigger, { key: ' ' });
      expect(options[4]).toHaveAttribute('data-highlighted', 'true'); // Blue Plum

      // Wait for typeahead buffer expiry, then repeated single-char cycling ('b' -> Banana -> Blueberry)
      act(() => {
        vi.advanceTimersByTime(600);
      });
      fireEvent.keyDown(trigger, { key: 'b' });
      expect(options[2]).toHaveAttribute('data-highlighted', 'true');
      fireEvent.keyDown(trigger, { key: 'b' });
      expect(options[3]).toHaveAttribute('data-highlighted', 'true');

      // Enter commits highlighted option (Blueberry) and closes listbox
      fireEvent.keyDown(trigger, { key: 'Enter' });
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(trigger).toHaveTextContent('Blueberry');
      expect(onChange).toHaveBeenLastCalledWith('blueberry', SELECT_FRUITS[3]);
      expect(document.activeElement).toBe(trigger);

      // Typeahead while closed selects next matching enabled option ('a' skips disabled Apricot -> Apple)
      act(() => {
        vi.advanceTimersByTime(600);
      });
      fireEvent.keyDown(trigger, { key: 'a' });
      expect(trigger).toHaveTextContent('Apple');
      expect(onChange).toHaveBeenLastCalledWith('apple', SELECT_FRUITS[0]);

      // ArrowUp while closed opens at selected option ('apple')
      fireEvent.keyDown(trigger, { key: 'ArrowUp' });
      const reopenedOptions = within(screen.getByRole('listbox')).getAllByRole('option');
      expect(reopenedOptions[0]).toHaveAttribute('data-highlighted', 'true');

      // Escape closes without changing selection and restores focus
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(trigger).toHaveTextContent('Apple');
      expect(document.activeElement).toBe(trigger);

      // Space opens menu, Tab closes menu
      fireEvent.keyDown(trigger, { key: ' ' });
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      fireEvent.keyDown(trigger, { key: 'Tab' });
      expect(screen.queryByRole('listbox')).toBeNull();

      vi.useRealTimers();
    });

    it('supports sizes, variants, invalid, disabled, readOnly, emptyMessage, and FormField integration', () => {
      const sizes: SelectSize[] = ['sm', 'md', 'lg'];
      const variants: SelectVariant[] = ['outline', 'filled'];

      render(
        <>
          <Select aria-label="Empty select" options={[]} emptyMessage="No fruits stocked" />
          <Select aria-label="Invalid select" options={SELECT_FRUITS} invalid />
          <Select aria-label="Disabled select" options={SELECT_FRUITS} disabled />
          <Select
            aria-label="Readonly select"
            options={SELECT_FRUITS}
            defaultValue="banana"
            readOnly
          />
          {sizes.map((size) => (
            <Select
              key={size}
              aria-label={`sel-size-${size}`}
              options={SELECT_FRUITS}
              size={size}
            />
          ))}
          {variants.map((variant) => (
            <Select
              key={variant}
              aria-label={`sel-var-${variant}`}
              options={SELECT_FRUITS}
              variant={variant}
            />
          ))}
          <FormField
            id="billing-fruit"
            label="Fruit Plan"
            hint="Used for weekly deliveries."
            error="Selection required."
            required
          >
            <Select options={SELECT_FRUITS} fullWidth />
          </FormField>
        </>
      );

      fireEvent.click(screen.getByRole('combobox', { name: 'Empty select' }));
      expect(screen.getByText('No fruits stocked')).toBeInTheDocument();
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(screen.getByRole('combobox', { name: 'Invalid select' })).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      expect(screen.getByRole('combobox', { name: 'Disabled select' })).toBeDisabled();

      const readonlyTrigger = screen.getByRole('combobox', { name: 'Readonly select' });
      expect(readonlyTrigger).toHaveAttribute('aria-readonly', 'true');
      fireEvent.click(readonlyTrigger);
      fireEvent.keyDown(readonlyTrigger, { key: 'ArrowDown' });
      expect(screen.queryByRole('listbox')).toBeNull();

      for (const size of sizes) {
        expect(
          screen.getByRole('combobox', { name: `sel-size-${size}` }).closest('.inpsrcl-select')
        ).toHaveClass(`inpsrcl-select--${size}`);
      }
      for (const variant of variants) {
        expect(
          screen.getByRole('combobox', { name: `sel-var-${variant}` }).closest('.inpsrcl-select')
        ).toHaveClass(`inpsrcl-select--${variant}`);
      }

      const fieldTrigger = screen.getByRole('combobox', { name: /Fruit Plan/ });
      expect(fieldTrigger).toHaveAttribute('id', 'billing-fruit');
      expect(fieldTrigger).toHaveAttribute('aria-invalid', 'true');
      expect(fieldTrigger).toHaveAttribute('aria-required', 'true');
      expect(fieldTrigger).toHaveAttribute(
        'aria-describedby',
        'billing-fruit-error billing-fruit-hint'
      );
      expect(fieldTrigger.closest('.inpsrcl-select')).toHaveClass('inpsrcl-select--full-width');
    });
  });

  describe('Combobox and MultiSelect', () => {
    it('filters options by label, textValue, description, keywords, and custom filterOption', () => {
      const onInputChange = vi.fn();

      render(
        <>
          <Combobox
            aria-label="Filterable combobox"
            options={COMBO_FRAMEWORKS}
            noMatchesMessage="Zero matching frameworks"
            onInputChange={onInputChange}
          />
          <Combobox
            aria-label="Custom filter combobox"
            options={COMBO_FRAMEWORKS}
            filterOption={(option, query) => option.value.startsWith(query.trim().toLowerCase())}
          />
        </>
      );

      const input = screen.getByRole('combobox', { name: 'Filterable combobox' });
      expect(input).toHaveAttribute('aria-autocomplete', 'list');

      // Filter by keyword ('fine-grained' -> SolidJS)
      fireEvent.change(input, { target: { value: 'fine-grained' } });
      expect(onInputChange).toHaveBeenLastCalledWith('fine-grained');
      let items = within(screen.getByRole('listbox')).getAllByRole('option');
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent('SolidJS');

      // Filter by description ('progressive' -> Vue)
      fireEvent.change(input, { target: { value: 'progressive' } });
      items = within(screen.getByRole('listbox')).getAllByRole('option');
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent('Vue');

      // Filter by textValue ('island' -> Astro Island)
      fireEvent.change(input, { target: { value: 'island' } });
      items = within(screen.getByRole('listbox')).getAllByRole('option');
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent('Astro Island');

      // Zero matches shows noMatchesMessage
      fireEvent.change(input, { target: { value: 'nonexistent-xyz' } });
      expect(screen.getByText('Zero matching frameworks')).toBeInTheDocument();

      // Escape when open closes menu, second Escape clears search query
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(input).toHaveValue('nonexistent-xyz');

      fireEvent.keyDown(input, { key: 'Escape' });
      expect(input).toHaveValue('');

      // Custom filterOption predicate matches by value prefix only
      const customInput = screen.getByRole('combobox', { name: 'Custom filter combobox' });
      fireEvent.change(customInput, { target: { value: 'so' } });
      const customItems = within(screen.getByRole('listbox')).getAllByRole('option');
      expect(customItems).toHaveLength(1);
      expect(customItems[0]).toHaveTextContent('SolidJS');

      fireEvent.change(customInput, { target: { value: 'signals' } });
      expect(screen.getByText('No matching options')).toBeInTheDocument();
    });

    it('supports keyboard navigation (ArrowDown/ArrowUp/Home/End/Enter/Escape/Tab) and toggle button', () => {
      render(<Combobox aria-label="Navigable combobox" options={COMBO_FRAMEWORKS} />);

      const input = screen.getByRole('combobox', { name: 'Navigable combobox' });
      act(() => {
        input.focus();
      });

      // ArrowDown opens and highlights first enabled option (React, index 0)
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      const listbox = screen.getByRole('listbox', { name: 'Navigable combobox' });
      const options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveAttribute('data-highlighted', 'true');
      expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);

      // ArrowDown skips disabled Svelte (index 1) -> SolidJS (index 2)
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(options[2]).toHaveAttribute('data-highlighted', 'true');

      // ArrowUp skips disabled Svelte (index 1) -> React (index 0)
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(options[0]).toHaveAttribute('data-highlighted', 'true');

      // End jumps to last enabled option (Astro Island, index 4), Home jumps back to React (index 0)
      fireEvent.keyDown(input, { key: 'End' });
      expect(options[4]).toHaveAttribute('data-highlighted', 'true');
      fireEvent.keyDown(input, { key: 'Home' });
      expect(options[0]).toHaveAttribute('data-highlighted', 'true');

      // Enter toggles React on; second Enter toggles React off
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(screen.getByRole('button', { name: 'Remove React' })).toBeInTheDocument();
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(screen.queryByRole('button', { name: 'Remove React' })).toBeNull();

      // Tab closes open listbox
      fireEvent.keyDown(input, { key: 'Tab' });
      expect(screen.queryByRole('listbox')).toBeNull();

      // ArrowUp while closed opens and highlights last enabled option (Astro Island, index 4)
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      const reopenedOptions = within(screen.getByRole('listbox')).getAllByRole('option');
      expect(reopenedOptions[4]).toHaveAttribute('data-highlighted', 'true');

      // Escape closes listbox and keeps focus on input
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(document.activeElement).toBe(input);

      // Toggle button opens and closes menu
      fireEvent.click(screen.getByRole('button', { name: 'Open options' }));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Close options' }));
      expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('supports multi-selection, pill removal via click & Backspace, disabled pill preservation, maxSelections, and clearable', () => {
      const onChange = vi.fn();
      const onValueChange = vi.fn();

      const { container } = render(
        <MultiSelect
          name="stack"
          aria-label="Tech stack"
          options={COMBO_FRAMEWORKS}
          defaultValue={['svelte']}
          clearable
          clearLabel="Clear all tags"
          maxSelections={3}
          onChange={onChange}
          onValueChange={onValueChange}
        />
      );

      const input = screen.getByRole('combobox', { name: 'Tech stack' });

      // Disabled default option 'svelte' renders a disabled Tag pill without an enabled remove button
      expect(screen.getByText('Svelte')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Remove Svelte' })).toBeNull();

      // Open menu and select React and Vue
      fireEvent.click(input);
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-multiselectable', 'true');

      fireEvent.click(within(listbox).getByRole('option', { name: /React/ }));
      fireEvent.click(within(listbox).getByRole('option', { name: /Vue/ }));

      expect(screen.getByRole('button', { name: 'Remove React' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Remove Vue' })).toBeInTheDocument();
      expect(onChange).toHaveBeenLastCalledWith(
        ['svelte', 'react', 'vue'],
        [COMBO_FRAMEWORKS[1], COMBO_FRAMEWORKS[0], COMBO_FRAMEWORKS[3]]
      );
      expect(onValueChange).toHaveBeenLastCalledWith(['svelte', 'react', 'vue']);

      // maxSelections=3 blocks selecting a 4th option (SolidJS)
      fireEvent.click(within(listbox).getByRole('option', { name: /SolidJS/ }));
      expect(screen.queryByRole('button', { name: 'Remove SolidJS' })).toBeNull();

      // Hidden inputs reflect selected values
      const hiddenInputs = Array.from(
        container.querySelectorAll('input[type="hidden"][name="stack"]')
      ) as HTMLInputElement[];
      expect(hiddenInputs.map((el) => el.value)).toEqual(['svelte', 'react', 'vue']);

      // Backspace with non-empty query edits text, does NOT remove pill
      fireEvent.change(input, { target: { value: 'v' } });
      fireEvent.keyDown(input, { key: 'Backspace' });
      expect(screen.getByRole('button', { name: 'Remove Vue' })).toBeInTheDocument();

      // Backspace with empty query removes last removable pill ('vue')
      fireEvent.change(input, { target: { value: '' } });
      fireEvent.keyDown(input, { key: 'Backspace' });
      expect(screen.queryByRole('button', { name: 'Remove Vue' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Remove React' })).toBeInTheDocument();

      // Now add Astro Island, then remove React via Tag dismiss button
      fireEvent.click(
        within(screen.getByRole('listbox')).getByRole('option', { name: 'Astro Island' })
      );
      expect(screen.getByRole('button', { name: 'Remove Astro Island' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Remove React' }));
      expect(screen.queryByRole('button', { name: 'Remove React' })).toBeNull();
      expect(document.activeElement).toBe(input);

      // Clear-all removes removable pills while preserving disabled 'svelte'
      fireEvent.click(screen.getByRole('button', { name: 'Clear all tags' }));
      expect(screen.queryByRole('button', { name: 'Remove Astro Island' })).toBeNull();
      expect(within(container).getByText('Svelte')).toBeInTheDocument();
      expect(onValueChange).toHaveBeenLastCalledWith(['svelte']);

      // Backspace when only disabled option remains does not remove disabled option
      fireEvent.keyDown(input, { key: 'Backspace' });
      expect(within(container).getByText('Svelte')).toBeInTheDocument();
    });

    it('supports custom renderTag, clearInputOnSelect={false}, closeOnSelect, single-select mode, and FormField integration', () => {
      const inputRef = createRef<HTMLInputElement>();
      const onSingleChange = vi.fn();
      const sizes: ComboboxSize[] = ['sm', 'md', 'lg'];
      const variants: ComboboxVariant[] = ['outline', 'filled'];

      function ControlledSingle() {
        const [val, setVal] = useState('vue');
        return (
          <div>
            <span data-testid="single-combo-val">{val}</span>
            <Combobox
              multiple={false}
              aria-label="Single combobox"
              options={COMBO_FRAMEWORKS}
              value={val}
              clearable
              onChange={(next, opt) => {
                setVal(next);
                onSingleChange(next, opt);
              }}
            />
          </div>
        );
      }

      render(
        <>
          <Combobox
            ref={inputRef}
            aria-label="Custom tag combobox"
            options={COMBO_FRAMEWORKS}
            clearInputOnSelect={false}
            closeOnSelect
            renderTag={(option, { onRemove, disabled }) => (
              <button
                type="button"
                data-testid={`custom-pill-${option.value}`}
                disabled={disabled}
                onClick={(event) => {
                  event.stopPropagation();
                  onRemove();
                }}
              >
                {`Tag:${option.value}`}
              </button>
            )}
          />
          <ControlledSingle />
          {sizes.map((size) => (
            <Combobox
              key={size}
              aria-label={`cb-size-${size}`}
              options={COMBO_FRAMEWORKS}
              size={size}
            />
          ))}
          {variants.map((variant) => (
            <Combobox
              key={variant}
              aria-label={`cb-var-${variant}`}
              options={COMBO_FRAMEWORKS}
              variant={variant}
            />
          ))}
          <FormField
            id="skills-combo"
            label="Primary Skills"
            hint="Select your core stack."
            error="At least one skill required."
            required
          >
            <MultiSelect options={COMBO_FRAMEWORKS} fullWidth tagTone="info" tagPill />
          </FormField>
        </>
      );

      // Custom renderTag + clearInputOnSelect={false} + closeOnSelect={true}
      const customInput = screen.getByRole('combobox', { name: 'Custom tag combobox' });
      expect(inputRef.current).toBe(customInput);
      fireEvent.change(customInput, { target: { value: 'Rea' } });
      fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /React/ }));

      expect(screen.queryByRole('listbox')).toBeNull();
      expect(customInput).toHaveValue('Rea');
      const customPill = screen.getByTestId('custom-pill-react');
      expect(customPill).toHaveTextContent('Tag:react');
      fireEvent.click(customPill);
      expect(screen.queryByTestId('custom-pill-react')).toBeNull();

      // Single-select searchable combobox
      const singleInput = screen.getByRole('combobox', { name: 'Single combobox' });
      expect(singleInput).toHaveValue('Vue');
      fireEvent.change(singleInput, { target: { value: 'Ast' } });
      fireEvent.keyDown(singleInput, { key: 'Enter' });
      expect(singleInput).toHaveValue('Astro Island');
      expect(screen.getByTestId('single-combo-val')).toHaveTextContent('astro');
      expect(onSingleChange).toHaveBeenLastCalledWith('astro', COMBO_FRAMEWORKS[4]);
      expect(screen.queryByRole('listbox')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
      expect(singleInput).toHaveValue('');
      expect(screen.getByTestId('single-combo-val')).toHaveTextContent('');
      expect(onSingleChange).toHaveBeenLastCalledWith('', undefined);

      for (const size of sizes) {
        expect(
          screen.getByRole('combobox', { name: `cb-size-${size}` }).closest('.inpsrcl-combobox')
        ).toHaveClass(`inpsrcl-combobox--${size}`);
      }
      for (const variant of variants) {
        expect(
          screen.getByRole('combobox', { name: `cb-var-${variant}` }).closest('.inpsrcl-combobox')
        ).toHaveClass(`inpsrcl-combobox--${variant}`);
      }

      const fieldInput = screen.getByRole('combobox', { name: /Primary Skills/ });
      expect(fieldInput).toHaveAttribute('id', 'skills-combo');
      expect(fieldInput).toHaveAttribute('aria-invalid', 'true');
      expect(fieldInput).toHaveAttribute('aria-required', 'true');
      expect(fieldInput).toHaveAttribute(
        'aria-describedby',
        'skills-combo-error skills-combo-hint'
      );
      expect(fieldInput.closest('.inpsrcl-combobox')).toHaveClass('inpsrcl-combobox--full-width');
    });
  });
});
