import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

export type PortalMountTarget = Element | DocumentFragment;

export type PortalContainer =
  PortalMountTarget | RefObject<PortalMountTarget | null> | (() => PortalMountTarget | null) | null;

export interface PortalProps {
  /** Content to render inside the portal target. */
  children: ReactNode;
  /** Target element, DocumentFragment, ref, or resolver function. Defaults to `document.body`. */
  container?: PortalContainer;
  /** When `true`, renders `children` inline instead of using `createPortal`. Defaults to `false`. */
  disabled?: boolean;
  /** Optional fallback content rendered while awaiting client mount or when `container` resolves to `null`. */
  fallback?: ReactNode;
  /** Document used for default `body` resolution. Defaults to global `document`. */
  targetDocument?: Document | null;
}

interface PortalTargetStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => PortalMountTarget | null;
  setTarget: (nextTarget: PortalMountTarget | null) => void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function getServerSnapshot(): PortalMountTarget | null {
  return null;
}

function createPortalTargetStore(): PortalTargetStore {
  let currentTarget: PortalMountTarget | null = null;
  const listeners = new Set<() => void>();

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return currentTarget;
    },
    setTarget(nextTarget) {
      if (Object.is(currentTarget, nextTarget)) {
        return;
      }
      currentTarget = nextTarget;
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

export function resolvePortalContainer(
  container?: PortalContainer,
  targetDocument?: Document | null
): PortalMountTarget | null {
  if (container === null) {
    return null;
  }

  if (container === undefined) {
    const doc =
      targetDocument === undefined
        ? typeof document !== 'undefined'
          ? document
          : null
        : targetDocument;
    return doc?.body ?? null;
  }

  if (typeof container === 'function') {
    return container() ?? null;
  }

  if (typeof container === 'object' && 'current' in container) {
    return container.current ?? null;
  }

  return container;
}

export function Portal({
  children,
  container,
  disabled = false,
  fallback = null,
  targetDocument,
}: PortalProps): ReactElement | null {
  const [store] = useState<PortalTargetStore>(() => createPortalTargetStore());

  const mountTarget = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot);

  useIsomorphicLayoutEffect(() => {
    const nextTarget = disabled ? null : resolvePortalContainer(container, targetDocument);
    store.setTarget(nextTarget);
  });

  if (disabled) {
    return <>{children}</>;
  }

  if (!mountTarget) {
    return fallback === null ? null : <>{fallback}</>;
  }

  return createPortal(children, mountTarget);
}

Portal.displayName = 'Portal';
