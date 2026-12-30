import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CommandPalette,
  ThemeProvider,
  fuzzyScoreText,
  getBodyScrollLockCount,
  type CommandPaletteGroup,
  type CommandPaletteItem,
} from '../src/index';

const SAMPLE_GROUPS: CommandPaletteGroup[] = [
  {
    id: 'navigation',
    heading: 'Navigation',
    items: [
      {
        id: 'go-dashboard',
        label: 'Go to Dashboard',
        description: 'Open workspace analytics overview',
        keywords: ['home', 'metrics'],
        shortcut: ['G', 'D'],
      },
      {
        id: 'go-settings',
        label: 'Open Workspace Settings',
        description: 'Manage billing and team permissions',
        keywords: ['preferences', 'config'],
        shortcut: '⌘,',
      },
    ],
  },
  {
    id: 'actions',
    heading: 'Actions',
    items: [
      {
        id: 'create-project',
        label: 'Create New Project',
        description: 'Initialize a repository workspace',
        keywords: ['repo', 'init'],
        shortcut: ['C', 'P'],
      },
      {
        id: 'deploy-prod',
        label: 'Deploy to Production',
        disabled: true,
      },
      {
        id: 'invite-member',
        label: 'Invite Team Member',
        keywords: ['user', 'collaborator'],
      },
    ],
  },
];

describe('CommandPalette component', () => {
  it('opens and toggles with Cmd+K and Ctrl+K global shortcuts and dismisses on Escape or backdrop click', async () => {
    const onOpenChange = vi.fn();
    const onClose = vi.fn();
    const dialogRef = createRef<HTMLDivElement>();

    render(
      <div>
        <input aria-label="Page filter" />
        <CommandPalette
          ref={dialogRef}
          groups={SAMPLE_GROUPS}
          onOpenChange={onOpenChange}
          onClose={onClose}
        />
      </div>
    );

    expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();

    // Open with Cmd+K (metaKey)
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    expect(onOpenChange).toHaveBeenLastCalledWith(true);

    const dialog = screen.getByRole('dialog', { name: 'Command palette' });
    expect(dialogRef.current).toBe(dialog);
    const searchInput = screen.getByRole('combobox', { name: 'Search commands' });
    expect(searchInput).toHaveFocus();

    // Toggles closed with Ctrl+K even while focus is inside the search input
    fireEvent.keyDown(searchInput, { key: 'k', ctrlKey: true });
    expect(onClose).toHaveBeenLastCalledWith('shortcut');
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();

    // Re-open with Ctrl+K while focused in an external input
    const externalInput = screen.getByLabelText('Page filter');
    externalInput.focus();
    fireEvent.keyDown(externalInput, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();

    // Escape closes the palette
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenLastCalledWith('escape');
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();

    // Open again and click backdrop to dismiss
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    const backdrop = document.querySelector(
      '[data-inpsrcl-command-palette-backdrop]'
    ) as HTMLElement;
    fireEvent.mouseDown(backdrop);
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenLastCalledWith('backdrop');
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();
  });

  it('renders grouped commands and executes the active command on Enter or click', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onItemSpecificSelect = vi.fn();

    const groups: CommandPaletteGroup[] = [
      {
        id: 'nav',
        heading: 'Navigation',
        items: [
          {
            id: 'dashboard',
            label: 'Go to Dashboard',
            onSelect: onItemSpecificSelect,
          },
          {
            id: 'disabled-item',
            label: 'Unavailable Command',
            disabled: true,
          },
        ],
      },
      {
        id: 'tools',
        heading: 'Tools',
        items: [
          {
            id: 'theme',
            label: 'Toggle Dark Mode',
            shortcut: '⌘T',
          },
        ],
      },
    ];

    render(<CommandPalette defaultOpen={true} groups={groups} onSelect={onSelect} />);

    const navGroup = screen.getByRole('group', { name: 'Navigation' });
    const toolsGroup = screen.getByRole('group', { name: 'Tools' });
    expect(within(navGroup).getByText('Go to Dashboard')).toBeInTheDocument();
    expect(within(toolsGroup).getByText('Toggle Dark Mode')).toBeInTheDocument();

    const searchInput = screen.getByRole('combobox', { name: 'Search commands' });

    // ArrowDown skips disabled item and lands on Toggle Dark Mode
    fireEvent.keyDown(searchInput, { key: 'ArrowDown' });
    const themeOption = screen.getByRole('option', { name: /Toggle Dark Mode/ });
    expect(themeOption).toHaveAttribute('aria-selected', 'true');
    expect(searchInput).toHaveAttribute('aria-activedescendant', themeOption.id);

    // ArrowUp returns to Go to Dashboard and Enter executes it and closes palette
    fireEvent.keyDown(searchInput, { key: 'ArrowUp' });
    fireEvent.keyDown(searchInput, { key: 'Enter' });

    expect(onItemSpecificSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]?.id).toBe('dashboard');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Re-open via Ctrl+K and click option directly
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    await user.click(screen.getByRole('option', { name: /Toggle Dark Mode/ }));
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect.mock.calls[1]?.[0]?.id).toBe('theme');
  });

  it('filters commands via fuzzy subsequence matching across labels and keywords and handles empty results', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <CommandPalette
        defaultOpen={true}
        groups={SAMPLE_GROUPS}
        onSelect={onSelect}
        emptyMessage="Nothing matched"
        emptyDescription="Try another search phrase."
      />
    );

    const searchInput = screen.getByRole('combobox', { name: 'Search commands' });

    // Subsequence fuzzy query "crtprj" matches "Create New Project"
    await user.type(searchInput, 'crtprj');

    expect(screen.getByRole('group', { name: 'Actions' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Navigation' })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Create New Project/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Go to Dashboard/ })).not.toBeInTheDocument();

    // Pressing Enter immediately executes the top fuzzy match
    fireEvent.keyDown(searchInput, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'create-project', label: 'Create New Project' })
    );

    // Re-open and match via keyword ("preferences" -> Open Workspace Settings)
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    const reopenedInput = screen.getByRole('combobox', { name: 'Search commands' });
    expect(reopenedInput).toHaveValue('');

    await user.type(reopenedInput, 'preferences');
    expect(screen.getByRole('option', { name: /Open Workspace Settings/ })).toBeInTheDocument();

    // Non-matching query displays custom empty state
    await user.clear(reopenedInput);
    await user.type(reopenedInput, 'zzzzzz');
    expect(screen.getByText('Nothing matched')).toBeInTheDocument();
    expect(screen.getByText('Try another search phrase.')).toBeInTheDocument();
  });

  it('supports flat items grouped by group property and ranks stronger fuzzy matches higher', () => {
    const items: CommandPaletteItem[] = [
      { id: '1', label: 'Project Settings', group: 'Workspace' },
      { id: '2', label: 'User Profile', group: 'Account' },
      { id: '3', label: 'Deploy Key', group: 'Workspace' },
    ];

    const onSelect = vi.fn();
    render(
      <CommandPalette defaultOpen={true} items={items} defaultQuery="prj" onSelect={onSelect} />
    );

    expect(screen.getByRole('group', { name: 'Workspace' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Account' })).not.toBeInTheDocument();

    const exactScore = fuzzyScoreText('deploy', 'Deploy Key').score;
    const fuzzyScore = fuzzyScoreText('dpk', 'Deploy Key').score;
    expect(exactScore).toBeGreaterThan(fuzzyScore);
  });

  describe('presence, focus trap, scroll lock, and reduced motion', () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.useRealTimers();
    });

    it('keeps scroll lock and focus trap active during exit transition until completion, supports rapid reopen and fallback timer, and handles rapid query highlights', () => {
      vi.useFakeTimers();
      const baseGetComputedStyle = window.getComputedStyle.bind(window);
      vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
        const style = baseGetComputedStyle(el);
        if (el instanceof HTMLElement && el.classList.contains('inpsrcl-command-palette')) {
          return new Proxy(style, {
            get(target, prop) {
              if (prop === 'transitionDuration') return '160ms';
              if (prop === 'animationDuration') return '0s';
              const value = Reflect.get(target, prop, target);
              return typeof value === 'function' ? value.bind(target) : value;
            },
          });
        }
        return style;
      });

      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
        return window.setTimeout(() => cb(16), 16);
      });
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
        window.clearTimeout(id);
      });

      const onClose = vi.fn();
      function MotionPaletteHarness() {
        const [open, setOpen] = useState(false);
        const triggerRef = useRef<HTMLButtonElement>(null);
        return (
          <div>
            <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
              Launch Palette
            </button>
            <CommandPalette
              id="motion-palette"
              open={open}
              groups={SAMPLE_GROUPS}
              returnFocusTo={triggerRef}
              onOpenChange={setOpen}
              onClose={onClose}
            />
          </div>
        );
      }

      render(<MotionPaletteHarness />);
      const launchBtn = screen.getByRole('button', { name: 'Launch Palette' });
      fireEvent.click(launchBtn);

      const dialog = screen.getByRole('dialog', { name: 'Command palette' });
      const backdrop = document.querySelector(
        '[data-inpsrcl-command-palette-backdrop]'
      ) as HTMLElement;
      expect(dialog).toHaveAttribute('data-state', 'open');
      expect(dialog).toHaveAttribute('data-presence', 'opening');
      expect(backdrop).toHaveAttribute('data-presence', 'opening');
      expect(getBodyScrollLockCount()).toBe(1);

      act(() => {
        vi.advanceTimersByTime(16);
      });
      expect(dialog).toHaveAttribute('data-presence', 'open');
      expect(backdrop).toHaveAttribute('data-presence', 'open');

      // Rapid typing & clearing keeps highlights accurate and responsive
      const searchInput = screen.getByRole('combobox', { name: 'Search commands' });
      for (const value of ['c', 'cr', 'crt', 'crtp', 'crtpr', 'crtprj']) {
        fireEvent.change(searchInput, { target: { value } });
      }
      const createOpt = screen.getByRole('option', { name: /Create New Project/ });
      expect(
        createOpt.querySelectorAll('mark.inpsrcl-command-palette__match').length
      ).toBeGreaterThan(0);

      // Escape starts exit -> scroll lock & focus trap stay active during closing
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith('escape');
      expect(dialog).toHaveAttribute('data-state', 'closed');
      expect(dialog).toHaveAttribute('data-presence', 'closing');
      expect(backdrop).toHaveAttribute('data-presence', 'closing');
      expect(dialog).not.toHaveAttribute('aria-hidden');
      expect(getBodyScrollLockCount()).toBe(1);

      // Tab wraps focus back to search input while closing
      const clearOrInput = screen.getByRole('combobox', { name: 'Search commands' });
      clearOrInput.focus();
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
      expect(dialog.contains(document.activeElement)).toBe(true);

      // Duplicate close while closing is ignored
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.mouseDown(backdrop);
      fireEvent.click(backdrop);
      expect(onClose).toHaveBeenCalledTimes(1);

      // Rapid reopen with Cmd+K mid-exit cancels unmount timer without unlocking body scroll
      fireEvent.keyDown(document, { key: 'k', metaKey: true });
      expect(dialog).toHaveAttribute('data-state', 'open');
      expect(dialog).toHaveAttribute('data-presence', 'open');
      expect(getBodyScrollLockCount()).toBe(1);
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(screen.getByRole('dialog', { name: 'Command palette' })).toBe(dialog);

      // Close again via Ctrl+K and let transitionend complete -> unlocks & restores focus
      fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
      expect(dialog).toHaveAttribute('data-presence', 'closing');
      fireEvent.transitionEnd(dialog, { propertyName: 'opacity' });
      expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();
      expect(getBodyScrollLockCount()).toBe(0);
      expect(launchBtn).toHaveFocus();

      // Reopen, close, and verify durationMs + 60 fallback timer unmounts even without transitionend
      fireEvent.click(launchBtn);
      act(() => {
        vi.advanceTimersByTime(16);
      });
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.getByRole('dialog')).toHaveAttribute('data-presence', 'closing');
      act(() => {
        vi.advanceTimersByTime(220);
      });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getBodyScrollLockCount()).toBe(0);

      // Reduced motion marks portaled elements and unmounts synchronously
      render(
        <ThemeProvider reducedMotion="reduce">
          <CommandPalette id="reduced-palette" defaultOpen={true} groups={SAMPLE_GROUPS} />
        </ThemeProvider>
      );
      const reducedDialog = screen.getByRole('dialog', { name: 'Command palette' });
      const reducedBackdrop = reducedDialog.parentElement as HTMLElement;
      expect(reducedDialog).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
      expect(reducedBackdrop).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument();
      expect(getBodyScrollLockCount()).toBe(0);

      const cpCss = fs.readFileSync(
        path.resolve(import.meta.dirname, '../src/components/CommandPalette/CommandPalette.css'),
        'utf8'
      );
      const stylesCss = fs.readFileSync(
        path.resolve(import.meta.dirname, '../src/styles.css'),
        'utf8'
      );

      expect(cpCss).toContain('--inpsrcl-motion-duration-normal');
      expect(cpCss).toContain('--inpsrcl-motion-duration-fast');
      expect(cpCss).toContain('--inpsrcl-motion-easing-enter');
      expect(cpCss).toContain('--inpsrcl-motion-easing-exit');
      expect(cpCss).toContain('--inpsrcl-motion-offset-enter-scale');
      expect(cpCss).toContain("data-presence='closing'");
      expect(cpCss).toContain('@media (prefers-reduced-motion: reduce)');
      expect(stylesCss).toContain('.inpsrcl-command-palette-backdrop');
    });
  });
});
