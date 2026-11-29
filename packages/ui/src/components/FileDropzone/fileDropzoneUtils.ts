export type FileRejectionReason =
  'file-invalid-type' | 'file-too-large' | 'file-too-small' | 'too-many-files' | 'custom';

export interface FileValidationError {
  /** Machine-readable validation failure code. */
  code: FileRejectionReason;
  /** Human-readable explanation of why the file was rejected. */
  message: string;
}

export interface FileRejection {
  /** The rejected `File` instance. */
  file: File;
  /** One or more validation errors associated with the file. */
  errors: FileValidationError[];
}

export interface FileValidationOptions {
  /** Accepted MIME types and/or file extensions (e.g. `'image/*,.pdf'` or `['image/png', '.pdf']`). */
  accept?: string | ReadonlyArray<string>;
  /** Maximum permitted file size in bytes (inclusive). */
  maxSize?: number;
  /** Minimum permitted file size in bytes (inclusive). */
  minSize?: number;
  /** Maximum total number of files allowed. */
  maxFiles?: number;
  /** Count of files already attached when appending in `multiple` mode. */
  existingCount?: number;
  /** Whether multiple files are allowed. Defaults to `true`. */
  multiple?: boolean;
  /** Whether newly accepted files append to `existingCount` (`true`) or replace (`false`). Defaults to `true`. */
  append?: boolean;
  /** Optional custom synchronous file validator. */
  validator?: (
    file: File
  ) => FileValidationError | ReadonlyArray<FileValidationError> | string | null | undefined;
}

export interface FileValidationResult {
  /** Files that passed all validation constraints. */
  accepted: File[];
  /** Files that failed validation along with their specific error reasons. */
  rejected: FileRejection[];
}

const IMAGE_EXTENSION_PATTERN = /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/i;

/** Formats a byte count into a human-readable size string (e.g. `1.5 MB`). */
export function formatFileSize(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  if (exponent === 0) {
    return `${Math.round(bytes)} B`;
  }

  const value = bytes / Math.pow(k, exponent);
  const precision = Math.max(0, Math.floor(decimals));
  const formatted = Number(value.toFixed(precision)).toString();
  return `${formatted} ${units[exponent]}`;
}

/** Parses `accept` into trimmed, normalized tokens. */
export function parseAcceptTokens(accept?: string | ReadonlyArray<string>): string[] {
  if (!accept) {
    return [];
  }

  const rawList: ReadonlyArray<string> = typeof accept === 'string' ? accept.split(',') : accept;
  return rawList.map((token) => token.trim().toLowerCase()).filter((token) => token.length > 0);
}

/** Formats `accept` into a comma-separated string suitable for `<input type="file" accept="...">`. */
export function normalizeAcceptAttr(accept?: string | ReadonlyArray<string>): string | undefined {
  const tokens = parseAcceptTokens(accept);
  return tokens.length > 0 ? tokens.join(',') : undefined;
}

/** Checks whether a `File` satisfies the provided MIME type and/or extension accept pattern(s). */
export function matchesAcceptPattern(
  file: Pick<File, 'name' | 'type'>,
  accept?: string | ReadonlyArray<string>
): boolean {
  const tokens = parseAcceptTokens(accept);
  if (tokens.length === 0) {
    return true;
  }

  const fileName = (file.name || '').toLowerCase();
  const baseMime = (file.type || '').split(';')[0]?.trim().toLowerCase() ?? '';

  return tokens.some((token) => {
    if (token === '*' || token === '*/*') {
      return true;
    }

    if (token.startsWith('.')) {
      return fileName.endsWith(token);
    }

    if (token.endsWith('/*')) {
      const groupPrefix = token.slice(0, -1); // e.g. "image/"
      return baseMime.startsWith(groupPrefix);
    }

    return baseMime === token;
  });
}

/** Determines whether a `File` should be treated as previewable image content. */
export function isImageFile(file: Pick<File, 'name' | 'type'>): boolean {
  const baseMime = (file.type || '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (baseMime.startsWith('image/')) {
    return true;
  }
  return IMAGE_EXTENSION_PATTERN.test(file.name || '');
}

/** Builds a stable fingerprint key for deduplicating or keying `File` instances. */
export function getFileFingerprint(
  file: Pick<File, 'name' | 'size' | 'lastModified' | 'type'>
): string {
  return `${file.name}::${file.size}::${file.lastModified}::${file.type}`;
}

/** Validates incoming files against MIME type, byte size, file count limits, and custom validators. */
export function validateDropzoneFiles(
  incoming: FileList | ReadonlyArray<File>,
  options: FileValidationOptions = {}
): FileValidationResult {
  const {
    accept,
    maxSize,
    minSize,
    maxFiles,
    existingCount = 0,
    multiple = true,
    append = true,
    validator,
  } = options;

  const incomingList = Array.from(incoming);
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];

  const effectiveMaxFiles = !multiple && (maxFiles === undefined || maxFiles > 1) ? 1 : maxFiles;
  const occupiedCount = multiple && append ? Math.max(0, existingCount) : 0;

  for (const file of incomingList) {
    const errors: FileValidationError[] = [];

    if (!matchesAcceptPattern(file, accept)) {
      const acceptDisplay = normalizeAcceptAttr(accept) ?? 'accepted format';
      errors.push({
        code: 'file-invalid-type',
        message: `"${file.name}" has an unsupported file type (expected ${acceptDisplay}).`,
      });
    }

    if (maxSize !== undefined && Number.isFinite(maxSize) && file.size > maxSize) {
      errors.push({
        code: 'file-too-large',
        message: `"${file.name}" exceeds the maximum file size of ${formatFileSize(maxSize)}.`,
      });
    }

    if (minSize !== undefined && Number.isFinite(minSize) && file.size < minSize) {
      errors.push({
        code: 'file-too-small',
        message: `"${file.name}" is smaller than the minimum file size of ${formatFileSize(minSize)}.`,
      });
    }

    if (validator) {
      const customResult = validator(file);
      if (typeof customResult === 'string' && customResult.length > 0) {
        errors.push({ code: 'custom', message: customResult });
      } else if (Array.isArray(customResult)) {
        for (const item of customResult) {
          if (item && item.message) {
            errors.push(item);
          }
        }
      } else if (customResult && typeof customResult === 'object' && 'message' in customResult) {
        errors.push(customResult as FileValidationError);
      }
    }

    if (errors.length === 0) {
      if (
        effectiveMaxFiles !== undefined &&
        Number.isFinite(effectiveMaxFiles) &&
        effectiveMaxFiles >= 0 &&
        occupiedCount + accepted.length >= effectiveMaxFiles
      ) {
        errors.push({
          code: 'too-many-files',
          message:
            effectiveMaxFiles === 1
              ? `"${file.name}" cannot be added: only 1 file may be selected at a time.`
              : `"${file.name}" cannot be added: maximum of ${effectiveMaxFiles} files allowed.`,
        });
      }
    }

    if (errors.length > 0) {
      rejected.push({ file, errors });
    } else {
      accepted.push(file);
    }
  }

  return { accepted, rejected };
}
