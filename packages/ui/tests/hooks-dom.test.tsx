import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getBodyScrollLockCount,
  useClickOutside,
  useEscapeKey,
  useFocusTrap,
  useKeyboardShortcut,
  useLockBodyScroll,
  useVirtualList,
} from '../src/index';

describe('hooks-dom suite', () => {
  afterEach(() => {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    vi.restoreAllMocks();
  });

  describe('useClickOutside', () => {
    it('fires only for clicks outside the ref(s) and respects enabled flag', () => {
      const onOutside = vi.fn();

      function PopoverHarness({ enabled }: { enabled: boolean }) {
        const triggerRef = useRef<HTMLButtonElement>(null);
        const panelRef = useRef<HTMLDivElement>(null);

        useClickOutside([triggerRef, panelRef], onOutside, { enabled });

        return (
          <div>
            <button ref={triggerRef} type="button">
              Trigger
            </button>
            <div ref={panelRef}>
              <span>Inside Panel</span>
            </div>
            <div data-testid="outside">Outside Area</div>
          </div>
        );
      }

      const { rerender, unmount } = render(<PopoverHarness enabled={true} />);

      fireEvent.pointerDown(screen.getByText('Trigger'));
      fireEvent.pointerDown(screen.getByText('Inside Panel'));
      expect(onOutside).not.toHaveBeenCalled();

      fireEvent.pointerDown(screen.getByTestId('outside'));
      expect(onOutside).toHaveBeenCalledTimes(1);

      rerender(<PopoverHarness enabled={false} />);
      fireEvent.pointerDown(screen.getByTestId('outside'));
      expect(onOutside).toHaveBeenCalledTimes(1);

      unmount();
      fireEvent.pointerDown(document.body);
      expect(onOutside).toHaveBeenCalledTimes(1);
    });
  });

  describe('useEscapeKey', () => {
    it('handles Escape key with preventDefault, composition guard, and enabled toggle', () => {
      const onEscape = vi.fn();

      const { rerender, unmount } = renderHook(
        ({ enabled }) => useEscapeKey(onEscape, { enabled, preventDefault: true }),
        { initialProps: { enabled: true } }
      );

      fireEvent.keyDown(document, { key: 'Enter' });
      expect(onEscape).not.toHaveBeenCalled();

      const composingEvent = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(composingEvent, 'isComposing', { value: true });
      document.dispatchEvent(composingEvent);
      expect(onEscape).not.toHaveBeenCalled();

      const escapeEvent = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      document.dispatchEvent(escapeEvent);
      expect(onEscape).toHaveBeenCalledTimes(1);
      expect(escapeEvent.defaultPrevented).toBe(true);

      rerender({ enabled: false });
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onEscape).toHaveBeenCalledTimes(1);

      unmount();
    });
  });

  describe('useFocusTrap', () => {
    it('traps Tab/Shift+Tab within the container and restores trigger focus on unmount', () => {
      function Dialog({ onClose }: { onClose: () => void }) {
        const dialogRef = useRef<HTMLDivElement>(null);
        useFocusTrap(dialogRef, { enabled: true });

        return (
          <div ref={dialogRef} role="dialog" aria-modal="true">
            <button type="button">First Action</button>
            <button type="button" onClick={onClose}>
              Last Action
            </button>
          </div>
        );
      }

      function TrapHarness() {
        const [open, setOpen] = useState(false);
        return (
          <div>
            <button type="button" onClick={() => setOpen(true)}>
              Open Dialog
            </button>
            <button type="button">External Button</button>
            {open ? <Dialog onClose={() => setOpen(false)} /> : null}
          </div>
        );
      }

      render(<TrapHarness />);

      const opener = screen.getByRole('button', { name: 'Open Dialog' });
      opener.focus();
      expect(opener).toHaveFocus();

      fireEvent.click(opener);
      const firstAction = screen.getByRole('button', { name: 'First Action' });
      const lastAction = screen.getByRole('button', { name: 'Last Action' });
      expect(firstAction).toHaveFocus();

      fireEvent.keyDown(firstAction, { key: 'Tab', shiftKey: true });
      expect(lastAction).toHaveFocus();

      fireEvent.keyDown(lastAction, { key: 'Tab' });
      expect(firstAction).toHaveFocus();

      // Escaping focus outside is pulled back inside the trap
      const externalBtn = screen.getByRole('button', { name: 'External Button' });
      fireEvent.focusIn(externalBtn);
      expect(firstAction).toHaveFocus();

      fireEvent.click(lastAction);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
    });
  });

  describe('useKeyboardShortcut', () => {
    it('matches modifier combinations and obeys editable-element ignore options', () => {
      const onPalette = vi.fn();
      const onSave = vi.fn();

      function ShortcutHarness({ allowModifiersInInputs }: { allowModifiersInInputs: boolean }) {
        useKeyboardShortcut('Ctrl+Shift+K', onPalette);
        useKeyboardShortcut('Mod+S', onSave, {
          useMetaForMod: true,
          allowModifiersInInputs,
        });

        return <input aria-label="Editor Input" />;
      }

      const { rerender } = render(<ShortcutHarness allowModifiersInInputs={false} />);

      fireEvent.keyDown(document, { key: 'k', ctrlKey: true, shiftKey: true });
      expect(onPalette).toHaveBeenCalledTimes(1);

      const input = screen.getByLabelText('Editor Input');
      fireEvent.keyDown(input, { key: 's', metaKey: true });
      expect(onSave).not.toHaveBeenCalled();

      rerender(<ShortcutHarness allowModifiersInInputs={true} />);
      fireEvent.keyDown(input, { key: 's', metaKey: true });
      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });

  describe('useLockBodyScroll', () => {
    it('reference-counts nested locks and restores original body styles when all unlock', () => {
      document.body.style.overflow = 'scroll';

      function Overlay({ enabled }: { enabled: boolean }) {
        useLockBodyScroll(enabled);
        return null;
      }

      function NestedLocks() {
        const [outer, setOuter] = useState(true);
        const [inner, setInner] = useState(true);
        return (
          <div>
            <Overlay enabled={outer} />
            <Overlay enabled={inner} />
            <button type="button" onClick={() => setInner(false)}>
              Unlock Inner
            </button>
            <button type="button" onClick={() => setOuter(false)}>
              Unlock Outer
            </button>
          </div>
        );
      }

      render(<NestedLocks />);
      expect(getBodyScrollLockCount()).toBe(2);
      expect(document.body.style.overflow).toBe('hidden');

      fireEvent.click(screen.getByRole('button', { name: 'Unlock Inner' }));
      expect(getBodyScrollLockCount()).toBe(1);
      expect(document.body.style.overflow).toBe('hidden');

      fireEvent.click(screen.getByRole('button', { name: 'Unlock Outer' }));
      expect(getBodyScrollLockCount()).toBe(0);
      expect(document.body.style.overflow).toBe('scroll');
    });
  });

  describe('useVirtualList', () => {
    it('computes visible range, overscan, totalHeight, offsets, and programmatic scroll', () => {
      const { result } = renderHook(() =>
        useVirtualList({
          itemCount: 40,
          itemSize: (index) => (index % 2 === 0 ? 40 : 60),
          containerHeight: 200,
          overscan: 1,
        })
      );

      // Pair height = 100px per 2 items -> 20 pairs = 2000px
      expect(result.current.totalHeight).toBe(2000);
      expect(result.current.startIndex).toBe(0);
      expect(result.current.endIndex).toBe(3);
      expect(result.current.overscanStartIndex).toBe(0);
      expect(result.current.overscanEndIndex).toBe(4);
      expect(result.current.getItemOffset(4)).toBe(200);
      expect(result.current.getItemSize(3)).toBe(60);

      act(() => {
        result.current.onScroll({ currentTarget: { scrollTop: 500 } });
      });

      expect(result.current.scrollOffset).toBe(500);
      expect(result.current.startIndex).toBe(10);
      expect(result.current.endIndex).toBe(13);
      expect(result.current.overscanStartIndex).toBe(9);
      expect(result.current.overscanEndIndex).toBe(14);
      expect(result.current.offsetTop).toBe(440);

      act(() => {
        result.current.scrollToIndex(20, { align: 'start' });
      });

      expect(result.current.scrollOffset).toBe(1000);
      expect(result.current.startIndex).toBe(20);
    });
  });
});
