import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  FormField,
  NumberInput,
  RangeSlider,
  Slider,
  useForm,
  type NumberInputSize,
  type NumberInputStepperLayout,
  type NumberInputVariant,
  type SliderSize,
  type SliderTone,
} from '../src/index';

function mockRect(element: Element, rect: Partial<DOMRect>) {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    width: 200,
    height: 16,
    right: 200,
    bottom: 16,
    toJSON: () => ({}),
    ...rect,
  } as DOMRect);
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('forms-advanced test suite', () => {
  describe('Slider', () => {
    it('supports ref forwarding, pointer/mouse dragging, decimal step snapping, marks, and keyboard bounds', () => {
      const sliderRef = createRef<HTMLDivElement>();
      const onChange = vi.fn();
      const onValueChange = vi.fn();
      const onChangeCommit = vi.fn();

      function ControlledDecimalSlider() {
        const [opacity, setOpacity] = useState(0.2);
        return (
          <div>
            <span data-testid="ctrl-opacity">{opacity}</span>
            <Slider
              aria-label="Layer opacity"
              min={0}
              max={1}
              step={0.1}
              largeStep={0.5}
              value={opacity}
              onValueChange={setOpacity}
            />
          </div>
        );
      }

      const { container } = render(
        <>
          <Slider
            ref={sliderRef}
            name="brightness"
            aria-label="Brightness"
            label="Display Brightness"
            min={10}
            max={90}
            step={5}
            largeStep={20}
            defaultValue={30}
            showValue
            formatValue={(v) => `${v}%`}
            marks={[
              { value: 10, label: 'Dim' },
              { value: 50, label: 'Balanced' },
              { value: 90, label: 'Bright' },
            ]}
            onChange={onChange}
            onValueChange={onValueChange}
            onChangeCommit={onChangeCommit}
          />
          <ControlledDecimalSlider />
        </>
      );

      const slider = screen.getByRole('slider', { name: 'Brightness' });
      expect(sliderRef.current).toBeInstanceOf(HTMLDivElement);
      expect(slider).toHaveAttribute('aria-orientation', 'horizontal');
      expect(slider).toHaveAttribute('aria-valuemin', '10');
      expect(slider).toHaveAttribute('aria-valuemax', '90');
      expect(slider).toHaveAttribute('aria-valuenow', '30');
      expect(slider).toHaveAttribute('aria-valuetext', '30%');
      expect(screen.getByText('Display Brightness')).toBeInTheDocument();
      expect(screen.getByText('30%')).toBeInTheDocument();
      expect(screen.getByText('Balanced')).toBeInTheDocument();

      const hiddenInput = container.querySelector(
        'input[type="hidden"][name="brightness"]'
      ) as HTMLInputElement;
      expect(hiddenInput.value).toBe('30');

      // Keyboard stepping, custom largeStep, and Home/End clamping
      act(() => {
        slider.focus();
      });
      fireEvent.keyDown(slider, { key: 'ArrowRight' });
      expect(slider).toHaveAttribute('aria-valuenow', '35');
      expect(onChange).toHaveBeenLastCalledWith(35);
      expect(onValueChange).toHaveBeenLastCalledWith(35);
      expect(onChangeCommit).toHaveBeenLastCalledWith(35);

      fireEvent.keyDown(slider, { key: 'ArrowDown' });
      expect(slider).toHaveAttribute('aria-valuenow', '30');

      fireEvent.keyDown(slider, { key: 'PageUp' });
      expect(slider).toHaveAttribute('aria-valuenow', '50');

      fireEvent.keyDown(slider, { key: 'PageDown' });
      expect(slider).toHaveAttribute('aria-valuenow', '30');

      fireEvent.keyDown(slider, { key: 'End' });
      expect(slider).toHaveAttribute('aria-valuenow', '90');
      fireEvent.keyDown(slider, { key: 'ArrowUp' });
      expect(slider).toHaveAttribute('aria-valuenow', '90');

      fireEvent.keyDown(slider, { key: 'Home' });
      expect(slider).toHaveAttribute('aria-valuenow', '10');
      fireEvent.keyDown(slider, { key: 'ArrowLeft' });
      expect(slider).toHaveAttribute('aria-valuenow', '10');

      // Pointer drag across 200px track: 10 + 0.75 * 80 = 70
      const track = sliderRef.current!.querySelector('.inpsrcl-slider__track')!;
      const control = sliderRef.current!.querySelector('.inpsrcl-slider__control')!;
      mockRect(track, { left: 0, width: 200, right: 200 });

      fireEvent.pointerDown(control, { button: 0, clientX: 100, clientY: 8 });
      expect(slider).toHaveAttribute('aria-valuenow', '50');

      fireEvent.pointerMove(window, { clientX: 150, clientY: 8 });
      expect(slider).toHaveAttribute('aria-valuenow', '70');
      expect(hiddenInput.value).toBe('70');

      fireEvent.pointerUp(window);
      expect(onChangeCommit).toHaveBeenLastCalledWith(70);

      // IEEE-754 decimal precision (0.2 + 0.1 = 0.3, not 0.30000000000000004)
      const opacitySlider = screen.getByRole('slider', { name: 'Layer opacity' });
      fireEvent.keyDown(opacitySlider, { key: 'ArrowRight' });
      expect(screen.getByTestId('ctrl-opacity')).toHaveTextContent('0.3');
      fireEvent.keyDown(opacitySlider, { key: 'PageUp' });
      expect(screen.getByTestId('ctrl-opacity')).toHaveTextContent('0.8');
    });

    it('supports vertical orientation, sizes, tones, invalid/disabled/readOnly states, and FormField integration', () => {
      const sizes: SliderSize[] = ['sm', 'md', 'lg'];
      const tones: SliderTone[] = ['accent', 'info', 'success', 'warning', 'danger', 'neutral'];

      render(
        <>
          <Slider aria-label="Vertical gain" orientation="vertical" defaultValue={20} />
          <Slider aria-label="Disabled slider" disabled defaultValue={40} />
          <Slider aria-label="Readonly slider" readOnly defaultValue={65} />
          <Slider aria-label="Invalid slider" invalid defaultValue={15} />
          {sizes.map((size) => (
            <Slider key={size} aria-label={`slider-size-${size}`} size={size} />
          ))}
          {tones.map((tone) => (
            <Slider key={tone} aria-label={`slider-tone-${tone}`} tone={tone} />
          ))}
          <FormField
            id="cpu-limit"
            label="CPU Throttle"
            hint="Keep below 90%."
            error="Limit exceeded."
            required
          >
            <Slider defaultValue={95} />
          </FormField>
        </>
      );

      const vertical = screen.getByRole('slider', { name: 'Vertical gain' });
      expect(vertical).toHaveAttribute('aria-orientation', 'vertical');
      const verticalRoot = vertical.closest('.inpsrcl-slider')!;
      const verticalTrack = verticalRoot.querySelector('.inpsrcl-slider__track')!;
      const verticalControl = verticalRoot.querySelector('.inpsrcl-slider__control')!;
      mockRect(verticalTrack, { top: 0, bottom: 200, height: 200 });

      fireEvent.mouseDown(verticalControl, { button: 0, clientX: 8, clientY: 40 });
      fireEvent.mouseUp(window);
      expect(vertical).toHaveAttribute('aria-valuenow', '80');

      const disabled = screen.getByRole('slider', { name: 'Disabled slider' });
      expect(disabled).toHaveAttribute('aria-disabled', 'true');
      expect(disabled).toHaveAttribute('tabindex', '-1');
      fireEvent.keyDown(disabled, { key: 'ArrowRight' });
      expect(disabled).toHaveAttribute('aria-valuenow', '40');

      const readonly = screen.getByRole('slider', { name: 'Readonly slider' });
      expect(readonly).toHaveAttribute('aria-readonly', 'true');
      fireEvent.keyDown(readonly, { key: 'ArrowRight' });
      expect(readonly).toHaveAttribute('aria-valuenow', '65');

      expect(screen.getByRole('slider', { name: 'Invalid slider' })).toHaveAttribute(
        'aria-invalid',
        'true'
      );

      for (const size of sizes) {
        expect(
          screen.getByRole('slider', { name: `slider-size-${size}` }).closest('.inpsrcl-slider')
        ).toHaveClass(`inpsrcl-slider--${size}`);
      }
      for (const tone of tones) {
        expect(
          screen.getByRole('slider', { name: `slider-tone-${tone}` }).closest('.inpsrcl-slider')
        ).toHaveClass(`inpsrcl-slider--${tone}`);
      }

      const fieldSlider = screen.getByRole('slider', { name: /CPU Throttle/ });
      expect(fieldSlider).toHaveAttribute('id', 'cpu-limit');
      expect(fieldSlider).toHaveAttribute('aria-invalid', 'true');
      expect(fieldSlider).toHaveAttribute('aria-describedby', 'cpu-limit-error cpu-limit-hint');
    });
  });

  describe('RangeSlider', () => {
    it('supports dual thumbs, minStepsBetweenThumbs constraints, pointer drag nearest-thumb selection, and controlled tuples', () => {
      const rangeRef = createRef<HTMLDivElement>();
      const onChange = vi.fn();
      const onValueChange = vi.fn();
      const onChangeCommit = vi.fn();

      function ControlledRange() {
        const [range, setRange] = useState<[number, number]>([1.5, 3.5]);
        return (
          <div>
            <span data-testid="ctrl-range">{`${range[0]}..${range[1]}`}</span>
            <RangeSlider
              aria-label="Decimal window"
              min={0}
              max={5}
              step={0.5}
              minStepsBetweenThumbs={2}
              value={range}
              onChange={(next) => setRange(next)}
            />
          </div>
        );
      }

      const { container } = render(
        <>
          <RangeSlider
            ref={rangeRef}
            name="budget"
            thumbLabels={['Min budget', 'Max budget']}
            label="Budget Range"
            min={0}
            max={100}
            step={5}
            largeStep={15}
            minStepsBetweenThumbs={3}
            defaultValue={[20, 75]}
            showValue
            formatValue={(v) => `$${v}`}
            marks={[
              { value: 0, label: '$0' },
              { value: 50, label: '$50' },
              { value: 100, label: '$100' },
            ]}
            onChange={onChange}
            onValueChange={onValueChange}
            onChangeCommit={onChangeCommit}
          />
          <ControlledRange />
        </>
      );

      const minThumb = screen.getByRole('slider', { name: 'Min budget' });
      const maxThumb = screen.getByRole('slider', { name: 'Max budget' });
      expect(rangeRef.current).toBeInstanceOf(HTMLDivElement);
      expect(screen.getByText('Budget Range')).toBeInTheDocument();
      expect(screen.getByText('$20 – $75')).toBeInTheDocument();

      // minStepsBetweenThumbs=3 * step=5 => minDistance=15
      expect(minThumb).toHaveAttribute('aria-valuemin', '0');
      expect(minThumb).toHaveAttribute('aria-valuemax', '60');
      expect(maxThumb).toHaveAttribute('aria-valuemin', '35');
      expect(maxThumb).toHaveAttribute('aria-valuemax', '100');

      // Keyboard End on minThumb stops at 75 - 15 = 60
      fireEvent.keyDown(minThumb, { key: 'End' });
      expect(minThumb).toHaveAttribute('aria-valuenow', '60');
      expect(onChange).toHaveBeenLastCalledWith([60, 75]);
      expect(onValueChange).toHaveBeenLastCalledWith([60, 75]);
      expect(onChangeCommit).toHaveBeenLastCalledWith([60, 75]);

      // maxThumb cannot move below 60 + 15 = 75
      fireEvent.keyDown(maxThumb, { key: 'ArrowLeft' });
      expect(maxThumb).toHaveAttribute('aria-valuenow', '75');

      // Home moves minThumb back to 0; PageUp advances by largeStep (15)
      fireEvent.keyDown(minThumb, { key: 'Home' });
      expect(minThumb).toHaveAttribute('aria-valuenow', '0');
      fireEvent.keyDown(minThumb, { key: 'PageUp' });
      expect(minThumb).toHaveAttribute('aria-valuenow', '15');

      // Pointer drag picks closest thumb (near lower thumb: x=20 => value 10)
      const track = rangeRef.current!.querySelector('.inpsrcl-slider__track')!;
      const control = rangeRef.current!.querySelector('.inpsrcl-slider__control')!;
      mockRect(track, { left: 0, width: 200, right: 200 });

      fireEvent.pointerDown(control, { button: 0, clientX: 20, clientY: 8 });
      expect(minThumb).toHaveAttribute('aria-valuenow', '10');
      fireEvent.pointerMove(window, { clientX: 50, clientY: 8 });
      expect(minThumb).toHaveAttribute('aria-valuenow', '25');
      fireEvent.pointerUp(window);
      expect(onChangeCommit).toHaveBeenLastCalledWith([25, 75]);

      // Direct drag on upper thumb
      fireEvent.pointerDown(maxThumb, { button: 0, clientX: 150, clientY: 8 });
      fireEvent.pointerMove(window, { clientX: 180, clientY: 8 });
      fireEvent.pointerUp(window);
      expect(maxThumb).toHaveAttribute('aria-valuenow', '90');

      const hiddenInputs = Array.from(
        container.querySelectorAll('input[type="hidden"][name="budget"]')
      ) as HTMLInputElement[];
      expect(hiddenInputs.map((el) => el.value)).toEqual(['25', '90']);

      // Controlled decimal RangeSlider respects minDistance = 2 * 0.5 = 1.0
      const decMin = screen.getByRole('slider', { name: 'Decimal window minimum' });
      fireEvent.keyDown(decMin, { key: 'End' });
      expect(screen.getByTestId('ctrl-range')).toHaveTextContent('2.5..3.5');
    });

    it('supports RangeSlider tuple aria-label, vertical drag, disabled/readOnly, and FormField integration', () => {
      render(
        <>
          <RangeSlider
            aria-label={['Low temp', 'High temp']}
            orientation="vertical"
            defaultValue={[20, 80]}
          />
          <RangeSlider
            thumbLabels={['Locked min', 'Locked max']}
            disabled
            defaultValue={[10, 90]}
          />
          <RangeSlider thumbLabels={['RO min', 'RO max']} readOnly defaultValue={[30, 70]} />
          <FormField id="price-band" label="Price Band" error="Band too narrow">
            <RangeSlider aria-label={['Floor', 'Ceiling']} defaultValue={[40, 45]} />
          </FormField>
        </>
      );

      const lowTemp = screen.getByRole('slider', { name: 'Low temp' });
      const highTemp = screen.getByRole('slider', { name: 'High temp' });
      expect(lowTemp).toHaveAttribute('aria-orientation', 'vertical');

      const vertTrack = lowTemp
        .closest('.inpsrcl-slider')!
        .querySelector('.inpsrcl-slider__track')!;
      mockRect(vertTrack, { top: 0, bottom: 200, height: 200 });
      fireEvent.mouseDown(highTemp, { button: 0, clientX: 8, clientY: 20 });
      fireEvent.mouseUp(window);
      expect(highTemp).toHaveAttribute('aria-valuenow', '90');

      const lockedMin = screen.getByRole('slider', { name: 'Locked min' });
      expect(lockedMin).toHaveAttribute('aria-disabled', 'true');
      fireEvent.keyDown(lockedMin, { key: 'ArrowRight' });
      expect(lockedMin).toHaveAttribute('aria-valuenow', '10');

      const roMax = screen.getByRole('slider', { name: 'RO max' });
      expect(roMax).toHaveAttribute('aria-readonly', 'true');
      fireEvent.keyDown(roMax, { key: 'ArrowLeft' });
      expect(roMax).toHaveAttribute('aria-valuenow', '70');

      const floor = screen.getByRole('slider', { name: 'Floor' });
      expect(floor).toHaveAttribute('aria-invalid', 'true');
      expect(floor).toHaveAttribute('aria-describedby', 'price-band-error');
    });
  });

  describe('NumberInput clamping and precision', () => {
    it('enforces explicit and step-inferred decimal precision without IEEE-754 drift', () => {
      const onChange = vi.fn();
      const onValueChange = vi.fn();

      render(
        <>
          <NumberInput
            aria-label="Explicit precision"
            defaultValue={0.1}
            min={-0.5}
            max={1}
            step={0.1}
            precision={2}
            onChange={onChange}
            onValueChange={onValueChange}
          />
          <NumberInput aria-label="Inferred precision" defaultValue={0.15} step={0.05} />
        </>
      );

      const explicitInput = screen.getByRole('spinbutton', { name: 'Explicit precision' });
      const incButtons = screen.getAllByRole('button', { name: 'Increment' });
      const decButtons = screen.getAllByRole('button', { name: 'Decrement' });

      expect(explicitInput).toHaveValue('0.10');
      expect(explicitInput).toHaveAttribute('aria-valuenow', '0.1');

      // 0.1 + 0.1 = 0.2 -> 0.2 + 0.1 = 0.3 (exact, not 0.30000000000000004)
      fireEvent.click(incButtons[0]!);
      expect(onChange).toHaveBeenLastCalledWith(0.2);
      expect(explicitInput).toHaveValue('0.20');

      fireEvent.click(incButtons[0]!);
      expect(onChange).toHaveBeenLastCalledWith(0.3);
      expect(onValueChange).toHaveBeenLastCalledWith(0.3);
      expect(explicitInput).toHaveValue('0.30');

      // Typing excess decimal digits rounds cleanly on blur & normalizes -0 to 0
      fireEvent.focus(explicitInput);
      expect(explicitInput).toHaveValue('0.30');
      fireEvent.change(explicitInput, { target: { value: '0.4567' } });
      fireEvent.blur(explicitInput);
      expect(onChange).toHaveBeenLastCalledWith(0.46);
      expect(explicitInput).toHaveValue('0.46');

      fireEvent.focus(explicitInput);
      fireEvent.change(explicitInput, { target: { value: '-0.001' } });
      fireEvent.blur(explicitInput);
      expect(Object.is(onChange.mock.calls.at(-1)?.[0], 0)).toBe(true);
      expect(explicitInput).toHaveValue('0.00');

      // Inferred precision from step=0.05 (2 decimal places, without trailing padding)
      const inferredInput = screen.getByRole('spinbutton', { name: 'Inferred precision' });
      expect(inferredInput).toHaveValue('0.15');
      fireEvent.click(incButtons[1]!);
      expect(inferredInput).toHaveValue('0.2');
      fireEvent.click(decButtons[1]!);
      expect(inferredInput).toHaveValue('0.15');
    });

    it('supports clampValueOnBlur true vs false, Enter clamping, Shift/Page steps, Home/End, and wheel stepping', () => {
      const onClampedChange = vi.fn();
      const onUnclampedChange = vi.fn();

      render(
        <>
          <NumberInput
            aria-label="Clamped input"
            min={5}
            max={50}
            step={2}
            largeStep={10}
            defaultValue={10}
            allowMouseWheel
            onChange={onClampedChange}
          />
          <NumberInput
            aria-label="Unclamped on blur"
            min={5}
            max={50}
            step={5}
            clampValueOnBlur={false}
            defaultValue={10}
            onChange={onUnclampedChange}
          />
        </>
      );

      const clamped = screen.getByRole('spinbutton', { name: 'Clamped input' });
      const incBtn = screen.getAllByRole('button', { name: 'Increment' })[0]!;
      const decBtn = screen.getAllByRole('button', { name: 'Decrement' })[0]!;

      // Wheel does not step before focus
      fireEvent.wheel(clamped, { deltaY: -100 });
      expect(clamped).toHaveValue('10');

      // Focus + wheel up/down steps by step=2
      fireEvent.focus(clamped);
      fireEvent.wheel(clamped, { deltaY: -100 });
      expect(onClampedChange).toHaveBeenLastCalledWith(12);
      fireEvent.wheel(clamped, { deltaY: 100 });
      expect(onClampedChange).toHaveBeenLastCalledWith(10);

      // Shift+ArrowUp & PageUp use largeStep=10
      fireEvent.keyDown(clamped, { key: 'ArrowUp', shiftKey: true });
      expect(onClampedChange).toHaveBeenLastCalledWith(20);
      fireEvent.keyDown(clamped, { key: 'PageUp' });
      expect(onClampedChange).toHaveBeenLastCalledWith(30);
      fireEvent.keyDown(clamped, { key: 'PageDown' });
      expect(onClampedChange).toHaveBeenLastCalledWith(20);

      // Shift+click on decrement button steps by -largeStep (20 - 10 = 10)
      fireEvent.click(decBtn, { shiftKey: true });
      expect(onClampedChange).toHaveBeenLastCalledWith(10);

      // Enter clamps out-of-range draft to [min, max]
      fireEvent.change(clamped, { target: { value: '999' } });
      fireEvent.keyDown(clamped, { key: 'Enter' });
      expect(onClampedChange).toHaveBeenLastCalledWith(50);
      expect(incBtn).toBeDisabled();

      // Home jumps to min (5) and disables Decrement button
      fireEvent.keyDown(clamped, { key: 'Home' });
      expect(onClampedChange).toHaveBeenLastCalledWith(5);
      expect(decBtn).toBeDisabled();

      // Blur clamps below-min draft back to min (5)
      fireEvent.change(clamped, { target: { value: '-25' } });
      fireEvent.blur(clamped);
      expect(onClampedChange).toHaveBeenLastCalledWith(5);
      expect(clamped).toHaveValue('5');

      // clampValueOnBlur={false} retains typed out-of-range number on blur
      const unclamped = screen.getByRole('spinbutton', { name: 'Unclamped on blur' });
      fireEvent.focus(unclamped);
      fireEvent.change(unclamped, { target: { value: '125' } });
      fireEvent.blur(unclamped);
      expect(onUnclampedChange).toHaveBeenLastCalledWith(125);
      expect(unclamped).toHaveValue('125');
    });

    it('supports custom formatValue/parseValue, stepper layouts, clearing to null, sizes/variants, and FormField integration', () => {
      const ref = createRef<HTMLInputElement>();
      const sizes: NumberInputSize[] = ['sm', 'md', 'lg'];
      const variants: NumberInputVariant[] = ['outline', 'filled', 'underline'];
      const layouts: NumberInputStepperLayout[] = ['stacked', 'split', 'none'];

      function ControlledCurrency() {
        const [amount, setAmount] = useState<number | null>(12.5);
        return (
          <div>
            <span data-testid="currency-out">{amount === null ? 'null' : amount}</span>
            <NumberInput
              ref={ref}
              aria-label="Currency"
              stepperLayout="split"
              min={0}
              max={100}
              step={0.5}
              precision={2}
              value={amount}
              formatValue={(n) => `$${n.toFixed(2)}`}
              parseValue={(raw) => {
                const cleaned = raw.replace(/[$,\s]/g, '');
                if (!cleaned) return null;
                const parsed = Number(cleaned);
                return Number.isFinite(parsed) ? parsed : null;
              }}
              onChange={setAmount}
            />
          </div>
        );
      }

      render(
        <>
          <ControlledCurrency />
          {sizes.map((size) => (
            <NumberInput key={size} aria-label={`ni-size-${size}`} size={size} />
          ))}
          {variants.map((variant) => (
            <NumberInput key={variant} aria-label={`ni-var-${variant}`} variant={variant} />
          ))}
          {layouts.map((layout) => (
            <NumberInput key={layout} aria-label={`ni-layout-${layout}`} stepperLayout={layout} />
          ))}
          <NumberInput aria-label="Disabled num" disabled defaultValue={3} />
          <NumberInput aria-label="Readonly num" readOnly defaultValue={7} />
          <FormField id="batch-size" label="Batch Size" hint="1 to 64 items." error="Invalid batch">
            <NumberInput min={1} max={64} />
          </FormField>
        </>
      );

      const currency = screen.getByRole('spinbutton', { name: 'Currency' });
      expect(ref.current).toBe(currency);
      expect(currency).toHaveValue('$12.50');
      expect(currency).toHaveAttribute('aria-valuetext', '$12.50');

      fireEvent.focus(currency);
      expect(currency).toHaveValue('12.50');
      fireEvent.change(currency, { target: { value: '$42.25' } });
      fireEvent.blur(currency);
      expect(screen.getByTestId('currency-out')).toHaveTextContent('42.25');
      expect(currency).toHaveValue('$42.25');

      // Clearing empties value to null
      fireEvent.focus(currency);
      fireEvent.change(currency, { target: { value: '' } });
      expect(screen.getByTestId('currency-out')).toHaveTextContent('null');
      fireEvent.blur(currency);
      expect(currency).toHaveValue('');

      // 'none' stepper layout renders zero stepper buttons inside its wrapper
      const noneRoot = screen
        .getByRole('spinbutton', { name: 'ni-layout-none' })
        .closest('.inpsrcl-number-input')!;
      expect(noneRoot.querySelectorAll('button')).toHaveLength(0);

      for (const size of sizes) {
        expect(
          screen
            .getByRole('spinbutton', { name: `ni-size-${size}` })
            .closest('.inpsrcl-number-input')
        ).toHaveClass(`inpsrcl-number-input--${size}`);
      }
      for (const variant of variants) {
        expect(
          screen
            .getByRole('spinbutton', { name: `ni-var-${variant}` })
            .closest('.inpsrcl-number-input')
        ).toHaveClass(`inpsrcl-number-input--${variant}`);
      }

      expect(screen.getByRole('spinbutton', { name: 'Disabled num' })).toBeDisabled();
      const ro = screen.getByRole('spinbutton', { name: 'Readonly num' });
      fireEvent.keyDown(ro, { key: 'ArrowUp' });
      expect(ro).toHaveValue('7');

      const fieldInput = screen.getByRole('spinbutton', { name: 'Batch Size' });
      expect(fieldInput).toHaveAttribute('id', 'batch-size');
      expect(fieldInput).toHaveAttribute('aria-invalid', 'true');
      expect(fieldInput).toHaveAttribute('aria-describedby', 'batch-size-error batch-size-hint');
    });
  });

  describe('useForm validation workflows', () => {
    it('supports sync field + cross-field validation, shouldValidate overrides, clearErrors, and setErrors', async () => {
      interface BudgetForm {
        minSpend: number | null;
        maxSpend: number | null;
        notes: string;
      }

      const { result } = renderHook(() =>
        useForm<BudgetForm>({
          initialValues: { minSpend: 50, maxSpend: 20, notes: '' },
          validateOnMount: true,
          validateOnChange: false,
          validateOnBlur: true,
          validators: {
            minSpend: (val) =>
              val === null || val < 0 ? 'Min spend must be non-negative' : undefined,
            maxSpend: (val) =>
              val === null || val <= 0 ? 'Max spend must be positive' : undefined,
          },
          validate: (values) => {
            if (
              values.minSpend !== null &&
              values.maxSpend !== null &&
              values.minSpend > values.maxSpend
            ) {
              return { maxSpend: 'Max spend must be >= min spend' };
            }
            return undefined;
          },
        })
      );

      await waitFor(() => {
        expect(result.current.errors).toEqual({
          maxSpend: 'Max spend must be >= min spend',
        });
      });
      expect(result.current.isValid).toBe(false);

      // validateOnChange=false suppresses validation unless shouldValidate=true
      act(() => {
        result.current.setFieldValue('minSpend', -5);
      });
      expect(result.current.errors.minSpend).toBeUndefined();

      act(() => {
        result.current.setFieldValue('minSpend', -10, { shouldValidate: true, shouldTouch: true });
      });
      expect(result.current.touched.minSpend).toBe(true);
      expect(result.current.errors.minSpend).toBe('Min spend must be non-negative');

      // clearErrors(field) clears single field, setErrors replaces map, clearErrors() clears all
      act(() => {
        result.current.clearErrors('minSpend');
      });
      expect(result.current.errors.minSpend).toBeUndefined();
      expect(result.current.errors.maxSpend).toBe('Max spend must be >= min spend');

      act(() => {
        result.current.setErrors({ notes: 'Manual note warning' });
      });
      expect(result.current.errors).toEqual({ notes: 'Manual note warning' });

      act(() => {
        result.current.clearErrors();
      });
      expect(result.current.errors).toEqual({});
      expect(result.current.isValid).toBe(true);

      // Re-run full form validation after fixing values
      act(() => {
        result.current.setValues({ minSpend: 10, maxSpend: 100 }, { shouldValidate: false });
      });
      await act(async () => {
        const nextErrors = await result.current.validateForm();
        expect(nextErrors).toEqual({});
      });
      expect(result.current.isValid).toBe(true);
    });

    it('handles concurrent async field & form validators, race safety, rejections, and reset cancellation', async () => {
      const slowSlug = createDeferred<string | undefined>();
      const fastSlug = createDeferred<string | undefined>();
      const formCheck = createDeferred<{ domain?: string } | undefined>();
      let slugCalls = 0;

      const { result } = renderHook(() =>
        useForm({
          initialValues: { slug: '', domain: '' },
          validators: {
            slug: () => {
              slugCalls += 1;
              return slugCalls === 1 ? slowSlug.promise : fastSlug.promise;
            },
            domain: async (value) => {
              if (value === 'throw') {
                throw new Error('DNS lookup failed');
              }
              return undefined;
            },
          },
          validate: () => formCheck.promise,
        })
      );

      // Launch validation 1 on slug, then supersede with validation 2
      act(() => {
        result.current.setFieldValue('slug', 'alpha');
      });
      expect(result.current.isValidating).toBe(true);
      expect(result.current.validatingFields).toEqual({ slug: true });

      act(() => {
        result.current.setFieldValue('slug', 'beta');
      });

      await act(async () => {
        fastSlug.resolve(undefined);
        await fastSlug.promise;
      });
      expect(result.current.isValidating).toBe(false);
      expect(result.current.errors.slug).toBeUndefined();

      // Stale slow response must NOT clobber newer valid state
      await act(async () => {
        slowSlug.resolve('Slug alpha taken');
        await slowSlug.promise;
      });
      expect(result.current.errors.slug).toBeUndefined();

      // Rejected async field validator resolves into field error
      act(() => {
        result.current.setFieldValue('domain', 'throw', { shouldValidate: false });
      });
      await act(async () => {
        const err = await result.current.validateField('domain');
        expect(err).toBe('DNS lookup failed');
      });
      expect(result.current.errors.domain).toBe('DNS lookup failed');

      // Full async validateForm executes both field & form-level checks
      act(() => {
        result.current.setFieldValue('domain', 'ok.dev', { shouldValidate: false });
      });
      let formValidationPromise!: Promise<Record<string, string | undefined>>;
      act(() => {
        formValidationPromise = result.current.validateForm();
      });
      await act(async () => {
        formCheck.resolve({ domain: 'Domain already claimed' });
        await formValidationPromise;
      });
      expect(result.current.errors.domain).toBe('Domain already claimed');

      // Calling reset() invalidates any pending async field check
      const pendingBeforeReset = createDeferred<string | undefined>();
      slugCalls = 0;
      const { result: resetHook } = renderHook(() =>
        useForm({
          initialValues: { slug: '' },
          validators: {
            slug: () => pendingBeforeReset.promise,
          },
        })
      );
      act(() => {
        resetHook.current.setFieldValue('slug', 'pending');
      });
      expect(resetHook.current.isValidating).toBe(true);
      act(() => {
        resetHook.current.reset();
      });
      expect(resetHook.current.isValidating).toBe(false);
      await act(async () => {
        pendingBeforeReset.resolve('Stale after reset');
        await pendingBeforeReset.promise;
      });
      expect(resetHook.current.errors).toEqual({});
    });

    it('integrates useForm with NumberInput, Slider, RangeSlider, FormField, and full submit/reset lifecycle', async () => {
      interface QuotaFormValues {
        retries: number | null;
        threshold: number;
        window: [number, number];
      }

      const submitted: QuotaFormValues[] = [];

      function QuotaConfigForm() {
        const form = useForm<QuotaFormValues>({
          initialValues: {
            retries: null,
            threshold: 20,
            window: [10, 20],
          },
          validators: {
            retries: (val) => (val === null || val < 1 ? 'Provide at least 1 retry' : undefined),
            threshold: (val) => (val < 50 ? 'Threshold must be at least 50%' : undefined),
            window: (val) => (val[1] - val[0] < 20 ? 'Window span must be at least 20' : undefined),
          },
          onSubmit: async (values) => {
            submitted.push(values);
          },
        });

        const retriesMeta = form.getFieldMeta('retries');
        const thresholdMeta = form.getFieldMeta('threshold');
        const windowMeta = form.getFieldMeta('window');

        return (
          <form onSubmit={form.handleSubmit} noValidate>
            <FormField
              id="quota-retries"
              label="Retries"
              error={retriesMeta.showError ? retriesMeta.error : undefined}
              required
            >
              <NumberInput
                min={0}
                max={10}
                value={form.values.retries}
                onChange={form.handleChange('retries')}
                onBlur={form.handleBlur('retries')}
              />
            </FormField>

            <FormField
              id="quota-threshold"
              label="Alert Threshold"
              error={thresholdMeta.showError ? thresholdMeta.error : undefined}
            >
              <Slider
                min={0}
                max={100}
                step={10}
                value={form.values.threshold}
                onChange={form.handleChange('threshold')}
                onBlur={form.handleBlur('threshold')}
              />
            </FormField>

            <FormField
              id="quota-window"
              label="Rate Window"
              error={windowMeta.showError ? windowMeta.error : undefined}
            >
              <RangeSlider
                aria-label={['Window min', 'Window max']}
                min={0}
                max={100}
                step={10}
                value={form.values.window}
                onChange={form.handleChange('window')}
              />
            </FormField>

            <div data-testid="dirty-flag">{String(form.isDirty)}</div>
            <div data-testid="submit-count">{form.submitCount}</div>
            <Button type="submit" loading={form.isSubmitting}>
              Save Quota
            </Button>
            <Button type="button" variant="ghost" onClick={() => form.reset()}>
              Reset Quota
            </Button>
          </form>
        );
      }

      render(<QuotaConfigForm />);

      const retriesInput = screen.getByRole('spinbutton', { name: /Retries/ });
      const thresholdSlider = screen.getByRole('slider', { name: 'Alert Threshold' });
      const windowMaxThumb = screen.getByRole('slider', { name: 'Window max' });
      const submitBtn = screen.getByRole('button', { name: 'Save Quota' });

      // Submitting invalid initial state exposes all 3 errors and aborts submit
      fireEvent.click(submitBtn);
      await waitFor(() => {
        expect(screen.getByText('Provide at least 1 retry')).toBeInTheDocument();
        expect(screen.getByText('Threshold must be at least 50%')).toBeInTheDocument();
        expect(screen.getByText('Window span must be at least 20')).toBeInTheDocument();
      });
      expect(screen.getByTestId('submit-count')).toHaveTextContent('1');
      expect(submitted).toHaveLength(0);
      expect(retriesInput).toHaveAttribute('aria-invalid', 'true');
      expect(thresholdSlider).toHaveAttribute('aria-invalid', 'true');

      // Fix retries via NumberInput increment (null -> min 0 -> 1)
      const incrementRetries = screen.getByRole('button', { name: 'Increment' });
      fireEvent.click(incrementRetries);
      expect(retriesInput).toHaveValue('0');
      fireEvent.click(incrementRetries);
      expect(retriesInput).toHaveValue('1');
      await waitFor(() => {
        expect(screen.queryByText('Provide at least 1 retry')).toBeNull();
      });

      // Fix threshold via Slider PageUp (largeStep=100 -> clamped? step=10 so PageUp is +100 -> 100)
      // Step via ArrowRight 3 times (20 -> 50)
      fireEvent.keyDown(thresholdSlider, { key: 'ArrowRight' });
      fireEvent.keyDown(thresholdSlider, { key: 'ArrowRight' });
      fireEvent.keyDown(thresholdSlider, { key: 'ArrowRight' });
      expect(thresholdSlider).toHaveAttribute('aria-valuenow', '50');
      await waitFor(() => {
        expect(screen.queryByText('Threshold must be at least 50%')).toBeNull();
      });

      // Fix window span via RangeSlider max thumb ArrowRight (20 -> 30, span 10..30 = 20)
      fireEvent.keyDown(windowMaxThumb, { key: 'ArrowRight' });
      expect(windowMaxThumb).toHaveAttribute('aria-valuenow', '30');
      await waitFor(() => {
        expect(screen.queryByText('Window span must be at least 20')).toBeNull();
      });

      expect(screen.getByTestId('dirty-flag')).toHaveTextContent('true');

      // Valid submission now succeeds
      fireEvent.click(submitBtn);
      await waitFor(() => {
        expect(submitted).toEqual([
          {
            retries: 1,
            threshold: 50,
            window: [10, 30],
          },
        ]);
      });

      // Reset restores initial baseline values and clears dirty/error/submitCount state
      fireEvent.blur(retriesInput);
      fireEvent.click(screen.getByRole('button', { name: 'Reset Quota' }));
      expect(retriesInput).toHaveValue('');
      expect(retriesInput).not.toHaveAttribute('aria-valuenow');
      expect(thresholdSlider).toHaveAttribute('aria-valuenow', '20');
      expect(windowMaxThumb).toHaveAttribute('aria-valuenow', '20');
      expect(screen.getByTestId('dirty-flag')).toHaveTextContent('false');
      expect(screen.getByTestId('submit-count')).toHaveTextContent('0');
    });
  });
});
