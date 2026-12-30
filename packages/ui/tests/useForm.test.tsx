import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button, Checkbox, FormField, Input, useForm } from '../src/index';

interface SignupValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useForm', () => {
  it('manages field values, dirty tracking, touched state, and functional updaters', () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: {
          name: 'Ada',
          tags: ['ui'],
          agree: false,
        },
      })
    );

    expect(result.current.values).toEqual({
      name: 'Ada',
      tags: ['ui'],
      agree: false,
    });
    expect(result.current.isDirty).toBe(false);
    expect(result.current.dirtyFields).toEqual({});
    expect(result.current.isValid).toBe(true);

    act(() => {
      result.current.setFieldValue('name', (prev) => `${prev} Lovelace`);
    });

    expect(result.current.values.name).toBe('Ada Lovelace');
    expect(result.current.isDirty).toBe(true);
    expect(result.current.dirtyFields).toEqual({ name: true });

    act(() => {
      result.current.setFieldValue('name', 'Ada');
    });

    expect(result.current.isDirty).toBe(false);
    expect(result.current.dirtyFields).toEqual({});

    act(() => {
      result.current.setValues({ tags: ['ui', 'hooks'], agree: true });
      result.current.setFieldTouched('agree', true);
    });

    expect(result.current.values.tags).toEqual(['ui', 'hooks']);
    expect(result.current.values.agree).toBe(true);
    expect(result.current.dirtyFields).toEqual({ tags: true, agree: true });
    expect(result.current.touched).toEqual({ agree: true });
    expect(result.current.getFieldMeta('agree')).toEqual({
      value: true,
      initialValue: false,
      error: undefined,
      touched: true,
      dirty: true,
      validating: false,
      invalid: false,
      showError: false,
    });
  });

  it('runs synchronous field and form-level validators on change, blur, and mount', async () => {
    const { result } = renderHook(() =>
      useForm<SignupValues>({
        initialValues: {
          name: '',
          email: '',
          password: 'secret',
          confirmPassword: 'different',
          acceptTerms: false,
        },
        validateOnMount: true,
        validators: {
          name: (value) => (value.trim().length === 0 ? 'Name is required' : undefined),
          email: (value) => (!value.includes('@') ? 'Valid email required' : undefined),
        },
        validate: (values) => {
          if (values.confirmPassword !== values.password) {
            return { confirmPassword: 'Passwords must match' };
          }
          return undefined;
        },
      })
    );

    await waitFor(() => {
      expect(result.current.errors).toEqual({
        name: 'Name is required',
        email: 'Valid email required',
        confirmPassword: 'Passwords must match',
      });
    });
    expect(result.current.isValid).toBe(false);

    act(() => {
      result.current.setFieldValue('name', 'Grace');
    });
    expect(result.current.errors.name).toBeUndefined();

    act(() => {
      result.current.setFieldValue('email', 'grace@example.com');
      result.current.setFieldValue('confirmPassword', 'secret');
    });

    await act(async () => {
      await result.current.validateForm();
    });

    expect(result.current.errors).toEqual({});
    expect(result.current.isValid).toBe(true);
  });

  it('respects validateOnChange=false and validates on blur or explicit calls', () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: { username: '' },
        validateOnChange: false,
        validateOnBlur: true,
        validators: {
          username: (value) => (value.length < 3 ? 'Minimum 3 characters' : undefined),
        },
      })
    );

    act(() => {
      result.current.setFieldValue('username', 'ab');
    });
    expect(result.current.errors.username).toBeUndefined();

    act(() => {
      result.current.handleBlur('username')();
    });
    expect(result.current.touched.username).toBe(true);
    expect(result.current.errors.username).toBe('Minimum 3 characters');
  });

  it('handles asynchronous field validators and ignores stale out-of-order responses', async () => {
    const firstCheck = createDeferred<string | undefined>();
    const secondCheck = createDeferred<string | undefined>();
    let callIndex = 0;

    const { result } = renderHook(() =>
      useForm({
        initialValues: { handle: '' },
        validators: {
          handle: () => {
            callIndex += 1;
            return callIndex === 1 ? firstCheck.promise : secondCheck.promise;
          },
        },
      })
    );

    act(() => {
      result.current.setFieldValue('handle', 'taken');
    });

    expect(result.current.isValidating).toBe(true);
    expect(result.current.validatingFields).toEqual({ handle: true });

    act(() => {
      result.current.setFieldValue('handle', 'available');
    });

    await act(async () => {
      secondCheck.resolve(undefined);
      await secondCheck.promise;
    });

    expect(result.current.isValidating).toBe(false);
    expect(result.current.errors.handle).toBeUndefined();

    await act(async () => {
      firstCheck.resolve('Handle is already taken');
      await firstCheck.promise;
    });

    // Stale first resolution must not overwrite the newer valid state
    expect(result.current.errors.handle).toBeUndefined();
    expect(result.current.isValidating).toBe(false);
  });

  it('normalizes rejected async validators into field error messages', async () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: { coupon: '' },
        validators: {
          coupon: async () => {
            throw new Error('Coupon service unavailable');
          },
        },
      })
    );

    await act(async () => {
      const error = await result.current.validateField('coupon');
      expect(error).toBe('Coupon service unavailable');
    });

    expect(result.current.errors.coupon).toBe('Coupon service unavailable');
    expect(result.current.isValidating).toBe(false);
  });

  it('prevents submission when invalid, marks fields touched, and supports async submit & errors', async () => {
    const onSubmit = vi.fn<(values: { email: string; role: string }) => Promise<void>>(
      async () => undefined
    );

    const { result } = renderHook(() =>
      useForm({
        initialValues: { email: '', role: 'member' },
        validators: {
          email: (value) => (!value ? 'Email required' : undefined),
        },
        onSubmit,
      })
    );

    let submitted = true;
    await act(async () => {
      submitted = await result.current.submitForm();
    });

    expect(submitted).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(result.current.submitCount).toBe(1);
    expect(result.current.touched).toEqual({ email: true, role: true });
    expect(result.current.errors).toEqual({ email: 'Email required' });

    const submitDeferred = createDeferred<void>();
    onSubmit.mockImplementationOnce(() => submitDeferred.promise);

    act(() => {
      result.current.setFieldValue('email', 'dev@inpsrcl.dev');
    });

    let submitPromise!: Promise<boolean>;
    act(() => {
      submitPromise = result.current.submitForm();
    });

    await waitFor(() => {
      expect(result.current.isSubmitting).toBe(true);
    });

    await act(async () => {
      submitDeferred.resolve();
      submitted = await submitPromise;
    });

    expect(submitted).toBe(true);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      { email: 'dev@inpsrcl.dev', role: 'member' },
      expect.objectContaining({
        reset: expect.any(Function),
        setErrors: expect.any(Function),
        setFieldError: expect.any(Function),
        setSubmitting: expect.any(Function),
      })
    );
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.submitError).toBeNull();
  });

  it('captures submit errors and supports helper setFieldError and reset', async () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: { code: 'abc' },
        onSubmit: async (_values, helpers) => {
          helpers.setFieldError('code', 'Code rejected by server');
          throw new Error('Request failed');
        },
      })
    );

    let ok = true;
    await act(async () => {
      ok = await result.current.submitForm();
    });

    expect(ok).toBe(false);
    expect(result.current.errors.code).toBe('Code rejected by server');
    expect(result.current.submitError).toBe('Request failed');
    expect(result.current.isSubmitting).toBe(false);

    act(() => {
      result.current.reset({ code: 'xyz' });
    });

    expect(result.current.values).toEqual({ code: 'xyz' });
    expect(result.current.errors).toEqual({});
    expect(result.current.touched).toEqual({});
    expect(result.current.isDirty).toBe(false);
    expect(result.current.submitCount).toBe(0);
    expect(result.current.submitError).toBeNull();
  });

  it('cancels in-flight async validations when reset() is called', async () => {
    const pendingValidation = createDeferred<string | undefined>();

    const { result } = renderHook(() =>
      useForm({
        initialValues: { username: '' },
        validators: {
          username: () => pendingValidation.promise,
        },
      })
    );

    act(() => {
      result.current.setFieldValue('username', 'alice');
    });
    expect(result.current.isValidating).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.isValidating).toBe(false);
    expect(result.current.values).toEqual({ username: '' });

    await act(async () => {
      pendingValidation.resolve('Should be ignored');
      await pendingValidation.promise;
    });

    expect(result.current.errors).toEqual({});
    expect(result.current.isValidating).toBe(false);
  });

  it('reinitializes when enableReinitialize is true and initialValues change', async () => {
    const { result, rerender } = renderHook<
      ReturnType<typeof useForm<{ title: string }>>,
      { initialValues: { title: string } }
    >(
      ({ initialValues }) =>
        useForm({
          initialValues,
          enableReinitialize: true,
        }),
      {
        initialProps: { initialValues: { title: 'Draft v1' } },
      }
    );

    act(() => {
      result.current.setFieldValue('title', 'Edited locally');
    });
    expect(result.current.isDirty).toBe(true);

    rerender({ initialValues: { title: 'Draft v2' } });

    await waitFor(() => {
      expect(result.current.values).toEqual({ title: 'Draft v2' });
    });
    expect(result.current.isDirty).toBe(false);
  });

  it('integrates with inpsrcl FormField, Input, Checkbox, and form submission', async () => {
    const submittedPayloads: Array<{ email: string; acceptTerms: boolean }> = [];

    function TestForm() {
      const form = useForm({
        initialValues: {
          email: '',
          acceptTerms: false,
        },
        validators: {
          email: (value) => (!value.includes('@') ? 'Enter a valid email' : undefined),
          acceptTerms: (value) => (!value ? 'You must accept the terms' : undefined),
        },
        onSubmit: async (values) => {
          submittedPayloads.push(values);
        },
      });

      const emailMeta = form.getFieldMeta('email');
      const termsMeta = form.getFieldMeta('acceptTerms');

      return (
        <form onSubmit={form.handleSubmit} noValidate>
          <FormField label="Email" error={emailMeta.showError ? emailMeta.error : undefined}>
            <Input type="email" {...form.getFieldProps('email')} />
          </FormField>

          <Checkbox
            label="Accept terms"
            invalid={termsMeta.showError}
            {...form.getFieldProps('acceptTerms', { type: 'checkbox' })}
          />
          {termsMeta.showError ? <p role="alert">{termsMeta.error}</p> : null}

          <Button type="submit" loading={form.isSubmitting}>
            Submit
          </Button>
          <Button type="button" variant="ghost" onClick={() => form.reset()}>
            Reset
          </Button>
        </form>
      );
    }

    render(<TestForm />);

    const emailInput = screen.getByLabelText('Email');
    const termsCheckbox = screen.getByRole('checkbox', { name: 'Accept terms' });
    const submitButton = screen.getByRole('button', { name: 'Submit' });

    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Enter a valid email')).toBeInTheDocument();
      expect(screen.getByText('You must accept the terms')).toHaveAttribute('role', 'alert');
    });
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(submittedPayloads).toHaveLength(0);

    fireEvent.change(emailInput, { target: { value: 'ada@inpsrcl.dev' } });
    fireEvent.click(termsCheckbox);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(submittedPayloads).toEqual([{ email: 'ada@inpsrcl.dev', acceptTerms: true }]);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(emailInput).toHaveValue('');
    expect(termsCheckbox).not.toBeChecked();
  });
});
