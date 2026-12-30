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
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { useFormField } from '../FormField/FormFieldContext';
import {
  evaluateDragRejection,
  FilePreviewList,
  FileRejectionsAlert,
  mergeDropzoneDescribedBy,
  UploadCloudIcon,
} from './FileDropzoneParts';
import {
  formatFileSize,
  getFileFingerprint,
  isImageFile,
  normalizeAcceptAttr,
  validateDropzoneFiles,
  type FileRejection,
} from './fileDropzoneUtils';
import type { FileDropzoneProps } from './fileDropzoneTypes';

export type {
  FileDropzonePreviewRenderContext,
  FileDropzoneProps,
  FileDropzoneSize,
} from './fileDropzoneTypes';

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

    const resolvedId = idProp ?? field?.id ?? `inpsrcl-file-dropzone-input-${reactId}`;
    const resolvedSize = sizeProp ?? field?.size ?? 'md';
    const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
    const resolvedReadOnly = readOnlyProp ?? field?.readOnly ?? false;
    const resolvedRequired = requiredProp ?? field?.required ?? false;
    const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
    const resolvedDescribedBy = mergeDropzoneDescribedBy(ariaDescribedBy, field?.describedBy);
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
      if (!showConstraints) return null;
      const parts: string[] = [];
      if (acceptAttr) parts.push(`Accepted: ${acceptAttr}`);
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
        if (!isInteractive) return;
        const rawFiles = Array.from(incomingList);
        if (rawFiles.length === 0) return;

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
          setFilesState(multiple && append ? [...currentFiles, ...accepted] : [...accepted]);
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
      if (!isInteractive) return;
      internalInputRef.current?.click();
    }, [isInteractive]);

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
      const fileList = event.target.files;
      if (fileList && fileList.length > 0) processIncomingFiles(fileList);
      event.target.value = '';
    };

    const handleSurfaceClick = (event: MouseEvent<HTMLDivElement>) => {
      if (!isInteractive || noClick) return;
      event.preventDefault();
      openFileDialog();
    };

    const handleSurfaceKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (!isInteractive || noKeyboard) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openFileDialog();
      }
    };

    const dragOptions = {
      accept,
      multiple,
      maxFiles,
      existingCount: currentFiles.length,
      append,
    };

    const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current += 1;
      if (!isInteractive) return;
      setIsDragActive(true);
      setIsDragReject(evaluateDragRejection(event.dataTransfer, dragOptions));
    };

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) return;
      event.preventDefault();
      event.stopPropagation();
      if (!isInteractive) {
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
        return;
      }
      const rejectDrag = evaluateDragRejection(event.dataTransfer, dragOptions);
      if (event.dataTransfer) event.dataTransfer.dropEffect = rejectDrag ? 'none' : 'copy';
      if (!isDragActive) setIsDragActive(true);
      if (rejectDrag !== isDragReject) setIsDragReject(rejectDrag);
    };

    const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDragActive(false);
        setIsDragReject(false);
      }
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
      if (noDrag) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current = 0;
      setIsDragActive(false);
      setIsDragReject(false);
      if (!isInteractive) return;
      const droppedFiles = event.dataTransfer?.files;
      if (droppedFiles && droppedFiles.length > 0) processIncomingFiles(droppedFiles);
    };

    const handleRemoveAtIndex = (index: number) => {
      if (!isInteractive) return;
      const target = currentFiles[index];
      if (!target) return;
      setFilesState(currentFiles.filter((_, idx) => idx !== index));
      onRemoveFile?.(target, index);
      setStatusAnnouncement(`Removed ${target.name}.`);
    };

    const handleClearAll = () => {
      if (!isInteractive || currentFiles.length === 0) return;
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
          'inpsrcl-file-dropzone',
          `inpsrcl-file-dropzone--${resolvedSize}`,
          resolvedDisabled && 'inpsrcl-file-dropzone--disabled',
          hasInvalidSurface && 'inpsrcl-file-dropzone--invalid',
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
          className="inpsrcl-file-dropzone__input"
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
            'inpsrcl-file-dropzone__surface',
            isDragActive && 'inpsrcl-file-dropzone__surface--drag-active',
            isDragReject && 'inpsrcl-file-dropzone__surface--drag-reject',
            hasInvalidSurface && 'inpsrcl-file-dropzone__surface--invalid',
            !isInteractive && 'inpsrcl-file-dropzone__surface--disabled',
            surfaceClassName
          )}
        >
          <span className="inpsrcl-file-dropzone__icon" aria-hidden="true">
            {icon ?? <UploadCloudIcon />}
          </span>

          <div className="inpsrcl-file-dropzone__prompt">
            <p className="inpsrcl-file-dropzone__title">
              {title ?? (
                <>
                  Drag and drop {multiple ? 'files' : 'a file'} here, or{' '}
                  <span className="inpsrcl-file-dropzone__browse">browse</span>
                </>
              )}
            </p>
            {description !== undefined && description !== null ? (
              <p className="inpsrcl-file-dropzone__description">{description}</p>
            ) : null}
            {constraintsText ? (
              <p className="inpsrcl-file-dropzone__constraints">{constraintsText}</p>
            ) : null}
          </div>
        </div>

        {hasRejections ? (
          <FileRejectionsAlert rejections={rejections} onDismiss={() => setRejections([])} />
        ) : null}

        {showPreviews && currentFiles.length > 0 ? (
          <FilePreviewList
            files={currentFiles}
            previewUrls={previewUrls}
            showClearAll={showClearAll}
            clearAllLabel={clearAllLabel}
            isInteractive={isInteractive}
            listClassName={listClassName}
            renderFileItem={renderFileItem}
            onClearAll={handleClearAll}
            onRemoveAtIndex={handleRemoveAtIndex}
          />
        ) : null}
      </div>
    );
  }
);

FileDropzone.displayName = 'FileDropzone';
