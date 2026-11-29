import { useCallback, type RefObject } from 'react';
import type { SchemaValidatorLike } from '../validation/schema';
import {
  collectSchemaFormErrors,
  isPromiseLike,
  mergeValidationErrorMaps,
  normalizeFieldError,
  normalizeThrownError,
  resolveSchemaFieldError,
  sanitizeErrors,
} from './useFormHelpers';
import type {
  FieldError,
  FormErrors,
  FormValidateFn,
  FormValidatingFields,
  FormValidators,
} from './useFormTypes';

export function useFormValidation<TValues extends object>({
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
}: {
  valuesRef: RefObject<TValues>;
  errorsRef: RefObject<FormErrors<TValues>>;
  validatingFieldsRef: RefObject<FormValidatingFields<TValues>>;
  optionsRef: RefObject<{
    schema?: SchemaValidatorLike<TValues>;
    validators?: FormValidators<TValues>;
    validate?: FormValidateFn<TValues>;
  }>;
  isMountedRef: RefObject<boolean>;
  resetSeqRef: RefObject<number>;
  formValidationSeqRef: RefObject<number>;
  fieldValidationSeqRef: RefObject<Partial<Record<keyof TValues, number>>>;
  setFieldValidating: <K extends keyof TValues>(field: K, active: boolean) => void;
  setFieldError: <K extends keyof TValues>(field: K, error: FieldError) => void;
  setValidatingFieldsState: (next: FormValidatingFields<TValues>) => void;
  commitErrors: (nextErrors: FormErrors<TValues>) => void;
}) {
  const validateField = useCallback(
    <K extends keyof TValues>(field: K, valuesOverride?: TValues): Promise<FieldError> => {
      const currentValues = valuesOverride ?? valuesRef.current;
      const activeSchema = optionsRef.current.schema;
      const validator = optionsRef.current.validators?.[field];
      const nextSeq = (fieldValidationSeqRef.current[field] ?? 0) + 1;
      fieldValidationSeqRef.current[field] = nextSeq;
      const resetToken = resetSeqRef.current;

      const schemaError = resolveSchemaFieldError(activeSchema, field, currentValues);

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
    [
      errorsRef,
      fieldValidationSeqRef,
      isMountedRef,
      optionsRef,
      resetSeqRef,
      setFieldError,
      setFieldValidating,
      valuesRef,
    ]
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

      const syncSchemaErrors = collectSchemaFormErrors(activeSchema, valuesToValidate);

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

      if (asyncFieldPromises.length === 0 && asyncFormPromise === null) {
        if (Object.keys(validatingFieldsRef.current).length > 0) {
          validatingFieldsRef.current = {};
          setValidatingFieldsState({});
        }
        const finalErrors = mergeValidationErrorMaps(
          syncSchemaErrors,
          syncFormErrors,
          syncFieldErrors
        );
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

        const merged = mergeValidationErrorMaps(syncSchemaErrors, syncFormErrors, syncFieldErrors);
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
    [
      commitErrors,
      errorsRef,
      fieldValidationSeqRef,
      formValidationSeqRef,
      isMountedRef,
      optionsRef,
      resetSeqRef,
      setValidatingFieldsState,
      validatingFieldsRef,
      valuesRef,
    ]
  );

  return { validateField, validateForm };
}
