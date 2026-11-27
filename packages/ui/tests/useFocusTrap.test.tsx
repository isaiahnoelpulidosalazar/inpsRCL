import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { getFocusableElements, useFocusTrap } from '../src/index';

describe('useFocusTrap', () => {
  it('focuses the first focusable element on mount and restores focus to trigger on unmount', async () => {
    const user = userEvent.setup();

    function ModalHarness() {
      const [open, setOpen] = useState(false);
      const modalRef = useRef<HTMLDivElement>(null);

      useFocusTrap(modalRef, { enabled: open });

      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open Dialog
          </button>
          {open ? (
            <div ref={modalRef} role="dialog" aria-modal="true" aria-label="Sample dialog">
              <button type="button">First Action</button>
              <button type="button" onClick={() => setOpen(false)}>
                Close Dialog
              </button>
            </div>
          ) : null}
        </div>
      );
    }

    render(<ModalHarness />);

    const trigger = screen.getByRole('button', { name: 'Open Dialog' });
    await user.click(trigger);

    const firstAction = screen.getByRole('button', { name: 'First Action' });
    const closeButton = screen.getByRole('button', { name: 'Close Dialog' });
    expect(firstAction).toHaveFocus();

    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.tab();
    expect(firstAction).toHaveFocus();

    await user.tab({ shift: true });
    expect(closeButton).toHaveFocus();

    await user.click(closeButton);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('supports initialFocusRef and returnFocusTo overrides', async () => {
    const user = userEvent.setup();

    function CustomFocusHarness() {
      const [open, setOpen] = useState(false);
      const containerRef = useRef<HTMLDivElement>(null);
      const initialInputRef = useRef<HTMLInputElement>(null);
      const returnTargetRef = useRef<HTMLButtonElement>(null);

      useFocusTrap(containerRef, {
        enabled: open,
        initialFocusRef: initialInputRef,
        returnFocusTo: returnTargetRef,
      });

      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Trigger
          </button>
          <button type="button" ref={returnTargetRef}>
            Return Target
          </button>
          {open ? (
            <div ref={containerRef}>
              <button type="button">Cancel</button>
              <input ref={initialInputRef} aria-label="Name" />
              <button type="button" onClick={() => setOpen(false)}>
                Save
              </button>
            </div>
          ) : null}
        </div>
      );
    }

    render(<CustomFocusHarness />);

    await user.click(screen.getByRole('button', { name: 'Trigger' }));
    expect(screen.getByLabelText('Name')).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('button', { name: 'Return Target' })).toHaveFocus();
  });

  it('focuses the container itself when no focusable children exist and cleans up temporary tabindex', () => {
    function EmptyTrap({ enabled }: { enabled: boolean }) {
      const ref = useRef<HTMLDivElement>(null);
      useFocusTrap(ref, { enabled });
      return (
        <div ref={ref} data-testid="empty-trap">
          Non-interactive content
        </div>
      );
    }

    const { rerender } = render(<EmptyTrap enabled={true} />);
    const container = screen.getByTestId('empty-trap');

    expect(container).toHaveFocus();
    expect(container).toHaveAttribute('tabindex', '-1');

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(container).toHaveFocus();

    rerender(<EmptyTrap enabled={false} />);
    expect(container).not.toHaveAttribute('tabindex');
  });

  it('keeps focus inside the container when focus moves outside via focusin', async () => {
    const user = userEvent.setup();

    function FocusContainmentHarness() {
      const trapRef = useRef<HTMLDivElement>(null);
      useFocusTrap(trapRef, { enabled: true });

      return (
        <div>
          <button type="button">Outside Button</button>
          <div ref={trapRef}>
            <button type="button">Inside Button</button>
          </div>
        </div>
      );
    }

    render(<FocusContainmentHarness />);

    const insideButton = screen.getByRole('button', { name: 'Inside Button' });
    const outsideButton = screen.getByRole('button', { name: 'Outside Button' });

    expect(insideButton).toHaveFocus();

    await user.click(outsideButton);
    expect(insideButton).toHaveFocus();
  });

  it('filters disabled, hidden, inert, and negative-tabindex elements in getFocusableElements', () => {
    render(
      <div data-testid="container">
        <button type="button">Active</button>
        <button type="button" disabled>
          Disabled
        </button>
        <a href="#home">Link</a>
        <input type="hidden" value="secret" />
        <div tabIndex={0}>Focusable Div</div>
        <div tabIndex={-1}>Negative Tabindex</div>
        <button type="button" hidden>
          Hidden Button
        </button>
        <button type="button" style={{ display: 'none' }}>
          Display None
        </button>
      </div>
    );

    const container = screen.getByTestId('container');
    const focusable = getFocusableElements(container);
    expect(focusable.map((el) => el.textContent?.trim())).toEqual([
      'Active',
      'Link',
      'Focusable Div',
    ]);
  });
});
