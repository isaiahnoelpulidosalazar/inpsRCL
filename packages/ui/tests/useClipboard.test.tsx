import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useClipboard } from '../src/index';

describe('useClipboard', () => {
  const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalClipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor);
    } else {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  function mockClipboard(writeText: (text: string) => Promise<void>) {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  }

  it('copies text via navigator.clipboard.writeText and resets copied after configurable timeout', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const onCopy = vi.fn();
    mockClipboard(writeText);

    const { result } = renderHook(() => useClipboard({ timeout: 1500, onCopy }));

    expect(result.current.copied).toBe(false);
    expect(result.current.value).toBeNull();
    expect(result.current.error).toBeNull();

    let success = false;
    await act(async () => {
      success = await result.current.copy('npm install inpsrcl');
    });

    expect(success).toBe(true);
    expect(writeText).toHaveBeenCalledWith('npm install inpsrcl');
    expect(onCopy).toHaveBeenCalledWith('npm install inpsrcl');
    expect(result.current.copied).toBe(true);
    expect(result.current.value).toBe('npm install inpsrcl');
    expect(result.current.error).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1499);
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.copied).toBe(false);
    expect(result.current.value).toBe('npm install inpsrcl');
  });

  it('captures error state when navigator.clipboard.writeText rejects', async () => {
    const permissionError = new Error('Clipboard permission denied');
    const writeText = vi.fn().mockRejectedValue(permissionError);
    const onError = vi.fn();
    mockClipboard(writeText);

    const { result } = renderHook(() => useClipboard({ onError }));

    let success = true;
    await act(async () => {
      success = await result.current.copy('secret');
    });

    expect(success).toBe(false);
    expect(result.current.copied).toBe(false);
    expect(result.current.error).toBe(permissionError);
    expect(onError).toHaveBeenCalledWith(permissionError);
  });

  it('handles missing navigator.clipboard API gracefully', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });

    const onError = vi.fn();
    const { result } = renderHook(() => useClipboard({ onError }));

    let success = true;
    await act(async () => {
      success = await result.current.copy('fallback');
    });

    expect(success).toBe(false);
    expect(result.current.copied).toBe(false);
    expect(result.current.error?.message).toContain('Clipboard API is unavailable');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('supports manual reset() and cleans up active timeout on unmount', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');

    const { result, unmount } = renderHook(() => useClipboard({ timeout: 3000 }));

    await act(async () => {
      await result.current.copy('hello');
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.copied).toBe(false);
    expect(result.current.value).toBeNull();
    expect(result.current.error).toBeNull();

    await act(async () => {
      await result.current.copy('again');
    });
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
