import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  FileDropzone,
  FormField,
  Input,
  SchemaValidationError,
  assertValidInput,
  clampFiniteNumber,
  sanitizeStringInput,
  schema,
  useForm,
  validateDropzoneFiles,
  validateWithSchema,
} from '../src/index';

describe('Shared Schema & Public Boundary Input Validation', () => {
  it('validates primitive, enum, array, object, and file schemas cleanly', () => {
    const profileSchema = schema.object({
      name: schema.string({ trim: true, minLength: 2, maxLength: 40 }),
      email: schema.string({ email: true }),
      age: schema.number({ coerce: true, integer: true, min: 18, max: 120 }),
      role: schema.enum(['admin', 'member', 'viewer']),
      tags: schema.array(schema.string({ minLength: 2 }), { minLength: 1, maxLength: 3 }),
      acceptedTerms: schema.boolean({ mustBeTrue: true }),
      website: schema.string({ url: true }).optional(),
    });

    const valid = profileSchema.safeParse({
      name: '  Ada Lovelace  ',
      email: 'ada@inpsrcl.dev',
      age: '36',
      role: 'admin',
      tags: ['design-system'],
      acceptedTerms: true,
    });

    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.name).toBe('Ada Lovelace');
      expect(valid.data.age).toBe(36);
      expect(valid.data.role).toBe('admin');
    }

    const invalid = validateWithSchema(profileSchema, {
      name: 'A',
      email: 'not-an-email',
      age: 14.5,
      role: 'superuser',
      tags: ['x'],
      acceptedTerms: false,
      website: 'ftp-invalid',
    });

    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.fieldErrors.name).toContain('at least 2');
      expect(invalid.fieldErrors.email).toContain('valid email');
      expect(invalid.fieldErrors.age).toContain('whole number');
      expect(invalid.fieldErrors.role).toContain('Expected one of');
      expect(invalid.fieldErrors.acceptedTerms).toContain('accepted');
      expect(invalid.fieldErrors.website).toContain('valid URL');
    }
  });

  it('throws SchemaValidationError from parse and assertValidInput and provides sanitization helpers', () => {
    const tokenSchema = schema.object(
      {
        accent: schema.string({ pattern: /^#[0-9a-fA-F]{6}$/ }),
      },
      { strict: true }
    );

    expect(() =>
      assertValidInput(tokenSchema, { accent: 'red', extra: true }, 'ThemeConfig')
    ).toThrow(SchemaValidationError);

    expect(clampFiniteNumber(Number.NaN, 10, 0, 100)).toBe(10);
    expect(clampFiniteNumber(250, 10, 0, 100)).toBe(100);
    expect(clampFiniteNumber('-5', 10, 0, 100)).toBe(0);
    expect(sanitizeStringInput('   hello world   ', 5)).toBe('hello');
    expect(sanitizeStringInput(42)).toBe('');
  });

  it('integrates schema validation with useForm field and submit workflows', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    const signupSchema = schema
      .object({
        email: schema.string({ trim: true, email: true }),
        password: schema.string({ minLength: 8 }),
        confirmPassword: schema.string({ minLength: 8 }),
      })
      .refine((vals) => (vals.password === vals.confirmPassword ? true : 'Passwords must match.'));

    function SignupHarness() {
      const form = useForm({
        initialValues: {
          email: '',
          password: '',
          confirmPassword: '',
        },
        schema: signupSchema,
        validators: {
          confirmPassword: (val, all) =>
            val && val !== all.password ? 'Passwords do not match.' : undefined,
        },
        onSubmit,
      });

      return (
        <form onSubmit={form.handleSubmit} noValidate>
          <FormField label="Email" error={form.getFieldMeta('email').error}>
            <Input {...form.getFieldProps('email')} />
          </FormField>
          <FormField label="Password" error={form.getFieldMeta('password').error}>
            <Input type="password" {...form.getFieldProps('password')} />
          </FormField>
          <FormField label="Confirm password" error={form.getFieldMeta('confirmPassword').error}>
            <Input type="password" {...form.getFieldProps('confirmPassword')} />
          </FormField>
          <button type="submit">Create account</button>
        </form>
      );
    }

    render(<SignupHarness />);

    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
      expect(screen.getAllByText('Must be at least 8 characters.')).toHaveLength(2);
    });
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Email'), 'dev@inpsrcl.dev');
    await user.type(screen.getByLabelText('Password'), 'supersecret1');
    await user.type(screen.getByLabelText('Confirm password'), 'supersecret2');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Confirm password'));
    await user.type(screen.getByLabelText('Confirm password'), 'supersecret1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  it('guards useForm against invalid non-object initialValues at the public boundary', () => {
    function BrokenHarness() {
      // @ts-expect-error testing runtime boundary enforcement
      useForm({ initialValues: null });
      return null;
    }

    expect(() => render(<BrokenHarness />)).toThrow(
      /useForm requires options\.initialValues to be a non-null plain object/
    );
  });

  it('supports fileSchema and safely catches thrown custom validators in FileDropzone', () => {
    const avatarSchema = schema
      .file({
        accept: 'image/png',
        maxSize: 500,
      })
      .refine(
        (file) => !file.name.startsWith('blocked'),
        'Filename prefix "blocked" is forbidden.'
      );

    const blockedPng = new File(['1234'], 'blocked-logo.png', { type: 'image/png' });
    const goodPng = new File(['1234'], 'avatar.png', { type: 'image/png' });

    const directResult = validateDropzoneFiles([blockedPng, goodPng], {
      schema: avatarSchema,
      maxSize: Number.NaN,
      minSize: -10,
      validator: (f) => {
        if (f.name === 'avatar.png') {
          throw new Error('Scanner rejected checksum');
        }
        return null;
      },
    });

    expect(directResult.accepted).toHaveLength(0);
    expect(directResult.rejected).toHaveLength(2);
    expect(directResult.rejected[0]?.errors[0]?.message).toContain('forbidden');
    expect(directResult.rejected[1]?.errors[0]?.message).toContain('Scanner rejected checksum');

    const onDropAccepted = vi.fn();
    const onDropRejected = vi.fn();
    const { container } = render(
      <FileDropzone
        fileSchema={avatarSchema}
        onDropAccepted={onDropAccepted}
        onDropRejected={onDropRejected}
      />
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [blockedPng, goodPng] } });

    expect(onDropAccepted).toHaveBeenCalledWith([goodPng]);
    expect(onDropRejected).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent('forbidden');
  });
});
