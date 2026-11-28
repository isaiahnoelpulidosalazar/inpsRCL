import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  SlideOver,
  SlideOverBody,
  SlideOverFooter,
  SlideOverHeader,
  getBodyScrollLockCount,
  type DrawerCloseReason,
  type DrawerPlacement,
} from '../src/index';

describe('Drawer / SlideOver component', () => {
  afterEach(() => {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    vi.restoreAllMocks();
  });

  it('renders nothing when closed and mounts into document.body via Portal when open', () => {
    const { container, rerender } = render(
      <Drawer open={false} onClose={vi.fn()}>
        <DrawerHeader title="Hidden Drawer" />
        <DrawerBody>Should not appear</DrawerBody>
      </Drawer>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
    expect(getBodyScrollLockCount()).toBe(0);

    rerender(
      <SlideOver open={true} onClose={vi.fn()}>
        <SlideOverHeader title="Filter Panel" subtitle="Refine search results" />
        <SlideOverBody>Filters content</SlideOverBody>
        <SlideOverFooter>
          <button type="button">Apply</button>
        </SlideOverFooter>
      </SlideOver>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('data-placement', 'right');
    expect(container).toBeEmptyDOMElement();
    expect(document.body).toContainElement(dialog);
    expect(dialog).toHaveAccessibleName('Filter Panel');
    expect(dialog).toHaveAccessibleDescription('Refine search results');
    expect(getBodyScrollLockCount()).toBe(1);
  });

  it.each<DrawerPlacement>(['left', 'right', 'top', 'bottom'])(
    'supports %s placement with matching backdrop and panel modifier classes',
    (placement) => {
      render(
        <Drawer
          open={true}
          placement={placement}
          size="lg"
          backdropClassName="custom-drawer-backdrop"
          className="custom-drawer-panel"
        >
          <Drawer.Header title={`${placement} drawer`} />
          <Drawer.Body padding="sm">Panel body</Drawer.Body>
          <Drawer.Footer align="between" gap="md">
            <button type="button">Close</button>
          </Drawer.Footer>
        </Drawer>
      );

      const panel = screen.getByRole('dialog', { name: `${placement} drawer` });
      const backdrop = panel.parentElement as HTMLElement;

      expect(panel).toHaveAttribute('data-placement', placement);
      expect(panel).toHaveClass(
        'insrcl-drawer',
        `insrcl-drawer--placement-${placement}`,
        'insrcl-drawer--size-lg',
        'custom-drawer-panel'
      );
      expect(backdrop).toHaveClass(
        'insrcl-drawer-backdrop',
        `insrcl-drawer-backdrop--placement-${placement}`,
        'custom-drawer-backdrop'
      );
      expect(screen.getByText('Panel body')).toHaveClass('insrcl-drawer__body--padding-sm');
    }
  );

  it('supports custom portalContainer, disablePortal, alertdialog role, and forwarded refs', () => {
    const portalTarget = document.createElement('div');
    document.body.appendChild(portalTarget);

    const panelRef = createRef<HTMLDivElement>();
    const headerRef = createRef<HTMLDivElement>();
    const bodyRef = createRef<HTMLDivElement>();
    const footerRef = createRef<HTMLDivElement>();

    const { rerender, container } = render(
      <Drawer
        open={true}
        role="alertdialog"
        portalContainer={portalTarget}
        showBackdrop={false}
        ref={panelRef}
      >
        <DrawerHeader ref={headerRef}>
          <span>Session Expiring</span>
        </DrawerHeader>
        <DrawerBody ref={bodyRef} padding="lg">
          Save changes before continuing.
        </DrawerBody>
        <DrawerFooter ref={footerRef} align="start" gap="lg" wrap={false} divider={false}>
          <button type="button">Stay</button>
        </DrawerFooter>
      </Drawer>
    );

    const alertDialog = screen.getByRole('alertdialog');
    const backdrop = alertDialog.parentElement as HTMLElement;

    expect(portalTarget).toContainElement(alertDialog);
    expect(alertDialog).toHaveAccessibleName('Session Expiring');
    expect(backdrop).toHaveClass('insrcl-drawer-backdrop--transparent');
    expect(panelRef.current).toBe(alertDialog);
    expect(headerRef.current).toHaveClass('insrcl-drawer__header');
    expect(bodyRef.current).toHaveClass('insrcl-drawer__body--padding-lg');
    expect(footerRef.current).toHaveClass(
      'insrcl-drawer__footer--align-start',
      'insrcl-drawer__footer--gap-lg'
    );
    expect(footerRef.current).not.toHaveClass('insrcl-drawer__footer--wrap');
    expect(footerRef.current).not.toHaveClass('insrcl-drawer__footer--divided');

    rerender(
      <Drawer
        open={true}
        disablePortal={true}
        lockBodyScroll={false}
        aria-label="Inline slide-over"
      >
        <DrawerBody padding="none">Inline content</DrawerBody>
      </Drawer>
    );

    const inlineDialog = screen.getByRole('dialog', { name: 'Inline slide-over' });
    expect(container).toContainElement(inlineDialog);
    expect(getBodyScrollLockCount()).toBe(0);

    portalTarget.remove();
  });

  it('traps Tab/Shift+Tab focus, honors initialFocusRef, and restores focus on close', async () => {
    const user = userEvent.setup();

    function DrawerFocusHarness() {
      const [open, setOpen] = useState(false);
      const triggerRef = useRef<HTMLButtonElement>(null);
      const searchInputRef = useRef<HTMLInputElement>(null);

      return (
        <div>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
            Open Drawer
          </button>
          <Drawer
            open={open}
            placement="left"
            onClose={() => setOpen(false)}
            initialFocusRef={searchInputRef}
            returnFocusTo={triggerRef}
          >
            <DrawerHeader title="Navigation" />
            <DrawerBody>
              <label htmlFor="drawer-search">Quick Jump</label>
              <input ref={searchInputRef} id="drawer-search" type="search" />
            </DrawerBody>
            <DrawerFooter>
              <button type="button" onClick={() => setOpen(false)}>
                Done
              </button>
            </DrawerFooter>
          </Drawer>
        </div>
      );
    }

    render(<DrawerFocusHarness />);

    const openBtn = screen.getByRole('button', { name: 'Open Drawer' });
    await user.click(openBtn);

    const dialog = screen.getByRole('dialog', { name: 'Navigation' });
    const closeBtn = within(dialog).getByRole('button', { name: 'Close drawer' });
    const searchInput = within(dialog).getByLabelText('Quick Jump');
    const doneBtn = within(dialog).getByRole('button', { name: 'Done' });

    expect(searchInput).toHaveFocus();

    await user.tab();
    expect(doneBtn).toHaveFocus();

    await user.tab();
    expect(closeBtn).toHaveFocus();

    await user.tab({ shift: true });
    expect(doneBtn).toHaveFocus();

    await user.click(doneBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(openBtn).toHaveFocus();
  });

  it('dismisses via backdrop click, Escape, and header close button with accurate reasons', async () => {
    const user = userEvent.setup();
    const reasons: DrawerCloseReason[] = [];
    const onOpenChange = vi.fn();

    function ControlledDrawer({
      closeOnEscape = true,
      closeOnBackdrop = true,
    }: {
      closeOnEscape?: boolean;
      closeOnBackdrop?: boolean;
    }) {
      const [open, setOpen] = useState(true);

      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Reopen Drawer
          </button>
          <Drawer
            open={open}
            placement="bottom"
            closeOnEscape={closeOnEscape}
            closeOnBackdrop={closeOnBackdrop}
            closeLabel="Dismiss panel"
            onClose={(reason) => {
              reasons.push(reason);
              setOpen(false);
            }}
            onOpenChange={onOpenChange}
          >
            <DrawerHeader title="Details" />
            <DrawerBody>
              <p>Drawer body text</p>
            </DrawerBody>
          </Drawer>
        </>
      );
    }

    const { rerender } = render(<ControlledDrawer />);
    const panel = screen.getByRole('dialog');
    const backdrop = panel.parentElement as HTMLElement;

    // Dragging from inside panel to backdrop must not close.
    fireEvent.mouseDown(screen.getByText('Drawer body text'));
    fireEvent.click(backdrop);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Direct backdrop click closes with 'backdrop'.
    fireEvent.mouseDown(backdrop);
    fireEvent.click(backdrop);
    expect(reasons).toEqual(['backdrop']);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen and dismiss via Escape.
    await user.click(screen.getByRole('button', { name: 'Reopen Drawer' }));
    await user.keyboard('{Escape}');
    expect(reasons).toEqual(['backdrop', 'escape']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen and dismiss via custom close button.
    await user.click(screen.getByRole('button', { name: 'Reopen Drawer' }));
    await user.click(screen.getByRole('button', { name: 'Dismiss panel' }));
    expect(reasons).toEqual(['backdrop', 'escape', 'close-button']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Verify closeOnEscape={false} and closeOnBackdrop={false}.
    rerender(<ControlledDrawer closeOnEscape={false} closeOnBackdrop={false} />);
    await user.click(screen.getByRole('button', { name: 'Reopen Drawer' }));
    const lockedPanel = screen.getByRole('dialog');
    const lockedBackdrop = lockedPanel.parentElement as HTMLElement;

    await user.keyboard('{Escape}');
    fireEvent.mouseDown(lockedBackdrop);
    fireEvent.click(lockedBackdrop);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(reasons).toEqual(['backdrop', 'escape', 'close-button']);
  });

  it('closes only the topmost nested drawer on Escape', async () => {
    const user = userEvent.setup();
    const outerClose = vi.fn();
    const innerClose = vi.fn();

    function NestedDrawerHarness() {
      const [innerOpen, setInnerOpen] = useState(true);

      return (
        <Drawer open={true} placement="left" onClose={outerClose}>
          <DrawerHeader title="Primary Drawer" showCloseButton={false} divider={false} />
          <DrawerBody>Primary content</DrawerBody>
          <Drawer
            open={innerOpen}
            placement="right"
            onClose={(reason) => {
              innerClose(reason);
              setInnerOpen(false);
            }}
          >
            <DrawerHeader title="Secondary Drawer" />
            <DrawerBody>Secondary content</DrawerBody>
          </Drawer>
        </Drawer>
      );
    }

    render(<NestedDrawerHarness />);
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    await user.keyboard('{Escape}');
    expect(innerClose).toHaveBeenCalledWith('escape');
    expect(outerClose).not.toHaveBeenCalled();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Primary Drawer' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(outerClose).toHaveBeenCalledWith('escape');
  });
});
