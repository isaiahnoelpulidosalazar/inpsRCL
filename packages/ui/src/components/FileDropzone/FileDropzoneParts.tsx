import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import {
  formatFileSize,
  getFileFingerprint,
  matchesAcceptPattern,
  type FileRejection,
} from './fileDropzoneUtils';
import type { FileDropzonePreviewRenderContext } from './fileDropzoneTypes';

export function mergeDropzoneDescribedBy(
  a: string | undefined,
  b: string | undefined
): string | undefined {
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

export function UploadCloudIcon() {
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

export function evaluateDragRejection(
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

export function FileRejectionsAlert({
  rejections,
  onDismiss,
}: {
  rejections: ReadonlyArray<FileRejection>;
  onDismiss: () => void;
}) {
  return (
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
          onClick={onDismiss}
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
  );
}

export function FilePreviewList({
  files,
  previewUrls,
  showClearAll,
  clearAllLabel,
  isInteractive,
  listClassName,
  renderFileItem,
  onClearAll,
  onRemoveAtIndex,
}: {
  files: ReadonlyArray<File>;
  previewUrls: ReadonlyMap<File, string>;
  showClearAll: boolean;
  clearAllLabel: ReactNode;
  isInteractive: boolean;
  listClassName?: string;
  renderFileItem?: (context: FileDropzonePreviewRenderContext) => ReactNode;
  onClearAll: () => void;
  onRemoveAtIndex: (index: number) => void;
}) {
  return (
    <div className="insrcl-file-dropzone__files">
      <div className="insrcl-file-dropzone__files-header">
        <span className="insrcl-file-dropzone__files-count">
          {files.length} {files.length === 1 ? 'file selected' : 'files selected'}
        </span>
        {showClearAll && files.length > 1 && isInteractive ? (
          <button type="button" onClick={onClearAll} className="insrcl-file-dropzone__clear-all">
            {clearAllLabel}
          </button>
        ) : null}
      </div>

      <ul aria-label="Selected files" className={cn('insrcl-file-dropzone__list', listClassName)}>
        {files.map((file, index) => {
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
                  remove: () => onRemoveAtIndex(index),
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
                  onClick={() => onRemoveAtIndex(index)}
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
  );
}
