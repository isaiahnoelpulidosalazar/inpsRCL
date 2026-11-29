import type { ChangeEvent } from 'react';
import type { SchemaValidatorLike } from '../validation/schema';
import type { FieldError, FormErrors } from './useFormTypes';

export function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

export function normalizeFieldError(result: unknown): FieldError {
  if (typeof result === 'string' && result.length > 0) {
    return result;
  }
  return undefined;
}

export function normalizeThrownError(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    return error.message || fallback;
  }
  if (typeof error === 'string' && error.length > 0) {
    return error;
  }
  return fallback;
}

export function sanitizeErrors<TValues extends object>(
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

export function areValuesEqual(
  a: unknown,
  b: unknown,
  seen = new WeakMap<object, object>()
): boolean {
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

export function cloneInitialValues<TValues extends object>(values: TValues): TValues {
  return { ...values };
}

export function extractValueFromEvent<TValue>(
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

export function resolveSchemaFieldError<TValues extends object, K extends keyof TValues>(
  activeSchema: SchemaValidatorLike<TValues> | undefined,
  field: K,
  currentValues: TValues
): FieldError {
  if (!activeSchema) {
    return undefined;
  }
  try {
    if (typeof activeSchema.validateField === 'function') {
      return normalizeFieldError(
        activeSchema.validateField(String(field), currentValues[field], currentValues)
      );
    }
    const parsed = activeSchema.safeParse(currentValues);
    if (!parsed.success) {
      const fieldKey = String(field);
      const matchedIssue = parsed.issues.find(
        (issue) => issue.path[0] !== undefined && String(issue.path[0]) === fieldKey
      );
      return normalizeFieldError(matchedIssue?.message ?? parsed.fieldErrors[fieldKey]);
    }
  } catch (err) {
    return normalizeThrownError(err, 'Validation failed');
  }
  return undefined;
}

export function collectSchemaFormErrors<TValues extends object>(
  activeSchema: SchemaValidatorLike<TValues> | undefined,
  valuesToValidate: TValues
): FormErrors<TValues> {
  const syncSchemaErrors: FormErrors<TValues> = {};
  if (!activeSchema) {
    return syncSchemaErrors;
  }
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
  return syncSchemaErrors;
}

export function mergeValidationErrorMaps<TValues extends object>(
  ...maps: Array<FormErrors<TValues>>
): FormErrors<TValues> {
  const merged: FormErrors<TValues> = {};
  for (const map of maps) {
    for (const key of Object.keys(map) as Array<keyof TValues>) {
      const msg = map[key];
      if (msg !== undefined) {
        merged[key] = msg;
      }
    }
  }
  return merged;
}
