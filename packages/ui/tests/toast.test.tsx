import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ThemeProvider,
  ToastProvider,
  ToastViewport,
  useToast,
  type ToastCloseReason,
} from '../src/index';

describe('Toast notification system', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('throws a descriptive error when useToast is called outside ToastProvider', () => {
    function OrphanConsumer() {
      useToast();
      return null;
    }

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<OrphanConsumer />)).toThrow(
      'useToast must be used within a <ToastProvider>.'
    );
    consoleSpy.mockRestore();
  });

  it('renders notifications via Portal, supports status helpers, actions, and manual close', async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    const closeReasons: ToastCloseReason[] = [];

    function TriggerDemo() {
      const { toast, dismissAll } = useToast();
      return (
        <div>
          <button
            type="button"
            onClick={() =>
              toast.success({
                title: 'Project deployed',
                description: 'Production build is live.',
                action: {
                  label: 'Undo',
                  onClick: onUndo,
                  closeOnClick: true,
                },
                onClose: (reason) => closeReasons.push(reason),
              })
            }
          >
            Deploy
          </button>
          <button type="button" onClick={() => toast.error('Connection lost')}>
            Fail
          </button>
          <button type="button" onClick={() => dismissAll()}>
            Clear All
          </button>
        </div>
      );
    }

    const { container } = render(
      <ToastProvider defaultDuration={Infinity}>
        <TriggerDemo />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Deploy' }));
    const viewport = screen.getByRole('region', { name: 'Notifications' });
    expect(document.body).toContainElement(viewport);
    expect(container).not.toContainElement(viewport);

    const statusToast = within(viewport).getByRole('status');
    expect(statusToast).toHaveAttribute('data-status', 'success');
    expect(within(statusToast).getByText('Project deployed')).toBeInTheDocument();
    expect(within(statusToast).getByText('Production build is live.')).toBeInTheDocument();

    // Action with closeOnClick: true invokes callback and dismisses toast
    await user.click(within(statusToast).getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(closeReasons).toEqual(['manual']);
    expect(within(viewport).queryByRole('status')).not.toBeInTheDocument();

    // Error shorthand renders assertive role="alert" and supports manual dismiss button
    await user.click(screen.getByRole('button', { name: 'Fail' }));
    const alertToast = within(viewport).getByRole('alert');
    expect(alertToast).toHaveAttribute('data-status', 'error');
    expect(within(alertToast).getByText('Connection lost')).toBeInTheDocument();

    await user.click(within(alertToast).getByRole('button', { name: 'Dismiss notification' }));
    expect(within(viewport).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('auto-dismisses after duration and pauses/resumes timer on hover', () => {
    vi.useFakeTimers();
    const reasons: ToastCloseReason[] = [];

    function TimerDemo() {
      const { toast } = useToast();
      return (
        <button
          type="button"
          onClick={() =>
            toast({
              title: 'Autosaved',
              duration: 3000,
              onClose: (reason) => reasons.push(reason),
            })
          }
        >
          Trigger Autosave
        </button>
      );
    }

    render(
      <ToastProvider>
        <TimerDemo />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Autosave' }));
    const toastEl = screen.getByRole('status');

    // Advance partway (1800ms of 3000ms)
    act(() => {
      vi.advanceTimersByTime(1800);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Hover pauses timer
    fireEvent.mouseEnter(toastEl);
    expect(toastEl).toHaveAttribute('data-paused', 'true');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Mouse leave resumes remaining ~1200ms
    fireEvent.mouseLeave(toastEl);
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(reasons).toEqual(['timeout']);
  });

  it('queues notifications beyond maxVisible and promotes FIFO without premature expiration', () => {
    vi.useFakeTimers();

    function QueueDemo() {
      const { toast, toasts, queuedToasts, dismissAll } = useToast();
      return (
        <div>
          <span data-testid="counts">{`${toasts.length}:${queuedToasts.length}`}</span>
          <button
            type="button"
            onClick={() => {
              toast({ id: 't1', title: 'Toast 1', duration: 2000 });
              toast({ id: 't2', title: 'Toast 2', duration: 2000 });
              toast({ id: 't3', title: 'Toast 3', duration: 2000 });
              toast({ id: 't4', title: 'Toast 4', duration: 2000 });
            }}
          >
            Enqueue 4
          </button>
          <button type="button" onClick={() => dismissAll()}>
            Dismiss All
          </button>
        </div>
      );
    }

    render(
      <ToastProvider maxVisible={2}>
        <QueueDemo />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Enqueue 4' }));
    expect(screen.getByTestId('counts')).toHaveTextContent('2:2');
    expect(screen.getByText('Toast 1')).toBeInTheDocument();
    expect(screen.getByText('Toast 2')).toBeInTheDocument();
    expect(screen.queryByText('Toast 3')).not.toBeInTheDocument();

    // Manual close of Toast 1 promotes Toast 3 immediately and starts Toast 3's fresh 2000ms timer
    const toast1Close = within(screen.getByText('Toast 1').closest('[role="status"]')!).getByRole(
      'button',
      { name: 'Dismiss notification' }
    );
    fireEvent.click(toast1Close);

    expect(screen.getByTestId('counts')).toHaveTextContent('2:1');
    expect(screen.queryByText('Toast 1')).not.toBeInTheDocument();
    expect(screen.getByText('Toast 2')).toBeInTheDocument();
    expect(screen.getByText('Toast 3')).toBeInTheDocument();
    expect(screen.queryByText('Toast 4')).not.toBeInTheDocument();

    // Advancing 2000ms auto-dismisses Toast 2 and Toast 3, promoting Toast 4
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByTestId('counts')).toHaveTextContent('1:0');
    expect(screen.getByText('Toast 4')).toBeInTheDocument();

    // dismissAll clears remaining toasts
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss All' }));
    expect(screen.getByTestId('counts')).toHaveTextContent('0:0');
    expect(screen.queryByText('Toast 4')).not.toBeInTheDocument();
  });

  it('supports explicit ToastViewport placement, disablePortal, ref forwarding, and toast update()', async () => {
    const user = userEvent.setup();
    const viewportRef = createRef<HTMLDivElement>();

    function UpdateDemo() {
      const { toast, update } = useToast();
      return (
        <div>
          <button
            type="button"
            onClick={() =>
              toast({
                id: 'upload',
                status: 'info',
                title: 'Uploading file...',
                duration: Infinity,
              })
            }
          >
            Start Upload
          </button>
          <button
            type="button"
            onClick={() =>
              update('upload', {
                status: 'success',
                title: 'Upload complete',
                description: 'report.pdf is ready',
              })
            }
          >
            Finish Upload
          </button>
        </div>
      );
    }

    const { container } = render(
      <ToastProvider placement="top-right">
        <UpdateDemo />
        <ToastViewport ref={viewportRef} placement="top-center" disablePortal={true} />
      </ToastProvider>
    );

    const viewports = screen.getAllByRole('region', { name: 'Notifications' });
    expect(viewports).toHaveLength(1);
    expect(viewportRef.current).toBe(viewports[0]);
    expect(container).toContainElement(viewports[0]);
    expect(viewports[0]).toHaveAttribute('data-placement', 'top-center');
    expect(viewports[0]).toHaveClass('inpsrcl-toast-viewport--top-center');

    await user.click(screen.getByRole('button', { name: 'Start Upload' }));
    expect(screen.getByText('Uploading file...')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Finish Upload' }));
    expect(screen.queryByText('Uploading file...')).not.toBeInTheDocument();
    expect(screen.getByText('Upload complete')).toBeInTheDocument();
    expect(screen.getByText('report.pdf is ready')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveAttribute('data-status', 'success');
  });

  it('animates stacked toast exit without ghost elements, rescues re-triggered IDs, and prevents pointer blocks while closing', () => {
    vi.useFakeTimers();

    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (
        el instanceof HTMLElement &&
        (el.classList.contains('inpsrcl-toast-slot') || el.classList.contains('inpsrcl-toast'))
      ) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration' || prop === 'animationDuration') return '160ms';
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    function StackExitHarness() {
      const { toast, dismiss } = useToast();
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              toast({ id: 'first', title: 'First Notice', duration: Infinity });
              toast({ id: 'second', title: 'Second Notice', duration: Infinity });
            }}
          >
            Push Two
          </button>
          <button type="button" onClick={() => dismiss('first')}>
            Dismiss First
          </button>
          <button
            type="button"
            onClick={() => toast({ id: 'second', title: 'Second Rescued', duration: Infinity })}
          >
            Rescue Second
          </button>
          <button type="button" onClick={() => dismiss('second')}>
            Dismiss Second
          </button>
        </div>
      );
    }

    render(
      <ToastProvider>
        <StackExitHarness />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Push Two' }));
    const viewport = screen.getByRole('region', { name: 'Notifications' });
    expect(within(viewport).getAllByRole('status')).toHaveLength(2);

    // Dismiss First: slot enters closing state, disables controls & ARIA role, Second stays interactive
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss First' }));
    const firstSlot = viewport.querySelector('[data-toast-slot-id="first"]') as HTMLElement;
    const firstCard = firstSlot.querySelector('.inpsrcl-toast') as HTMLElement;
    expect(firstSlot).toHaveAttribute('data-state', 'closing');
    expect(firstCard).toHaveAttribute('aria-hidden', 'true');
    expect(firstCard).not.toHaveAttribute('role');
    expect(
      within(firstSlot).getByRole('button', { name: 'Dismiss notification', hidden: true })
    ).toBeDisabled();
    expect(within(viewport).getAllByRole('status')).toHaveLength(1);

    // Safety timer completes removal cleanly (no ghost nodes)
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(viewport.querySelector('[data-toast-slot-id="first"]')).toBeNull();
    expect(screen.queryByText('First Notice')).not.toBeInTheDocument();

    // Dismiss Second, then re-trigger same ID mid-exit to rescue it cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Second' }));
    const secondSlot = viewport.querySelector('[data-toast-slot-id="second"]') as HTMLElement;
    expect(secondSlot).toHaveAttribute('data-state', 'closing');

    fireEvent.click(screen.getByRole('button', { name: 'Rescue Second' }));
    expect(secondSlot).toHaveAttribute('data-state', 'open');
    expect(screen.getByText('Second Rescued')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByText('Second Rescued')).toBeInTheDocument();

    vi.restoreAllMocks();
  });

  it('removes dismissed toasts immediately under reducedMotion="reduce" and enforces Toast.css tokens', () => {
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (
        el instanceof HTMLElement &&
        (el.classList.contains('inpsrcl-toast-slot') || el.classList.contains('inpsrcl-toast'))
      ) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration' || prop === 'animationDuration') return '160ms';
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    function ReducedToastHarness() {
      const { toast, dismiss } = useToast();
      return (
        <div>
          <button
            type="button"
            onClick={() => toast({ id: 'r1', title: 'Instant Close', duration: Infinity })}
          >
            Show
          </button>
          <button type="button" onClick={() => dismiss('r1')}>
            Close
          </button>
        </div>
      );
    }

    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <ToastProvider>
          <ReducedToastHarness />
          <ToastViewport disablePortal={true} />
        </ToastProvider>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByText('Instant Close')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Instant Close')).not.toBeInTheDocument();

    const toastCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Toast/Toast.css'),
      'utf8'
    );
    expect(toastCss).toContain(".inpsrcl-toast-slot[data-state='closing']");
    expect(toastCss).toContain('pointer-events: none');
    expect(toastCss).toContain('--inpsrcl-toast-slide-y');
    expect(toastCss).toContain('--inpsrcl-motion-duration-normal');
    expect(toastCss).toContain('--inpsrcl-motion-easing-enter');
    expect(toastCss).toContain('--inpsrcl-motion-easing-exit');
    expect(toastCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-toast-slot");
    expect(toastCss).toContain('@media (prefers-reduced-motion: reduce)');

    vi.restoreAllMocks();
  });
});
