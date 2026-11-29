import { createRef, useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CommandPalette,
  FileDropzone,
  Stepper,
  Wizard,
  type CommandPaletteGroup,
  type FileRejection,
} from '../src';

function createFile(name: string, size: number, type: string): File {
  const bytes = new Uint8Array(size);
  const file = new File([bytes], name, { type });
  Object.defineProperty(file, 'size', { value: size, configurable: true });
  return file;
}

describe('widgets suite (Commit 72)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('CommandPalette shortcut and filtering', () => {
    const groups: CommandPaletteGroup[] = [
      {
        id: 'nav',
        heading: 'Navigation',
        items: [
          {
            id: 'dashboard',
            label: 'Go to Dashboard',
            keywords: ['home', 'overview'],
            shortcut: ['G', 'D'],
          },
          {
            id: 'billing',
            label: 'Open Billing Portal',
            keywords: ['invoices', 'plan'],
          },
        ],
      },
      {
        id: 'actions',
        heading: 'Actions',
        items: [
          {
            id: 'new-token',
            label: 'Generate API Token',
            keywords: ['secret', 'auth'],
          },
          {
            id: 'danger-delete',
            label: 'Delete Workspace',
            disabled: true,
          },
        ],
      },
    ];

    it('opens via Cmd+K / Ctrl+K, filters commands with fuzzy & keyword matching, navigates via keyboard, and dismisses', async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(<CommandPalette groups={groups} onSelect={onSelect} onClose={onClose} />);

      expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();

      fireEvent.keyDown(document, { key: 'k', metaKey: true });
      expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();

      const combobox = screen.getByRole('combobox', { name: 'Search commands' });
      expect(combobox).toHaveFocus();

      // Fuzzy match across label
      await user.type(combobox, 'gnrtk');
      expect(screen.getByRole('option', { name: /Generate API Token/ })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: /Go to Dashboard/ })).not.toBeInTheDocument();

      fireEvent.keyDown(combobox, { key: 'Enter' });
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'new-token' }));
      expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();

      // Re-open with Ctrl+K and filter by keyword
      fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
      const reopenedInput = screen.getByRole('combobox', { name: 'Search commands' });
      await user.type(reopenedInput, 'invoices');
      expect(screen.getByRole('option', { name: /Open Billing Portal/ })).toBeInTheDocument();

      // Arrow navigation skips disabled option and Escape closes
      await user.clear(reopenedInput);
      fireEvent.keyDown(reopenedInput, { key: 'ArrowDown' });
      fireEvent.keyDown(reopenedInput, { key: 'Escape' });
      expect(onClose).toHaveBeenLastCalledWith('escape');
      expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();
    });
  });

  describe('FileDropzone MIME and size validation', () => {
    it('validates MIME types, extensions, minSize, maxSize, and maxFiles while accepting valid files', async () => {
      const user = userEvent.setup();
      const inputRef = createRef<HTMLInputElement>();
      const onDropAccepted = vi.fn();
      const onDropRejected = vi.fn();

      vi.spyOn(URL, 'createObjectURL').mockImplementation((f) => `blob:test/${(f as File).name}`);
      const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      render(
        <FileDropzone
          ref={inputRef}
          accept="image/*,.csv"
          minSize={50}
          maxSize={2048}
          maxFiles={2}
          onDropAccepted={onDropAccepted}
          onDropRejected={onDropRejected}
        />
      );

      const surface = screen.getByRole('button', { name: 'Upload files' });

      const validImg = createFile('logo.png', 512, 'image/png');
      const validCsv = createFile('metrics.csv', 400, 'text/csv');
      const extraCsv = createFile('extra.csv', 400, 'text/csv');
      const badMime = createFile('archive.zip', 500, 'application/zip');
      const tooTiny = createFile('empty.csv', 10, 'text/csv');
      const tooBig = createFile('banner.png', 4096, 'image/png');

      fireEvent.drop(surface, {
        dataTransfer: {
          files: [validImg, badMime, tooTiny, tooBig, validCsv, extraCsv],
        },
      });

      expect(onDropAccepted).toHaveBeenCalledWith([validImg, validCsv]);
      expect(onDropRejected).toHaveBeenCalledTimes(1);

      const rejected = onDropRejected.mock.calls[0]?.[0] as FileRejection[];
      expect(rejected.map((entry) => [entry.file.name, entry.errors[0]?.code])).toEqual([
        ['archive.zip', 'file-invalid-type'],
        ['empty.csv', 'file-too-small'],
        ['banner.png', 'file-too-large'],
        ['extra.csv', 'too-many-files'],
      ]);

      const alert = screen.getByRole('alert', { name: 'File validation errors' });
      expect(within(alert).getByText(/archive\.zip/)).toBeInTheDocument();
      expect(within(alert).getByText(/banner\.png/)).toBeInTheDocument();

      const previewList = screen.getByRole('list', { name: 'Selected files' });
      expect(within(previewList).getByRole('img', { name: 'logo.png' })).toHaveAttribute(
        'src',
        'blob:test/logo.png'
      );

      await user.click(within(previewList).getByRole('button', { name: 'Remove logo.png' }));
      expect(revokeSpy).toHaveBeenCalledWith('blob:test/logo.png');
      expect(within(previewList).queryByText('logo.png')).not.toBeInTheDocument();
      expect(within(previewList).getByText('metrics.csv')).toBeInTheDocument();
    });
  });

  describe('Stepper state transitions', () => {
    it('transitions across upcoming, active, completed, and error states with linear and keyboard navigation', () => {
      const onStepChange = vi.fn();

      function WizardFlow() {
        const [step, setStep] = useState(0);
        const [hasError, setHasError] = useState(false);

        return (
          <div>
            <Wizard
              clickable
              linear
              activeStep={step}
              onStepChange={(next) => {
                onStepChange(next);
                setStep(next);
              }}
            >
              <Stepper.Step title="Details">
                <div>Step 1 Details</div>
              </Stepper.Step>
              <Stepper.Step title="Configuration" error={hasError}>
                <div>Step 2 Configuration</div>
              </Stepper.Step>
              <Stepper.Step title="Confirmation">
                <div>Step 3 Confirmation</div>
              </Stepper.Step>
            </Wizard>

            <button type="button" onClick={() => setStep((s) => Math.min(2, s + 1))}>
              Continue
            </button>
            <button type="button" onClick={() => setHasError((prev) => !prev)}>
              Toggle Error
            </button>
          </div>
        );
      }

      render(<WizardFlow />);

      const items = screen.getAllByRole('listitem');
      expect(items[0]).toHaveAttribute('data-status', 'active');
      expect(items[1]).toHaveAttribute('data-status', 'upcoming');
      expect(items[2]).toHaveAttribute('data-status', 'upcoming');
      expect(screen.getByText('Step 1 Details')).toBeInTheDocument();

      const step1Btn = screen.getByRole('button', { name: /details/i });
      const step2Btn = screen.getByRole('button', { name: /configuration/i });
      const step3Btn = screen.getByRole('button', { name: /confirmation/i });

      expect(step1Btn).toHaveAttribute('aria-current', 'step');
      expect(step2Btn).toBeDisabled();
      expect(step3Btn).toBeDisabled();

      // Advance to step 2
      fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
      expect(items[0]).toHaveAttribute('data-status', 'completed');
      expect(items[1]).toHaveAttribute('data-status', 'active');
      expect(step2Btn).toHaveAttribute('aria-current', 'step');
      expect(step1Btn).not.toBeDisabled();
      expect(screen.getByText('Step 2 Configuration')).toBeInTheDocument();

      // Keyboard ArrowLeft moves focus from step 2 back to visited step 1
      step2Btn.focus();
      fireEvent.keyDown(step2Btn, { key: 'ArrowLeft' });
      expect(document.activeElement).toBe(step1Btn);

      // Navigate back to step 1 while step 2 remains unlocked in linear history
      fireEvent.click(step1Btn);
      expect(onStepChange).toHaveBeenCalledWith(0);
      expect(step2Btn).not.toBeDisabled();
      expect(step3Btn).toBeDisabled();

      // Toggle error state on step 2
      fireEvent.click(screen.getByRole('button', { name: 'Toggle Error' }));
      expect(items[1]).toHaveAttribute('data-status', 'error');
      expect(step2Btn).toHaveAttribute('aria-invalid', 'true');
    });
  });
});
