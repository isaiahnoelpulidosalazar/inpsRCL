import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { getBodyScrollLockCount, useLockBodyScroll } from '../src/index';

describe('useLockBodyScroll', () => {
  afterEach(() => {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  });

  it('locks body scroll when enabled and restores original styles on disable or unmount', () => {
    document.body.style.overflow = 'auto';
    document.body.style.paddingRight = '8px';

    function Modal({ open }: { open: boolean }) {
      useLockBodyScroll(open);
      return open ? <div role="dialog">Modal</div> : null;
    }

    const { rerender, unmount } = render(<Modal open={true} />);
    expect(document.body.style.overflow).toBe('hidden');
    expect(getBodyScrollLockCount()).toBe(1);

    rerender(<Modal open={false} />);
    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.paddingRight).toBe('8px');
    expect(getBodyScrollLockCount()).toBe(0);

    rerender(<Modal open={true} />);
    expect(document.body.style.overflow).toBe('hidden');
    expect(getBodyScrollLockCount()).toBe(1);

    unmount();
    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.paddingRight).toBe('8px');
    expect(getBodyScrollLockCount()).toBe(0);
  });

  it('maintains reference counts across nested modals/drawers without premature unlock', () => {
    function InnerDrawer({ onClose }: { onClose: () => void }) {
      useLockBodyScroll({ enabled: true });
      return (
        <div>
          <span>Inner Drawer</span>
          <button type="button" onClick={onClose}>
            Close Drawer
          </button>
        </div>
      );
    }

    function NestedHarness() {
      const [modalOpen, setModalOpen] = useState(true);
      const [drawerOpen, setDrawerOpen] = useState(true);

      useLockBodyScroll(modalOpen);

      return (
        <div>
          {modalOpen ? (
            <div>
              <span>Outer Modal</span>
              <button type="button" onClick={() => setModalOpen(false)}>
                Close Modal
              </button>
              {drawerOpen ? <InnerDrawer onClose={() => setDrawerOpen(false)} /> : null}
            </div>
          ) : null}
        </div>
      );
    }

    render(<NestedHarness />);

    expect(getBodyScrollLockCount()).toBe(2);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Close Drawer' }));
    expect(screen.queryByText('Inner Drawer')).not.toBeInTheDocument();
    expect(getBodyScrollLockCount()).toBe(1);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Close Modal' }));
    expect(screen.queryByText('Outer Modal')).not.toBeInTheDocument();
    expect(getBodyScrollLockCount()).toBe(0);
    expect(document.body.style.overflow).toBe('');
  });

  it('compensates for vertical scrollbar width when reserveScrollBarGap is enabled', () => {
    const originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    const originalClientWidth = Object.getOwnPropertyDescriptor(
      document.documentElement,
      'clientWidth'
    );

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1016 });
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      value: 1000,
    });
    document.body.style.paddingRight = '4px';

    try {
      function GapTest({ reserveScrollBarGap }: { reserveScrollBarGap: boolean }) {
        useLockBodyScroll({ enabled: true, reserveScrollBarGap });
        return null;
      }

      const { unmount } = render(<GapTest reserveScrollBarGap={true} />);
      expect(document.body.style.overflow).toBe('hidden');
      expect(document.body.style.paddingRight).toBe('20px');

      unmount();
      expect(document.body.style.overflow).toBe('');
      expect(document.body.style.paddingRight).toBe('4px');

      const { unmount: unmountNoGap } = render(<GapTest reserveScrollBarGap={false} />);
      expect(document.body.style.paddingRight).toBe('4px');
      unmountNoGap();
    } finally {
      if (originalInnerWidth) {
        Object.defineProperty(window, 'innerWidth', originalInnerWidth);
      }
      if (originalClientWidth) {
        Object.defineProperty(document.documentElement, 'clientWidth', originalClientWidth);
      }
    }
  });
});
