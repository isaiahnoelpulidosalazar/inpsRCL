import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import type { SchemaValidatorLike } from '../../validation/schema';
import { useFormField } from '../FormField/FormFieldContext';
import {
  formatFileSize,
  getFileFingerprint,
  isImageFile,
  matchesAcceptPattern,
  normalizeAcceptAttr,
  validateDropzoneFiles,
  type FileRejection,
  type FileValidationError,
} from './fileDropzoneUtils';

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

function mergeDescribedBy(a: string | undefined, b: string | undefined): string | undefined {
  const tokens: string[] = [];
  for (const source of [a, b]) {
    if (!source) continue;
    for (const part of source.trim().split(/\s+/)) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

function UploadCloudIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 16V7" />
      <path d="M8.5 10.5L12 7l3.5 3.5" />
      <path d="M20 16.5a3.5 3.5 0 0 0-1.5-6.66A5.5 5.5 0 0 0 8 8.5a4.5 4.5 0 0 0-.5 8.97" />
    </svg>
  );
}

function FileDocumentIcon() {
  return (
    <svg
      className="insrcl-file-dropzone__thumb-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

function evaluateDragRejection(
  dataTransfer: DataTransfer | null,
  options: {
    accept?: string | ReadonlyArray<string>;
    multiple: boolean;
    maxFiles?: number;
    existingCount: number;
    append: boolean;
  }
): boolean {
  if (!dataTransfer || !dataTransfer.items || dataTransfer.items.length === 0) {
    return false;
  }

  const fileItems = Array.from(dataTransfer.items).filter((item) => item.kind === 'file');
  if (fileItems.length === 0) {
    return false;
  }

  if (!options.multiple && fileItems.length > 1) {
    return true;
  }

  const occupied = options.multiple && options.append ? options.existingCount : 0;
  if (
    options.maxFiles !== undefined &&
    Number.isFinite(options.maxFiles) &&
    occupied + fileItems.length > options.maxFiles
  ) {
    return true;
  }

  if (options.accept) {
    return fileItems.some((item) => {
      if (!item.type) {
        return false;
      }
      return !matchesAcceptPattern({ name: '', type: item.type }, options.accept);
    });
  }

  return false;
}

export const FileDropzone = forwardRef<HTMLInputElement, FileDropzoneProps>(
  function FileDropzone(props, ref) {
    const {
      id: idProp,
      files: filesProp,
      defaultFiles = [],
      onFilesChange,
      onDropAccepted,
      onDropRejected,
      onDrop,
      onRemoveFile,
      name,
      accept,
      multiple = true,
      maxSize,
      minSize,
      maxFiles,
      append = true,
      deduplicate = true,
      fileSchema,
      validator,
      size: sizeProp,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      required: requiredProp,
      invalid: invalidProp,
      noClick = false,
      noKeyboard = false,
      noDrag = false,
      title,
      description,
      icon,
      showConstraints = true,
      showPreviews = true,
      showImagePreviews = true,
      showRejections = true,
      showClearAll = true,
      renderFileItem,
      dropzoneLabel = 'Upload files',
      clearAllLabel = 'Clear all',
      dropzoneRef,
      className,
      surfaceClassName,
      listClassName,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-label': ariaLabel,
      ...restProps
    } = props;

    const field = useFormField();
    const reactId = useId();

    const resolvedId = idProp ?? field?.id ?? `insrcl-file-dropzone-input-${reactId}`;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDescribedBy = mergeDescribedBy(ariaDescribedBy, field?.describedBy);
    const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalid ? true : undefined);
    const isInteractive = !resolvedDisabled && !resolvedReadOnly;

    const internalInputRef = useRef<HTMLInputElement>(null);
    const dragDepthRef = useRef(0);
    const previewUrlCacheRef = useRef<Map<File, string>>(new Map());

    const [filesState, setFilesState] = useControllableState<ReadonlyArray<File>>({
      value: filesProp,
      defaultValue: defaultFiles,
      onChange: (next) => onFilesChange?.([...next]),
    });

    const currentFiles = useMemo(
      () =>
        Array.isArray(filesState)
          ? filesState.filter(
              (item): item is File =>
                Boolean(item) && typeof item === 'object' && typeof item.name === 'string'
            )
          : [],
      [filesState]
    );

    const [isDragActive, setIsDragActive] = useState(false);
    const [isDragReject, setIsDragReject] = useState(false);
    const [rejections, setRejections] = useState<FileRejection[]>([]);
    const [statusAnnouncement, setStatusAnnouncement] = useState('');
    const [previewUrls, setPreviewUrls] = useState<Map<File, string>>(() => new Map());

    // Manage object URLs cleanly across additions, removals, and unmount
    useEffect(() => {
      const cache = previewUrlCacheRef.current;
      const canCreateObjectURL =
        typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
      const canRevokeObjectURL =
        typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function';

      const activeSet = new Set(currentFiles);
      let changed = false;

      for (const [cachedFile, cachedUrl] of cache.entries()) {
        if (!activeSet.has(cachedFile) || !showPreviews || !showImagePreviews) {
          if (canRevokeObjectURL) {
            URL.revokeObjectURL(cachedUrl);
          }
          cache.delete(cachedFile);
          changed = true;
        }
      }

      if (showPreviews && showImagePreviews && canCreateObjectURL) {
        for (const file of currentFiles) {
          if (isImageFile(file) && !cache.has(file)) {
            cache.set(file, URL.createObjectURL(file));
            changed = true;
          }
        }
      }

      if (changed) {
        setPreviewUrls(new Map(cache));
      }
    }, [currentFiles, showImagePreviews, showPreviews]);

    useEffect(() => {
      const cache = previewUrlCacheRef.current;
      return () => {
        if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
          for (const url of cache.values()) {
            URL.revokeObjectURL(url);
          }
        }
        cache.clear();
      };
    }, []);

    const acceptAttr = useMemo(() => normalizeAcceptAttr(accept), [accept]);

    const constraintsText = useMemo(() => {
      if (!showConstraints) {
        return null;
      }
      const parts: string[] = [];
      if (acceptAttr) {
        parts.push(`Accepted: ${acceptAttr}`);
      }
      if (minSize !== undefined && Number.isFinite(minSize) && minSize > 0) {
        parts.push(`Min: ${formatFileSize(minSize)}`);
      }
      if (maxSize !== undefined && Number.isFinite(maxSize)) {
        parts.push(`Max size: ${formatFileSize(maxSize)}`);
      }
      if (!multiple) {
        parts.push('Single file');
      } else if (maxFiles !== undefined && Number.isFinite(maxFiles)) {
        parts.push(`Up to ${maxFiles} ${maxFiles === 1 ? 'file' : 'files'}`);
      }
      return parts.length > 0 ? parts.join(' • ') : null;
    }, [acceptAttr, maxFiles, maxSize, minSize, multiple, showConstraints]);

    const processIncomingFiles = useCallback(
      (incomingList: FileList | ReadonlyArray<File>) => {
        if (!isInteractive) {
          return;
        }

        const rawFiles = Array.from(incomingList);
        if (rawFiles.length === 0) {
          return;
        }

        const existingFingerprints = new Set(currentFiles.map(getFileFingerprint));
        const candidateFiles =
          multiple && append && deduplicate
            ? rawFiles.filter((file) => !existingFingerprints.has(getFileFingerprint(file)))
            : rawFiles;

        const { accepted, rejected } = validateDropzoneFiles(candidateFiles, {
          accept,
          maxSize,
          minSize,
          maxFiles,
          existingCount: currentFiles.length,
          multiple,
          append,
          schema: fileSchema,
          validator,
        });

        if (accepted.length > 0) {
          const nextFiles = multiple && append ? [...currentFiles, ...accepted] : [...accepted];
          setFilesState(nextFiles);
          onDropAccepted?.(accepted);
        }

        if (rejected.length > 0) {
          setRejections(rejected);
          onDropRejected?.(rejected);
        } else if (accepted.length > 0) {
          setRejections([]);
        }

        onDrop?.(accepted, rejected);

        const announcements: string[] = [];
        if (accepted.length > 0) {
          announcements.push(
            `${accepted.length} ${accepted.length === 1 ? 'file' : 'files'} added`
          );
        }
        if (rejected.length > 0) {
          announcements.push(
            `${rejected.length} ${rejected.length === 1 ? 'file' : 'files'} rejected`
          );
        }
        if (announcements.length > 0) {
          setStatusAnnouncement(`${announcements.join(', ')}.`);
        }
      },
      [
        accept,
        append,
        currentFiles,
        deduplicate,
        isInteractive,
        maxFiles,
        maxSize,
        minSize,
        multiple,
        onDrop,
        onDropAccepted,
        onDropRejected,
        setFilesState,
        fileSchema,
        validator,
      ]
    );

    const openFileDialog = useCallback(() => {
      if (!isInteractive) {
        return;
      }
      internalInputRef.current?.click();
    }, [isInteractive]);

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
      const fileList = event.target.files;
      if (fileList && fileList.length > 0) {
        processIncomingFiles(fileList);
      }
      // Reset so picking the exact same file again triggers onChange
      event.target.value = '';
    };

    const handleSurfaceClick = (event: MouseEvent<HTMLDivElement>) => {
      if (!isInteractive || noClick) {
        return;
      }
      event.preventDefault();
      openFileDialog();
    };

    const handleSurfaceKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (!isInteractive || noKeyboard) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openFileDialog();
      }
    };

    const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      dragDepthRef.current += 1;
      if (!isInteractive) {
        return;
      }

      setIsDragActive(true);
      setIsDragReject(
        evaluateDragRejection(event.dataTransfer, {
          accept,
          multiple,
          maxFiles,
          existingCount: currentFiles.length,
          append,
        })
      );
    };

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      if (!isInteractive) {
        if (event.dataTransfer) {
          event.dataTransfer.dropEffect = 'none';
        }
        return;
      }

      const rejectDrag = evaluateDragRejection(event.dataTransfer, {
        accept,
        multiple,
        maxFiles,
        existingCount: currentFiles.length,
        append,
      });

      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = rejectDrag ? 'none' : 'copy';
      }

      if (!isDragActive) {
        setIsDragActive(true);
      }
      if (rejectDrag !== isDragReject) {
        setIsDragReject(rejectDrag);
      }
    };

    const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDragActive(false);
        setIsDragReject(false);
      }
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      dragDepthRef.current = 0;
      setIsDragActive(false);
      setIsDragReject(false);

      if (!isInteractive) {
        return;
      }

      const droppedFiles = event.dataTransfer?.files;
      if (droppedFiles && droppedFiles.length > 0) {
        processIncomingFiles(droppedFiles);
      }
    };

    const handleRemoveAtIndex = (index: number) => {
      if (!isInteractive) {
        return;
      }
      const target = currentFiles[index];
      if (!target) {
        return;
      }
      const nextFiles = currentFiles.filter((_, idx) => idx !== index);
      setFilesState(nextFiles);
      onRemoveFile?.(target, index);
      setStatusAnnouncement(`Removed ${target.name}.`);
    };

    const handleClearAll = () => {
      if (!isInteractive || currentFiles.length === 0) {
        return;
      }
      setFilesState([]);
      setRejections([]);
      setStatusAnnouncement('All files cleared.');
    };

    const hasRejections = showRejections && rejections.length > 0;
    const hasInvalidSurface = resolvedInvalid || isDragReject || hasRejections;

    return (
      <div
        ref={dropzoneRef}
        data-drag-active={isDragActive ? 'true' : undefined}
        data-drag-reject={isDragReject ? 'true' : undefined}
        data-disabled={resolvedDisabled ? 'true' : undefined}
        data-invalid={hasInvalidSurface ? 'true' : undefined}
        className={cn(
          'insrcl-file-dropzone',
          `insrcl-file-dropzone--${resolvedSize}`,
          resolvedDisabled && 'insrcl-file-dropzone--disabled',
          hasInvalidSurface && 'insrcl-file-dropzone--invalid',
          className
        )}
        {...restProps}
      >
        <VisuallyHidden role="status" aria-live="polite">
          {statusAnnouncement}
        </VisuallyHidden>

        <input
          ref={mergeRefs(internalInputRef, ref)}
          id={resolvedId}
          name={name}
          type="file"
          accept={acceptAttr}
          multiple={multiple}
          disabled={!isInteractive}
          required={resolvedRequired}
          tabIndex={-1}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={resolvedAriaInvalid}
          onChange={handleInputChange}
          className="insrcl-file-dropzone__input"
        />

        <div
          role="button"
          tabIndex={isInteractive ? 0 : -1}
          aria-label={ariaLabel ?? (field?.labelId ? undefined : dropzoneLabel)}
          aria-labelledby={ariaLabel ? undefined : field?.labelId}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={resolvedAriaInvalid}
          aria-disabled={!isInteractive ? true : undefined}
          onClick={handleSurfaceClick}
          onKeyDown={handleSurfaceKeyDown}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'insrcl-file-dropzone__surface',
            isDragActive && 'insrcl-file-dropzone__surface--drag-active',
            isDragReject && 'insrcl-file-dropzone__surface--drag-reject',
            hasInvalidSurface && 'insrcl-file-dropzone__surface--invalid',
            !isInteractive && 'insrcl-file-dropzone__surface--disabled',
            surfaceClassName
          )}
        >
          <span className="insrcl-file-dropzone__icon" aria-hidden="true">
            {icon ?? <UploadCloudIcon />}
          </span>

          <div className="insrcl-file-dropzone__prompt">
            <p className="insrcl-file-dropzone__title">
              {title ?? (
                <>
                  Drag and drop {multiple ? 'files' : 'a file'} here, or{' '}
                  <span className="insrcl-file-dropzone__browse">browse</span>
                </>
              )}
            </p>
            {description !== undefined && description !== null ? (
              <p className="insrcl-file-dropzone__description">{description}</p>
            ) : null}
            {constraintsText ? (
              <p className="insrcl-file-dropzone__constraints">{constraintsText}</p>
            ) : null}
          </div>
        </div>

        {hasRejections ? (
          <div
            role="alert"
            aria-label="File validation errors"
            className="insrcl-file-dropzone__rejections"
          >
            <div className="insrcl-file-dropzone__rejections-header">
              <span className="insrcl-file-dropzone__rejections-title">
                Some files could not be added
              </span>
              <button
                type="button"
                aria-label="Dismiss validation errors"
                onClick={() => setRejections([])}
                className="insrcl-file-dropzone__rejections-dismiss"
              >
                Dismiss
              </button>
            </div>
            <ul className="insrcl-file-dropzone__rejections-list">
              {rejections.map((rejection, idx) => (
                <li key={`${getFileFingerprint(rejection.file)}-${idx}`}>
                  {rejection.errors.map((err) => err.message).join(' ')}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {showPreviews && currentFiles.length > 0 ? (
          <div className="insrcl-file-dropzone__files">
            <div className="insrcl-file-dropzone__files-header">
              <span className="insrcl-file-dropzone__files-count">
                {currentFiles.length}{' '}
                {currentFiles.length === 1 ? 'file selected' : 'files selected'}
              </span>
              {showClearAll && currentFiles.length > 1 && isInteractive ? (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="insrcl-file-dropzone__clear-all"
                >
                  {clearAllLabel}
                </button>
              ) : null}
            </div>

            <ul
              aria-label="Selected files"
              className={cn('insrcl-file-dropzone__list', listClassName)}
            >
              {currentFiles.map((file, index) => {
                const previewUrl = previewUrls.get(file);
                const formattedSize = formatFileSize(file.size);
                const key = `${getFileFingerprint(file)}-${index}`;

                if (renderFileItem) {
                  return (
                    <li key={key} className="insrcl-file-dropzone__item-custom">
                      {renderFileItem({
                        file,
                        index,
                        previewUrl,
                        formattedSize,
                        remove: () => handleRemoveAtIndex(index),
                      })}
                    </li>
                  );
                }

                return (
                  <li key={key} className="insrcl-file-dropzone__item">
                    <span className="insrcl-file-dropzone__thumb">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={file.name}
                          className="insrcl-file-dropzone__thumb-img"
                        />
                      ) : (
                        <FileDocumentIcon />
                      )}
                    </span>

                    <span className="insrcl-file-dropzone__meta">
                      <span className="insrcl-file-dropzone__file-name" title={file.name}>
                        {file.name}
                      </span>
                      <span className="insrcl-file-dropzone__file-size">{formattedSize}</span>
                    </span>

                    {isInteractive ? (
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => handleRemoveAtIndex(index)}
                        className="insrcl-file-dropzone__remove"
                      >
                        <CloseIcon />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
    );
  }
);

FileDropzone.displayName = 'FileDropzone';
