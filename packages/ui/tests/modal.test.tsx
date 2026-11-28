import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  getBodyScrollLockCount,
  type ModalCloseReason,
} from '../src/index';

describe('Modal compound component', () => {
  afterEach(() => {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    vi.restoreAllMocks();
  });

  it('renders nothing when closed and mounts into document.body via Portal when open', () => {
    const { container, rerender } = render(
      <Modal open={false} onClose={vi.fn()}>
        <ModalHeader title="Hidden Modal" />
        <ModalBody>Should not appear</ModalBody>
      </Modal>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
    expect(getBodyScrollLockCount()).toBe(0);

    rerender(
      <Modal open={true} onClose={vi.fn()}>
        <Modal.Header title="Visible Modal" subtitle="Portal rendered" />
        <Modal.Body>Dialog content</Modal.Body>
        <Modal.Footer>
          <button type="button">Done</button>
        </Modal.Footer>
      </Modal>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(container).toBeEmptyDOMElement();
    expect(document.body).toContainElement(dialog);
    expect(dialog).toHaveAccessibleName('Visible Modal');
    expect(dialog).toHaveAccessibleDescription('Portal rendered');
  });

  it('supports custom portalContainer, disablePortal, alertdialog role, and forwarded refs', () => {
    const portalTarget = document.createElement('div');
    portalTarget.setAttribute('data-testid', 'custom-portal');
    document.body.appendChild(portalTarget);

    const modalRef = createRef<HTMLDivElement>();
    const headerRef = createRef<HTMLDivElement>();
    const bodyRef = createRef<HTMLDivElement>();
    const footerRef = createRef<HTMLDivElement>();

    const { rerender, container } = render(
      <Modal open={true} role="alertdialog" portalContainer={portalTarget} ref={modalRef}>
        <ModalHeader ref={headerRef}>
          <span>Confirm Deletion</span>
        </ModalHeader>
        <ModalBody ref={bodyRef} padding="lg">
          This action is permanent.
        </ModalBody>
        <ModalFooter ref={footerRef} align="between" gap="md" wrap={false} divider={false}>
          <button type="button">Cancel</button>
          <button type="button">Delete</button>
        </ModalFooter>
      </Modal>
    );

    const alertDialog = screen.getByRole('alertdialog');
    expect(portalTarget).toContainElement(alertDialog);
    expect(alertDialog).toHaveAccessibleName('Confirm Deletion');
    expect(modalRef.current).toBe(alertDialog);
    expect(headerRef.current).toHaveClass('insrcl-modal__header');
    expect(bodyRef.current).toHaveClass('insrcl-modal__body--padding-lg');
    expect(footerRef.current).toHaveClass(
      'insrcl-modal__footer--align-between',
      'insrcl-modal__footer--gap-md'
    );
    expect(footerRef.current).not.toHaveClass('insrcl-modal__footer--wrap');
    expect(footerRef.current).not.toHaveClass('insrcl-modal__footer--divided');

    rerender(
      <Modal open={true} disablePortal={true} aria-label="Inline dialog">
        <ModalBody padding="none">Inline body</ModalBody>
      </Modal>
    );

    const inlineDialog = screen.getByRole('dialog', { name: 'Inline dialog' });
    expect(container).toContainElement(inlineDialog);

    portalTarget.remove();
  });

  it('locks body scroll while open and supports nested lock counting and opt-out', () => {
    const { rerender, unmount } = render(
      <>
        <Modal open={true}>
          <ModalHeader title="First" />
          <ModalBody>One</ModalBody>
        </Modal>
        <Modal open={true}>
          <ModalHeader title="Second" />
          <ModalBody>Two</ModalBody>
        </Modal>
      </>
    );

    expect(getBodyScrollLockCount()).toBe(2);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <>
        <Modal open={true}>
          <ModalHeader title="First" />
          <ModalBody>One</ModalBody>
        </Modal>
        <Modal open={false}>
          <ModalHeader title="Second" />
          <ModalBody>Two</ModalBody>
        </Modal>
      </>
    );

    expect(getBodyScrollLockCount()).toBe(1);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <Modal open={true} lockBodyScroll={false}>
        <ModalHeader title="Unlocked" />
        <ModalBody>Free scrolling</ModalBody>
      </Modal>
    );

    expect(getBodyScrollLockCount()).toBe(0);
    expect(document.body.style.overflow).toBe('');

    unmount();
    expect(getBodyScrollLockCount()).toBe(0);
  });

  it('traps Tab/Shift+Tab focus, honors initialFocusRef, and restores focus on close', async () => {
    const user = userEvent.setup();

    function FocusHarness() {
      const [open, setOpen] = useState(false);
      const triggerRef = useRef<HTMLButtonElement>(null);
      const nameInputRef = useRef<HTMLInputElement>(null);

      return (
        <div>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
            Launch Modal
          </button>
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            initialFocusRef={nameInputRef}
            returnFocusTo={triggerRef}
          >
            <ModalHeader title="Rename Item" />
            <ModalBody>
              <label htmlFor="item-name">Name</label>
              <input ref={nameInputRef} id="item-name" type="text" defaultValue="Draft" />
            </ModalBody>
            <ModalFooter>
              <button type="button" onClick={() => setOpen(false)}>
                Save
              </button>
            </ModalFooter>
          </Modal>
        </div>
      );
    }

    render(<FocusHarness />);

    const launchBtn = screen.getByRole('button', { name: 'Launch Modal' });
    await user.click(launchBtn);

    const dialog = screen.getByRole('dialog', { name: 'Rename Item' });
    const closeBtn = within(dialog).getByRole('button', { name: 'Close modal' });
    const input = within(dialog).getByLabelText('Name');
    const saveBtn = within(dialog).getByRole('button', { name: 'Save' });

    expect(input).toHaveFocus();

    await user.tab();
    expect(saveBtn).toHaveFocus();

    await user.tab();
    expect(closeBtn).toHaveFocus();

    await user.tab({ shift: true });
    expect(saveBtn).toHaveFocus();

    await user.click(saveBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(launchBtn).toHaveFocus();
  });

  it('dismisses via Escape, backdrop click, and header close button with accurate reasons', async () => {
    const user = userEvent.setup();
    const reasons: ModalCloseReason[] = [];
    const onOpenChange = vi.fn();

    function ControlledModal({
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
            Reopen
          </button>
          <Modal
            open={open}
            closeOnEscape={closeOnEscape}
            closeOnBackdrop={closeOnBackdrop}
            closeLabel="Dismiss dialog"
            onClose={(reason) => {
              reasons.push(reason);
              setOpen(false);
            }}
            onOpenChange={onOpenChange}
          >
            <ModalHeader title="Confirm Action" />
            <ModalBody>
              <p>Body paragraph</p>
            </ModalBody>
          </Modal>
        </>
      );
    }

    const { rerender } = render(<ControlledModal />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Dragging pointer from inside the dialog out onto the backdrop must not close.
    const dialog = screen.getByRole('dialog');
    const backdrop = dialog.parentElement as HTMLElement;
    fireEvent.mouseDown(screen.getByText('Body paragraph'));
    fireEvent.click(backdrop);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Clicking directly on backdrop closes with 'backdrop'.
    fireEvent.mouseDown(backdrop);
    fireEvent.click(backdrop);
    expect(reasons).toEqual(['backdrop']);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen and dismiss via Escape.
    await user.click(screen.getByRole('button', { name: 'Reopen' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(reasons).toEqual(['backdrop', 'escape']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen and dismiss via custom close button.
    await user.click(screen.getByRole('button', { name: 'Reopen' }));
    await user.click(screen.getByRole('button', { name: 'Dismiss dialog' }));
    expect(reasons).toEqual(['backdrop', 'escape', 'close-button']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Verify closeOnEscape={false} and closeOnBackdrop={false}.
    rerender(<ControlledModal closeOnEscape={false} closeOnBackdrop={false} />);
    await user.click(screen.getByRole('button', { name: 'Reopen' }));
    const lockedDialog = screen.getByRole('dialog');
    const lockedBackdrop = lockedDialog.parentElement as HTMLElement;

    await user.keyboard('{Escape}');
    fireEvent.mouseDown(lockedBackdrop);
    fireEvent.click(lockedBackdrop);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(reasons).toEqual(['backdrop', 'escape', 'close-button']);
  });

  it('closes only the topmost nested modal when pressing Escape', async () => {
    const user = userEvent.setup();
    const outerClose = vi.fn();
    const innerClose = vi.fn();

    function NestedHarness() {
      const [innerOpen, setInnerOpen] = useState(true);

      return (
        <Modal open={true} onClose={outerClose}>
          <ModalHeader title="Outer Modal" showCloseButton={false} divider={false} />
          <ModalBody>Outer body</ModalBody>
          <Modal
            open={innerOpen}
            onClose={(reason) => {
              innerClose(reason);
              setInnerOpen(false);
            }}
          >
            <ModalHeader title="Inner Modal" />
            <ModalBody>Inner body</ModalBody>
          </Modal>
        </Modal>
      );
    }

    render(<NestedHarness />);
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    await user.keyboard('{Escape}');
    expect(innerClose).toHaveBeenCalledWith('escape');
    expect(outerClose).not.toHaveBeenCalled();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Outer Modal' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(outerClose).toHaveBeenCalledWith('escape');
  });

  it('applies size, placement, and scrollBehavior layout modifier classes', () => {
    render(
      <Modal
        open={true}
        size="xl"
        placement="top"
        scrollBehavior="outside"
        backdropClassName="custom-backdrop"
        className="custom-dialog"
      >
        <ModalHeader title="Layout Variants" />
        <ModalBody>Scrollable outside</ModalBody>
      </Modal>
    );

    const dialog = screen.getByRole('dialog', { name: 'Layout Variants' });
    const backdrop = dialog.parentElement as HTMLElement;

    expect(backdrop).toHaveClass(
      'insrcl-modal-backdrop',
      'insrcl-modal-backdrop--placement-top',
      'insrcl-modal-backdrop--scroll-outside',
      'custom-backdrop'
    );
    expect(dialog).toHaveClass(
      'insrcl-modal',
      'insrcl-modal--size-xl',
      'insrcl-modal--scroll-outside',
      'custom-dialog'
    );
    expect(screen.getByText('Scrollable outside')).not.toHaveClass(
      'insrcl-modal__body--scroll-inside'
    );
  });
});
