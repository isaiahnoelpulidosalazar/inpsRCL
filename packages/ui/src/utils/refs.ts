import type { Ref, RefCallback } from 'react';

export type PossibleRef<T> = Ref<T> | undefined;

type RefCleanup = () => void;

export function assignRef<T>(ref: PossibleRef<T>, value: T | null): RefCleanup | void {
  if (ref === null || ref === undefined) {
    return undefined;
  }

  if (typeof ref === 'function') {
    const cleanup = ref(value);
    return typeof cleanup === 'function' ? cleanup : undefined;
  }

  if (typeof ref === 'object' && 'current' in ref) {
    (ref as { current: T | null }).current = value;
  }

  return undefined;
}

export function mergeRefs<T>(...refs: ReadonlyArray<PossibleRef<T>>): RefCallback<T> {
  return (value: T | null) => {
    const cleanups: RefCleanup[] = [];

    for (const ref of refs) {
      const cleanup = assignRef(ref, value);
      if (cleanup) {
        cleanups.push(cleanup);
      }
    }

    if (cleanups.length > 0) {
      return () => {
        for (const cleanup of cleanups) {
          cleanup();
        }
      };
    }

    return undefined;
  };
}
