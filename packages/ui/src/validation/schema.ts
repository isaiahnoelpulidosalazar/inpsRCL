import { formatFileSize, matchesAcceptPattern } from '../components/FileDropzone/fileDropzoneUtils';

export type ValidationPathSegment = string | number;

export interface ValidationIssue {
  path: ValidationPathSegment[];
  message: string;
  code: string;
}

export interface SchemaParseSuccess<T> {
  success: true;
  data: T;
}

export interface SchemaParseFailure {
  success: false;
  issues: ValidationIssue[];
  fieldErrors: Record<string, string>;
}

export type SchemaValidationResult<T> = SchemaParseSuccess<T> | SchemaParseFailure;

export type SchemaRefinement<T> = (value: T) => boolean | string | null | undefined;

export interface SchemaValidatorLike<TOutput = unknown> {
  readonly kind: string;
  readonly isOptional?: boolean;
  parse(input: unknown): TOutput;
  safeParse(input: unknown): SchemaValidationResult<TOutput>;
  validateField?(field: string, value: unknown, allValues?: unknown): string | undefined;
}

export interface SchemaValidator<TOutput, TInput = unknown> extends SchemaValidatorLike<TOutput> {
  parse(input: TInput | unknown): TOutput;
  safeParse(input: TInput | unknown): SchemaValidationResult<TOutput>;
  optional(): SchemaValidator<TOutput | undefined, TInput | undefined>;
  nullable(): SchemaValidator<TOutput | null, TInput | null>;
  default(fallback: TOutput | (() => TOutput)): SchemaValidator<TOutput, TInput | undefined>;
  refine(
    check: SchemaRefinement<TOutput>,
    message?: string,
    code?: string
  ): SchemaValidator<TOutput, TInput>;
}

export type SchemaObjectShape = Record<string, SchemaValidatorLike<unknown>>;

export type InferSchemaOutput<TSchema extends SchemaValidatorLike<unknown>> =
  TSchema extends SchemaValidatorLike<infer TOutput> ? TOutput : never;

export type InferObjectOutput<TShape extends SchemaObjectShape> = {
  [K in keyof TShape]: InferSchemaOutput<TShape[K]>;
};

export interface StringSchemaOptions {
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  email?: boolean;
  url?: boolean;
  trim?: boolean;
  nonEmpty?: boolean;
  messages?: {
    required?: string;
    type?: string;
    minLength?: string;
    maxLength?: string;
    pattern?: string;
    email?: string;
    url?: string;
  };
}

export interface NumberSchemaOptions {
  min?: number;
  max?: number;
  integer?: boolean;
  positive?: boolean;
  nonNegative?: boolean;
  coerce?: boolean;
  finite?: boolean;
  messages?: {
    required?: string;
    type?: string;
    finite?: string;
    min?: string;
    max?: string;
    integer?: string;
    positive?: string;
    nonNegative?: string;
  };
}

export interface BooleanSchemaOptions {
  coerce?: boolean;
  mustBeTrue?: boolean;
  messages?: {
    required?: string;
    type?: string;
    mustBeTrue?: string;
  };
}

export interface ArraySchemaOptions {
  minLength?: number;
  maxLength?: number;
  messages?: {
    required?: string;
    type?: string;
    minLength?: string;
    maxLength?: string;
  };
}

export interface ObjectSchemaOptions {
  strict?: boolean;
  messages?: {
    type?: string;
    unknownKey?: string;
  };
}

export interface FileSchemaOptions {
  accept?: string | ReadonlyArray<string>;
  minSize?: number;
  maxSize?: number;
  messages?: {
    type?: string;
    accept?: string;
    minSize?: string;
    maxSize?: string;
  };
}

export interface CustomSchemaOptions {
  name?: string;
}

export class SchemaValidationError extends Error {
  readonly issues: ValidationIssue[];
  readonly fieldErrors: Record<string, string>;

  constructor(issues: ReadonlyArray<ValidationIssue>, contextLabel?: string) {
    const issueList = [...issues];
    const summary =
      issueList
        .slice(0, 3)
        .map((issue) =>
          issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message
        )
        .join('; ') || 'Validation failed.';
    super(contextLabel ? `${contextLabel}: ${summary}` : summary);
    this.name = 'SchemaValidationError';
    this.issues = issueList;
    this.fieldErrors = formatSchemaErrors(issueList);
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function formatSchemaErrors(issues: ReadonlyArray<ValidationIssue>): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function makeFailure(issues: ValidationIssue[]): SchemaParseFailure {
  return {
    success: false,
    issues,
    fieldErrors: formatSchemaErrors(issues),
  };
}

function makeSuccess<T>(data: T): SchemaParseSuccess<T> {
  return {
    success: true,
    data,
  };
}

function createSchema<TOutput, TInput = unknown>(
  kind: string,
  run: (input: unknown) => SchemaValidationResult<TOutput>,
  options: {
    isOptional?: boolean;
    validateField?: (field: string, value: unknown, allValues?: unknown) => string | undefined;
  } = {}
): SchemaValidator<TOutput, TInput> {
  const validator: SchemaValidator<TOutput, TInput> = {
    kind,
    isOptional: options.isOptional,
    safeParse(input: TInput | unknown): SchemaValidationResult<TOutput> {
      try {
        return run(input);
      } catch (error) {
        const message =
          error instanceof Error && error.message ? error.message : 'Schema validation failed.';
        return makeFailure([{ path: [], message, code: 'custom' }]);
      }
    },
    parse(input: TInput | unknown): TOutput {
      const result = validator.safeParse(input);
      if (!result.success) {
        throw new SchemaValidationError(result.issues);
      }
      return result.data;
    },
    optional() {
      return createSchema<TOutput | undefined, TInput | undefined>(
        kind,
        (input) => {
          if (input === undefined) {
            return makeSuccess(undefined);
          }
          return validator.safeParse(input);
        },
        {
          isOptional: true,
          validateField: options.validateField,
        }
      );
    },
    nullable() {
      return createSchema<TOutput | null, TInput | null>(
        kind,
        (input) => {
          if (input === null) {
            return makeSuccess(null);
          }
          return validator.safeParse(input);
        },
        {
          isOptional: options.isOptional,
          validateField: options.validateField,
        }
      );
    },
    default(fallback) {
      return createSchema<TOutput, TInput | undefined>(
        kind,
        (input) => {
          const resolvedInput =
            input === undefined
              ? typeof fallback === 'function'
                ? (fallback as () => TOutput)()
                : fallback
              : input;
          return validator.safeParse(resolvedInput);
        },
        {
          isOptional: true,
          validateField: options.validateField,
        }
      );
    },
    refine(check, message = 'Validation failed.', code = 'custom') {
      return createSchema<TOutput, TInput>(
        kind,
        (input) => {
          const base = validator.safeParse(input);
          if (!base.success) {
            return base;
          }
          try {
            const checkResult = check(base.data);
            if (checkResult === true || checkResult === null || checkResult === undefined) {
              return base;
            }
            const resolvedMessage =
              typeof checkResult === 'string' && checkResult.trim().length > 0
                ? checkResult
                : message;
            return makeFailure([{ path: [], message: resolvedMessage, code }]);
          } catch (error) {
            const errorMessage = error instanceof Error && error.message ? error.message : message;
            return makeFailure([{ path: [], message: errorMessage, code }]);
          }
        },
        {
          isOptional: options.isOptional,
          validateField: options.validateField,
        }
      );
    },
    ...(options.validateField ? { validateField: options.validateField } : {}),
  };

  return validator;
}

export function stringSchema(options: StringSchemaOptions = {}): SchemaValidator<string> {
  const {
    minLength,
    maxLength,
    pattern,
    email = false,
    url = false,
    trim = false,
    nonEmpty = false,
    messages = {},
  } = options;

  return createSchema<string>('string', (input) => {
    if (input === undefined || input === null) {
      return makeFailure([
        { path: [], message: messages.required ?? 'This field is required.', code: 'required' },
      ]);
    }
    if (typeof input !== 'string') {
      return makeFailure([
        { path: [], message: messages.type ?? 'Expected a text value.', code: 'invalid_type' },
      ]);
    }

    const value = trim ? input.trim() : input;
    const issues: ValidationIssue[] = [];

    if (nonEmpty && value.trim().length === 0) {
      issues.push({
        path: [],
        message: messages.required ?? 'This field cannot be empty.',
        code: 'too_small',
      });
    }

    if (minLength !== undefined && Number.isFinite(minLength) && value.length < minLength) {
      issues.push({
        path: [],
        message: messages.minLength ?? `Must be at least ${minLength} characters.`,
        code: 'too_small',
      });
    }

    if (maxLength !== undefined && Number.isFinite(maxLength) && value.length > maxLength) {
      issues.push({
        path: [],
        message: messages.maxLength ?? `Must be at most ${maxLength} characters.`,
        code: 'too_big',
      });
    }

    if (email && !EMAIL_PATTERN.test(value)) {
      issues.push({
        path: [],
        message: messages.email ?? 'Please enter a valid email address.',
        code: 'invalid_email',
      });
    }

    if (url) {
      try {
        const parsed = new URL(value);
        if (!parsed.protocol || !parsed.host) {
          throw new Error('Invalid URL');
        }
      } catch {
        issues.push({
          path: [],
          message: messages.url ?? 'Please enter a valid URL.',
          code: 'invalid_url',
        });
      }
    }

    if (pattern) {
      const regex = pattern.global
        ? new RegExp(pattern.source, pattern.flags.replace('g', ''))
        : pattern;
      if (!regex.test(value)) {
        issues.push({
          path: [],
          message: messages.pattern ?? 'Value does not match the required format.',
          code: 'invalid_pattern',
        });
      }
    }

    return issues.length > 0 ? makeFailure(issues) : makeSuccess(value);
  });
}

export function numberSchema(options: NumberSchemaOptions = {}): SchemaValidator<number> {
  const {
    min,
    max,
    integer = false,
    positive = false,
    nonNegative = false,
    coerce = false,
    finite = true,
    messages = {},
  } = options;

  return createSchema<number>('number', (input) => {
    if (input === undefined || input === null || (coerce && input === '')) {
      return makeFailure([
        { path: [], message: messages.required ?? 'A number is required.', code: 'required' },
      ]);
    }

    const numericValue =
      typeof input === 'number'
        ? input
        : coerce && typeof input === 'string' && input.trim().length > 0
          ? Number(input)
          : Number.NaN;

    if (typeof numericValue !== 'number' || Number.isNaN(numericValue)) {
      return makeFailure([
        { path: [], message: messages.type ?? 'Expected a valid number.', code: 'invalid_type' },
      ]);
    }

    const issues: ValidationIssue[] = [];

    if (finite && !Number.isFinite(numericValue)) {
      issues.push({
        path: [],
        message: messages.finite ?? 'Number must be finite.',
        code: 'not_finite',
      });
    }

    if (integer && !Number.isInteger(numericValue)) {
      issues.push({
        path: [],
        message: messages.integer ?? 'Value must be a whole number.',
        code: 'invalid_integer',
      });
    }

    if (positive && !(numericValue > 0)) {
      issues.push({
        path: [],
        message: messages.positive ?? 'Value must be greater than 0.',
        code: 'too_small',
      });
    }

    if (nonNegative && numericValue < 0) {
      issues.push({
        path: [],
        message: messages.nonNegative ?? 'Value cannot be negative.',
        code: 'too_small',
      });
    }

    if (min !== undefined && Number.isFinite(min) && numericValue < min) {
      issues.push({
        path: [],
        message: messages.min ?? `Value must be at least ${min}.`,
        code: 'too_small',
      });
    }

    if (max !== undefined && Number.isFinite(max) && numericValue > max) {
      issues.push({
        path: [],
        message: messages.max ?? `Value must be at most ${max}.`,
        code: 'too_big',
      });
    }

    return issues.length > 0 ? makeFailure(issues) : makeSuccess(numericValue);
  });
}

export function booleanSchema(options: BooleanSchemaOptions = {}): SchemaValidator<boolean> {
  const { coerce = false, mustBeTrue = false, messages = {} } = options;

  return createSchema<boolean>('boolean', (input) => {
    if (input === undefined || input === null) {
      return makeFailure([
        { path: [], message: messages.required ?? 'This field is required.', code: 'required' },
      ]);
    }

    let resolved: boolean | null = typeof input === 'boolean' ? input : null;
    if (resolved === null && coerce) {
      if (input === 'true' || input === 1 || input === '1') resolved = true;
      else if (input === 'false' || input === 0 || input === '0') resolved = false;
    }

    if (resolved === null) {
      return makeFailure([
        { path: [], message: messages.type ?? 'Expected a boolean value.', code: 'invalid_type' },
      ]);
    }

    if (mustBeTrue && !resolved) {
      return makeFailure([
        {
          path: [],
          message: messages.mustBeTrue ?? 'This option must be accepted.',
          code: 'invalid_literal',
        },
      ]);
    }

    return makeSuccess(resolved);
  });
}

export function enumSchema<const TValues extends readonly [string, ...string[]]>(
  values: TValues,
  message?: string
): SchemaValidator<TValues[number]> {
  const allowed = new Set<string>(values);
  return createSchema<TValues[number]>('enum', (input) => {
    if (typeof input === 'string' && allowed.has(input)) {
      return makeSuccess(input as TValues[number]);
    }
    return makeFailure([
      {
        path: [],
        message: message ?? `Expected one of: ${values.join(', ')}.`,
        code: 'invalid_enum_value',
      },
    ]);
  });
}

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

export function fileSchema(options: FileSchemaOptions = {}): SchemaValidator<File> {
  const { accept, minSize, maxSize, messages = {} } = options;

  return createSchema<File>('file', (input) => {
    const isFileLike =
      typeof File !== 'undefined'
        ? input instanceof File
        : Boolean(
            input &&
            typeof input === 'object' &&
            typeof (input as File).name === 'string' &&
            typeof (input as File).size === 'number'
          );

    if (!isFileLike) {
      return makeFailure([
        {
          path: [],
          message: messages.type ?? 'Expected a valid File object.',
          code: 'invalid_type',
        },
      ]);
    }

    const file = input as File;
    const issues: ValidationIssue[] = [];

    if (accept && !matchesAcceptPattern(file, accept)) {
      issues.push({
        path: [],
        message: messages.accept ?? `"${file.name}" does not match the accepted file types.`,
        code: 'file-invalid-type',
      });
    }

    if (minSize !== undefined && Number.isFinite(minSize) && minSize >= 0 && file.size < minSize) {
      issues.push({
        path: [],
        message:
          messages.minSize ??
          `"${file.name}" is smaller than the minimum size (${formatFileSize(minSize)}).`,
        code: 'file-too-small',
      });
    }

    if (maxSize !== undefined && Number.isFinite(maxSize) && maxSize >= 0 && file.size > maxSize) {
      issues.push({
        path: [],
        message:
          messages.maxSize ??
          `"${file.name}" exceeds the maximum size (${formatFileSize(maxSize)}).`,
        code: 'file-too-large',
      });
    }

    return issues.length > 0 ? makeFailure(issues) : makeSuccess(file);
  });
}

export function customSchema<TOutput>(
  validator: (input: unknown) => SchemaValidationResult<TOutput> | string | boolean,
  options: CustomSchemaOptions = {}
): SchemaValidator<TOutput> {
  const name = options.name ?? 'custom';
  return createSchema<TOutput>(name, (input) => {
    const outcome = validator(input);
    if (outcome === true) {
      return makeSuccess(input as TOutput);
    }
    if (outcome === false) {
      return makeFailure([{ path: [], message: 'Validation failed.', code: 'custom' }]);
    }
    if (typeof outcome === 'string') {
      return outcome.trim().length > 0
        ? makeFailure([{ path: [], message: outcome, code: 'custom' }])
        : makeSuccess(input as TOutput);
    }
    return outcome;
  });
}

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
