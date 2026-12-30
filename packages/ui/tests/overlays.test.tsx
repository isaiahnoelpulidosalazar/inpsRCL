import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DropdownMenu,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuTrigger,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTrigger,
  SlideOver,
  SlideOverBody,
  SlideOverHeader,
  Tooltip,
  computePopoverPosition,
  getBodyScrollLockCount,
  type DrawerCloseReason,
  type DrawerPlacement,
  type DropdownMenuCloseReason,
  type ModalCloseReason,
  type PopoverCloseReason,
} from '../src/index';

function mockElementBox(
  element: HTMLElement,
  rect: { top: number; left: number; width: number; height: number }
) {
  const domRect: DOMRect = {
    x: rect.left,
    y: rect.top,
    top: rect.top,
    left: rect.left,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    width: rect.width,
    height: rect.height,
    toJSON: () => ({}),
  };

  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => domRect,
  });
  Object.defineProperty(element, 'offsetWidth', {
    configurable: true,
    value: rect.width,
  });
  Object.defineProperty(element, 'offsetHeight', {
    configurable: true,
    value: rect.height,
  });
}

describe('overlays test suite', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalInnerWidth,
    });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: originalInnerHeight,
    });
    vi.restoreAllMocks();
  });

  describe('Modal', () => {
    it('renders accessible dialog via Portal, locks body scroll, traps focus, and restores focus on close', async () => {
      const user = userEvent.setup();

      function ModalFocusHarness() {
        const [open, setOpen] = useState(false);
        const triggerRef = useRef<HTMLButtonElement>(null);
        const nameInputRef = useRef<HTMLInputElement>(null);

        return (
          <div>
            <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
              Open Settings Modal
            </button>
            <Modal
              open={open}
              onClose={() => setOpen(false)}
              initialFocusRef={nameInputRef}
              returnFocusTo={triggerRef}
            >
              <ModalHeader title="Workspace Settings" subtitle="Update project metadata" />
              <ModalBody>
                <label htmlFor="modal-project-name">Project Name</label>
                <input
                  ref={nameInputRef}
                  id="modal-project-name"
                  type="text"
                  defaultValue="inpsRCL"
                />
              </ModalBody>
              <ModalFooter>
                <button type="button" onClick={() => setOpen(false)}>
                  Save Changes
                </button>
              </ModalFooter>
            </Modal>
          </div>
        );
      }

      render(<ModalFocusHarness />);
      expect(getBodyScrollLockCount()).toBe(0);

      const trigger = screen.getByRole('button', { name: 'Open Settings Modal' });
      await user.click(trigger);

      const dialog = screen.getByRole('dialog', { name: 'Workspace Settings' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAccessibleDescription('Update project metadata');
      expect(document.body).toContainElement(dialog);
      expect(getBodyScrollLockCount()).toBe(1);

      const closeBtn = within(dialog).getByRole('button', { name: 'Close modal' });
      const input = within(dialog).getByLabelText('Project Name');
      const saveBtn = within(dialog).getByRole('button', { name: 'Save Changes' });

      expect(input).toHaveFocus();
      await user.tab();
      expect(saveBtn).toHaveFocus();
      await user.tab();
      expect(closeBtn).toHaveFocus();
      await user.tab({ shift: true });
      expect(saveBtn).toHaveFocus();

      await user.click(saveBtn);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getBodyScrollLockCount()).toBe(0);
      expect(trigger).toHaveFocus();
    });

    it('dismisses via Escape (topmost nested only), backdrop click, and close button while guarding inside drag', async () => {
      const user = userEvent.setup();
      const reasons: ModalCloseReason[] = [];
      const outerClose = vi.fn();
      const innerClose = vi.fn();

      function ModalDismissHarness() {
        const [outerOpen, setOuterOpen] = useState(true);
        const [innerOpen, setInnerOpen] = useState(false);

        return (
          <div>
            <button type="button" onClick={() => setOuterOpen(true)}>
              Reopen Outer
            </button>
            <Modal
              open={outerOpen}
              onClose={(reason) => {
                reasons.push(reason);
                outerClose(reason);
                setOuterOpen(false);
              }}
            >
              <ModalHeader title="Outer Dialog" />
              <ModalBody>
                <p>Outer body copy</p>
                <button type="button" onClick={() => setInnerOpen(true)}>
                  Open Nested
                </button>
              </ModalBody>
              <Modal
                open={innerOpen}
                role="alertdialog"
                onClose={(reason) => {
                  innerClose(reason);
                  setInnerOpen(false);
                }}
              >
                <ModalHeader title="Confirm Nested" />
                <ModalBody>Nested confirmation</ModalBody>
              </Modal>
            </Modal>
          </div>
        );
      }

      render(<ModalDismissHarness />);
      const outerDialog = screen.getByRole('dialog', { name: 'Outer Dialog' });
      const backdrop = outerDialog.parentElement as HTMLElement;

      // Dragging from inside modal out onto backdrop must not dismiss
      fireEvent.mouseDown(screen.getByText('Outer body copy'));
      fireEvent.click(backdrop);
      expect(screen.getByRole('dialog', { name: 'Outer Dialog' })).toBeInTheDocument();

      // Open nested alertdialog: Escape dismisses only inner dialog first
      await user.click(screen.getByRole('button', { name: 'Open Nested' }));
      expect(screen.getByRole('alertdialog', { name: 'Confirm Nested' })).toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(innerClose).toHaveBeenCalledWith('escape');
      expect(outerClose).not.toHaveBeenCalled();
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

      // Escape now dismisses outer dialog
      await user.keyboard('{Escape}');
      expect(reasons).toEqual(['escape']);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      // Reopen and dismiss via direct backdrop click
      await user.click(screen.getByRole('button', { name: 'Reopen Outer' }));
      const reopenedBackdrop = screen.getByRole('dialog').parentElement as HTMLElement;
      fireEvent.mouseDown(reopenedBackdrop);
      fireEvent.click(reopenedBackdrop);
      expect(reasons).toEqual(['escape', 'backdrop']);

      // Reopen and dismiss via close button
      await user.click(screen.getByRole('button', { name: 'Reopen Outer' }));
      await user.click(screen.getByRole('button', { name: 'Close modal' }));
      expect(reasons).toEqual(['escape', 'backdrop', 'close-button']);
    });
  });

  describe('Drawer / SlideOver', () => {
    it.each<DrawerPlacement>(['left', 'right', 'top', 'bottom'])(
      'renders Drawer with placement="%s" and SlideOver accessibility metadata',
      (placement) => {
        render(
          <SlideOver open={true} placement={placement} size="md">
            <SlideOverHeader title={`${placement} panel`} subtitle="SlideOver subtitle" />
            <SlideOverBody>Drawer body content</SlideOverBody>
          </SlideOver>
        );

        const dialog = screen.getByRole('dialog', { name: `${placement} panel` });
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(dialog).toHaveAttribute('data-placement', placement);
        expect(dialog).toHaveClass('inpsrcl-drawer', `inpsrcl-drawer--placement-${placement}`);
        expect(dialog).toHaveAccessibleDescription('SlideOver subtitle');
      }
    );

    it('traps focus, restores focus to trigger on close, and handles Escape & backdrop dismissal', async () => {
      const user = userEvent.setup();
      const reasons: DrawerCloseReason[] = [];

      function DrawerHarness() {
        const [open, setOpen] = useState(false);
        const triggerRef = useRef<HTMLButtonElement>(null);
        const filterInputRef = useRef<HTMLInputElement>(null);

        return (
          <div>
            <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
              Open Filters
            </button>
            <Drawer
              open={open}
              placement="right"
              initialFocusRef={filterInputRef}
              returnFocusTo={triggerRef}
              onClose={(reason) => {
                reasons.push(reason);
                setOpen(false);
              }}
            >
              <DrawerHeader title="Filter Results" />
              <DrawerBody>
                <label htmlFor="drawer-query">Search Query</label>
                <input ref={filterInputRef} id="drawer-query" type="text" />
              </DrawerBody>
              <DrawerFooter>
                <button type="button" onClick={() => setOpen(false)}>
                  Apply
                </button>
              </DrawerFooter>
            </Drawer>
          </div>
        );
      }

      render(<DrawerHarness />);
      const trigger = screen.getByRole('button', { name: 'Open Filters' });

      await user.click(trigger);
      const dialog = screen.getByRole('dialog', { name: 'Filter Results' });
      const closeBtn = within(dialog).getByRole('button', { name: 'Close drawer' });
      const queryInput = within(dialog).getByLabelText('Search Query');
      const applyBtn = within(dialog).getByRole('button', { name: 'Apply' });

      expect(queryInput).toHaveFocus();
      await user.tab();
      expect(applyBtn).toHaveFocus();
      await user.tab();
      expect(closeBtn).toHaveFocus();

      // Escape dismisses and restores focus to trigger
      await user.keyboard('{Escape}');
      expect(reasons).toEqual(['escape']);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();

      // Reopen and dismiss via backdrop click
      await user.click(trigger);
      const backdrop = screen.getByRole('dialog').parentElement as HTMLElement;
      fireEvent.mouseDown(backdrop);
      fireEvent.click(backdrop);
      expect(reasons).toEqual(['escape', 'backdrop']);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
  });

  describe('Popover', () => {
    it('manages ARIA expanded/controls, flips near viewport edges, traps optional focus, and dismisses cleanly', async () => {
      const user = userEvent.setup();
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 600 });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });

      // Direct geometry verification for viewport flipping
      const flipped = computePopoverPosition({
        anchorRect: { top: 340, left: 480, right: 560, bottom: 380, width: 80, height: 40 },
        floatingSize: { width: 180, height: 120 },
        viewport: { width: 600, height: 400 },
        placement: 'bottom-start',
        offset: 8,
        viewportPadding: 10,
      });
      expect(flipped.side).toBe('top');
      expect(flipped.flipped).toBe(true);
      expect(flipped.top).toBe(340 - 8 - 120);
      expect(flipped.left).toBe(600 - 180 - 10);

      const reasons: PopoverCloseReason[] = [];

      function PopoverHarness() {
        const inputRef = useRef<HTMLInputElement>(null);

        return (
          <div>
            <button type="button">Outside Button</button>
            <Popover
              placement="bottom-start"
              showArrow={true}
              trapFocus={true}
              initialFocusRef={inputRef}
              onClose={(reason) => reasons.push(reason)}
            >
              <PopoverTrigger>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) {
                      mockElementBox(el, { top: 330, left: 40, width: 120, height: 36 });
                    }
                  }}
                >
                  Edit Tag
                </button>
              </PopoverTrigger>
              <PopoverContent
                ref={(el) => {
                  if (el) {
                    mockElementBox(el, { top: 0, left: 0, width: 200, height: 110 });
                  }
                }}
              >
                <PopoverHeader title="Rename Tag" showCloseButton={true} />
                <PopoverBody>
                  <label htmlFor="popover-tag-input">Tag Label</label>
                  <input ref={inputRef} id="popover-tag-input" type="text" />
                </PopoverBody>
                <PopoverFooter>
                  <button type="button">Save Tag</button>
                </PopoverFooter>
              </PopoverContent>
            </Popover>
          </div>
        );
      }

      render(<PopoverHarness />);
      const trigger = screen.getByRole('button', { name: 'Edit Tag' });
      const outsideBtn = screen.getByRole('button', { name: 'Outside Button' });

      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).not.toHaveAttribute('aria-controls');

      await user.click(trigger);

      const dialog = screen.getByRole('dialog', { name: 'Rename Tag' });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveAttribute('aria-controls', dialog.id);
      expect(dialog).toHaveAttribute('data-side', 'top');
      expect(dialog).toHaveAttribute('data-flipped', 'true');
      expect(dialog.querySelector('[data-inpsrcl-popover-arrow]')).toBeInTheDocument();

      const input = within(dialog).getByLabelText('Tag Label');
      const saveBtn = within(dialog).getByRole('button', { name: 'Save Tag' });
      const closeBtn = within(dialog).getByRole('button', { name: 'Close popover' });

      expect(input).toHaveFocus();
      await user.tab();
      expect(saveBtn).toHaveFocus();
      await user.tab();
      expect(closeBtn).toHaveFocus();

      // Escape dismisses and restores focus to trigger
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(reasons).toEqual(['escape']);
      expect(trigger).toHaveFocus();

      // Reopen and dismiss via close button (restores focus to trigger)
      await user.click(trigger);
      await user.click(screen.getByRole('button', { name: 'Close popover' }));
      expect(reasons).toEqual(['escape', 'close-button']);
      expect(trigger).toHaveFocus();

      // Reopen and dismiss via click outside (does not yank focus away from outsideBtn)
      await user.click(trigger);
      await user.click(outsideBtn);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(reasons).toEqual(['escape', 'close-button', 'click-outside']);
      expect(outsideBtn).toHaveFocus();
    });
  });

  describe('Tooltip', () => {
    it('links aria-describedby, respects hover/focus open and close delays, and dismisses on Escape', () => {
      vi.useFakeTimers();

      render(
        <div>
          <span id="existing-hint">Existing description</span>
          <Tooltip
            id="action-tip"
            content="Save document"
            openDelay={200}
            closeDelay={100}
            focusOpenDelay={50}
            focusCloseDelay={50}
            interactive={true}
          >
            <button type="button" aria-describedby="existing-hint">
              Save Icon
            </button>
          </Tooltip>
        </div>
      );

      const trigger = screen.getByRole('button', { name: 'Save Icon' });
      expect(trigger).toHaveAttribute('aria-describedby', 'existing-hint');
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

      // Hover delay
      fireEvent.mouseEnter(trigger);
      act(() => {
        vi.advanceTimersByTime(199);
      });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveTextContent('Save document');
      expect(trigger).toHaveAttribute('aria-describedby', 'existing-hint action-tip');

      // Moving pointer into interactive tooltip cancels close timer
      fireEvent.mouseLeave(trigger);
      act(() => {
        vi.advanceTimersByTime(50);
      });
      fireEvent.mouseEnter(tooltip);
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      fireEvent.mouseLeave(tooltip);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(trigger).toHaveAttribute('aria-describedby', 'existing-hint');

      // Focus delay + Escape dismissal
      fireEvent.focus(trigger);
      act(() => {
        vi.advanceTimersByTime(50);
      });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(trigger).toHaveAttribute('aria-describedby', 'existing-hint');
    });
  });

  describe('DropdownMenu', () => {
    it('implements WAI-ARIA menu keyboard navigation, focus restoration, and dismissal', async () => {
      const user = userEvent.setup();
      const reasons: DropdownMenuCloseReason[] = [];
      const onArchive = vi.fn();
      const onLocked = vi.fn();

      render(
        <div>
          <button type="button">Outside Control</button>
          <DropdownMenu onClose={(reason) => reasons.push(reason)}>
            <MenuTrigger>
              <button type="button">Actions</button>
            </MenuTrigger>
            <MenuList>
              <MenuItem>Rename</MenuItem>
              <MenuItem disabled={true} onSelect={onLocked}>
                Transfer
              </MenuItem>
              <MenuSeparator />
              <MenuItem onSelect={onArchive}>Archive</MenuItem>
            </MenuList>
          </DropdownMenu>
        </div>
      );

      const trigger = screen.getByRole('button', { name: 'Actions' });
      const outsideBtn = screen.getByRole('button', { name: 'Outside Control' });
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      // ArrowDown on trigger opens menu and focuses first enabled item
      act(() => {
        trigger.focus();
      });
      await user.keyboard('{ArrowDown}');

      const menu = screen.getByRole('menu', { name: 'Actions' });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveAttribute('aria-controls', menu.id);

      const renameItem = within(menu).getByRole('menuitem', { name: 'Rename' });
      const transferItem = within(menu).getByRole('menuitem', { name: 'Transfer' });
      const archiveItem = within(menu).getByRole('menuitem', { name: 'Archive' });

      expect(renameItem).toHaveFocus();
      expect(transferItem).toHaveAttribute('aria-disabled', 'true');

      // ArrowDown skips disabled Transfer item and focuses Archive
      await user.keyboard('{ArrowDown}');
      expect(archiveItem).toHaveFocus();

      // Clicking disabled item does not trigger select or close menu
      await user.click(transferItem);
      expect(onLocked).not.toHaveBeenCalled();
      expect(screen.getByRole('menu')).toBeInTheDocument();

      // Enter activates Archive, closes menu, and restores focus to trigger
      act(() => {
        archiveItem.focus();
      });
      await user.keyboard('{Enter}');
      expect(onArchive).toHaveBeenCalledTimes(1);
      expect(reasons).toEqual(['select']);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();

      // Escape closes and restores focus to trigger
      await user.keyboard(' ');
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
      await user.keyboard('{Escape}');
      expect(reasons).toEqual(['select', 'escape']);
      expect(trigger).toHaveFocus();

      // Click outside closes without stealing focus back to trigger
      await user.click(trigger);
      await user.click(outsideBtn);
      expect(reasons).toEqual(['select', 'escape', 'click-outside']);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });
});
