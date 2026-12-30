import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, Tooltip, type TooltipPlacement } from '../src/index';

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

describe('Tooltip component', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

  afterEach(() => {
    vi.useRealTimers();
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

  it('links aria-describedby while open, preserves existing describedby IDs, and mounts in Portal', () => {
    const tooltipRef = createRef<HTMLDivElement>();
    const triggerRef = createRef<HTMLButtonElement>();

    const { container } = render(
      <div>
        <span id="field-hint">Keyboard shortcut: Cmd+K</span>
        <Tooltip
          ref={tooltipRef}
          triggerRef={triggerRef}
          id="search-tooltip"
          content="Open command palette"
          openDelay={0}
          closeDelay={0}
        >
          <button type="button" aria-describedby="field-hint">
            Command Menu
          </button>
        </Tooltip>
      </div>
    );

    const trigger = screen.getByRole('button', { name: 'Command Menu' });
    expect(triggerRef.current).toBe(trigger);
    expect(trigger).toHaveAttribute('aria-describedby', 'field-hint');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger);

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveAttribute('id', 'search-tooltip');
    expect(tooltip).toHaveTextContent('Open command palette');
    expect(tooltip).toHaveAttribute('data-state', 'open');
    expect(tooltipRef.current).toBe(tooltip);
    expect(document.body).toContainElement(tooltip);
    expect(container).not.toContainElement(tooltip);
    expect(trigger).toHaveAttribute('aria-describedby', 'field-hint search-tooltip');

    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-describedby', 'field-hint');
  });

  it('respects configurable hover openDelay and closeDelay and supports interactive hover', () => {
    vi.useFakeTimers();

    render(
      <Tooltip content="Helpful hint" openDelay={300} closeDelay={150} interactive={true}>
        <button type="button">Hover Target</button>
      </Tooltip>
    );

    const trigger = screen.getByRole('button', { name: 'Hover Target' });

    // Moving away before openDelay cancels opening
    fireEvent.mouseEnter(trigger);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.mouseLeave(trigger);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // Hovering for full openDelay opens tooltip
    fireEvent.mouseEnter(trigger);
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Helpful hint');

    // Leaving trigger and entering interactive tooltip keeps it open
    fireEvent.mouseLeave(trigger);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.mouseEnter(tooltip);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    // Leaving tooltip closes after closeDelay
    fireEvent.mouseLeave(tooltip);
    act(() => {
      vi.advanceTimersByTime(149);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('respects focusOpenDelay, focusCloseDelay, Escape key, and closeOnClick', async () => {
    vi.useFakeTimers();

    render(
      <Tooltip
        content="Copy link"
        openDelay={400}
        closeDelay={300}
        focusOpenDelay={100}
        focusCloseDelay={50}
        closeOnClick={true}
      >
        <button type="button">Copy</button>
      </Tooltip>
    );

    const trigger = screen.getByRole('button', { name: 'Copy' });

    fireEvent.focus(trigger);
    act(() => {
      vi.advanceTimersByTime(99);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole('tooltip')).toHaveTextContent('Copy link');

    fireEvent.blur(trigger);
    act(() => {
      vi.advanceTimersByTime(49);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // Reopen via focus and dismiss immediately with Escape
    fireEvent.focus(trigger);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // Reopen and dismiss on click when closeOnClick={true}
    fireEvent.focus(trigger);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('positions across placements, flips across viewport boundaries, and renders directional arrow', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 600 });

    function PlacementHarness({
      placement,
      triggerTop = 200,
      showArrow = true,
    }: {
      placement: TooltipPlacement;
      triggerTop?: number;
      showArrow?: boolean;
    }) {
      return (
        <Tooltip
          open={true}
          content="Tooltip info"
          placement={placement}
          offset={10}
          viewportPadding={8}
          showArrow={showArrow}
          variant="light"
          size="lg"
          multiline={false}
          maxWidth={240}
        >
          <button
            type="button"
            ref={(el) => {
              if (el) {
                mockElementBox(el, { top: triggerTop, left: 300, width: 100, height: 40 });
              }
            }}
          >
            Anchored Button
          </button>
        </Tooltip>
      );
    }

    const { rerender } = render(<PlacementHarness placement="top" triggerTop={200} />);

    const tooltipEl = screen.getByRole('tooltip');
    // Mock tooltip size for layout recalculation
    mockElementBox(tooltipEl, { top: 0, left: 0, width: 140, height: 36 });
    fireEvent(window, new Event('resize'));

    // top = 200 - 10 - 36 = 154; left = 300 + (100 - 140) / 2 = 280
    expect(tooltipEl).toHaveAttribute('data-placement', 'top');
    expect(tooltipEl).toHaveAttribute('data-side', 'top');
    expect(tooltipEl).toHaveAttribute('data-flipped', 'false');
    expect(tooltipEl).toHaveStyle({
      top: '154px',
      left: '280px',
      maxWidth: '240px',
    });
    expect(tooltipEl).toHaveClass(
      'inpsrcl-tooltip',
      'inpsrcl-tooltip--variant-light',
      'inpsrcl-tooltip--size-lg',
      'inpsrcl-tooltip--nowrap'
    );

    const arrow = tooltipEl.querySelector('[data-inpsrcl-tooltip-arrow]') as HTMLElement;
    expect(arrow).toBeInTheDocument();
    expect(arrow).toHaveAttribute('data-side', 'top');
    // Anchor center X = 350; arrowLeft = 350 - 280 = 70px
    expect(arrow).toHaveStyle({ left: '70px' });

    // Move trigger near top viewport edge so 'top' flips to 'bottom' on scroll/resize
    rerender(<PlacementHarness placement="top" triggerTop={20} />);
    fireEvent(window, new Event('scroll'));
    expect(tooltipEl).toHaveAttribute('data-side', 'bottom');
    expect(tooltipEl).toHaveAttribute('data-placement', 'bottom');
    expect(tooltipEl).toHaveAttribute('data-flipped', 'true');
    // bottom = 20 + 40 = 60; + offset 10 = 70px
    expect(tooltipEl).toHaveStyle({ top: '70px' });

    // Switch to right placement without arrow
    rerender(<PlacementHarness placement="right" triggerTop={200} showArrow={false} />);
    expect(tooltipEl).toHaveAttribute('data-side', 'right');
    expect(tooltipEl.querySelector('[data-inpsrcl-tooltip-arrow]')).not.toBeInTheDocument();
    // left = 300 + 100 + 10 = 410; top = 200 + (40 - 36) / 2 = 202
    expect(tooltipEl).toHaveStyle({ left: '410px', top: '202px' });
  });

  it('supports plain-text fallback trigger, disablePortal, controlled mode, and disabled/empty states', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    const { container, rerender } = render(
      <Tooltip
        content="Plain trigger tip"
        openDelay={0}
        closeDelay={0}
        disablePortal={true}
        variant="accent"
        size="sm"
        onOpenChange={onOpenChange}
      >
        Hover Text
      </Tooltip>
    );

    const textTrigger = screen.getByText('Hover Text');
    expect(textTrigger).toHaveClass('inpsrcl-tooltip__trigger');
    expect(textTrigger).toHaveAttribute('tabindex', '0');

    await user.tab();
    expect(textTrigger).toHaveFocus();
    const inlineTooltip = screen.getByRole('tooltip');
    expect(container).toContainElement(inlineTooltip);
    expect(inlineTooltip).toHaveClass(
      'inpsrcl-tooltip--variant-accent',
      'inpsrcl-tooltip--size-sm'
    );
    expect(onOpenChange).toHaveBeenCalledWith(true);

    // Controlled mode + disabled suppresses tooltip and omits aria-describedby
    function ControlledTooltip() {
      const [open, setOpen] = useState(true);
      const btnRef = useRef<HTMLButtonElement>(null);

      return (
        <Tooltip
          open={open}
          onOpenChange={setOpen}
          content="Controlled info"
          disabled={true}
          triggerRef={btnRef}
        >
          <button type="button">Disabled Tip</button>
        </Tooltip>
      );
    }

    rerender(<ControlledTooltip />);
    const disabledTrigger = screen.getByRole('button', { name: 'Disabled Tip' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(disabledTrigger).not.toHaveAttribute('aria-describedby');

    // Empty content omits tooltip and aria-describedby
    rerender(
      <Tooltip open={true} content="">
        <button type="button">Empty Tip</button>
      </Tooltip>
    );
    const emptyTrigger = screen.getByRole('button', { name: 'Empty Tip' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(emptyTrigger).not.toHaveAttribute('aria-describedby');
  });

  it('animates enter/exit presence smoothly, detaches aria-describedby on exit, and cancels close on rapid re-hover', () => {
    vi.useFakeTimers();
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (el instanceof HTMLElement && el.classList.contains('inpsrcl-tooltip')) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration') return '120ms';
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

    render(
      <Tooltip id="motion-tip" content="Quick tip" openDelay={0} closeDelay={0} placement="top">
        <button
          type="button"
          ref={(el) => {
            if (el) {
              Object.defineProperty(el, 'getBoundingClientRect', {
                configurable: true,
                value: () => ({
                  top: 240,
                  left: 200,
                  right: 320,
                  bottom: 272,
                  width: 120,
                  height: 32,
                  x: 200,
                  y: 240,
                  toJSON: () => ({}),
                }),
              });
            }
          }}
        >
          Hover Action
        </button>
      </Tooltip>
    );

    const trigger = screen.getByRole('button', { name: 'Hover Action' });
    fireEvent.mouseEnter(trigger);

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveAttribute('data-presence', 'opening');
    expect(tooltip).toHaveAttribute('data-side', 'top');
    expect(trigger).toHaveAttribute('aria-describedby', 'motion-tip');

    act(() => {
      vi.advanceTimersByTime(16);
    });
    expect(tooltip).toHaveAttribute('data-presence', 'open');

    // Leaving trigger enters closing state, clears aria-describedby immediately, and hides from AT
    fireEvent.mouseLeave(trigger);
    expect(trigger).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    const closingEl = document.getElementById('motion-tip') as HTMLElement;
    expect(closingEl).toBeInTheDocument();
    expect(closingEl).toHaveAttribute('data-state', 'closed');
    expect(closingEl).toHaveAttribute('data-presence', 'closing');
    expect(closingEl).toHaveAttribute('aria-hidden', 'true');

    // Rapidly re-hovering cancels pending exit timer and snaps back to open
    fireEvent.mouseEnter(trigger);
    expect(closingEl).toHaveAttribute('data-state', 'open');
    expect(closingEl).toHaveAttribute('data-presence', 'open');
    expect(closingEl).not.toHaveAttribute('aria-hidden');
    expect(trigger).toHaveAttribute('aria-describedby', 'motion-tip');

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByRole('tooltip')).toBe(closingEl);

    // Leave again and allow transitionend to unmount cleanly without ghost nodes
    fireEvent.mouseLeave(trigger);
    expect(document.getElementById('motion-tip')).toHaveAttribute('data-presence', 'closing');
    const transitionEvent = new Event('transitionend', { bubbles: true }) as Event & {
      propertyName: string;
    };
    Object.defineProperty(transitionEvent, 'propertyName', { value: 'opacity' });
    act(() => {
      closingEl.dispatchEvent(transitionEvent);
    });
    expect(document.getElementById('motion-tip')).not.toBeInTheDocument();
  });

  it('bypasses exit transition under ThemeProvider reducedMotion="reduce" and enforces directional motion CSS', () => {
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (el instanceof HTMLElement && el.classList.contains('inpsrcl-tooltip')) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration') return '120ms';
            if (prop === 'animationDuration') return '0s';
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Tooltip id="reduced-tip" content="Reduced tip" openDelay={0} closeDelay={0}>
          <button type="button">Reduced Tip Trigger</button>
        </Tooltip>
      </ThemeProvider>
    );

    const trigger = screen.getByRole('button', { name: 'Reduced Tip Trigger' });
    fireEvent.mouseEnter(trigger);
    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    expect(tip).toHaveAttribute('data-presence', 'open');

    fireEvent.mouseLeave(trigger);
    expect(document.getElementById('reduced-tip')).not.toBeInTheDocument();

    const tooltipCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Tooltip/Tooltip.css'),
      'utf8'
    );
    const stylesCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/styles.css'),
      'utf8'
    );
    expect(tooltipCss).toContain('--inpsrcl-motion-duration-fast');
    expect(tooltipCss).toContain('--inpsrcl-motion-easing-enter');
    expect(tooltipCss).toContain('--inpsrcl-z-tooltip, 700');
    expect(tooltipCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(stylesCss).toContain("[data-side='top']");
    expect(stylesCss).toContain("[data-presence='closing']");
  });
});
