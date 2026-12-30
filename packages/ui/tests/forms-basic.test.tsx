import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Checkbox,
  CheckboxGroup,
  FormField,
  Input,
  RadioGroup,
  RadioItem,
  Switch,
  Textarea,
  useFormField,
  type CheckboxGroupOrientation,
  type CheckboxSize,
  type CheckboxTone,
  type FormFieldOrientation,
  type FormFieldSize,
  type InputSize,
  type InputVariant,
  type RadioGroupOrientation,
  type RadioSize,
  type RadioTone,
  type SwitchLabelAlign,
  type SwitchLabelPlacement,
  type SwitchSize,
  type SwitchTone,
  type TextareaResize,
  type TextareaSize,
  type TextareaVariant,
} from '../src/index';

function CustomContextControl() {
  const field = useFormField();
  return (
    <input
      id={field?.id}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid ? true : undefined}
      aria-required={field?.required ? true : undefined}
      disabled={field?.disabled}
      readOnly={field?.readOnly}
      data-size={field?.size}
      data-label-id={field?.labelId}
      data-hint-id={field?.hintId}
      data-error-id={field?.errorId}
    />
  );
}

describe('forms-basic test suite', () => {
  describe('FormField ARIA associations', () => {
    it('links label, required indicator, hint, error alert, and external aria-describedby dynamically', () => {
      const fieldRef = createRef<HTMLDivElement>();

      const { rerender } = render(
        <FormField
          ref={fieldRef}
          label="Primary Email"
          labelAside="SSO enabled"
          hint="Used for workspace notifications."
          required
          data-testid="form-field-root"
        >
          <input type="email" aria-describedby="external-help" />
        </FormField>
      );

      const root = screen.getByTestId('form-field-root');
      expect(fieldRef.current).toBe(root);
      expect(root).toHaveClass(
        'inpsrcl-form-field',
        'inpsrcl-form-field--md',
        'inpsrcl-form-field--vertical',
        'inpsrcl-form-field--required'
      );

      const control = screen.getByLabelText(/Primary Email/);
      const controlId = control.getAttribute('id');
      expect(controlId).toBeTruthy();

      const label = root.querySelector('label');
      expect(label).toHaveAttribute('for', controlId!);
      expect(label).toHaveAttribute('id', `${controlId}-label`);

      const requiredIndicator = screen.getByText('*');
      expect(requiredIndicator).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getByText('SSO enabled')).toHaveClass('inpsrcl-form-field__aside');

      const hint = screen.getByText('Used for workspace notifications.');
      expect(hint).toHaveAttribute('id', `${controlId}-hint`);
      expect(control).toHaveAttribute('aria-describedby', `external-help ${controlId}-hint`);
      expect(control).toHaveAttribute('aria-required', 'true');
      expect(control).toBeRequired();
      expect(control).not.toHaveAttribute('aria-invalid');

      rerender(
        <FormField
          ref={fieldRef}
          label="Primary Email"
          hint="Used for workspace notifications."
          error="Please provide a valid work email."
          required
          data-testid="form-field-root"
        >
          <input type="email" aria-describedby="external-help" />
        </FormField>
      );

      expect(root).toHaveClass('inpsrcl-form-field--invalid');
      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Please provide a valid work email.');
      expect(alert).toHaveAttribute('id', `${controlId}-error`);
      expect(control).toHaveAttribute('aria-invalid', 'true');
      expect(control).toHaveAttribute(
        'aria-describedby',
        `external-help ${controlId}-error ${controlId}-hint`
      );
    });

    it('supports explicit ids, child id reuse, render-prop children, sizes, orientations, and useFormField context', () => {
      const sizes: FormFieldSize[] = ['sm', 'md', 'lg'];
      const orientations: FormFieldOrientation[] = ['vertical', 'horizontal'];

      render(
        <>
          <FormField
            id="webhook-secret"
            label="Webhook Secret"
            hint="Rotate periodically."
            error="Secret is revoked."
            disabled
            readOnly
            reserveMessageSpace
            required
            requiredIndicator="(required)"
            data-testid="render-prop-field"
          >
            {(controlProps) => <input type="text" {...controlProps} />}
          </FormField>

          <FormField label="Child Custom ID" hint="Preserves existing child id.">
            <input id="existing-control-id" type="text" />
          </FormField>

          <FormField
            id="ctx-control"
            label="Context Nested Control"
            hint="Context hint"
            error="Context error"
            size="lg"
            required
          >
            <div>
              <CustomContextControl />
            </div>
          </FormField>

          {sizes.map((size) => (
            <FormField key={size} label={`size-${size}`} size={size} data-testid={`ff-${size}`}>
              <input type="text" />
            </FormField>
          ))}

          {orientations.map((orientation) => (
            <FormField
              key={orientation}
              label={`orient-${orientation}`}
              orientation={orientation}
              data-testid={`ff-${orientation}`}
            >
              <input type="text" />
            </FormField>
          ))}
        </>
      );

      const secretInput = screen.getByLabelText(/Webhook Secret/);
      expect(secretInput).toHaveAttribute('id', 'webhook-secret');
      expect(secretInput).toHaveAttribute(
        'aria-describedby',
        'webhook-secret-error webhook-secret-hint'
      );
      expect(secretInput).toHaveAttribute('aria-invalid', 'true');
      expect(secretInput).toBeDisabled();
      expect(secretInput).toHaveAttribute('readonly');
      expect(screen.getByText('(required)')).toHaveClass('inpsrcl-form-field__required');
      expect(screen.getByTestId('render-prop-field')).toHaveClass(
        'inpsrcl-form-field--disabled',
        'inpsrcl-form-field--reserve-space'
      );

      const childCustom = screen.getByLabelText('Child Custom ID');
      expect(childCustom).toHaveAttribute('id', 'existing-control-id');
      expect(childCustom).toHaveAttribute('aria-describedby', 'existing-control-id-hint');

      const ctxInput = screen.getByLabelText(/Context Nested Control/);
      expect(ctxInput).toHaveAttribute('id', 'ctx-control');
      expect(ctxInput).toHaveAttribute('data-size', 'lg');
      expect(ctxInput).toHaveAttribute('data-label-id', 'ctx-control-label');
      expect(ctxInput).toHaveAttribute('data-hint-id', 'ctx-control-hint');
      expect(ctxInput).toHaveAttribute('data-error-id', 'ctx-control-error');
      expect(ctxInput).toHaveAttribute('aria-describedby', 'ctx-control-error ctx-control-hint');
      expect(ctxInput).toHaveAttribute('aria-invalid', 'true');
      expect(ctxInput).toHaveAttribute('aria-required', 'true');

      for (const size of sizes) {
        expect(screen.getByTestId(`ff-${size}`)).toHaveClass(`inpsrcl-form-field--${size}`);
      }
      for (const orientation of orientations) {
        expect(screen.getByTestId(`ff-${orientation}`)).toHaveClass(
          `inpsrcl-form-field--${orientation}`
        );
      }
    });
  });

  describe('Input', () => {
    it('supports sizes, variants, addons, prefix/suffix, invalid, clearable, and FormField integration', () => {
      const inputRef = createRef<HTMLInputElement>();
      const onClear = vi.fn();
      const onChange = vi.fn();
      const sizes: InputSize[] = ['sm', 'md', 'lg'];
      const variants: InputVariant[] = ['outline', 'filled', 'underline'];

      function ControlledSearch() {
        const [query, setQuery] = useState('tokens');
        return (
          <Input
            aria-label="Controlled input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            clearable
            clearLabel="Clear query"
          />
        );
      }

      render(
        <>
          <Input
            ref={inputRef}
            aria-label="Repository URL"
            leftAddon="https://"
            rightAddon=".git"
            prefix={<span data-testid="in-prefix">/</span>}
            suffix={<span data-testid="in-suffix">SSH</span>}
            invalid
            fullWidth={false}
            htmlSize={24}
            inputClassName="repo-input"
          />
          <Input
            aria-label="Uncontrolled clearable"
            defaultValue="initial"
            clearable
            onChange={onChange}
            onClear={onClear}
          />
          <ControlledSearch />
          <Input aria-label="Disabled clearable" defaultValue="locked" clearable disabled />
          <Input aria-label="Readonly clearable" defaultValue="readonly" clearable readOnly />
          {sizes.map((size) => (
            <Input key={size} aria-label={`in-size-${size}`} size={size} />
          ))}
          {variants.map((variant) => (
            <Input key={variant} aria-label={`in-var-${variant}`} variant={variant} />
          ))}
          <FormField
            id="org-slug"
            label="Organization Slug"
            hint="Lowercase alphanumeric only."
            error="Slug already exists."
            size="sm"
            required
          >
            <Input />
          </FormField>
        </>
      );

      const repoInput = screen.getByLabelText('Repository URL');
      expect(inputRef.current).toBe(repoInput);
      expect(repoInput).toHaveClass('inpsrcl-input', 'repo-input');
      expect(repoInput).toHaveAttribute('size', '24');
      expect(repoInput).toHaveAttribute('aria-invalid', 'true');

      const repoGroup = repoInput.closest('.inpsrcl-input-group');
      expect(repoGroup).toHaveClass(
        'inpsrcl-input-group--invalid',
        'inpsrcl-input-group--has-left-addon',
        'inpsrcl-input-group--has-right-addon'
      );
      expect(repoGroup).not.toHaveClass('inpsrcl-input-group--full-width');
      expect(screen.getByText('https://')).toHaveClass('inpsrcl-input-addon--left');
      expect(screen.getByText('.git')).toHaveClass('inpsrcl-input-addon--right');
      expect(screen.getByTestId('in-prefix').parentElement).toHaveClass(
        'inpsrcl-input-affix--prefix'
      );
      expect(screen.getByTestId('in-suffix').parentElement).toHaveClass(
        'inpsrcl-input-affix--suffix'
      );

      const uncontrolled = screen.getByLabelText('Uncontrolled clearable') as HTMLInputElement;
      fireEvent.click(screen.getByRole('button', { name: 'Clear input' }));
      expect(uncontrolled.value).toBe('');
      expect(onClear).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(uncontrolled);

      const controlled = screen.getByLabelText('Controlled input') as HTMLInputElement;
      fireEvent.click(screen.getByRole('button', { name: 'Clear query' }));
      expect(controlled.value).toBe('');
      expect(document.activeElement).toBe(controlled);

      expect(screen.queryByRole('button', { name: 'Clear input' })).not.toBeInTheDocument();

      for (const size of sizes) {
        expect(
          screen.getByLabelText(`in-size-${size}`).closest('.inpsrcl-input-group')
        ).toHaveClass(`inpsrcl-input-group--${size}`);
      }
      for (const variant of variants) {
        expect(
          screen.getByLabelText(`in-var-${variant}`).closest('.inpsrcl-input-group')
        ).toHaveClass(`inpsrcl-input-group--${variant}`);
      }

      const orgInput = screen.getByLabelText(/Organization Slug/);
      expect(orgInput).toHaveAttribute('id', 'org-slug');
      expect(orgInput).toHaveAttribute('aria-describedby', 'org-slug-error org-slug-hint');
      expect(orgInput).toHaveAttribute('aria-invalid', 'true');
      expect(orgInput).toHaveAttribute('aria-required', 'true');
      expect(orgInput.closest('.inpsrcl-input-group')).toHaveClass(
        'inpsrcl-input-group--sm',
        'inpsrcl-input-group--invalid'
      );
    });
  });

  describe('Textarea', () => {
    it('supports sizes, variants, resize modes, maxLength counter, autoResize, and FormField integration', () => {
      const textareaRef = createRef<HTMLTextAreaElement>();
      const sizes: TextareaSize[] = ['sm', 'md', 'lg'];
      const variants: TextareaVariant[] = ['outline', 'filled'];
      const resizes: TextareaResize[] = ['none', 'vertical', 'horizontal', 'both'];

      const { rerender } = render(
        <>
          <Textarea
            ref={textareaRef}
            id="summary-box"
            aria-label="Summary"
            maxLength={12}
            defaultValue="Hello"
            rows={3}
            invalid
            fullWidth={false}
            textareaClassName="summary-el"
          />
          {sizes.map((size) => (
            <Textarea key={size} aria-label={`ta-size-${size}`} size={size} />
          ))}
          {variants.map((variant) => (
            <Textarea key={variant} aria-label={`ta-var-${variant}`} variant={variant} />
          ))}
          {resizes.map((resize) => (
            <Textarea key={resize} aria-label={`ta-resize-${resize}`} resize={resize} />
          ))}
          <FormField
            id="feedback-field"
            label="Feedback"
            hint="Keep it concise."
            error="Feedback is required."
            size="lg"
            required
          >
            <Textarea maxLength={50} />
          </FormField>
        </>
      );

      const summary = screen.getByLabelText('Summary');
      expect(textareaRef.current).toBe(summary);
      expect(summary).toHaveClass('inpsrcl-textarea', 'summary-el');
      expect(summary).toHaveAttribute('rows', '3');
      expect(summary).toHaveAttribute('aria-invalid', 'true');
      expect(summary).toHaveAttribute('aria-describedby', 'summary-box-count');
      expect(screen.getByText('5 / 12')).toHaveAttribute('id', 'summary-box-count');
      expect(summary.closest('.inpsrcl-textarea-group')).not.toHaveClass(
        'inpsrcl-textarea-group--full-width'
      );

      fireEvent.change(summary, { target: { value: '123456789012' } });
      expect(screen.getByText('12 / 12')).toHaveClass('inpsrcl-textarea__count--limit');

      for (const size of sizes) {
        expect(
          screen.getByLabelText(`ta-size-${size}`).closest('.inpsrcl-textarea-group')
        ).toHaveClass(`inpsrcl-textarea-group--${size}`);
      }
      for (const variant of variants) {
        expect(
          screen.getByLabelText(`ta-var-${variant}`).closest('.inpsrcl-textarea-group')
        ).toHaveClass(`inpsrcl-textarea-group--${variant}`);
      }
      for (const resize of resizes) {
        expect(screen.getByLabelText(`ta-resize-${resize}`)).toHaveClass(
          `inpsrcl-textarea--resize-${resize}`
        );
      }

      const feedback = screen.getByLabelText(/Feedback/);
      expect(feedback).toHaveAttribute('id', 'feedback-field');
      expect(feedback).toHaveAttribute(
        'aria-describedby',
        'feedback-field-error feedback-field-hint feedback-field-count'
      );
      expect(feedback).toHaveAttribute('aria-invalid', 'true');
      expect(feedback).toHaveAttribute('aria-required', 'true');

      const autoRef = createRef<HTMLTextAreaElement>();
      rerender(
        <Textarea
          ref={autoRef}
          aria-label="Auto growing"
          autoResize
          maxHeight={120}
          value="Short"
          readOnly
        />
      );
      const autoEl = autoRef.current!;
      let mockedHeight = 160;
      Object.defineProperty(autoEl, 'scrollHeight', {
        configurable: true,
        get: () => mockedHeight,
      });

      rerender(
        <Textarea
          ref={autoRef}
          aria-label="Auto growing"
          autoResize
          maxHeight={120}
          value={'Line 1\nLine 2\nLine 3'}
          readOnly
        />
      );
      expect(autoEl.style.height).toBe('160px');
      expect(autoEl.style.maxHeight).toBe('120px');
      expect(autoEl.style.overflowY).toBe('auto');

      mockedHeight = 80;
      rerender(
        <Textarea
          ref={autoRef}
          aria-label="Auto growing"
          autoResize={false}
          value="Reset"
          readOnly
        />
      );
      expect(autoEl.style.height).toBe('');
    });
  });

  describe('Checkbox and CheckboxGroup', () => {
    it('supports uncontrolled/controlled state, indeterminate mixed state, readOnly, sizes, tones, and group arrays', () => {
      const checkboxRef = createRef<HTMLInputElement>();
      const groupRef = createRef<HTMLDivElement>();
      const onGroupChange = vi.fn();
      const onReadOnlyChange = vi.fn();
      const sizes: CheckboxSize[] = ['sm', 'md', 'lg'];
      const tones: CheckboxTone[] = ['accent', 'neutral', 'danger'];
      const orientations: CheckboxGroupOrientation[] = ['vertical', 'horizontal'];

      function ControlledCheckboxGroup() {
        const [selected, setSelected] = useState<string[]>(['alpha']);
        return (
          <div>
            <span data-testid="cg-state">{selected.join(',')}</span>
            <CheckboxGroup
              label="Controlled Flags"
              value={selected}
              onChange={setSelected}
              orientation="horizontal"
              gap={3}
              size="lg"
              tone="danger"
            >
              <Checkbox value="alpha">Alpha</Checkbox>
              <Checkbox value="beta">Beta</Checkbox>
            </CheckboxGroup>
          </div>
        );
      }

      render(
        <>
          <Checkbox ref={checkboxRef} defaultChecked description="Sync settings across devices.">
            Cloud sync
          </Checkbox>
          <Checkbox indeterminate label="Partial selection" />
          <Checkbox invalid label="Invalid consent" />
          <Checkbox disabled defaultChecked label="Disabled check" />
          <Checkbox
            readOnly
            defaultChecked
            onCheckedChange={onReadOnlyChange}
            label="Readonly check"
          />
          {sizes.map((size) => (
            <Checkbox key={size} size={size} label={`cb-size-${size}`} />
          ))}
          {tones.map((tone) => (
            <Checkbox key={tone} tone={tone} label={`cb-tone-${tone}`} />
          ))}

          <CheckboxGroup
            ref={groupRef}
            name="scopes"
            label="API Scopes"
            defaultValue={['read']}
            onChange={onGroupChange}
          >
            <Checkbox value="read">Read</Checkbox>
            <Checkbox value="write">Write</Checkbox>
          </CheckboxGroup>

          <ControlledCheckboxGroup />

          {orientations.map((orientation) => (
            <CheckboxGroup
              key={orientation}
              aria-label={`cg-orient-${orientation}`}
              orientation={orientation}
              data-testid={`cg-orient-${orientation}`}
            >
              <Checkbox value="1">One</Checkbox>
            </CheckboxGroup>
          ))}

          <FormField label="Agreements" error="Required" required>
            <CheckboxGroup name="agreements">
              <Checkbox value="tos">Terms of Service</Checkbox>
              <Checkbox value="nda" disabled>
                NDA
              </Checkbox>
            </CheckboxGroup>
          </FormField>
        </>
      );

      const syncBox = screen.getByRole('checkbox', { name: /Cloud sync/ }) as HTMLInputElement;
      expect(checkboxRef.current).toBe(syncBox);
      expect(syncBox.checked).toBe(true);
      const syncDesc = screen.getByText('Sync settings across devices.');
      expect(syncBox).toHaveAttribute('aria-describedby', syncDesc.getAttribute('id')!);
      fireEvent.click(syncBox);
      expect(syncBox.checked).toBe(false);

      const mixed = screen.getByRole('checkbox', { name: 'Partial selection' }) as HTMLInputElement;
      expect(mixed.indeterminate).toBe(true);
      expect(mixed).toHaveAttribute('aria-checked', 'mixed');
      expect(mixed.closest('.inpsrcl-checkbox')).toHaveClass('inpsrcl-checkbox--indeterminate');

      expect(screen.getByRole('checkbox', { name: 'Invalid consent' })).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      expect(screen.getByRole('checkbox', { name: 'Disabled check' })).toBeDisabled();

      const ro = screen.getByRole('checkbox', { name: 'Readonly check' }) as HTMLInputElement;
      expect(ro).toHaveAttribute('aria-readonly', 'true');
      fireEvent.click(ro);
      expect(ro.checked).toBe(true);
      expect(onReadOnlyChange).not.toHaveBeenCalled();

      for (const size of sizes) {
        expect(
          screen.getByRole('checkbox', { name: `cb-size-${size}` }).closest('.inpsrcl-checkbox')
        ).toHaveClass(`inpsrcl-checkbox--${size}`);
      }
      for (const tone of tones) {
        expect(
          screen.getByRole('checkbox', { name: `cb-tone-${tone}` }).closest('.inpsrcl-checkbox')
        ).toHaveClass(`inpsrcl-checkbox--${tone}`);
      }

      const apiGroup = screen.getByRole('group', { name: 'API Scopes' });
      expect(groupRef.current).toBe(apiGroup);
      const readBox = screen.getByRole('checkbox', { name: 'Read' }) as HTMLInputElement;
      const writeBox = screen.getByRole('checkbox', { name: 'Write' }) as HTMLInputElement;
      expect(readBox).toHaveAttribute('name', 'scopes');
      fireEvent.click(writeBox);
      expect(onGroupChange).toHaveBeenLastCalledWith(['read', 'write']);

      fireEvent.click(screen.getByRole('checkbox', { name: 'Beta' }));
      expect(screen.getByTestId('cg-state')).toHaveTextContent('alpha,beta');
      expect(
        screen.getByRole('checkbox', { name: 'Alpha' }).closest('.inpsrcl-checkbox')
      ).toHaveClass('inpsrcl-checkbox--lg', 'inpsrcl-checkbox--danger');

      for (const orientation of orientations) {
        expect(screen.getByTestId(`cg-orient-${orientation}`)).toHaveClass(
          `inpsrcl-checkbox-group--${orientation}`
        );
      }

      const agreements = screen.getByRole('group', { name: /Agreements/ });
      expect(agreements).toHaveAttribute('aria-invalid', 'true');
      expect(agreements).toHaveAttribute('aria-required', 'true');
      expect(screen.getByRole('checkbox', { name: 'Terms of Service' })).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      expect(screen.getByRole('checkbox', { name: 'NDA' })).toBeDisabled();
    });
  });

  describe('RadioGroup and RadioItem', () => {
    it('implements WAI-ARIA radiogroup roles, roving keyboard navigation, readOnly, and FormField integration', () => {
      const groupRef = createRef<HTMLDivElement>();
      const itemRef = createRef<HTMLButtonElement>();
      const onChange = vi.fn();
      const onReadOnlyChange = vi.fn();
      const orientations: RadioGroupOrientation[] = ['vertical', 'horizontal'];
      const sizes: RadioSize[] = ['sm', 'md', 'lg'];
      const tones: RadioTone[] = ['accent', 'neutral', 'danger'];

      function ControlledRadio() {
        const [value, setValue] = useState('monthly');
        return (
          <div>
            <span data-testid="rg-controlled">{value}</span>
            <RadioGroup label="Billing Cycle" value={value} onChange={setValue}>
              <RadioItem value="monthly">Monthly</RadioItem>
              <RadioItem value="yearly">Yearly</RadioItem>
            </RadioGroup>
          </div>
        );
      }

      const { container } = render(
        <>
          <RadioGroup ref={groupRef} name="shipping" label="Shipping Method" onChange={onChange}>
            <RadioItem ref={itemRef} value="standard" description="3-5 business days">
              Standard
            </RadioItem>
            <RadioItem value="overnight" disabled>
              Overnight
            </RadioItem>
            <RadioItem value="priority">Priority</RadioItem>
          </RadioGroup>

          <ControlledRadio />

          <RadioGroup aria-label="Non-looping" defaultValue="first" loop={false}>
            <RadioItem value="first">First</RadioItem>
            <RadioItem value="second">Second</RadioItem>
          </RadioGroup>

          <RadioGroup
            aria-label="Readonly radios"
            defaultValue="yes"
            readOnly
            onChange={onReadOnlyChange}
          >
            <RadioItem value="yes">Yes</RadioItem>
            <RadioItem value="no">No</RadioItem>
          </RadioGroup>

          {orientations.map((orientation) => (
            <RadioGroup
              key={orientation}
              aria-label={`rg-orient-${orientation}`}
              orientation={orientation}
              gap={2}
              data-testid={`rg-orient-${orientation}`}
            >
              <RadioItem value="x">X</RadioItem>
            </RadioGroup>
          ))}

          {sizes.map((size) => (
            <RadioGroup key={size} aria-label={`rg-size-${size}`} size={size}>
              <RadioItem value={size}>{`rg-size-${size}`}</RadioItem>
            </RadioGroup>
          ))}

          {tones.map((tone) => (
            <RadioGroup key={tone} aria-label={`rg-tone-${tone}`} tone={tone}>
              <RadioItem value={tone}>{`rg-tone-${tone}`}</RadioItem>
            </RadioGroup>
          ))}

          <FormField label="Region" hint="Select closest region." error="Region required." required>
            <RadioGroup>
              <RadioItem value="us">US</RadioItem>
              <RadioItem value="eu">EU</RadioItem>
            </RadioGroup>
          </FormField>
        </>
      );

      const shippingGroup = screen.getByRole('radiogroup', { name: 'Shipping Method' });
      expect(groupRef.current).toBe(shippingGroup);
      expect(shippingGroup).toHaveAttribute('aria-orientation', 'vertical');

      const standard = screen.getByRole('radio', { name: /Standard/ });
      const overnight = screen.getByRole('radio', { name: 'Overnight' });
      const priority = screen.getByRole('radio', { name: 'Priority' });
      expect(itemRef.current).toBe(standard);
      expect(standard).toHaveAttribute(
        'aria-describedby',
        screen.getByText('3-5 business days').getAttribute('id')!
      );

      expect(standard.tabIndex).toBe(0);
      expect(overnight).toBeDisabled();
      expect(priority.tabIndex).toBe(-1);

      act(() => {
        standard.focus();
      });
      fireEvent.keyDown(standard, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(priority);
      expect(priority).toHaveAttribute('aria-checked', 'true');
      expect(onChange).toHaveBeenLastCalledWith('priority', expect.anything());

      const hiddenShipping = container.querySelector(
        'input[type="hidden"][name="shipping"]'
      ) as HTMLInputElement;
      expect(hiddenShipping.value).toBe('priority');

      fireEvent.keyDown(priority, { key: 'ArrowRight' });
      expect(document.activeElement).toBe(standard);
      expect(standard).toHaveAttribute('aria-checked', 'true');

      fireEvent.keyDown(standard, { key: 'End' });
      expect(document.activeElement).toBe(priority);
      fireEvent.keyDown(priority, { key: 'Home' });
      expect(document.activeElement).toBe(standard);

      fireEvent.click(screen.getByRole('radio', { name: 'Yearly' }));
      expect(screen.getByTestId('rg-controlled')).toHaveTextContent('yearly');

      const second = screen.getByRole('radio', { name: 'Second' });
      act(() => {
        second.focus();
      });
      fireEvent.keyDown(second, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(second);

      const yes = screen.getByRole('radio', { name: 'Yes' });
      const no = screen.getByRole('radio', { name: 'No' });
      act(() => {
        yes.focus();
      });
      fireEvent.keyDown(yes, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(no);
      expect(yes).toHaveAttribute('aria-checked', 'true');
      fireEvent.click(no);
      expect(onReadOnlyChange).not.toHaveBeenCalled();

      for (const orientation of orientations) {
        expect(screen.getByTestId(`rg-orient-${orientation}`)).toHaveClass(
          `inpsrcl-radio-group--${orientation}`
        );
      }
      for (const size of sizes) {
        expect(screen.getByRole('radio', { name: `rg-size-${size}` })).toHaveClass(
          `inpsrcl-radio--${size}`
        );
      }
      for (const tone of tones) {
        expect(screen.getByRole('radio', { name: `rg-tone-${tone}` })).toHaveClass(
          `inpsrcl-radio--${tone}`
        );
      }

      const regionGroup = screen.getByRole('radiogroup', { name: /Region/ });
      expect(regionGroup).toHaveAttribute('aria-invalid', 'true');
      expect(regionGroup).toHaveAttribute('aria-required', 'true');
      expect(screen.getByRole('radio', { name: 'US' })).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('Switch', () => {
    it('supports role="switch", aria-checked, Space/Enter keys, label placement/alignment, readOnly, and FormField integration', () => {
      const switchRef = createRef<HTMLButtonElement>();
      const onCheckedChange = vi.fn();
      const onReadOnlyChange = vi.fn();
      const placements: SwitchLabelPlacement[] = ['end', 'start'];
      const alignments: SwitchLabelAlign[] = ['center', 'start'];
      const sizes: SwitchSize[] = ['sm', 'md', 'lg'];
      const tones: SwitchTone[] = ['accent', 'neutral', 'success', 'danger'];

      function ControlledSwitch() {
        const [active, setActive] = useState(false);
        return (
          <Switch
            checked={active}
            onCheckedChange={(next) => {
              setActive(next);
              onCheckedChange(next);
            }}
          >
            Auto-save
          </Switch>
        );
      }

      const { container } = render(
        <>
          <Switch
            ref={switchRef}
            name="notifications"
            value="enabled"
            defaultChecked
            description="Receive instant desktop alerts."
            labelPlacement="start"
            labelAlign="start"
            fullWidth
            checkedIcon={<span data-testid="switch-on">ON</span>}
          >
            Desktop alerts
          </Switch>
          <ControlledSwitch />
          <Switch invalid label="Invalid toggle" />
          <Switch disabled defaultChecked label="Disabled toggle" />
          <Switch
            readOnly
            defaultChecked
            onCheckedChange={onReadOnlyChange}
            label="Readonly toggle"
          />
          {placements.map((placement) => (
            <Switch key={placement} labelPlacement={placement} label={`sw-place-${placement}`} />
          ))}
          {alignments.map((align) => (
            <Switch key={align} labelAlign={align} label={`sw-align-${align}`} />
          ))}
          {sizes.map((size) => (
            <Switch key={size} size={size} label={`sw-size-${size}`} />
          ))}
          {tones.map((tone) => (
            <Switch key={tone} tone={tone} label={`sw-tone-${tone}`} />
          ))}
          <FormField label="Audit Log" hint="Immutable event stream." error="Required" required>
            <Switch />
          </FormField>
        </>
      );

      const alertsSwitch = screen.getByRole('switch', { name: 'Desktop alerts' });
      expect(switchRef.current).toBe(alertsSwitch);
      expect(alertsSwitch).toHaveAttribute('aria-checked', 'true');
      expect(alertsSwitch).toHaveAttribute(
        'aria-describedby',
        screen.getByText('Receive instant desktop alerts.').getAttribute('id')!
      );
      expect(alertsSwitch.closest('.inpsrcl-switch')).toHaveClass(
        'inpsrcl-switch--checked',
        'inpsrcl-switch--label-start',
        'inpsrcl-switch--align-start',
        'inpsrcl-switch--full-width'
      );
      expect(screen.getByTestId('switch-on')).toBeInTheDocument();
      expect(container.querySelector('input[type="hidden"][name="notifications"]')).toHaveAttribute(
        'value',
        'enabled'
      );

      fireEvent.click(screen.getByText('Desktop alerts'));
      expect(alertsSwitch).toHaveAttribute('aria-checked', 'false');
      expect(container.querySelector('input[type="hidden"][name="notifications"]')).toBeNull();

      const autoSave = screen.getByRole('switch', { name: 'Auto-save' });
      fireEvent.keyDown(autoSave, { key: ' ' });
      expect(autoSave).toHaveAttribute('aria-checked', 'true');
      expect(onCheckedChange).toHaveBeenLastCalledWith(true);

      fireEvent.keyDown(autoSave, { key: 'Enter' });
      expect(autoSave).toHaveAttribute('aria-checked', 'false');
      expect(onCheckedChange).toHaveBeenLastCalledWith(false);

      expect(screen.getByRole('switch', { name: 'Invalid toggle' })).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      expect(screen.getByRole('switch', { name: 'Disabled toggle' })).toBeDisabled();

      const roSwitch = screen.getByRole('switch', { name: 'Readonly toggle' });
      expect(roSwitch).toHaveAttribute('aria-readonly', 'true');
      fireEvent.click(roSwitch);
      fireEvent.keyDown(roSwitch, { key: ' ' });
      expect(roSwitch).toHaveAttribute('aria-checked', 'true');
      expect(onReadOnlyChange).not.toHaveBeenCalled();

      for (const placement of placements) {
        expect(
          screen.getByRole('switch', { name: `sw-place-${placement}` }).closest('.inpsrcl-switch')
        ).toHaveClass(`inpsrcl-switch--label-${placement}`);
      }
      for (const align of alignments) {
        expect(
          screen.getByRole('switch', { name: `sw-align-${align}` }).closest('.inpsrcl-switch')
        ).toHaveClass(`inpsrcl-switch--align-${align}`);
      }
      for (const size of sizes) {
        expect(
          screen.getByRole('switch', { name: `sw-size-${size}` }).closest('.inpsrcl-switch')
        ).toHaveClass(`inpsrcl-switch--${size}`);
      }
      for (const tone of tones) {
        expect(
          screen.getByRole('switch', { name: `sw-tone-${tone}` }).closest('.inpsrcl-switch')
        ).toHaveClass(`inpsrcl-switch--${tone}`);
      }

      const auditSwitch = screen.getByRole('switch', { name: /Audit Log/ });
      expect(auditSwitch).toHaveAttribute('aria-invalid', 'true');
      expect(auditSwitch).toHaveAttribute('aria-required', 'true');
      expect(auditSwitch).toHaveAttribute('aria-describedby');
    });
  });
});
