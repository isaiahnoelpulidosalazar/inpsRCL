import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';

export type ToastStatus = 'info' | 'success' | 'warning' | 'error' | 'neutral';

export type ToastPlacement =
  'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export type ToastCloseReason = 'timeout' | 'manual' | 'programmatic' | 'clear';

export interface ToastAction {
  /** Button label rendered inside the toast action slot. */
  label: ReactNode;
  /** Click handler invoked when the action button is pressed. */
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Automatically close the toast after invoking `onClick` (unless `defaultPrevented`). Defaults to `false`. */
  closeOnClick?: boolean;
}

export interface ToastOptions {
  /** Optional deterministic identifier. Updating an existing ID modifies that toast in place. */
  id?: string;
  /** Primary notification heading. */
  title?: ReactNode;
  /** Secondary notification message. */
  description?: ReactNode;
  /** Semantic status tone. Defaults to `'info'`. */
  status?: ToastStatus;
  /** Auto-dismiss delay in milliseconds. Use `Infinity` or `<= 0` to keep open until manually closed. */
  duration?: number;
  /** Show a manual close button. Defaults to `true`. */
  dismissible?: boolean;
  /** Accessible `aria-label` for the close button. Defaults to `'Dismiss notification'`. */
  dismissLabel?: string;
  /** Custom leading icon element, or `false`/`null` to suppress the default status icon. */
  icon?: ReactNode | false;
  /** Optional action button config or custom ReactNode slot. */
  action?: ToastAction | ReactNode;
  /** Callback invoked when the toast closes, receiving the dismissal reason. */
  onClose?: (reason: ToastCloseReason) => void;
}

export type ToastUpdateOptions = Partial<Omit<ToastOptions, 'id'>>;

export interface ToastRecord {
  id: string;
  createdAt: number;
  title?: ReactNode;
  description?: ReactNode;
  status: ToastStatus;
  duration: number;
  dismissible: boolean;
  dismissLabel: string;
  icon?: ReactNode | false;
  action?: ToastAction | ReactNode;
  onClose?: (reason: ToastCloseReason) => void;
  paused: boolean;
}

export type ToastShorthandInput = Omit<ToastOptions, 'status'> | string;

export interface ToastHelperFn {
  (options: ToastOptions | string): string;
  info: (options: ToastShorthandInput) => string;
  success: (options: ToastShorthandInput) => string;
  warning: (options: ToastShorthandInput) => string;
  error: (options: ToastShorthandInput) => string;
  neutral: (options: ToastShorthandInput) => string;
}

export interface ToastContextValue {
  /** Currently visible toasts rendered in `ToastViewport`. */
  toasts: readonly ToastRecord[];
  /** Pending toasts waiting in the FIFO queue until a visible slot opens. */
  queuedToasts: readonly ToastRecord[];
  /** Enqueue or immediately display a notification, returning its ID. */
  toast: ToastHelperFn;
  /** Dismiss a specific toast by ID (from visible list or queue). */
  dismiss: (id: string, reason?: ToastCloseReason) => void;
  /** Dismiss all visible and queued toasts. */
  dismissAll: () => void;
  /** Update properties of an existing visible or queued toast. */
  update: (id: string, options: ToastUpdateOptions) => void;
  /** Pause auto-dismiss timer for a visible toast. */
  pause: (id: string) => void;
  /** Resume auto-dismiss timer for a visible toast. */
  resume: (id: string) => void;
  /** Default viewport placement configured on `ToastProvider`. */
  placement: ToastPlacement;
  /** Maximum number of simultaneously visible toasts before queuing. */
  maxVisible: number;
  /** Pause auto-dismiss timers while pointer hovers a toast. */
  pauseOnHover: boolean;
  /** Pause auto-dismiss timers while focus is inside a toast. */
  pauseOnFocusWithin: boolean;
  /** Internal registration hook used by explicit `ToastViewport` instances. */
  registerViewport: () => () => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a <ToastProvider>.');
  }
  return context;
}
