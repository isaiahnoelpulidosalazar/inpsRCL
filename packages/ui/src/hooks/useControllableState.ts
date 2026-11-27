import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SetStateAction } from 'react';

export type SetControllableState<T> = (nextValue: SetStateAction<T>) => void;

export interface UseControllableStateProps<T> {
  /** Controlled value. When defined, the hook operates in controlled mode. */
  value?: T | undefined;
  /** Initial value used when operating in uncontrolled mode. */
  defaultValue?: T | (() => T);
  /** Callback invoked whenever the resolved value changes. */
  onChange?: (value: T) => void;
}

export type UseControllableStateReturn<T> = readonly [T, SetControllableState<T>];

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useControllableState<T>(
  props: UseControllableStateProps<T> & ({ value: T } | { defaultValue: T | (() => T) })
): UseControllableStateReturn<T>;

export function useControllableState<T = undefined>(
  props?: UseControllableStateProps<T | undefined>
): UseControllableStateReturn<T | undefined>;

export function useControllableState<T>(
  props: UseControllableStateProps<T | undefined> = {}
): UseControllableStateReturn<T | undefined> {
  const { value, defaultValue, onChange } = props;
  const isControlled = value !== undefined;

  const [uncontrolledValue, setUncontrolledValue] = useState<T | undefined>(defaultValue);
  const currentValue = isControlled ? value : uncontrolledValue;

  const uncontrolledValueRef = useRef<T | undefined>(uncontrolledValue);
  const onChangeRef = useRef(onChange);

  useIsomorphicLayoutEffect(() => {
    uncontrolledValueRef.current = uncontrolledValue;
  }, [uncontrolledValue]);

  useIsomorphicLayoutEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const setValue = useCallback<SetControllableState<T | undefined>>(
    (next) => {
      const prevValue = isControlled ? value : uncontrolledValueRef.current;
      const nextValue =
        typeof next === 'function'
          ? (next as (prevState: T | undefined) => T | undefined)(prevValue)
          : next;

      if (!Object.is(prevValue, nextValue)) {
        if (!isControlled) {
          uncontrolledValueRef.current = nextValue;
          setUncontrolledValue(nextValue);
        }
        onChangeRef.current?.(nextValue);
      }
    },
    [isControlled, value]
  );

  return [currentValue, setValue] as const;
}
