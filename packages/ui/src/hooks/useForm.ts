import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
} from 'react';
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

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

function normalizeFieldError(result: unknown): FieldError {
  if (typeof result === 'string' && result.length > 0) {
    return result;
  }
  return undefined;
}

function normalizeThrownError(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    return error.message || fallback;
  }
  if (typeof error === 'string' && error.length > 0) {
    return error;
  }
  return fallback;
}

function sanitizeErrors<TValues extends object>(
  rawErrors: FormErrors<TValues> | undefined | null | void
): FormErrors<TValues> {
  const sanitized: FormErrors<TValues> = {};
  if (!rawErrors || typeof rawErrors !== 'object') {
    return sanitized;
  }
  for (const key of Object.keys(rawErrors) as Array<keyof TValues>) {
    const message = normalizeFieldError(rawErrors[key]);
    if (message !== undefined) {
      sanitized[key] = message;
    }
  }
  return sanitized;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function areValuesEqual(a: unknown, b: unknown, seen = new WeakMap<object, object>()): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (a instanceof Date && b instanceof Date) {
    return Object.is(a.getTime(), b.getTime());
  }
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
    return false;
  }
  if (seen.get(a) === b) {
    return true;
  }
  seen.set(a, b);

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i += 1) {
      if (!areValuesEqual(a[i], b[i], seen)) {
        return false;
      }
    }
    return true;
  }

  if (!isPlainObject(a) || !isPlainObject(b)) {
    return false;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) {
      return false;
    }
    if (!areValuesEqual(a[key], b[key], seen)) {
      return false;
    }
  }
  return true;
}

function cloneInitialValues<TValues extends object>(values: TValues): TValues {
  return { ...values };
}

function extractValueFromEvent<TValue>(
  eventOrValue: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> | TValue
): TValue {
  if (
    typeof eventOrValue === 'object' &&
    eventOrValue !== null &&
    'target' in eventOrValue &&
    eventOrValue.target !== null &&
    typeof eventOrValue.target === 'object'
  ) {
    const target = eventOrValue.target as {
      type?: unknown;
      checked?: unknown;
      value?: unknown;
    };
    if (target.type === 'checkbox' && 'checked' in target) {
      return Boolean(target.checked) as unknown as TValue;
    }
    if ('value' in target) {
      return target.value as unknown as TValue;
    }
  }
  return eventOrValue as TValue;
}

export function useForm<TValues extends object>(
  options: UseFormOptions<TValues>
): UseFormReturn<TValues> {
  if (
    !options ||
    typeof options !== 'object' ||
    !options.initialValues ||
    typeof options.initialValues !== 'object' ||
    Array.isArray(options.initialValues)
  ) {
    throw new TypeError('useForm requires options.initialValues to be a non-null plain object.');
  }

  const {
    initialValues,
    schema,
    validators,
    validate,
    onSubmit,
    validateOnChange = true,
    validateOnBlur = true,
    validateOnMount = false,
    enableReinitialize = false,
  } = options;

  const [baselineValues, setBaselineValues] = useState<TValues>(() =>
    cloneInitialValues(initialValues)
  );
  const [values, setValuesState] = useState<TValues>(() => cloneInitialValues(initialValues));
  const [errors, setErrorsState] = useState<FormErrors<TValues>>({});
  const [touched, setTouchedState] = useState<FormTouched<TValues>>({});
  const [validatingFields, setValidatingFieldsState] = useState<FormValidatingFields<TValues>>({});
  const [isSubmitting, setIsSubmittingState] = useState(false);
  const [submitCount, setSubmitCount] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const initialValuesRef = useRef<TValues>(baselineValues);
  const propInitialValuesRef = useRef<TValues>(initialValues);
  const valuesRef = useRef<TValues>(values);
  const errorsRef = useRef<FormErrors<TValues>>(errors);
  const touchedRef = useRef<FormTouched<TValues>>(touched);
  const validatingFieldsRef = useRef<FormValidatingFields<TValues>>(validatingFields);
  const optionsRef = useRef({
    schema,
    validators,
    validate,
    onSubmit,
    validateOnChange,
    validateOnBlur,
  });

  const isMountedRef = useRef(true);
  const resetSeqRef = useRef(0);
  const submitSeqRef = useRef(0);
  const formValidationSeqRef = useRef(0);
  const fieldValidationSeqRef = useRef<Partial<Record<keyof TValues, number>>>({});

  useIsomorphicLayoutEffect(() => {
    optionsRef.current = {
      schema,
      validators,
      validate,
      onSubmit,
      validateOnChange,
      validateOnBlur,
    };
  }, [schema, validators, validate, onSubmit, validateOnChange, validateOnBlur]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const commitValues = useCallback((nextValues: TValues) => {
    valuesRef.current = nextValues;
    setValuesState(nextValues);
  }, []);

  const commitErrors = useCallback((nextErrors: FormErrors<TValues>) => {
    errorsRef.current = nextErrors;
    setErrorsState(nextErrors);
  }, []);

  const commitTouched = useCallback((nextTouched: FormTouched<TValues>) => {
    touchedRef.current = nextTouched;
    setTouchedState(nextTouched);
  }, []);

  const setFieldValidating = useCallback(<K extends keyof TValues>(field: K, active: boolean) => {
    const current = validatingFieldsRef.current;
    if (Boolean(current[field]) === active) {
      return;
    }
    const next: FormValidatingFields<TValues> = { ...current };
    if (active) {
      next[field] = true;
    } else {
      delete next[field];
    }
    validatingFieldsRef.current = next;
    setValidatingFieldsState(next);
  }, []);

  const setFieldError = useCallback(
    <K extends keyof TValues>(field: K, error: FieldError) => {
      const normalized = normalizeFieldError(error);
      const next: FormErrors<TValues> = { ...errorsRef.current };
      if (normalized !== undefined) {
        next[field] = normalized;
      } else {
        delete next[field];
      }
      commitErrors(next);
    },
    [commitErrors]
  );

  const setErrors = useCallback(
    (nextErrors: FormErrors<TValues>) => {
      commitErrors(sanitizeErrors(nextErrors));
    },
    [commitErrors]
  );

  const clearErrors = useCallback(
    (field?: keyof TValues) => {
      if (field === undefined) {
        commitErrors({});
        return;
      }
      if (!Object.prototype.hasOwnProperty.call(errorsRef.current, field)) {
        return;
      }
      const next: FormErrors<TValues> = { ...errorsRef.current };
      delete next[field];
      commitErrors(next);
    },
    [commitErrors]
  );

  const validateField = useCallback(
    <K extends keyof TValues>(field: K, valuesOverride?: TValues): Promise<FieldError> => {
      const currentValues = valuesOverride ?? valuesRef.current;
      const activeSchema = optionsRef.current.schema;
      const validator = optionsRef.current.validators?.[field];
      const nextSeq = (fieldValidationSeqRef.current[field] ?? 0) + 1;
      fieldValidationSeqRef.current[field] = nextSeq;
      const resetToken = resetSeqRef.current;

      let schemaError: FieldError;
      if (activeSchema) {
        try {
          if (typeof activeSchema.validateField === 'function') {
            schemaError = normalizeFieldError(
              activeSchema.validateField(String(field), currentValues[field], currentValues)
            );
          } else {
            const parsed = activeSchema.safeParse(currentValues);
            if (!parsed.success) {
              const fieldKey = String(field);
              const matchedIssue = parsed.issues.find(
                (issue) => issue.path[0] !== undefined && String(issue.path[0]) === fieldKey
              );
              schemaError = normalizeFieldError(
                matchedIssue?.message ?? parsed.fieldErrors[fieldKey]
              );
            }
          }
        } catch (err) {
          schemaError = normalizeThrownError(err, 'Validation failed');
        }
      }

      if (!validator) {
        setFieldValidating(field, false);
        setFieldError(field, schemaError);
        return Promise.resolve(schemaError);
      }

      let rawResult: string | undefined | null | void | Promise<string | undefined | null | void>;
      try {
        rawResult = validator(currentValues[field], currentValues);
      } catch (err) {
        const message = normalizeThrownError(err, 'Validation failed');
        setFieldValidating(field, false);
        setFieldError(field, message);
        return Promise.resolve(message);
      }

      if (!isPromiseLike(rawResult)) {
        const syncError = normalizeFieldError(rawResult) ?? schemaError;
        setFieldValidating(field, false);
        setFieldError(field, syncError);
        return Promise.resolve(syncError);
      }

      setFieldValidating(field, true);

      return Promise.resolve(rawResult)
        .then((asyncResult) => {
          const message = normalizeFieldError(asyncResult) ?? schemaError;
          if (
            !isMountedRef.current ||
            resetToken !== resetSeqRef.current ||
            nextSeq !== fieldValidationSeqRef.current[field]
          ) {
            return errorsRef.current[field];
          }
          setFieldValidating(field, false);
          setFieldError(field, message);
          return message;
        })
        .catch((err: unknown) => {
          const message = normalizeThrownError(err, 'Validation failed');
          if (
            !isMountedRef.current ||
            resetToken !== resetSeqRef.current ||
            nextSeq !== fieldValidationSeqRef.current[field]
          ) {
            return errorsRef.current[field];
          }
          setFieldValidating(field, false);
          setFieldError(field, message);
          return message;
        });
    },
    [setFieldError, setFieldValidating]
  );

  const validateForm = useCallback(
    (valuesOverride?: TValues): Promise<FormErrors<TValues>> => {
      const valuesToValidate = valuesOverride ?? valuesRef.current;
      const {
        schema: activeSchema,
        validators: activeValidators,
        validate: activeValidate,
      } = optionsRef.current;
      const formSeq = ++formValidationSeqRef.current;
      const resetToken = resetSeqRef.current;

      const fieldKeysSet = new Set<keyof TValues>(
        Object.keys(valuesToValidate) as Array<keyof TValues>
      );
      if (activeValidators) {
        for (const key of Object.keys(activeValidators) as Array<keyof TValues>) {
          fieldKeysSet.add(key);
        }
      }
      const fieldKeys = Array.from(fieldKeysSet);

      const syncFieldErrors: FormErrors<TValues> = {};
      const asyncFieldPromises: Array<Promise<void>> = [];
      const asyncFieldSeqs = new Map<keyof TValues, number>();
      const asyncFieldsStarted: Array<keyof TValues> = [];

      for (const field of fieldKeys) {
        const nextFieldSeq = (fieldValidationSeqRef.current[field] ?? 0) + 1;
        fieldValidationSeqRef.current[field] = nextFieldSeq;
        asyncFieldSeqs.set(field, nextFieldSeq);

        const validator = activeValidators?.[field];
        if (!validator) {
          continue;
        }

        try {
          const rawResult = validator(valuesToValidate[field], valuesToValidate);
          if (!isPromiseLike(rawResult)) {
            const normalized = normalizeFieldError(rawResult);
            if (normalized !== undefined) {
              syncFieldErrors[field] = normalized;
            }
          } else {
            asyncFieldsStarted.push(field);
            asyncFieldPromises.push(
              Promise.resolve(rawResult)
                .then((resolved) => {
                  const normalized = normalizeFieldError(resolved);
                  if (normalized !== undefined) {
                    syncFieldErrors[field] = normalized;
                  }
                })
                .catch((err: unknown) => {
                  syncFieldErrors[field] = normalizeThrownError(err, 'Validation failed');
                })
            );
          }
        } catch (err) {
          syncFieldErrors[field] = normalizeThrownError(err, 'Validation failed');
        }
      }

      const syncSchemaErrors: FormErrors<TValues> = {};
      if (activeSchema) {
        try {
          const schemaResult = activeSchema.safeParse(valuesToValidate);
          if (!schemaResult.success) {
            for (const issue of schemaResult.issues) {
              const rootKey =
                issue.path[0] !== undefined ? (String(issue.path[0]) as keyof TValues) : undefined;
              if (rootKey && !syncSchemaErrors[rootKey]) {
                syncSchemaErrors[rootKey] = issue.message;
              }
            }
          }
        } catch {
          // Schema threw unexpectedly; keep existing error state clean
        }
      }

      let syncFormErrors: FormErrors<TValues> = {};
      let asyncFormPromise: Promise<void> | null = null;

      if (activeValidate) {
        try {
          const rawFormResult = activeValidate(valuesToValidate);
          if (!isPromiseLike(rawFormResult)) {
            syncFormErrors = sanitizeErrors(rawFormResult);
          } else {
            asyncFormPromise = Promise.resolve(rawFormResult)
              .then((resolved) => {
                syncFormErrors = sanitizeErrors(resolved);
              })
              .catch(() => {
                syncFormErrors = {};
              });
          }
        } catch {
          syncFormErrors = {};
        }
      }

      const mergeFinalErrors = (): FormErrors<TValues> => {
        const merged: FormErrors<TValues> = {};
        for (const key of Object.keys(syncSchemaErrors) as Array<keyof TValues>) {
          const msg = syncSchemaErrors[key];
          if (msg !== undefined) {
            merged[key] = msg;
          }
        }
        for (const key of Object.keys(syncFormErrors) as Array<keyof TValues>) {
          const msg = syncFormErrors[key];
          if (msg !== undefined) {
            merged[key] = msg;
          }
        }
        for (const key of Object.keys(syncFieldErrors) as Array<keyof TValues>) {
          const msg = syncFieldErrors[key];
          if (msg !== undefined) {
            merged[key] = msg;
          }
        }
        return merged;
      };

      if (asyncFieldPromises.length === 0 && asyncFormPromise === null) {
        if (Object.keys(validatingFieldsRef.current).length > 0) {
          validatingFieldsRef.current = {};
          setValidatingFieldsState({});
        }
        const finalErrors = mergeFinalErrors();
        commitErrors(finalErrors);
        return Promise.resolve(finalErrors);
      }

      if (asyncFieldsStarted.length > 0) {
        const nextValidating: FormValidatingFields<TValues> = { ...validatingFieldsRef.current };
        for (const field of asyncFieldsStarted) {
          nextValidating[field] = true;
        }
        validatingFieldsRef.current = nextValidating;
        setValidatingFieldsState(nextValidating);
      }

      const allTasks: Array<Promise<void>> = [...asyncFieldPromises];
      if (asyncFormPromise) {
        allTasks.push(asyncFormPromise);
      }

      return Promise.all(allTasks).then(() => {
        if (
          !isMountedRef.current ||
          resetToken !== resetSeqRef.current ||
          formSeq !== formValidationSeqRef.current
        ) {
          return errorsRef.current;
        }

        const nextValidating: FormValidatingFields<TValues> = { ...validatingFieldsRef.current };
        for (const field of asyncFieldsStarted) {
          if (fieldValidationSeqRef.current[field] === asyncFieldSeqs.get(field)) {
            delete nextValidating[field];
          }
        }
        validatingFieldsRef.current = nextValidating;
        setValidatingFieldsState(nextValidating);

        const merged = mergeFinalErrors();
        for (const field of fieldKeys) {
          if (fieldValidationSeqRef.current[field] !== asyncFieldSeqs.get(field)) {
            const newerError = errorsRef.current[field];
            if (newerError !== undefined) {
              merged[field] = newerError;
            } else {
              delete merged[field];
            }
          }
        }

        commitErrors(merged);
        return merged;
      });
    },
    [commitErrors]
  );

  const setFieldValue = useCallback(
    <K extends keyof TValues>(
      field: K,
      valueOrUpdater: TValues[K] | ((prev: TValues[K]) => TValues[K]),
      setValueOptions?: UseFormSetValueOptions
    ) => {
      const prevValues = valuesRef.current;
      const nextFieldValue =
        typeof valueOrUpdater === 'function'
          ? (valueOrUpdater as (prev: TValues[K]) => TValues[K])(prevValues[field])
          : valueOrUpdater;

      const nextValues = {
        ...prevValues,
        [field]: nextFieldValue,
      };
      commitValues(nextValues);

      if (setValueOptions?.shouldTouch) {
        if (!touchedRef.current[field]) {
          commitTouched({
            ...touchedRef.current,
            [field]: true,
          });
        }
      }

      const shouldValidate = setValueOptions?.shouldValidate ?? optionsRef.current.validateOnChange;
      if (shouldValidate) {
        void validateField(field, nextValues);
      }
    },
    [commitTouched, commitValues, validateField]
  );

  const setValues = useCallback(
    (
      nextValuesOrUpdater: Partial<TValues> | ((prev: TValues) => TValues),
      setValuesOptions?: Pick<UseFormSetValueOptions, 'shouldValidate'>
    ) => {
      const prevValues = valuesRef.current;
      const resolved =
        typeof nextValuesOrUpdater === 'function'
          ? (nextValuesOrUpdater as (prev: TValues) => TValues)(prevValues)
          : { ...prevValues, ...nextValuesOrUpdater };

      commitValues(resolved);

      const shouldValidate =
        setValuesOptions?.shouldValidate ?? optionsRef.current.validateOnChange;
      if (shouldValidate) {
        void validateForm(resolved);
      }
    },
    [commitValues, validateForm]
  );

  const setFieldTouched = useCallback(
    <K extends keyof TValues>(
      field: K,
      isTouched = true,
      setTouchedOptions?: UseFormSetTouchedOptions
    ) => {
      const nextTouched: FormTouched<TValues> = { ...touchedRef.current };
      if (isTouched) {
        nextTouched[field] = true;
      } else {
        delete nextTouched[field];
      }
      commitTouched(nextTouched);

      const shouldValidate =
        setTouchedOptions?.shouldValidate ?? (isTouched && optionsRef.current.validateOnBlur);
      if (shouldValidate) {
        void validateField(field);
      }
    },
    [commitTouched, validateField]
  );

  const setTouched = useCallback(
    (nextTouched: FormTouched<TValues>, setTouchedOptions?: UseFormSetTouchedOptions) => {
      const sanitized: FormTouched<TValues> = {};
      for (const key of Object.keys(nextTouched) as Array<keyof TValues>) {
        if (nextTouched[key]) {
          sanitized[key] = true;
        }
      }
      commitTouched(sanitized);

      const shouldValidate = setTouchedOptions?.shouldValidate ?? optionsRef.current.validateOnBlur;
      if (shouldValidate) {
        void validateForm();
      }
    },
    [commitTouched, validateForm]
  );

  const reset = useCallback(
    (nextInitialValues?: Partial<TValues> | TValues) => {
      resetSeqRef.current += 1;
      formValidationSeqRef.current += 1;
      submitSeqRef.current += 1;

      const resolvedBaseline = nextInitialValues
        ? ({ ...initialValuesRef.current, ...nextInitialValues } as TValues)
        : cloneInitialValues(initialValuesRef.current);

      initialValuesRef.current = resolvedBaseline;
      setBaselineValues(resolvedBaseline);
      commitValues(cloneInitialValues(resolvedBaseline));
      commitErrors({});
      commitTouched({});

      for (const key of Object.keys(fieldValidationSeqRef.current) as Array<keyof TValues>) {
        fieldValidationSeqRef.current[key] = (fieldValidationSeqRef.current[key] ?? 0) + 1;
      }

      if (Object.keys(validatingFieldsRef.current).length > 0) {
        validatingFieldsRef.current = {};
        setValidatingFieldsState({});
      }

      setIsSubmittingState(false);
      setSubmitCount(0);
      setSubmitError(null);
    },
    [commitErrors, commitTouched, commitValues]
  );

  const submitHelpers = useMemo<UseFormSubmitHelpers<TValues>>(
    () => ({
      reset,
      setErrors,
      setFieldError,
      setSubmitting: setIsSubmittingState,
    }),
    [reset, setErrors, setFieldError]
  );

  const executeSubmit = useCallback(
    async (
      onValid?: UseFormSubmitHandler<TValues>,
      event?: FormEvent<HTMLFormElement>
    ): Promise<boolean> => {
      event?.preventDefault();

      const currentValues = valuesRef.current;
      const allTouched: FormTouched<TValues> = { ...touchedRef.current };
      for (const key of Object.keys(currentValues) as Array<keyof TValues>) {
        allTouched[key] = true;
      }
      if (optionsRef.current.validators) {
        for (const key of Object.keys(optionsRef.current.validators) as Array<keyof TValues>) {
          allTouched[key] = true;
        }
      }
      commitTouched(allTouched);

      setSubmitCount((count) => count + 1);
      setSubmitError(null);
      setIsSubmittingState(true);

      const resetToken = resetSeqRef.current;
      const submitSeq = ++submitSeqRef.current;

      const validationErrors = await validateForm(valuesRef.current);

      if (
        !isMountedRef.current ||
        resetToken !== resetSeqRef.current ||
        submitSeq !== submitSeqRef.current
      ) {
        return false;
      }

      if (Object.keys(validationErrors).length > 0) {
        setIsSubmittingState(false);
        return false;
      }

      const handler = onValid ?? optionsRef.current.onSubmit;
      if (!handler) {
        setIsSubmittingState(false);
        return true;
      }

      try {
        await handler(valuesRef.current, submitHelpers);
        if (
          !isMountedRef.current ||
          resetToken !== resetSeqRef.current ||
          submitSeq !== submitSeqRef.current
        ) {
          return false;
        }
        return true;
      } catch (err) {
        if (
          isMountedRef.current &&
          resetToken === resetSeqRef.current &&
          submitSeq === submitSeqRef.current
        ) {
          setSubmitError(normalizeThrownError(err, 'Submission failed'));
        }
        return false;
      } finally {
        if (
          isMountedRef.current &&
          resetToken === resetSeqRef.current &&
          submitSeq === submitSeqRef.current
        ) {
          setIsSubmittingState(false);
        }
      }
    },
    [commitTouched, submitHelpers, validateForm]
  );

  const submitForm = useCallback(
    (onValid?: UseFormSubmitHandler<TValues>): Promise<boolean> => {
      return executeSubmit(onValid);
    },
    [executeSubmit]
  );

  const handleSubmit = useCallback(
    (
      onValidOrEvent?: UseFormSubmitHandler<TValues> | FormEvent<HTMLFormElement>
    ): Promise<boolean> | ((event?: FormEvent<HTMLFormElement>) => Promise<boolean>) => {
      if (
        onValidOrEvent !== undefined &&
        typeof onValidOrEvent === 'object' &&
        onValidOrEvent !== null &&
        'preventDefault' in onValidOrEvent
      ) {
        return executeSubmit(undefined, onValidOrEvent);
      }

      const callback = typeof onValidOrEvent === 'function' ? onValidOrEvent : undefined;
      return (event?: FormEvent<HTMLFormElement>) => executeSubmit(callback, event);
    },
    [executeSubmit]
  ) as UseFormHandleSubmit<TValues>;

  const handleChange = useCallback(
    <K extends keyof TValues>(field: K): UseFormChangeHandler<TValues[K]> => {
      return (eventOrValue) => {
        const nextValue = extractValueFromEvent<TValues[K]>(eventOrValue);
        setFieldValue(field, nextValue);
      };
    },
    [setFieldValue]
  );

  const handleBlur = useCallback(
    <K extends keyof TValues>(field: K): UseFormBlurHandler => {
      return () => {
        setFieldTouched(field, true);
      };
    },
    [setFieldTouched]
  );

  const getFieldProps = useCallback(
    <K extends keyof TValues>(
      field: K,
      fieldOptions?: UseFormGetFieldPropsOptions
    ): UseFormInputFieldProps<TValues[K]> | UseFormCheckboxFieldProps => {
      const hasError = Boolean(errors[field]);
      const baseAriaInvalid = hasError ? (true as const) : undefined;

      if (fieldOptions?.type === 'checkbox') {
        return {
          name: String(field),
          checked: Boolean(values[field]),
          onChange: handleChange(field as keyof TValues) as UseFormChangeHandler<boolean>,
          onBlur: handleBlur(field),
          ...(baseAriaInvalid ? { 'aria-invalid': baseAriaInvalid } : {}),
        };
      }

      return {
        name: String(field),
        value: values[field],
        onChange: handleChange(field),
        onBlur: handleBlur(field),
        ...(baseAriaInvalid ? { 'aria-invalid': baseAriaInvalid } : {}),
      };
    },
    [errors, handleBlur, handleChange, values]
  ) as UseFormReturn<TValues>['getFieldProps'];

  const getFieldMeta = useCallback(
    <K extends keyof TValues>(field: K): UseFormFieldMeta<TValues[K]> => {
      const error = errors[field];
      const fieldTouched = Boolean(touched[field]);
      const dirty = !areValuesEqual(values[field], baselineValues[field]);
      const validating = Boolean(validatingFields[field]);
      const invalid = Boolean(error);
      return {
        value: values[field],
        initialValue: baselineValues[field],
        error,
        touched: fieldTouched,
        dirty,
        validating,
        invalid,
        showError: invalid && (fieldTouched || submitCount > 0),
      };
    },
    [baselineValues, errors, submitCount, touched, validatingFields, values]
  );

  const dirtyFields = useMemo<FormDirtyFields<TValues>>(() => {
    const next: FormDirtyFields<TValues> = {};
    const keys = new Set<keyof TValues>([
      ...(Object.keys(baselineValues) as Array<keyof TValues>),
      ...(Object.keys(values) as Array<keyof TValues>),
    ]);
    for (const key of keys) {
      if (!areValuesEqual(values[key], baselineValues[key])) {
        next[key] = true;
      }
    }
    return next;
  }, [baselineValues, values]);

  const isDirty = useMemo(() => Object.keys(dirtyFields).length > 0, [dirtyFields]);

  const isValid = useMemo(() => Object.keys(errors).length === 0, [errors]);

  const isValidating = useMemo(() => Object.keys(validatingFields).length > 0, [validatingFields]);

  const hasMountedRef = useRef(false);
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (validateOnMount) {
        void Promise.resolve().then(() => {
          if (isMountedRef.current) {
            void validateForm(valuesRef.current);
          }
        });
      }
    }
  }, [validateForm, validateOnMount]);

  useEffect(() => {
    if (!enableReinitialize) {
      propInitialValuesRef.current = initialValues;
      return;
    }
    if (!areValuesEqual(initialValues, propInitialValuesRef.current)) {
      propInitialValuesRef.current = initialValues;
      initialValuesRef.current = cloneInitialValues(initialValues);
      void Promise.resolve().then(() => {
        if (isMountedRef.current) {
          reset(initialValues);
        }
      });
    }
  }, [enableReinitialize, initialValues, reset]);

  return {
    values,
    errors,
    touched,
    dirtyFields,
    validatingFields,
    isDirty,
    isValid,
    isSubmitting,
    isValidating,
    submitCount,
    submitError,
    setFieldValue,
    setValues,
    setFieldTouched,
    setTouched,
    setFieldError,
    setErrors,
    clearErrors,
    validateField,
    validateForm,
    handleChange,
    handleBlur,
    getFieldProps,
    getFieldMeta,
    handleSubmit,
    submitForm,
    reset,
  };
}
