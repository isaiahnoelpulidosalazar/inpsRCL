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
