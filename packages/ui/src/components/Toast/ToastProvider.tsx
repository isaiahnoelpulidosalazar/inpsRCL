import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ToastContext,
  type ToastCloseReason,
  type ToastContextValue,
  type ToastHelperFn,
  type ToastOptions,
  type ToastPlacement,
  type ToastRecord,
  type ToastShorthandInput,
  type ToastStatus,
  type ToastUpdateOptions,
} from './ToastContext';
import { ToastViewport, type ToastViewportProps } from './ToastViewport';

export interface ToastProviderProps {
  /** Application subtree able to call `useToast()`. */
  children: ReactNode;
  /** Default auto-dismiss duration in milliseconds. Defaults to `5000`. */
  defaultDuration?: number;
  /** Maximum number of concurrently visible toasts before queuing excess items. Defaults to `5`. */
  maxVisible?: number;
  /** Screen placement for the toast stack. Defaults to `'bottom-right'`. */
  placement?: ToastPlacement;
  /** Pause auto-dismiss timer when hovering over a toast. Defaults to `true`. */
  pauseOnHover?: boolean;
  /** Pause auto-dismiss timer while focus stays inside a toast. Defaults to `true`. */
  pauseOnFocusWithin?: boolean;
  /** Automatically mount a fallback `ToastViewport` when no explicit `ToastViewport` is rendered. Defaults to `true`. */
  renderViewport?: boolean;
  /** Props forwarded to the automatic fallback `ToastViewport`. */
  viewportProps?: Omit<ToastViewportProps, 'ref' | 'isAutoViewport'>;
}

interface ToastQueueState {
  visible: ToastRecord[];
  queue: ToastRecord[];
}

interface TimerMeta {
  timeoutId: ReturnType<typeof setTimeout> | null;
  remainingMs: number;
  startedAt: number | null;
}

interface ToastStore {
  getState: () => ToastQueueState;
  subscribe: (listener: (nextState: ToastQueueState) => void) => () => void;
  setConfig: (defaultDuration: number, maxVisible: number) => void;
  clearAllTimers: () => void;
  toast: ToastHelperFn;
  dismiss: (id: string, reason?: ToastCloseReason) => void;
  dismissAll: () => void;
  update: (id: string, options: ToastUpdateOptions) => void;
  pause: (id: string) => void;
  resume: (id: string) => void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function isFiniteAutoDismissDuration(duration: number): boolean {
  return Number.isFinite(duration) && duration > 0;
}

function createToastStore(initialDuration: number, initialMaxVisible: number): ToastStore {
  let state: ToastQueueState = { visible: [], queue: [] };
  let defaultDuration = initialDuration;
  let maxVisible = Math.max(1, Math.floor(initialMaxVisible));
  let counter = 0;

  const timers = new Map<string, TimerMeta>();
  const listeners = new Set<(nextState: ToastQueueState) => void>();

  const emit = (nextState: ToastQueueState) => {
    state = nextState;
    for (const listener of listeners) {
      listener(state);
    }
  };

  const clearTimer = (id: string) => {
    const existing = timers.get(id);
    if (existing) {
      if (existing.timeoutId !== null) {
        clearTimeout(existing.timeoutId);
      }
      timers.delete(id);
    }
  };

  const startTimer = (record: ToastRecord, overrideRemaining?: number) => {
    clearTimer(record.id);

    if (!isFiniteAutoDismissDuration(record.duration)) {
      return;
    }

    const remainingMs = overrideRemaining ?? record.duration;
    if (remainingMs <= 0) {
      dismiss(record.id, 'timeout');
      return;
    }

    const meta: TimerMeta = {
      timeoutId: null,
      remainingMs,
      startedAt: Date.now(),
    };

    meta.timeoutId = setTimeout(() => {
      timers.delete(record.id);
      dismiss(record.id, 'timeout');
    }, remainingMs);

    timers.set(record.id, meta);
  };

  const promoteQueuedToasts = (visible: ToastRecord[], queue: ToastRecord[]): ToastQueueState => {
    const nextVisible = [...visible];
    const nextQueue = [...queue];

    while (nextVisible.length < maxVisible && nextQueue.length > 0) {
      const promoted = nextQueue.shift();
      if (promoted) {
        nextVisible.push(promoted);
        startTimer(promoted);
      }
    }

    return { visible: nextVisible, queue: nextQueue };
  };

  const dismiss = (id: string, reason: ToastCloseReason = 'manual') => {
    const visibleIndex = state.visible.findIndex((item) => item.id === id);
    const queueIndex = state.queue.findIndex((item) => item.id === id);

    if (visibleIndex === -1 && queueIndex === -1) {
      return;
    }

    clearTimer(id);

    let removed: ToastRecord | undefined;
    let nextVisible = state.visible;
    let nextQueue = state.queue;

    if (visibleIndex !== -1) {
      removed = state.visible[visibleIndex];
      nextVisible = state.visible.filter((item) => item.id !== id);
      const promoted = promoteQueuedToasts(nextVisible, state.queue);
      nextVisible = promoted.visible;
      nextQueue = promoted.queue;
    } else if (queueIndex !== -1) {
      removed = state.queue[queueIndex];
      nextQueue = state.queue.filter((item) => item.id !== id);
    }

    emit({ visible: nextVisible, queue: nextQueue });
    removed?.onClose?.(reason);
  };

  const dismissAll = () => {
    if (state.visible.length === 0 && state.queue.length === 0) {
      return;
    }

    const removed = [...state.visible, ...state.queue];
    for (const item of removed) {
      clearTimer(item.id);
    }

    emit({ visible: [], queue: [] });

    for (const item of removed) {
      item.onClose?.('clear');
    }
  };

  const update = (id: string, options: ToastUpdateOptions) => {
    let updatedVisibleRecord: ToastRecord | null = null;
    let foundInVisible = false;
    let foundInQueue = false;

    const nextVisible = state.visible.map((item) => {
      if (item.id !== id) {
        return item;
      }
      foundInVisible = true;
      updatedVisibleRecord = {
        ...item,
        ...options,
        id: item.id,
        duration: options.duration ?? item.duration,
        status: options.status ?? item.status,
        dismissible: options.dismissible ?? item.dismissible,
        dismissLabel: options.dismissLabel ?? item.dismissLabel,
      };
      return updatedVisibleRecord;
    });

    const nextQueue = foundInVisible
      ? state.queue
      : state.queue.map((item) => {
          if (item.id !== id) {
            return item;
          }
          foundInQueue = true;
          return {
            ...item,
            ...options,
            id: item.id,
            duration: options.duration ?? item.duration,
            status: options.status ?? item.status,
            dismissible: options.dismissible ?? item.dismissible,
            dismissLabel: options.dismissLabel ?? item.dismissLabel,
          };
        });

    if (!foundInVisible && !foundInQueue) {
      return;
    }

    emit({ visible: nextVisible, queue: nextQueue });

    if (updatedVisibleRecord && options.duration !== undefined) {
      const record: ToastRecord = updatedVisibleRecord;
      if (!record.paused) {
        startTimer(record);
      }
    }
  };

  const enqueueToast = (input: ToastOptions | string): string => {
    const options: ToastOptions = typeof input === 'string' ? { description: input } : input;
    counter += 1;
    const id = options.id ?? `insrcl-toast-${counter}`;
    const duration = options.duration ?? defaultDuration;

    const record: ToastRecord = {
      id,
      createdAt: Date.now(),
      title: options.title,
      description: options.description,
      status: options.status ?? 'info',
      duration,
      dismissible: options.dismissible ?? true,
      dismissLabel: options.dismissLabel ?? 'Dismiss notification',
      icon: options.icon,
      action: options.action,
      onClose: options.onClose,
      paused: false,
    };

    const exists =
      state.visible.some((item) => item.id === id) || state.queue.some((item) => item.id === id);

    if (exists) {
      update(id, {
        title: record.title,
        description: record.description,
        status: record.status,
        duration: record.duration,
        dismissible: record.dismissible,
        dismissLabel: record.dismissLabel,
        icon: record.icon,
        action: record.action,
        onClose: record.onClose,
      });
      return id;
    }

    if (state.visible.length < maxVisible) {
      emit({ visible: [...state.visible, record], queue: state.queue });
      startTimer(record);
    } else {
      emit({ visible: state.visible, queue: [...state.queue, record] });
    }

    return id;
  };

  const pause = (id: string) => {
    const target = state.visible.find((item) => item.id === id);
    if (!target || target.paused) {
      return;
    }

    const meta = timers.get(id);
    if (meta && meta.timeoutId !== null) {
      clearTimeout(meta.timeoutId);
      meta.timeoutId = null;
      if (meta.startedAt !== null) {
        const elapsed = Date.now() - meta.startedAt;
        meta.remainingMs = Math.max(0, meta.remainingMs - elapsed);
        meta.startedAt = null;
      }
    }

    emit({
      visible: state.visible.map((item) => (item.id === id ? { ...item, paused: true } : item)),
      queue: state.queue,
    });
  };

  const resume = (id: string) => {
    const target = state.visible.find((item) => item.id === id);
    if (!target || !target.paused) {
      return;
    }

    const resumedRecord: ToastRecord = { ...target, paused: false };
    emit({
      visible: state.visible.map((item) => (item.id === id ? resumedRecord : item)),
      queue: state.queue,
    });

    const meta = timers.get(id);
    if (meta) {
      startTimer(resumedRecord, meta.remainingMs);
    } else {
      startTimer(resumedRecord);
    }
  };

  const createWithStatus =
    (status: ToastStatus) =>
    (input: ToastShorthandInput): string => {
      const normalized: ToastOptions =
        typeof input === 'string' ? { description: input, status } : { ...input, status };
      return enqueueToast(normalized);
    };

  const toastFn: ToastHelperFn = Object.assign(
    (input: ToastOptions | string) => enqueueToast(input),
    {
      info: createWithStatus('info'),
      success: createWithStatus('success'),
      warning: createWithStatus('warning'),
      error: createWithStatus('error'),
      neutral: createWithStatus('neutral'),
    }
  );

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setConfig: (nextDuration, nextMaxVisible) => {
      defaultDuration = nextDuration;
      maxVisible = Math.max(1, Math.floor(nextMaxVisible));
    },
    clearAllTimers: () => {
      for (const meta of timers.values()) {
        if (meta.timeoutId !== null) {
          clearTimeout(meta.timeoutId);
        }
      }
      timers.clear();
    },
    toast: toastFn,
    dismiss,
    dismissAll,
    update,
    pause,
    resume,
  };
}

export function ToastProvider(props: ToastProviderProps) {
  const {
    children,
    defaultDuration = 5000,
    maxVisible = 5,
    placement = 'bottom-right',
    pauseOnHover = true,
    pauseOnFocusWithin = true,
    renderViewport = true,
    viewportProps,
  } = props;

  const safeMaxVisible = Math.max(1, Math.floor(maxVisible));

  const [store] = useState<ToastStore>(() => createToastStore(defaultDuration, safeMaxVisible));
  const [state, setState] = useState<ToastQueueState>(() => store.getState());
  const [explicitViewportCount, setExplicitViewportCount] = useState(0);

  useIsomorphicLayoutEffect(() => {
    store.setConfig(defaultDuration, safeMaxVisible);
  }, [defaultDuration, safeMaxVisible, store]);

  useIsomorphicLayoutEffect(() => {
    setState(store.getState());
    return store.subscribe(setState);
  }, [store]);

  useEffect(() => {
    return () => {
      store.clearAllTimers();
    };
  }, [store]);

  const registerViewport = useCallback(() => {
    setExplicitViewportCount((count) => count + 1);
    return () => {
      setExplicitViewportCount((count) => Math.max(0, count - 1));
    };
  }, []);

  const contextValue = useMemo<ToastContextValue>(
    () => ({
      toasts: state.visible,
      queuedToasts: state.queue,
      toast: store.toast,
      dismiss: store.dismiss,
      dismissAll: store.dismissAll,
      update: store.update,
      pause: store.pause,
      resume: store.resume,
      placement,
      maxVisible: safeMaxVisible,
      pauseOnHover,
      pauseOnFocusWithin,
      registerViewport,
    }),
    [
      pauseOnFocusWithin,
      pauseOnHover,
      placement,
      registerViewport,
      safeMaxVisible,
      state.queue,
      state.visible,
      store,
    ]
  );

  const shouldRenderFallbackViewport = renderViewport && explicitViewportCount === 0;

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {shouldRenderFallbackViewport ? (
        <ToastViewport {...viewportProps} isAutoViewport={true} />
      ) : null}
    </ToastContext.Provider>
  );
}

ToastProvider.displayName = 'ToastProvider';
