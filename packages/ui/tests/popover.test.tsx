import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTrigger,
  ThemeProvider,
  computePopoverPosition,
  type PopoverCloseReason,
  type PopoverPlacement,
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

describe('Popover component', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

  afterEach(() => {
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

  it('manages ARIA expanded/controls attributes and renders compound parts into Portal', async () => {
    const user = userEvent.setup();
    const triggerRef = createRef<HTMLButtonElement>();
    const contentRef = createRef<HTMLDivElement>();
    const headerRef = createRef<HTMLDivElement>();
    const bodyRef = createRef<HTMLDivElement>();
    const footerRef = createRef<HTMLDivElement>();

    const { container } = render(
      <Popover id="account-popover">
        <PopoverTrigger ref={triggerRef}>
          <button type="button">Account Menu</button>
        </PopoverTrigger>
        <PopoverContent ref={contentRef} size="md" className="custom-popover">
          <PopoverHeader
            ref={headerRef}
            title="Workspace Settings"
            subtitle="Manage active billing preferences"
            showCloseButton={true}
          />
          <PopoverBody ref={bodyRef} padding="lg">
            <p>Plan: Team Pro</p>
          </PopoverBody>
          <PopoverFooter ref={footerRef} align="between" gap="md">
            <button type="button">Upgrade</button>
          </PopoverFooter>
        </PopoverContent>
      </Popover>
    );

    const trigger = screen.getByRole('button', { name: 'Account Menu' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).not.toHaveAttribute('aria-controls');
    expect(trigger).toHaveAttribute('data-state', 'closed');
    expect(triggerRef.current).toBe(trigger);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Workspace Settings' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', dialog.id);
    expect(trigger).toHaveAttribute('data-state', 'open');
    expect(dialog).toHaveAttribute('data-state', 'open');
    expect(dialog).toHaveAccessibleDescription('Manage active billing preferences');
    expect(dialog).toHaveClass('inpsrcl-popover', 'inpsrcl-popover--size-md', 'custom-popover');
    expect(document.body).toContainElement(dialog);
    expect(container).not.toContainElement(dialog);

    expect(contentRef.current).toBe(dialog);
    expect(headerRef.current).toHaveClass('inpsrcl-popover__header');
    expect(bodyRef.current).toHaveClass('inpsrcl-popover__body--padding-lg');
    expect(footerRef.current).toHaveClass(
      'inpsrcl-popover__footer--align-between',
      'inpsrcl-popover__footer--gap-md'
    );

    // Clicking trigger again toggles closed cleanly without double-toggling.
    await user.click(trigger);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).not.toHaveAttribute('aria-controls');
  });

  it('supports shorthand trigger prop, asChild={false}, disablePortal, and disabled state', async () => {
    const user = userEvent.setup();

    const { container, unmount } = render(
      <Popover trigger={<span>Quick Actions</span>} disablePortal={true} defaultOpen={false}>
        <Popover.Body>Action body</Popover.Body>
      </Popover>
    );

    const spanTrigger = screen.getByText('Quick Actions');
    await user.click(spanTrigger);
    const dialog = screen.getByRole('dialog');
    expect(container).toContainElement(dialog);
    expect(within(dialog).getByText('Action body')).toBeInTheDocument();

    unmount();

    render(
      <Popover disabled={true}>
        <Popover.Trigger asChild={false}>Disabled Trigger</Popover.Trigger>
        <Popover.Content>
          <Popover.Body>Never visible</Popover.Body>
        </Popover.Content>
      </Popover>
    );

    const disabledBtn = screen.getByRole('button', { name: 'Disabled Trigger' });
    expect(disabledBtn).toBeDisabled();
    expect(disabledBtn).toHaveClass('inpsrcl-popover__trigger');
    await user.click(disabledBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('positions relative to trigger/anchor, honors offset, matchAnchorWidth, showArrow, and scroll/resize', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });

    function PositionedPopoverHarness({
      placement = 'bottom-start',
      matchAnchorWidth = false,
      showArrow = false,
    }: {
      placement?: PopoverPlacement;
      matchAnchorWidth?: boolean;
      showArrow?: boolean;
    }) {
      const [anchorTop, setAnchorTop] = useState(120);

      return (
        <div>
          <button type="button" onClick={() => setAnchorTop(180)}>
            Move Anchor
          </button>
          <Popover
            open={true}
            placement={placement}
            offset={10}
            matchAnchorWidth={matchAnchorWidth}
            showArrow={showArrow}
          >
            <Popover.Trigger>
              <button
                type="button"
                ref={(el) => {
                  if (el) {
                    mockElementBox(el, { top: anchorTop, left: 200, width: 140, height: 40 });
                  }
                }}
              >
                Anchor Trigger
              </button>
            </Popover.Trigger>
            <Popover.Content
              aria-label="Anchored popover"
              ref={(el) => {
                if (el) {
                  mockElementBox(el, { top: 0, left: 0, width: 220, height: 100 });
                }
              }}
            >
              <Popover.Body>Anchored body</Popover.Body>
            </Popover.Content>
          </Popover>
        </div>
      );
    }

    const { rerender } = render(
      <PositionedPopoverHarness placement="bottom-start" matchAnchorWidth={true} showArrow={true} />
    );

    const popover = screen.getByRole('dialog', { name: 'Anchored popover' });
    // Anchor bottom = 120 + 40 = 160; + offset 10 = 170px top; bottom-start -> left 200px
    expect(popover).toHaveStyle({
      top: '170px',
      left: '200px',
      minWidth: '140px',
    });
    expect(popover).toHaveAttribute('data-placement', 'bottom-start');
    expect(popover).toHaveAttribute('data-side', 'bottom');
    expect(popover).toHaveAttribute('data-flipped', 'false');

    const arrow = popover.querySelector('[data-inpsrcl-popover-arrow]') as HTMLElement;
    expect(arrow).toBeInTheDocument();
    expect(arrow).toHaveAttribute('data-side', 'bottom');
    // Anchor center X = 200 + 70 = 270; arrowLeft = 270 - 200 = 70px
    expect(arrow).toHaveStyle({ left: '70px' });

    // Trigger reposition on scroll after updating anchor geometry
    const triggerBtn = screen.getByRole('button', { name: 'Anchor Trigger' });
    mockElementBox(triggerBtn, { top: 240, left: 260, width: 140, height: 40 });
    fireEvent(window, new Event('scroll'));

    expect(popover).toHaveStyle({
      top: '290px',
      left: '260px',
    });

    // Switch placement to right and trigger resize
    rerender(<PositionedPopoverHarness placement="right" />);
    fireEvent(window, new Event('resize'));
    expect(popover).toHaveAttribute('data-placement', 'right');
    // Anchor right = 200 + 140 = 340 + offset 10 = 350; top = 120 + (40 - 100) / 2 = 90
    expect(popover).toHaveStyle({
      left: '350px',
      top: '90px',
    });
  });

  it('flips across viewport boundaries and shifts along cross-axis to stay within viewportPadding', () => {
    // Unit verification for all 4 flip directions + cross-axis clamping + flip={false}
    const flippedBottomToTop = computePopoverPosition({
      anchorRect: { top: 500, left: 100, right: 200, bottom: 540, width: 100, height: 40 },
      floatingSize: { width: 180, height: 150 },
      viewport: { width: 800, height: 600 },
      placement: 'bottom-start',
      offset: 8,
      viewportPadding: 12,
    });
    expect(flippedBottomToTop.side).toBe('top');
    expect(flippedBottomToTop.placement).toBe('top-start');
    expect(flippedBottomToTop.flipped).toBe(true);
    expect(flippedBottomToTop.top).toBe(500 - 8 - 150);

    const flippedRightToLeft = computePopoverPosition({
      anchorRect: { top: 200, left: 680, right: 760, bottom: 240, width: 80, height: 40 },
      floatingSize: { width: 200, height: 100 },
      viewport: { width: 800, height: 600 },
      placement: 'right',
      offset: 8,
      viewportPadding: 8,
    });
    expect(flippedRightToLeft.side).toBe('left');
    expect(flippedRightToLeft.flipped).toBe(true);
    expect(flippedRightToLeft.left).toBe(680 - 8 - 200);

    const shiftedEnd = computePopoverPosition({
      anchorRect: { top: 100, left: 720, right: 790, bottom: 140, width: 70, height: 40 },
      floatingSize: { width: 200, height: 120 },
      viewport: { width: 800, height: 600 },
      placement: 'bottom',
      offset: 8,
      viewportPadding: 10,
      shift: true,
    });
    expect(shiftedEnd.left).toBe(800 - 200 - 10);

    const unflipped = computePopoverPosition({
      anchorRect: { top: 500, left: 100, right: 200, bottom: 540, width: 100, height: 40 },
      floatingSize: { width: 180, height: 150 },
      viewport: { width: 800, height: 600 },
      placement: 'bottom',
      offset: 8,
      flip: false,
      shift: false,
    });
    expect(unflipped.side).toBe('bottom');
    expect(unflipped.flipped).toBe(false);
    expect(unflipped.top).toBe(548);

    // Live DOM integration test: bottom placement flips to top near bottom viewport edge
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });

    render(
      <Popover open={true} placement="bottom" offset={8} viewportPadding={8}>
        <Popover.Trigger>
          <button
            type="button"
            ref={(el) => {
              if (el) {
                mockElementBox(el, { top: 340, left: 420, width: 60, height: 36 });
              }
            }}
          >
            Near Bottom Right
          </button>
        </Popover.Trigger>
        <Popover.Content
          aria-label="Flipped popover"
          ref={(el) => {
            if (el) {
              mockElementBox(el, { top: 0, left: 0, width: 160, height: 120 });
            }
          }}
        >
          <Popover.Body>Flipped content</Popover.Body>
        </Popover.Content>
      </Popover>
    );

    const flippedDialog = screen.getByRole('dialog', { name: 'Flipped popover' });
    expect(flippedDialog).toHaveAttribute('data-side', 'top');
    expect(flippedDialog).toHaveAttribute('data-placement', 'top');
    expect(flippedDialog).toHaveAttribute('data-flipped', 'true');
    // top = 340 - 8 - 120 = 212; shifted left = 500 - 160 - 8 = 332
    expect(flippedDialog).toHaveStyle({
      top: '212px',
      left: '332px',
    });
  });

  it('dismisses on click outside, Escape key, and header close button with accurate reasons', async () => {
    const user = userEvent.setup();
    const reasons: PopoverCloseReason[] = [];
    const onOpenChange = vi.fn();

    function ControlledPopoverHarness({
      closeOnEscape = true,
      closeOnClickOutside = true,
    }: {
      closeOnEscape?: boolean;
      closeOnClickOutside?: boolean;
    }) {
      const [open, setOpen] = useState(false);

      return (
        <div>
          <button type="button">Outside Element</button>
          <Popover
            open={open}
            closeOnEscape={closeOnEscape}
            closeOnClickOutside={closeOnClickOutside}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
            onClose={(reason) => reasons.push(reason)}
          >
            <Popover.Trigger>
              <button type="button">Toggle Popover</button>
            </Popover.Trigger>
            <Popover.Content>
              <Popover.Header title="Filters" showCloseButton={true} closeLabel="Dismiss filters" />
              <Popover.Body>
                <button type="button">Inner Button</button>
              </Popover.Body>
            </Popover.Content>
          </Popover>
        </div>
      );
    }

    const { rerender } = render(<ControlledPopoverHarness />);
    const trigger = screen.getByRole('button', { name: 'Toggle Popover' });
    const outsideBtn = screen.getByRole('button', { name: 'Outside Element' });

    // Open and click inside: stays open
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Inner Button' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Click outside: dismisses with 'click-outside' without yanking focus back to trigger
    await user.click(outsideBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(reasons).toEqual(['click-outside']);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    // Reopen and press Escape: dismisses with 'escape' and restores focus to trigger
    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(reasons).toEqual(['click-outside', 'escape']);
    expect(trigger).toHaveFocus();

    // Reopen and click header close button: dismisses with 'close-button' and restores focus to trigger
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Dismiss filters' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(reasons).toEqual(['click-outside', 'escape', 'close-button']);
    expect(trigger).toHaveFocus();

    // Verify closeOnEscape={false} and closeOnClickOutside={false}
    rerender(<ControlledPopoverHarness closeOnEscape={false} closeOnClickOutside={false} />);
    await user.click(trigger);
    await user.keyboard('{Escape}');
    await user.click(outsideBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(reasons).toEqual(['click-outside', 'escape', 'close-button']);
  });

  it('honors initialFocusRef, optional trapFocus cycling, and custom anchorRef', async () => {
    const user = userEvent.setup();

    function FocusPopoverHarness() {
      const anchorRef = useRef<HTMLDivElement>(null);
      const inputRef = useRef<HTMLInputElement>(null);

      return (
        <div>
          <div
            ref={(el) => {
              anchorRef.current = el;
              if (el) {
                mockElementBox(el, { top: 40, left: 80, width: 120, height: 24 });
              }
            }}
          >
            Custom Anchor
          </div>
          <Popover anchorRef={anchorRef} initialFocusRef={inputRef} trapFocus={true} modal={true}>
            <Popover.Trigger>
              <button type="button">Edit Label</button>
            </Popover.Trigger>
            <Popover.Content>
              <Popover.Header title="Rename Item" showCloseButton={true} />
              <Popover.Body>
                <label htmlFor="popover-name-input">Item Name</label>
                <input ref={inputRef} id="popover-name-input" type="text" />
              </Popover.Body>
              <Popover.Footer>
                <button type="button">Save</button>
              </Popover.Footer>
            </Popover.Content>
          </Popover>
        </div>
      );
    }

    render(<FocusPopoverHarness />);

    const trigger = screen.getByRole('button', { name: 'Edit Label' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Rename Item' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    // Positioned against anchorRef (bottom = 40 + 24 = 64 + default offset 8 = 72)
    expect(dialog).toHaveStyle({ top: '72px' });

    const closeBtn = within(dialog).getByRole('button', { name: 'Close popover' });
    const nameInput = within(dialog).getByLabelText('Item Name');
    const saveBtn = within(dialog).getByRole('button', { name: 'Save' });

    expect(nameInput).toHaveFocus();

    await user.tab();
    expect(saveBtn).toHaveFocus();

    await user.tab();
    expect(closeBtn).toHaveFocus();

    await user.tab({ shift: true });
    expect(saveBtn).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('preserves position and restores focus immediately during exit transition, cancels close on re-open, and supports reduced motion', () => {
    vi.useFakeTimers();
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (el instanceof HTMLElement && el.classList.contains('inpsrcl-popover')) {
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
    render(
      <Popover id="motion-popover" placement="bottom" onClose={onClose}>
        <PopoverTrigger>
          <button
            type="button"
            ref={(el) => {
              if (el) {
                mockElementBox(el, { top: 100, left: 150, width: 100, height: 32 });
              }
            }}
          >
            Details
          </button>
        </PopoverTrigger>
        <PopoverContent
          ref={(el) => {
            if (el) {
              mockElementBox(el, { top: 0, left: 0, width: 180, height: 90 });
            }
          }}
        >
          <PopoverHeader title="Details" showCloseButton={true} />
          <PopoverBody>Popover details</PopoverBody>
        </PopoverContent>
      </Popover>
    );

    const trigger = screen.getByRole('button', { name: 'Details' });
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Details' });
    expect(dialog).toHaveAttribute('data-presence', 'opening');
    expect(dialog).toHaveAttribute('data-side', 'bottom');
    // bottom = 100 + 32 + default offset 8 = 140px
    expect(dialog).toHaveStyle({ top: '140px' });

    act(() => {
      vi.advanceTimersByTime(16);
    });
    expect(dialog).toHaveAttribute('data-presence', 'open');

    // Escape closes logically, restores focus to trigger immediately, and preserves coordinates while closing
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const closingEl = document.getElementById('motion-popover-content') as HTMLElement;
    expect(closingEl).toHaveAttribute('data-presence', 'closing');
    expect(closingEl).toHaveAttribute('aria-hidden', 'true');
    expect(closingEl).toHaveStyle({ top: '140px' });

    // Rapid re-open via trigger cancels exit timeout cleanly
    fireEvent.click(trigger);
    expect(closingEl).toHaveAttribute('data-presence', 'open');
    expect(closingEl).not.toHaveAttribute('aria-hidden');
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('dialog', { name: 'Details' })).toBe(closingEl);

    // Close via header close button and verify safety timer unmounts without ghost DOM nodes
    fireEvent.click(within(closingEl).getByRole('button', { name: 'Close popover' }));
    expect(trigger).toHaveFocus();
    expect(document.getElementById('motion-popover-content')).toHaveAttribute(
      'data-presence',
      'closing'
    );
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(document.getElementById('motion-popover-content')).not.toBeInTheDocument();

    // Reduced-motion mode unmounts synchronously
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Popover id="reduced-popover" defaultOpen={true}>
          <PopoverTrigger>
            <button type="button">Reduced Trigger</button>
          </PopoverTrigger>
          <PopoverContent>
            <PopoverBody>Reduced Body</PopoverBody>
          </PopoverContent>
        </Popover>
      </ThemeProvider>
    );
    const reducedEl = screen.getByRole('dialog');
    expect(reducedEl).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.getElementById('reduced-popover-content')).not.toBeInTheDocument();

    const popoverCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Popover/Popover.css'),
      'utf8'
    );
    expect(popoverCss).toContain('--inpsrcl-motion-duration-normal');
    expect(popoverCss).toContain('--inpsrcl-motion-duration-fast');
    expect(popoverCss).toContain('--inpsrcl-z-popover, 500');
    expect(popoverCss).toContain('color-mix');
    expect(popoverCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
