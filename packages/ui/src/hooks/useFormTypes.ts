import type { ChangeEvent, FocusEvent, FormEvent } from 'react';
import type { SchemaValidatorLike } from '../validation/schema';

export type FieldError = string | undefined;

export type FormErrors<TValues extends object> = Partial<Record<keyof TValues, string>>;

export type FormTouched<TValues extends object> = Partial<Record<keyof TValues, boolean>>;

export type FormDirtyFields<TValues extends object> = Partial<Record<keyof TValues, boolean>>;

export type FormValidatingFields<TValues extends object> = Partial<Record<keyof TValues, boolean>>;

export type FieldValidator<TValue, TValues extends object = Record<string, unknown>> = (
  value: TValue,
  values: TValues
) => string | undefined | null | void | Promise<string | undefined | null | void>;

export type FormValidators<TValues extends object> = {
  [K in keyof TValues]?: FieldValidator<TValues[K], TValues>;
};

export type FormValidateFn<TValues extends object> = (
  values: TValues
) => FormErrors<TValues> | undefined | void | Promise<FormErrors<TValues> | undefined | void>;

export interface UseFormSubmitHelpers<TValues extends object> {
  reset: (nextValues?: Partial<TValues> | TValues) => void;
  setErrors: (errors: FormErrors<TValues>) => void;
  setFieldError: <K extends keyof TValues>(field: K, error: FieldError) => void;
  setSubmitting: (isSubmitting: boolean) => void;
}

export type UseFormSubmitHandler<TValues extends object> = (
  values: TValues,
  helpers: UseFormSubmitHelpers<TValues>
) => void | Promise<void>;

export interface UseFormOptions<TValues extends object> {
  /** Initial field values used on mount and when `reset()` is invoked. */
  initialValues: TValues;
  /** Optional shared schema validator for field-level and whole-form validation. */
  schema?: SchemaValidatorLike<TValues>;
  /** Per-field synchronous or asynchronous validator functions. */
  validators?: FormValidators<TValues>;
  /** Optional form-level synchronous or asynchronous validator for cross-field rules. */
  validate?: FormValidateFn<TValues>;
  /** Submission callback invoked when validation succeeds. */
  onSubmit?: UseFormSubmitHandler<TValues>;
  /** Validate fields automatically when their value changes. Defaults to `true`. */
  validateOnChange?: boolean;
  /** Validate fields automatically when blurred. Defaults to `true`. */
  validateOnBlur?: boolean;
  /** Validate the entire form on initial mount. Defaults to `false`. */
  validateOnMount?: boolean;
  /** Reset form state whenever `initialValues` changes structurally. Defaults to `false`. */
  enableReinitialize?: boolean;
}

export interface UseFormSetValueOptions {
  /** Override `validateOnChange` for this update. */
  shouldValidate?: boolean;
  /** Mark the field as touched as part of this value update. Defaults to `false`. */
  shouldTouch?: boolean;
}

export interface UseFormSetTouchedOptions {
  /** Override `validateOnBlur` for this touched update. */
  shouldValidate?: boolean;
}

export interface UseFormGetFieldPropsOptions {
  /** Input control mode. Use `'checkbox'` for boolean `checked` bindings. Defaults to `'text'`. */
  type?: 'text' | 'checkbox';
}

export type UseFormChangeHandler<TValue> = (
  eventOrValue: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> | TValue
) => void;

export type UseFormBlurHandler = (event?: FocusEvent<HTMLElement>) => void;

export interface UseFormInputFieldProps<TValue> {
  name: string;
  value: TValue;
  onChange: UseFormChangeHandler<TValue>;
  onBlur: UseFormBlurHandler;
  'aria-invalid'?: true;
}

export interface UseFormCheckboxFieldProps {
  name: string;
  checked: boolean;
  onChange: UseFormChangeHandler<boolean>;
  onBlur: UseFormBlurHandler;
  'aria-invalid'?: true;
}

export interface UseFormFieldMeta<TValue> {
  value: TValue;
  initialValue: TValue;
  error: FieldError;
  touched: boolean;
  dirty: boolean;
  validating: boolean;
  invalid: boolean;
  showError: boolean;
}

export interface UseFormHandleSubmit<TValues extends object> {
  (event: FormEvent<HTMLFormElement>): Promise<boolean>;
  (
    onValid?: UseFormSubmitHandler<TValues>
  ): (event?: FormEvent<HTMLFormElement>) => Promise<boolean>;
}

export interface UseFormReturn<TValues extends object> {
  values: TValues;
  errors: FormErrors<TValues>;
  touched: FormTouched<TValues>;
  dirtyFields: FormDirtyFields<TValues>;
  validatingFields: FormValidatingFields<TValues>;
  isDirty: boolean;
  isValid: boolean;
  isSubmitting: boolean;
  isValidating: boolean;
  submitCount: number;
  submitError: string | null;
  setFieldValue: <K extends keyof TValues>(
    field: K,
    value: TValues[K] | ((prev: TValues[K]) => TValues[K]),
    options?: UseFormSetValueOptions
  ) => void;
  setValues: (
    nextValues: Partial<TValues> | ((prev: TValues) => TValues),
    options?: Pick<UseFormSetValueOptions, 'shouldValidate'>
  ) => void;
  setFieldTouched: <K extends keyof TValues>(
    field: K,
    isTouched?: boolean,
    options?: UseFormSetTouchedOptions
  ) => void;
  setTouched: (touched: FormTouched<TValues>, options?: UseFormSetTouchedOptions) => void;
  setFieldError: <K extends keyof TValues>(field: K, error: FieldError) => void;
  setErrors: (errors: FormErrors<TValues>) => void;
  clearErrors: (field?: keyof TValues) => void;
  validateField: <K extends keyof TValues>(field: K) => Promise<FieldError>;
  validateForm: (valuesToValidate?: TValues) => Promise<FormErrors<TValues>>;
  handleChange: <K extends keyof TValues>(field: K) => UseFormChangeHandler<TValues[K]>;
  handleBlur: <K extends keyof TValues>(field: K) => UseFormBlurHandler;
  getFieldProps: {
    <K extends keyof TValues>(field: K): UseFormInputFieldProps<TValues[K]>;
    <K extends keyof TValues>(field: K, options: { type: 'checkbox' }): UseFormCheckboxFieldProps;
    <K extends keyof TValues>(
      field: K,
      options?: UseFormGetFieldPropsOptions
    ): UseFormInputFieldProps<TValues[K]> | UseFormCheckboxFieldProps;
  };
  getFieldMeta: <K extends keyof TValues>(field: K) => UseFormFieldMeta<TValues[K]>;
  handleSubmit: UseFormHandleSubmit<TValues>;
  submitForm: (onValid?: UseFormSubmitHandler<TValues>) => Promise<boolean>;
  reset: (nextValues?: Partial<TValues> | TValues) => void;
}
