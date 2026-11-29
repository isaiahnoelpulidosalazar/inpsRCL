import type {
  SchemaParseFailure,
  SchemaParseSuccess,
  SchemaValidationResult,
  SchemaValidator,
  ValidationIssue,
} from './schemaTypes';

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

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function makeFailure(issues: ValidationIssue[]): SchemaParseFailure {
  return {
    success: false,
    issues,
    fieldErrors: formatSchemaErrors(issues),
  };
}

export function makeSuccess<T>(data: T): SchemaParseSuccess<T> {
  return {
    success: true,
    data,
  };
}

export function createSchema<TOutput, TInput = unknown>(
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
