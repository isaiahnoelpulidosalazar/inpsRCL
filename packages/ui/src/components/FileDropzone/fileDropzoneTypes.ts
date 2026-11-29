import type { HTMLAttributes, ReactNode, Ref } from 'react';
import type { SchemaValidatorLike } from '../../validation/schema';
import type { FileRejection, FileValidationError } from './fileDropzoneUtils';

export type FileDropzoneSize = 'sm' | 'md' | 'lg';

export interface FileDropzonePreviewRenderContext {
  file: File;
  index: number;
  previewUrl?: string;
  formattedSize: string;
  remove: () => void;
}

export interface FileDropzoneProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange' | 'onDrop' | 'title'
> {
  /** Controlled list of currently selected files. */
  files?: ReadonlyArray<File>;
  /** Initial list of files for uncontrolled usage. Defaults to `[]`. */
  defaultFiles?: ReadonlyArray<File>;
  /** Callback fired whenever the selected file list changes (add, replace, remove, or clear). */
  onFilesChange?: (files: File[]) => void;
  /** Callback fired with newly accepted files from a drop or file-picker selection. */
  onDropAccepted?: (acceptedFiles: File[]) => void;
  /** Callback fired with rejected files and their validation errors. */
  onDropRejected?: (rejections: FileRejection[]) => void;
  /** Callback fired on every drop or file-picker selection with both accepted and rejected results. */
  onDrop?: (acceptedFiles: File[], fileRejections: FileRejection[]) => void;
  /** Callback fired when an individual file is removed from the preview list. */
  onRemoveFile?: (removedFile: File, index: number) => void;
  /** Native `<input name>` attribute for form submission. */
  name?: string;
  /** Accepted MIME types and/or file extensions (e.g. `'image/*,.pdf'` or `['image/png', '.pdf']`). */
  accept?: string | ReadonlyArray<string>;
  /** Allow selecting or dropping multiple files. Defaults to `true`. */
  multiple?: boolean;
  /** Maximum file size in bytes (inclusive). */
  maxSize?: number;
  /** Minimum file size in bytes (inclusive). */
  minSize?: number;
  /** Maximum total number of files allowed. */
  maxFiles?: number;
  /** Append newly selected files to the existing list (`true`) or replace (`false`) in `multiple` mode. Defaults to `true`. */
  append?: boolean;
  /** Deduplicate identical files (`name`, `size`, `lastModified`, `type`) when appending. Defaults to `true`. */
  deduplicate?: boolean;
  /** Optional shared schema validator (`fileSchema(...)` or custom schema) applied to each file. */
  fileSchema?: SchemaValidatorLike<File>;
  /** Optional custom synchronous file validator returning an error message, error object(s), or `null`. */
  validator?: (
    file: File
  ) => FileValidationError | ReadonlyArray<FileValidationError> | string | null | undefined;
  /** Size preset controlling padding inside the dropzone surface. Defaults to `'md'`. */
  size?: FileDropzoneSize;
  /** Disable drag-and-drop and file selection interactions. Inherits from `FormField` when omitted. */
  disabled?: boolean;
  /** Prevent modifying attached files while keeping previews readable. Inherits from `FormField` when omitted. */
  readOnly?: boolean;
  /** Mark the dropzone as required. Inherits from `FormField` when omitted. */
  required?: boolean;
  /** Mark the dropzone invalid with error styling. Inherits from `FormField` when omitted. */
  invalid?: boolean;
  /** Disable opening the file picker when clicking the dropzone surface. Defaults to `false`. */
  noClick?: boolean;
  /** Disable opening the file picker via Enter/Space on the dropzone surface. Defaults to `false`. */
  noKeyboard?: boolean;
  /** Disable drag-and-drop events on the dropzone surface. Defaults to `false`. */
  noDrag?: boolean;
  /** Primary prompt headline displayed inside the dropzone. Defaults to `'Drag and drop files here, or browse'`. */
  title?: ReactNode;
  /** Secondary helper description rendered beneath the headline. */
  description?: ReactNode;
  /** Optional custom icon rendered inside the dropzone header. */
  icon?: ReactNode;
  /** Show an automatic summary line of `accept`, `maxSize`, and `maxFiles` constraints. Defaults to `true`. */
  showConstraints?: boolean;
  /** Render the selected file preview list beneath the dropzone. Defaults to `true`. */
  showPreviews?: boolean;
  /** Generate `URL.createObjectURL` image thumbnails inside the preview list. Defaults to `true`. */
  showImagePreviews?: boolean;
  /** Show validation rejection feedback banner when invalid files are rejected. Defaults to `true`. */
  showRejections?: boolean;
  /** Show a "Clear all" button above the preview list when multiple files are present. Defaults to `true`. */
  showClearAll?: boolean;
  /** Custom preview row renderer overriding the default preview card layout. */
  renderFileItem?: (context: FileDropzonePreviewRenderContext) => ReactNode;
  /** Accessible `aria-label` applied to the dropzone button surface. Defaults to `'Upload files'`. */
  dropzoneLabel?: string;
  /** Label for the clear-all button. Defaults to `'Clear all'`. */
  clearAllLabel?: ReactNode;
  /** Optional ref forwarded to the outer dropzone root `<div>`. */
  dropzoneRef?: Ref<HTMLDivElement>;
  /** Extra class name applied to the interactive dropzone surface element. */
  surfaceClassName?: string;
  /** Extra class name applied to the preview list `<ul>`. */
  listClassName?: string;
}
