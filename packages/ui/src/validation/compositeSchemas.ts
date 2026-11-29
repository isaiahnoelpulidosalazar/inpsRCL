import { createSchema, isPlainRecord, makeFailure, makeSuccess } from './schemaCore';
import type {
  ArraySchemaOptions,
  InferObjectOutput,
  ObjectSchemaOptions,
  SchemaObjectShape,
  SchemaValidator,
  SchemaValidatorLike,
  ValidationIssue,
} from './schemaTypes';

export function arraySchema<TItem>(
  itemSchema: SchemaValidatorLike<TItem>,
  options: ArraySchemaOptions = {}
): SchemaValidator<TItem[]> {
  const { minLength, maxLength, messages = {} } = options;

  return createSchema<TItem[]>('array', (input) => {
    if (input === undefined || input === null) {
      return makeFailure([
        { path: [], message: messages.required ?? 'An array is required.', code: 'required' },
      ]);
    }
    if (!Array.isArray(input)) {
      return makeFailure([
        { path: [], message: messages.type ?? 'Expected an array.', code: 'invalid_type' },
      ]);
    }

    const issues: ValidationIssue[] = [];
    const parsedItems: TItem[] = [];

    if (minLength !== undefined && Number.isFinite(minLength) && input.length < minLength) {
      issues.push({
        path: [],
        message: messages.minLength ?? `Select at least ${minLength} item(s).`,
        code: 'too_small',
      });
    }

    if (maxLength !== undefined && Number.isFinite(maxLength) && input.length > maxLength) {
      issues.push({
        path: [],
        message: messages.maxLength ?? `Select at most ${maxLength} item(s).`,
        code: 'too_big',
      });
    }

    for (let index = 0; index < input.length; index += 1) {
      const itemResult = itemSchema.safeParse(input[index]);
      if (!itemResult.success) {
        for (const issue of itemResult.issues) {
          issues.push({
            ...issue,
            path: [index, ...issue.path],
          });
        }
      } else {
        parsedItems.push(itemResult.data);
      }
    }

    return issues.length > 0 ? makeFailure(issues) : makeSuccess(parsedItems);
  });
}

export function objectSchema<TShape extends SchemaObjectShape>(
  shape: TShape,
  options: ObjectSchemaOptions = {}
): SchemaValidator<InferObjectOutput<TShape>> {
  const { strict = false, messages = {} } = options;
  const shapeKeys = Object.keys(shape);

  const validateSingleField = (field: string, value: unknown): string | undefined => {
    const fieldSchema = shape[field];
    if (!fieldSchema) {
      return undefined;
    }
    const result = fieldSchema.safeParse(value);
    if (!result.success) {
      return result.issues[0]?.message ?? 'Invalid value.';
    }
    return undefined;
  };

  return createSchema<InferObjectOutput<TShape>>(
    'object',
    (input) => {
      if (!isPlainRecord(input)) {
        return makeFailure([
          { path: [], message: messages.type ?? 'Expected an object.', code: 'invalid_type' },
        ]);
      }

      const issues: ValidationIssue[] = [];
      const output: Record<string, unknown> = {};

      for (const key of shapeKeys) {
        const fieldSchema = shape[key];
        const result = fieldSchema.safeParse(input[key]);
        if (!result.success) {
          for (const issue of result.issues) {
            issues.push({
              ...issue,
              path: [key, ...issue.path],
            });
          }
        } else if (result.data !== undefined || Object.prototype.hasOwnProperty.call(input, key)) {
          output[key] = result.data;
        }
      }

      for (const key of Object.keys(input)) {
        if (!Object.prototype.hasOwnProperty.call(shape, key)) {
          if (strict) {
            issues.push({
              path: [key],
              message: messages.unknownKey ?? `Unexpected property "${key}".`,
              code: 'unrecognized_key',
            });
          } else {
            output[key] = input[key];
          }
        }
      }

      return issues.length > 0
        ? makeFailure(issues)
        : makeSuccess(output as InferObjectOutput<TShape>);
    },
    {
      validateField: validateSingleField,
    }
  );
}
