import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  areValuesEqual,
  cloneInitialValues,
  extractValueFromEvent,
  normalizeFieldError,
  sanitizeErrors,
} from './useFormHelpers';
import { useFormSubmission } from './useFormSubmission';
import type {
  FieldError,
  FormDirtyFields,
  FormErrors,
  FormTouched,
  FormValidatingFields,
  UseFormBlurHandler,
  UseFormChangeHandler,
  UseFormCheckboxFieldProps,
  UseFormFieldMeta,
  UseFormGetFieldPropsOptions,
  UseFormInputFieldProps,
  UseFormOptions,
  UseFormReturn,
  UseFormSetTouchedOptions,
  UseFormSetValueOptions,
} from './useFormTypes';
import { useFormValidation } from './useFormValidation';

export type {
  FieldError,
  FieldValidator,
  FormDirtyFields,
  FormErrors,
  FormTouched,
  FormValidateFn,
  FormValidatingFields,
  FormValidators,
  UseFormBlurHandler,
  UseFormChangeHandler,
  UseFormCheckboxFieldProps,
  UseFormFieldMeta,
  UseFormGetFieldPropsOptions,
  UseFormHandleSubmit,
  UseFormInputFieldProps,
  UseFormOptions,
  UseFormReturn,
  UseFormSetTouchedOptions,
  UseFormSetValueOptions,
  UseFormSubmitHandler,
  UseFormSubmitHelpers,
} from './useFormTypes';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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

  const { validateField, validateForm } = useFormValidation({
    valuesRef,
    errorsRef,
    validatingFieldsRef,
    optionsRef,
    isMountedRef,
    resetSeqRef,
    formValidationSeqRef,
    fieldValidationSeqRef,
    setFieldValidating,
    setFieldError,
    setValidatingFieldsState,
    commitErrors,
  });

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

      if (setValueOptions?.shouldTouch && !touchedRef.current[field]) {
        commitTouched({
          ...touchedRef.current,
          [field]: true,
        });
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

  const { submitForm, handleSubmit } = useFormSubmission({
    initialValues,
    enableReinitialize,
    validateOnMount,
    valuesRef,
    touchedRef,
    initialValuesRef,
    propInitialValuesRef,
    optionsRef,
    isMountedRef,
    resetSeqRef,
    submitSeqRef,
    commitTouched,
    validateForm,
    reset,
    setErrors,
    setFieldError,
    setIsSubmittingState,
    setSubmitCount,
    setSubmitError,
  });

  const handleChange = useCallback(
    <K extends keyof TValues>(field: K): UseFormChangeHandler<TValues[K]> =>
      (eventOrValue) => {
        const nextValue = extractValueFromEvent<TValues[K]>(eventOrValue);
        setFieldValue(field, nextValue);
      },
    [setFieldValue]
  );

  const handleBlur = useCallback(
    <K extends keyof TValues>(field: K): UseFormBlurHandler =>
      () => {
        setFieldTouched(field, true);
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
