import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useClickOutside, useEscapeKey } from '../src/index';

describe('useClickOutside', () => {
  it('invokes handler only when clicking outside the target element', async () => {
    const user = userEvent.setup();
    const onOutside = vi.fn();

    function PopoverSample({ enabled = true }: { enabled?: boolean }) {
      const panelRef = useRef<HTMLDivElement>(null);
      useClickOutside(panelRef, onOutside, { enabled });

      return (
        <div>
          <div ref={panelRef} data-testid="inside">
            <button type="button">Inner Button</button>
          </div>
          <button type="button">Outside Button</button>
        </div>
      );
    }

    const { rerender, unmount } = render(<PopoverSample enabled={true} />);

    await user.click(screen.getByRole('button', { name: 'Inner Button' }));
    expect(onOutside).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Outside Button' }));
    expect(onOutside).toHaveBeenCalledTimes(1);

    rerender(<PopoverSample enabled={false} />);
    await user.click(screen.getByRole('button', { name: 'Outside Button' }));
    expect(onOutside).toHaveBeenCalledTimes(1);

    unmount();
    fireEvent.pointerDown(document.body);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it('supports multiple refs and custom DOM event types', async () => {
    const user = userEvent.setup();
    const onOutside = vi.fn();

    function TriggerAndPanel() {
      const triggerRef = useRef<HTMLButtonElement>(null);
      const panelRef = useRef<HTMLDivElement>(null);

      useClickOutside([triggerRef, panelRef], onOutside, { eventType: 'mousedown' });

      return (
        <div>
          <button type="button" ref={triggerRef}>
            Trigger
          </button>
          <div ref={panelRef}>
            <span>Panel Body</span>
          </div>
          <button type="button">Elsewhere</button>
        </div>
      );
    }

    render(<TriggerAndPanel />);

    await user.click(screen.getByRole('button', { name: 'Trigger' }));
    await user.click(screen.getByText('Panel Body'));
    expect(onOutside).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it('removes listeners cleanly on unmount or when disabled', () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    const onOutside = vi.fn();

    function TestTarget({ enabled }: { enabled: boolean }) {
      const ref = useRef<HTMLDivElement>(null);
      useClickOutside(ref, onOutside, { enabled });
      return <div ref={ref} />;
    }

    const { rerender, unmount } = render(<TestTarget enabled={true} />);
    expect(addSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), { capture: true });

    rerender(<TestTarget enabled={false} />);
    expect(removeSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), { capture: true });

    unmount();
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});

describe('useEscapeKey', () => {
  it('calls handler on Escape key and ignores other keys', () => {
    const onEscape = vi.fn();

    function EscapeConsumer({ enabled = true }: { enabled?: boolean }) {
      useEscapeKey(onEscape, { enabled });
      return <div>Active</div>;
    }

    const { rerender, unmount } = render(<EscapeConsumer enabled={true} />);

    fireEvent.keyDown(document, { key: 'Enter' });
    fireEvent.keyDown(document, { key: 'a' });
    expect(onEscape).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);

    rerender(<EscapeConsumer enabled={false} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);

    unmount();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it('ignores IME composing events and supports preventDefault for nested overlays', () => {
    const outerEscape = vi.fn();
    const innerEscape = vi.fn();

    function NestedOverlay() {
      useEscapeKey(outerEscape);
      return <InnerMenu />;
    }

    function InnerMenu() {
      useEscapeKey(innerEscape, { preventDefault: true });
      return <div>Inner</div>;
    }

    render(<NestedOverlay />);

    fireEvent.keyDown(document, { key: 'Escape', isComposing: true });
    expect(innerEscape).not.toHaveBeenCalled();
    expect(outerEscape).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(innerEscape).toHaveBeenCalledTimes(1);
    expect(outerEscape).not.toHaveBeenCalled();
  });

  it('removes keyboard listeners cleanly when disabled or unmounted', () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    const onEscape = vi.fn();

    function TestKey({ enabled }: { enabled: boolean }) {
      useEscapeKey(onEscape, { enabled, eventType: 'keyup' });
      return null;
    }

    const { rerender, unmount } = render(<TestKey enabled={true} />);
    expect(addSpy).toHaveBeenCalledWith('keyup', expect.any(Function), { capture: false });

    rerender(<TestKey enabled={false} />);
    expect(removeSpy).toHaveBeenCalledWith('keyup', expect.any(Function), { capture: false });

    unmount();
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
