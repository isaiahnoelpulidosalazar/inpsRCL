import { formatFileSize, matchesAcceptPattern } from '../components/FileDropzone/fileDropzoneUtils';
import { createSchema, makeFailure, makeSuccess } from './schemaCore';
import type {
  BooleanSchemaOptions,
  CustomSchemaOptions,
  FileSchemaOptions,
  NumberSchemaOptions,
  SchemaValidationResult,
  SchemaValidator,
  StringSchemaOptions,
  ValidationIssue,
} from './schemaTypes';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
