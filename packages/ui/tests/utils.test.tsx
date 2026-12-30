import { render } from '@testing-library/react';
import { createRef, forwardRef, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { assignRef, cn, mergeRefs } from '../src/index';

describe('cn utility', () => {
  it('combines strings and ignores falsy values', () => {
    const isHidden = false;
    expect(cn('btn', isHidden && 'hidden', false, null, undefined, '', '  primary  ')).toBe(
      'btn primary'
    );
  });

  it('resolves conditional dictionaries, nested arrays, and finite numbers', () => {
    expect(
      cn(
        'inpsrcl-btn',
        ['size-md', ['rounded', false]],
        {
          'is-active': true,
          'is-disabled': false,
          'is-loading': null,
          'is-empty': undefined,
        },
        0,
        2
      )
    ).toBe('inpsrcl-btn size-md rounded is-active 0 2');
  });

  it('ignores non-finite numbers and empty dictionary keys', () => {
    expect(cn(Number.NaN, Number.POSITIVE_INFINITY, { '   ': true, valid: true })).toBe('valid');
  });
});

describe('mergeRefs and assignRef utilities', () => {
  it('assigns value to callback and object refs while ignoring nullish refs', () => {
    const objRef = createRef<HTMLDivElement>();
    const cbRef = vi.fn();
    const el = document.createElement('div');

    assignRef(undefined, el);
    assignRef(null, el);
    assignRef(objRef, el);
    assignRef(cbRef, el);

    expect(objRef.current).toBe(el);
    expect(cbRef).toHaveBeenCalledWith(el);
  });

  it('combines internal and forwarded refs on mount and clears on unmount', () => {
    let internalNode: HTMLButtonElement | null = null;
    const forwardedObjectRef = createRef<HTMLButtonElement>();
    const forwardedCallbackRef = vi.fn();

    const TestButton = forwardRef<HTMLButtonElement, { label: string }>(function TestButton(
      { label },
      forwardedRef
    ) {
      const internalRef = useRef<HTMLButtonElement>(null);
      return (
        <button
          type="button"
          ref={mergeRefs(
            internalRef,
            (node) => {
              internalNode = node;
            },
            forwardedRef
          )}
        >
          {label}
        </button>
      );
    });

    const { rerender, unmount } = render(<TestButton ref={forwardedObjectRef} label="Save" />);

    expect(forwardedObjectRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(internalNode).toBe(forwardedObjectRef.current);

    rerender(<TestButton ref={forwardedCallbackRef} label="Save" />);
    expect(forwardedCallbackRef).toHaveBeenCalledWith(internalNode);

    unmount();
    expect(internalNode).toBeNull();
    expect(forwardedCallbackRef).toHaveBeenLastCalledWith(null);
  });

  it('propagates React 19 ref cleanup functions when returned by callback refs', () => {
    const cleanup = vi.fn();
    const objRef = createRef<HTMLSpanElement>();
    const merged = mergeRefs<HTMLSpanElement>(objRef, () => cleanup);
    const span = document.createElement('span');

    const returnedCleanup = merged(span);
    expect(objRef.current).toBe(span);
    expect(typeof returnedCleanup).toBe('function');

    if (typeof returnedCleanup === 'function') {
      returnedCleanup();
    }
    expect(cleanup).toHaveBeenCalledTimes(1);
  });
});
