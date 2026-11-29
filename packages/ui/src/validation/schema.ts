import { arraySchema, objectSchema } from './compositeSchemas';
import {
  booleanSchema,
  customSchema,
  enumSchema,
  fileSchema,
  numberSchema,
  stringSchema,
} from './primitiveSchemas';
import { formatSchemaErrors, SchemaValidationError } from './schemaCore';
import type { SchemaValidationResult, SchemaValidatorLike } from './schemaTypes';

export type {
  ArraySchemaOptions,
  BooleanSchemaOptions,
  CustomSchemaOptions,
  FileSchemaOptions,
  InferObjectOutput,
  InferSchemaOutput,
  NumberSchemaOptions,
  ObjectSchemaOptions,
  SchemaObjectShape,
  SchemaParseFailure,
  SchemaParseSuccess,
  SchemaRefinement,
  SchemaValidationResult,
  SchemaValidator,
  SchemaValidatorLike,
  StringSchemaOptions,
  ValidationIssue,
  ValidationPathSegment,
} from './schemaTypes';

export {
  arraySchema,
  booleanSchema,
  customSchema,
  enumSchema,
  fileSchema,
  formatSchemaErrors,
  numberSchema,
  objectSchema,
  SchemaValidationError,
  stringSchema,
};

export const schema = {
  string: stringSchema,
  number: numberSchema,
  boolean: booleanSchema,
  enum: enumSchema,
  array: arraySchema,
  object: objectSchema,
  file: fileSchema,
  custom: customSchema,
} as const;

export function validateWithSchema<T>(
  validator: SchemaValidatorLike<T>,
  input: unknown
): SchemaValidationResult<T> {
  return validator.safeParse(input);
}

export function assertValidInput<T>(
  validator: SchemaValidatorLike<T>,
  input: unknown,
  contextLabel?: string
): T {
  const result = validator.safeParse(input);
  if (!result.success) {
    throw new SchemaValidationError(result.issues, contextLabel);
  }
  return result.data;
}

export function clampFiniteNumber(
  value: unknown,
  fallback: number,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY
): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(Math.max(numeric, min), max);
}

export function sanitizeStringInput(value: unknown, maxLength?: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  const trimmed = value.trim();
  if (maxLength !== undefined && Number.isFinite(maxLength) && maxLength >= 0) {
    return trimmed.slice(0, Math.floor(maxLength));
  }
  return trimmed;
}
