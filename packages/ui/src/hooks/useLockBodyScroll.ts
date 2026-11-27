import { useEffect, useLayoutEffect } from 'react';

export interface UseLockBodyScrollOptions {
  /** Whether body scroll locking is active. Defaults to `true`. */
  enabled?: boolean;
  /** Compensate for the hidden vertical scrollbar width via `padding-right`. Defaults to `true`. */
  reserveScrollBarGap?: boolean;
  /** Document instance whose `body` will be locked. Defaults to global `document`. */
  targetDocument?: Document | null;
}

interface ScrollLockState {
  count: number;
  originalOverflow: string;
  originalPaddingRight: string;
}

const scrollLockStates = new WeakMap<Document, ScrollLockState>();

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function resolveDocument(targetDocument?: Document | null): Document | null {
  if (targetDocument !== undefined) {
    return targetDocument;
  }
  return typeof document !== 'undefined' ? document : null;
}

export function getBodyScrollLockCount(targetDocument?: Document | null): number {
  const doc = resolveDocument(targetDocument);
  if (!doc) {
    return 0;
  }
  return scrollLockStates.get(doc)?.count ?? 0;
}

function acquireScrollLock(doc: Document, reserveScrollBarGap: boolean): void {
  const body = doc.body;
  if (!body) {
    return;
  }

  const existing = scrollLockStates.get(doc);
  if (existing) {
    existing.count += 1;
    return;
  }

  const originalOverflow = body.style.overflow;
  const originalPaddingRight = body.style.paddingRight;

  scrollLockStates.set(doc, {
    count: 1,
    originalOverflow,
    originalPaddingRight,
  });

  if (reserveScrollBarGap) {
    const view = doc.defaultView;
    const viewportWidth = view?.innerWidth ?? 0;
    const clientWidth = doc.documentElement?.clientWidth ?? 0;
    const scrollbarWidth = viewportWidth - clientWidth;

    if (scrollbarWidth > 0 && view) {
      const currentPadding = Number.parseFloat(view.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
  }

  body.style.overflow = 'hidden';
}

function releaseScrollLock(doc: Document): void {
  const existing = scrollLockStates.get(doc);
  if (!existing) {
    return;
  }

  existing.count -= 1;
  if (existing.count > 0) {
    return;
  }

  const body = doc.body;
  if (body) {
    body.style.overflow = existing.originalOverflow;
    body.style.paddingRight = existing.originalPaddingRight;
  }

  scrollLockStates.delete(doc);
}

export function useLockBodyScroll(
  lockedOrOptions: boolean | UseLockBodyScrollOptions = true
): void {
  const options: UseLockBodyScrollOptions =
    typeof lockedOrOptions === 'boolean' ? { enabled: lockedOrOptions } : lockedOrOptions;

  const { enabled = true, reserveScrollBarGap = true, targetDocument } = options;

  useIsomorphicLayoutEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const doc = resolveDocument(targetDocument);
    if (!doc || !doc.body) {
      return undefined;
    }

    acquireScrollLock(doc, reserveScrollBarGap);

    return () => {
      releaseScrollLock(doc);
    };
  }, [enabled, reserveScrollBarGap, targetDocument]);
}
