import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useControllableState } from '../src/index';

describe('useControllableState', () => {
  it('supports uncontrolled state with defaultValue and updates internal state', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useControllableState({
        defaultValue: 'initial',
        onChange,
      })
    );

    expect(result.current[0]).toBe('initial');

    act(() => {
      result.current[1]('updated');
    });

    expect(result.current[0]).toBe('updated');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('updated');
  });

  it('supports lazy initializer function for defaultValue and functional updaters in uncontrolled mode', () => {
    const initializer = vi.fn(() => 0);
    const onChange = vi.fn();

    const { result } = renderHook(() =>
      useControllableState({
        defaultValue: initializer,
        onChange,
      })
    );

    expect(initializer).toHaveBeenCalledTimes(1);
    expect(result.current[0]).toBe(0);

    act(() => {
      result.current[1]((prev) => prev + 1);
      result.current[1]((prev) => prev + 1);
    });

    expect(result.current[0]).toBe(2);
    expect(onChange).toHaveBeenNthCalledWith(1, 1);
    expect(onChange).toHaveBeenNthCalledWith(2, 2);
  });

  it('does not invoke onChange when setting the exact same value', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useControllableState({
        defaultValue: false,
        onChange,
      })
    );

    act(() => {
      result.current[1](false);
      result.current[1]((prev) => prev);
    });

    expect(result.current[0]).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('supports controlled mode without mutating state unless the parent updates value', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) =>
        useControllableState({
          value,
          defaultValue: 'ignored',
          onChange,
        }),
      { initialProps: { value: 'controlled-a' } }
    );

    expect(result.current[0]).toBe('controlled-a');

    act(() => {
      result.current[1]('controlled-b');
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('controlled-b');
    expect(result.current[0]).toBe('controlled-a');

    rerender({ value: 'controlled-b' });
    expect(result.current[0]).toBe('controlled-b');

    act(() => {
      result.current[1]((prev) => `${prev}-next`);
    });
    expect(onChange).toHaveBeenLastCalledWith('controlled-b-next');
  });

  it('treats falsy controlled values (false, 0, empty string) as controlled', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useControllableState({
        value: 0,
        defaultValue: 10,
        onChange,
      })
    );

    expect(result.current[0]).toBe(0);

    act(() => {
      result.current[1](5);
    });

    expect(onChange).toHaveBeenCalledWith(5);
    expect(result.current[0]).toBe(0);
  });

  it('works inside a component in both uncontrolled and controlled configurations', async () => {
    const user = userEvent.setup();

    function ToggleSwitch({
      checked,
      defaultChecked = false,
      onCheckedChange,
    }: {
      checked?: boolean;
      defaultChecked?: boolean;
      onCheckedChange?: (next: boolean) => void;
    }) {
      const [isChecked, setIsChecked] = useControllableState({
        value: checked,
        defaultValue: defaultChecked,
        onChange: onCheckedChange,
      });

      return (
        <button
          type="button"
          role="switch"
          aria-checked={isChecked}
          onClick={() => setIsChecked((prev) => !prev)}
        >
          {isChecked ? 'On' : 'Off'}
        </button>
      );
    }

    function ControlledWrapper() {
      const [checked, setChecked] = useState(true);
      return <ToggleSwitch checked={checked} onCheckedChange={setChecked} />;
    }

    const { unmount } = render(<ToggleSwitch defaultChecked={false} />);
    const uncontrolledSwitch = screen.getByRole('switch');
    expect(uncontrolledSwitch).toHaveAttribute('aria-checked', 'false');
    await user.click(uncontrolledSwitch);
    expect(uncontrolledSwitch).toHaveAttribute('aria-checked', 'true');
    unmount();

    render(<ControlledWrapper />);
    const controlledSwitch = screen.getByRole('switch');
    expect(controlledSwitch).toHaveAttribute('aria-checked', 'true');
    await user.click(controlledSwitch);
    expect(controlledSwitch).toHaveAttribute('aria-checked', 'false');
  });
});
