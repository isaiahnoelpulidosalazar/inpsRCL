import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { matchesKeyboardShortcut, parseKeyboardShortcut, useKeyboardShortcut } from '../src/index';

describe('parseKeyboardShortcut and matchesKeyboardShortcut', () => {
  it('parses string and object shortcut definitions', () => {
    expect(parseKeyboardShortcut('Ctrl+Shift+K')).toEqual({
      key: 'K',
      ctrlKey: true,
      metaKey: false,
      altKey: false,
      shiftKey: true,
      modKey: false,
    });

    expect(parseKeyboardShortcut('Cmd+Alt+Space')).toEqual({
      key: ' ',
      ctrlKey: false,
      metaKey: true,
      altKey: true,
      shiftKey: false,
      modKey: false,
    });

    expect(parseKeyboardShortcut('Ctrl++')).toEqual({
      key: '+',
      ctrlKey: true,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      modKey: false,
    });
  });

  it('requires exact modifier matching including modKey platform override', () => {
    const ctrlK = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
    const ctrlShiftK = new KeyboardEvent('keydown', { key: 'K', ctrlKey: true, shiftKey: true });
    const metaK = new KeyboardEvent('keydown', { key: 'k', metaKey: true });

    expect(matchesKeyboardShortcut(ctrlK, { key: 'k', ctrlKey: true })).toBe(true);
    expect(matchesKeyboardShortcut(ctrlShiftK, { key: 'k', ctrlKey: true })).toBe(false);
    expect(matchesKeyboardShortcut(ctrlShiftK, 'Ctrl+Shift+k')).toBe(true);

    expect(matchesKeyboardShortcut(metaK, 'Mod+k', true)).toBe(true);
    expect(matchesKeyboardShortcut(ctrlK, 'Mod+k', true)).toBe(false);
    expect(matchesKeyboardShortcut(ctrlK, 'Mod+k', false)).toBe(true);
  });
});

describe('useKeyboardShortcut', () => {
  it('triggers handler for matching modifier combinations and calls preventDefault', () => {
    const handler = vi.fn();

    function ShortcutHarness({ enabled = true }: { enabled?: boolean }) {
      useKeyboardShortcut({ key: 'k', ctrlKey: true, shiftKey: true }, handler, { enabled });
      return <div>Workspace</div>;
    }

    const { rerender, unmount } = render(<ShortcutHarness enabled={true} />);

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();

    const event = new KeyboardEvent('keydown', {
      key: 'K',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    document.dispatchEvent(event);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);

    rerender(<ShortcutHarness enabled={false} />);
    fireEvent.keyDown(document, { key: 'K', ctrlKey: true, shiftKey: true });
    expect(handler).toHaveBeenCalledTimes(1);

    unmount();
    fireEvent.keyDown(document, { key: 'K', ctrlKey: true, shiftKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('ignores shortcuts originating inside input, textarea, select, and contenteditable by default', () => {
    const handler = vi.fn();

    function FormHarness({
      ignoreInputs = true,
      allowModifiersInInputs = false,
    }: {
      ignoreInputs?: boolean;
      allowModifiersInInputs?: boolean;
    }) {
      useKeyboardShortcut([{ key: '/' }, { key: 's', ctrlKey: true }], handler, {
        ignoreInputs,
        allowModifiersInInputs,
      });

      return (
        <div>
          <input aria-label="Search" />
          <textarea aria-label="Notes" />
          <select aria-label="Category">
            <option value="a">A</option>
          </select>
          <div data-testid="editor" contentEditable={true} suppressContentEditableWarning={true} />
        </div>
      );
    }

    const { rerender } = render(<FormHarness />);

    fireEvent.keyDown(screen.getByLabelText('Search'), { key: '/' });
    fireEvent.keyDown(screen.getByLabelText('Notes'), { key: 's', ctrlKey: true });
    fireEvent.keyDown(screen.getByLabelText('Category'), { key: '/' });
    fireEvent.keyDown(screen.getByTestId('editor'), { key: '/' });
    expect(handler).not.toHaveBeenCalled();

    rerender(<FormHarness ignoreInputs={true} allowModifiersInInputs={true} />);
    fireEvent.keyDown(screen.getByLabelText('Search'), { key: '/' });
    expect(handler).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 's', ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);

    rerender(<FormHarness ignoreInputs={false} />);
    fireEvent.keyDown(screen.getByLabelText('Search'), { key: '/' });
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('respects Alt, Meta, ignoreRepeat, and custom target elements', () => {
    const onSave = vi.fn();

    function ScopedTarget() {
      useKeyboardShortcut('Alt+Meta+Enter', onSave, {
        ignoreRepeat: true,
        preventDefault: false,
      });
      return <button type="button">Action</button>;
    }

    render(<ScopedTarget />);

    fireEvent.keyDown(document, {
      key: 'Enter',
      altKey: true,
      metaKey: true,
      repeat: true,
    });
    expect(onSave).not.toHaveBeenCalled();

    const ev = new KeyboardEvent('keydown', {
      key: 'Enter',
      altKey: true,
      metaKey: true,
      repeat: false,
      cancelable: true,
    });
    document.dispatchEvent(ev);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(ev.defaultPrevented).toBe(false);
  });
});
