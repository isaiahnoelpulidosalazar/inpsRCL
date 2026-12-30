import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import {
  FormField,
  useFormField,
  type FormFieldOrientation,
  type FormFieldSize,
} from '../src/index';

function ContextAwareInput() {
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
    />
  );
}

describe('FormField component', () => {
  it('connects label, required indicator, helper hint, and error message via generated IDs', () => {
    const fieldRef = createRef<HTMLDivElement>();

    const { rerender } = render(
      <FormField
        ref={fieldRef}
        label="Work Email"
        labelAside="Required for SSO"
        hint="We will never share your address."
        required
        data-testid="email-field"
      >
        <input type="email" />
      </FormField>
    );

    const root = screen.getByTestId('email-field');
    expect(fieldRef.current).toBe(root);
    expect(root).toHaveClass(
      'inpsrcl-form-field',
      'inpsrcl-form-field--md',
      'inpsrcl-form-field--vertical',
      'inpsrcl-form-field--required'
    );
    expect(root).not.toHaveClass('inpsrcl-form-field--invalid');

    const input = screen.getByLabelText(/Work Email/);
    const controlId = input.getAttribute('id');
    expect(controlId).toBeTruthy();

    const label = root.querySelector('label');
    expect(label).toHaveAttribute('for', controlId!);
    expect(label).toHaveAttribute('id', `${controlId}-label`);

    const requiredStar = screen.getByText('*');
    expect(requiredStar).toHaveClass('inpsrcl-form-field__required');
    expect(requiredStar).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Required for SSO')).toHaveClass('inpsrcl-form-field__aside');

    const hint = screen.getByText('We will never share your address.');
    expect(hint).toHaveAttribute('id', `${controlId}-hint`);
    expect(input).toHaveAttribute('aria-describedby', `${controlId}-hint`);
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toBeRequired();
    expect(input).not.toHaveAttribute('aria-invalid');

    rerender(
      <FormField
        ref={fieldRef}
        label="Work Email"
        hint="We will never share your address."
        error="Enter a valid company email."
        required
        data-testid="email-field"
      >
        <input type="email" aria-describedby="external-note" />
      </FormField>
    );

    expect(root).toHaveClass('inpsrcl-form-field--invalid');
    const errorEl = screen.getByRole('alert');
    expect(errorEl).toHaveTextContent('Enter a valid company email.');
    expect(errorEl).toHaveAttribute('id', `${controlId}-error`);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute(
      'aria-describedby',
      `external-note ${controlId}-error ${controlId}-hint`
    );
  });

  it('supports explicit id, child id reuse, render-prop children, and useFormField context', () => {
    render(
      <>
        <FormField
          id="api-token"
          label="API Token"
          hint="Keep this secret."
          error="Token expired."
          disabled
          readOnly
        >
          {(controlProps) => <textarea {...controlProps} rows={2} />}
        </FormField>

        <FormField label="Custom Id Input" hint="Detected from child id.">
          <input id="custom-child-id" type="text" />
        </FormField>

        <FormField
          id="ctx-field"
          label="Context Control"
          hint="Provided via FormFieldContext"
          size="lg"
          required
          invalid
        >
          <div data-testid="wrapper-box">
            <ContextAwareInput />
          </div>
        </FormField>
      </>
    );

    const textarea = screen.getByLabelText('API Token');
    expect(textarea).toHaveAttribute('id', 'api-token');
    expect(textarea).toHaveAttribute('aria-describedby', 'api-token-error api-token-hint');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveAttribute('readonly');

    const customInput = screen.getByLabelText('Custom Id Input');
    expect(customInput).toHaveAttribute('id', 'custom-child-id');
    expect(customInput).toHaveAttribute('aria-describedby', 'custom-child-id-hint');

    const wrapper = screen.getByTestId('wrapper-box');
    expect(wrapper).not.toHaveAttribute('aria-invalid');
    expect(wrapper).not.toHaveAttribute('disabled');

    const ctxInput = screen.getByLabelText(/Context Control/);
    expect(ctxInput).toHaveAttribute('id', 'ctx-field');
    expect(ctxInput).toHaveAttribute('data-label-id', 'ctx-field-label');
    expect(ctxInput).toHaveAttribute('data-size', 'lg');
    expect(ctxInput).toHaveAttribute('aria-describedby', 'ctx-field-hint');
    expect(ctxInput).toHaveAttribute('aria-invalid', 'true');
    expect(ctxInput).toHaveAttribute('aria-required', 'true');
  });

  it('supports size, orientation, custom requiredIndicator, and reserveMessageSpace modifiers', () => {
    const sizes: FormFieldSize[] = ['sm', 'md', 'lg'];
    const orientations: FormFieldOrientation[] = ['vertical', 'horizontal'];

    render(
      <>
        {sizes.map((size) => (
          <FormField key={size} label={`Size ${size}`} size={size} data-testid={`ff-size-${size}`}>
            <input type="text" />
          </FormField>
        ))}
        {orientations.map((orientation) => (
          <FormField
            key={orientation}
            label={`Orient ${orientation}`}
            orientation={orientation}
            data-testid={`ff-orient-${orientation}`}
          >
            <input type="text" />
          </FormField>
        ))}
        <FormField
          label="Slug"
          required
          requiredIndicator="(req)"
          reserveMessageSpace
          disabled
          data-testid="ff-custom"
        >
          <select defaultValue="a">
            <option value="a">Alpha</option>
          </select>
        </FormField>
      </>
    );

    for (const size of sizes) {
      expect(screen.getByTestId(`ff-size-${size}`)).toHaveClass(`inpsrcl-form-field--${size}`);
    }
    for (const orientation of orientations) {
      expect(screen.getByTestId(`ff-orient-${orientation}`)).toHaveClass(
        `inpsrcl-form-field--${orientation}`
      );
    }

    const custom = screen.getByTestId('ff-custom');
    expect(custom).toHaveClass(
      'inpsrcl-form-field--disabled',
      'inpsrcl-form-field--required',
      'inpsrcl-form-field--reserve-space'
    );
    expect(screen.getByText('(req)')).toHaveClass('inpsrcl-form-field__required');
    expect(custom.querySelector('.inpsrcl-form-field__messages')).toBeInTheDocument();
    expect(screen.getByLabelText(/Slug/)).toBeDisabled();
  });

  it('defines calm token-driven label transitions and reduced-motion safeguards in FormField.css', () => {
    const formFieldCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/FormField/FormField.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(formFieldCss).toContain('--inpsrcl-motion-duration-fast');
    expect(formFieldCss).toContain('--inpsrcl-motion-easing-standard');
    expect(formFieldCss).toContain(
      "[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-form-field__label"
    );
    expect(formFieldCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
