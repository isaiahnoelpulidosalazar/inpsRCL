import { useCallback, useEffect, useMemo, useRef, type FormEvent, type RefObject } from 'react';
import { areValuesEqual, cloneInitialValues, normalizeThrownError } from './useFormHelpers';
import type {
  FieldError,
  FormErrors,
  FormTouched,
  FormValidateFn,
  FormValidators,
  UseFormHandleSubmit,
  UseFormSubmitHandler,
  UseFormSubmitHelpers,
} from './useFormTypes';
import type { SchemaValidatorLike } from '../validation/schema';

export function useFormSubmission<TValues extends object>({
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
}: {
  initialValues: TValues;
  enableReinitialize: boolean;
  validateOnMount: boolean;
  valuesRef: RefObject<TValues>;
  touchedRef: RefObject<FormTouched<TValues>>;
  initialValuesRef: RefObject<TValues>;
  propInitialValuesRef: RefObject<TValues>;
  optionsRef: RefObject<{
    schema?: SchemaValidatorLike<TValues>;
    validators?: FormValidators<TValues>;
    validate?: FormValidateFn<TValues>;
    onSubmit?: UseFormSubmitHandler<TValues>;
    validateOnChange: boolean;
    validateOnBlur: boolean;
  }>;
  isMountedRef: RefObject<boolean>;
  resetSeqRef: RefObject<number>;
  submitSeqRef: RefObject<number>;
  commitTouched: (nextTouched: FormTouched<TValues>) => void;
  validateForm: (candidateValues?: TValues) => Promise<FormErrors<TValues>>;
  reset: (nextInitialValues?: Partial<TValues> | TValues) => void;
  setErrors: (nextErrors: FormErrors<TValues>) => void;
  setFieldError: <K extends keyof TValues>(field: K, error: FieldError) => void;
  setIsSubmittingState: (next: boolean) => void;
  setSubmitCount: (updater: (count: number) => number) => void;
  setSubmitError: (error: string | null) => void;
}) {
  const submitHelpers = useMemo<UseFormSubmitHelpers<TValues>>(
    () => ({
      reset,
      setErrors,
      setFieldError,
      setSubmitting: setIsSubmittingState,
    }),
    [reset, setErrors, setFieldError, setIsSubmittingState]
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
    [
      commitTouched,
      isMountedRef,
      optionsRef,
      resetSeqRef,
      setIsSubmittingState,
      setSubmitCount,
      setSubmitError,
      submitHelpers,
      submitSeqRef,
      touchedRef,
      validateForm,
      valuesRef,
    ]
  );

  const submitForm = useCallback(
    (onValid?: UseFormSubmitHandler<TValues>): Promise<boolean> => executeSubmit(onValid),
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
  }, [isMountedRef, validateForm, validateOnMount, valuesRef]);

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
  }, [
    enableReinitialize,
    initialValues,
    initialValuesRef,
    isMountedRef,
    propInitialValuesRef,
    reset,
  ]);

  return {
    submitForm,
    handleSubmit,
  };
}
