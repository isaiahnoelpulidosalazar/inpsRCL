import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FileDropzone,
  FormField,
  ThemeProvider,
  formatFileSize,
  matchesAcceptPattern,
  type FileRejection,
} from '../src/index';

function createMockFile(
  name: string,
  sizeBytes: number,
  type: string,
  lastModified = 1700000000000
) {
  const content = new Uint8Array(sizeBytes);
  const file = new File([content], name, { type, lastModified });
  Object.defineProperty(file, 'size', { value: sizeBytes, configurable: true });
  return file;
}

describe('FileDropzone component', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('supports file input fallback, FormField integration, ref forwarding, and image/document preview list', async () => {
    const user = userEvent.setup();
    const inputRef = createRef<HTMLInputElement>();
    const dropzoneRef = createRef<HTMLDivElement>();
    const onFilesChange = vi.fn();

    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockImplementation((obj) => `blob:mock/${(obj as File).name}`);
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    render(
      <ThemeProvider>
        <FormField label="Project attachments" hint="Upload screenshots or PDFs">
          <FileDropzone
            ref={inputRef}
            dropzoneRef={dropzoneRef}
            name="attachments"
            accept="image/*,.pdf"
            maxSize={5 * 1024 * 1024}
            onFilesChange={onFilesChange}
          />
        </FormField>
      </ThemeProvider>
    );

    const fileInput = inputRef.current as HTMLInputElement;
    expect(fileInput).toBeInstanceOf(HTMLInputElement);
    expect(fileInput).toHaveAttribute('type', 'file');
    expect(fileInput).toHaveAttribute('accept', 'image/*,.pdf');
    expect(fileInput).toHaveAccessibleDescription('Upload screenshots or PDFs');
    expect(dropzoneRef.current).toHaveClass('inpsrcl-file-dropzone', 'inpsrcl-file-dropzone--md');

    const surface = screen.getByRole('button', { name: 'Project attachments' });
    expect(surface).toHaveAttribute('aria-describedby', fileInput.getAttribute('aria-describedby'));

    const clickSpy = vi.spyOn(fileInput, 'click').mockImplementation(() => {});
    await user.click(surface);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    surface.focus();
    await user.keyboard('{Enter}');
    expect(clickSpy).toHaveBeenCalledTimes(2);

    await user.keyboard(' ');
    expect(clickSpy).toHaveBeenCalledTimes(3);

    const photo = createMockFile('diagram.png', 2048, 'image/png');
    const report = createMockFile('spec.pdf', 1536 * 1024, 'application/pdf');

    await user.upload(fileInput, [photo, report]);

    expect(onFilesChange).toHaveBeenLastCalledWith([photo, report]);
    expect(screen.getByText('2 files selected')).toBeInTheDocument();

    const list = screen.getByRole('list', { name: 'Selected files' });
    expect(within(list).getByText('diagram.png')).toBeInTheDocument();
    expect(within(list).getByText('2 KB')).toBeInTheDocument();
    expect(within(list).getByText('spec.pdf')).toBeInTheDocument();
    expect(within(list).getByText('1.5 MB')).toBeInTheDocument();

    const thumbnail = within(list).getByRole('img', { name: 'diagram.png' });
    expect(thumbnail).toHaveAttribute('src', 'blob:mock/diagram.png');
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

    // Removing the image file revokes its blob URL
    await user.click(within(list).getByRole('button', { name: 'Remove diagram.png' }));
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock/diagram.png');
    expect(screen.getByText('1 file selected')).toBeInTheDocument();
    expect(within(list).queryByText('diagram.png')).not.toBeInTheDocument();
    expect(within(list).getByText('spec.pdf')).toBeInTheDocument();
  });

  it('supports drag-and-drop transitions without child flicker and validates MIME type, maxSize, minSize, and maxFiles', () => {
    const onDropAccepted = vi.fn();
    const onDropRejected = vi.fn();
    const dropzoneRef = createRef<HTMLDivElement>();

    render(
      <FileDropzone
        dropzoneRef={dropzoneRef}
        accept={['image/png', '.txt']}
        minSize={100}
        maxSize={1024}
        maxFiles={2}
        onDropAccepted={onDropAccepted}
        onDropRejected={onDropRejected}
      />
    );

    const surface = screen.getByRole('button', { name: 'Upload files' });
    const innerPrompt = screen.getByText(/Drag and drop files here/i);

    // Drag enter over surface + nested child element maintains active state
    fireEvent.dragEnter(surface, {
      dataTransfer: {
        items: [{ kind: 'file', type: 'application/x-msdownload' }],
      },
    });
    expect(dropzoneRef.current).toHaveAttribute('data-drag-active', 'true');
    expect(dropzoneRef.current).toHaveAttribute('data-drag-reject', 'true');

    fireEvent.dragEnter(innerPrompt, {
      dataTransfer: {
        items: [{ kind: 'file', type: 'image/png' }],
      },
    });
    fireEvent.dragLeave(innerPrompt);
    // Still active because dragDepth > 0
    expect(dropzoneRef.current).toHaveAttribute('data-drag-active', 'true');

    fireEvent.dragLeave(surface);
    expect(dropzoneRef.current).not.toHaveAttribute('data-drag-active');

    const validImg = createMockFile('avatar.png', 512, 'image/png', 1);
    const validTxt = createMockFile('notes.txt', 300, 'text/plain', 2);
    const extraTxt = createMockFile('extra.txt', 300, 'text/plain', 3);
    const badMime = createMockFile('malware.exe', 400, 'application/x-msdownload', 4);
    const tooLarge = createMockFile('huge.png', 5000, 'image/png', 5);
    const tooSmall = createMockFile('tiny.txt', 20, 'text/plain', 6);

    fireEvent.drop(surface, {
      dataTransfer: {
        files: [validImg, badMime, tooLarge, tooSmall, validTxt, extraTxt],
      },
    });

    expect(dropzoneRef.current).not.toHaveAttribute('data-drag-active');
    expect(onDropAccepted).toHaveBeenCalledWith([validImg, validTxt]);
    expect(onDropRejected).toHaveBeenCalledTimes(1);

    const rejections = onDropRejected.mock.calls[0]?.[0] as FileRejection[];
    expect(rejections.map((r) => [r.file.name, r.errors[0]?.code])).toEqual([
      ['malware.exe', 'file-invalid-type'],
      ['huge.png', 'file-too-large'],
      ['tiny.txt', 'file-too-small'],
      ['extra.txt', 'too-many-files'],
    ]);

    const alert = screen.getByRole('alert', { name: 'File validation errors' });
    expect(within(alert).getByText(/malware\.exe/i)).toBeInTheDocument();
    expect(within(alert).getByText(/huge\.png/i)).toBeInTheDocument();
    expect(within(alert).getByText(/tiny\.txt/i)).toBeInTheDocument();
    expect(within(alert).getByText(/extra\.txt/i)).toBeInTheDocument();

    // Dismissing rejection banner hides the alert
    fireEvent.click(within(alert).getByRole('button', { name: 'Dismiss validation errors' }));
    expect(screen.queryByRole('alert', { name: 'File validation errors' })).not.toBeInTheDocument();
  });

  it('supports Clear all, single-file replacement (multiple=false), custom validator, and controlled mode', async () => {
    const user = userEvent.setup();
    const inputRef = createRef<HTMLInputElement>();

    function ControlledDropzoneDemo() {
      const [files, setFiles] = useState<File[]>([]);
      return (
        <FileDropzone
          ref={inputRef}
          files={files}
          onFilesChange={setFiles}
          validator={(file) =>
            file.name.includes('secret') ? 'Confidential files cannot be uploaded.' : null
          }
        />
      );
    }

    const { rerender } = render(<ControlledDropzoneDemo />);

    const secretFile = createMockFile('secret-plan.txt', 400, 'text/plain', 1);
    const f1 = createMockFile('alpha.txt', 400, 'text/plain', 2);
    const f2 = createMockFile('beta.txt', 800, 'text/plain', 3);

    await user.upload(inputRef.current!, [secretFile, f1, f2]);
    expect(screen.getByText('Confidential files cannot be uploaded.')).toBeInTheDocument();
    expect(screen.getByText('2 files selected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByRole('list', { name: 'Selected files' })).not.toBeInTheDocument();

    // Single-file mode replaces previous file
    const singleInputRef = createRef<HTMLInputElement>();
    const onSingleChange = vi.fn();

    rerender(
      <FileDropzone
        ref={singleInputRef}
        multiple={false}
        defaultFiles={[f1]}
        onFilesChange={onSingleChange}
      />
    );

    expect(screen.getByText('alpha.txt')).toBeInTheDocument();
    fireEvent.drop(screen.getByRole('button', { name: 'Upload files' }), {
      dataTransfer: {
        files: [f2],
      },
    });

    expect(onSingleChange).toHaveBeenLastCalledWith([f2]);
    expect(screen.queryByText('alpha.txt')).not.toBeInTheDocument();
    expect(screen.getByText('beta.txt')).toBeInTheDocument();
  });

  it('prevents interaction when disabled and exposes pure formatFileSize / matchesAcceptPattern utilities', () => {
    const onFilesChange = vi.fn();
    const inputRef = createRef<HTMLInputElement>();

    render(<FileDropzone ref={inputRef} disabled={true} onFilesChange={onFilesChange} />);

    const surface = screen.getByRole('button', { name: 'Upload files' });
    expect(surface).toHaveAttribute('aria-disabled', 'true');
    expect(surface).toHaveAttribute('tabindex', '-1');
    expect(inputRef.current).toBeDisabled();

    const file = createMockFile('blocked.txt', 256, 'text/plain');
    fireEvent.drop(surface, { dataTransfer: { files: [file] } });
    expect(onFilesChange).not.toHaveBeenCalled();

    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(1024)).toBe('1 KB');
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    expect(matchesAcceptPattern({ name: 'doc.PDF', type: '' }, '.pdf')).toBe(true);
    expect(matchesAcceptPattern({ name: 'pic.webp', type: 'image/webp' }, 'image/*')).toBe(true);
    expect(
      matchesAcceptPattern({ name: 'bin.exe', type: 'application/octet-stream' }, 'image/*')
    ).toBe(false);
  });

  it('applies drag-active, drag-reject, invalid surface classes, honors reducedMotion, and exposes motion CSS tokens', () => {
    const dropzoneRef = createRef<HTMLDivElement>();
    render(
      <ThemeProvider reducedMotion="reduce">
        <FileDropzone dropzoneRef={dropzoneRef} accept="image/png" invalid />
      </ThemeProvider>
    );

    const surface = screen.getByRole('button', { name: 'Upload files' });
    expect(dropzoneRef.current?.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();
    expect(surface).toHaveClass('inpsrcl-file-dropzone__surface--invalid');

    fireEvent.dragEnter(surface, {
      dataTransfer: { items: [{ kind: 'file', type: 'image/png' }] },
    });
    expect(surface).toHaveClass('inpsrcl-file-dropzone__surface--drag-active');
    expect(surface).not.toHaveClass('inpsrcl-file-dropzone__surface--drag-reject');

    fireEvent.dragLeave(surface);
    expect(surface).not.toHaveClass('inpsrcl-file-dropzone__surface--drag-active');

    fireEvent.dragEnter(surface, {
      dataTransfer: { items: [{ kind: 'file', type: 'application/pdf' }] },
    });
    expect(surface).toHaveClass(
      'inpsrcl-file-dropzone__surface--drag-active',
      'inpsrcl-file-dropzone__surface--drag-reject'
    );

    const dropzoneCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/FileDropzone/FileDropzone.css'),
      'utf8'
    );
    const stylesCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/styles.css'),
      'utf8'
    );

    expect(dropzoneCss).toContain('--inpsrcl-motion-duration-fast');
    expect(dropzoneCss).toContain('--inpsrcl-motion-easing-standard');
    expect(dropzoneCss).toContain('--inpsrcl-motion-easing-enter');
    expect(dropzoneCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(dropzoneCss).toContain('--inpsrcl-motion-offset-xs');
    expect(dropzoneCss).toContain('inpsrcl-enter-up');
    expect(dropzoneCss).toContain("[class*='inpsrcl-file-dropzone__']");
    expect(dropzoneCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(stylesCss).toContain('@keyframes inpsrcl-enter-up');
  });
});
