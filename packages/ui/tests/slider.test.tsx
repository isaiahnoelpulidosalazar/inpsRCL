import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  FormField,
  RangeSlider,
  Slider,
  ThemeProvider,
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

describe('Slider and RangeSlider components', () => {
  it('supports uncontrolled/controlled Slider updates, pointer drag with step snapping, bounds, and keyboard arrow navigation', () => {
    const rootRef = createRef<HTMLDivElement>();
    const onChange = vi.fn();
    const onCommit = vi.fn();

    function ControlledSlider() {
      const [val, setVal] = useState(0.4);
      return (
        <div>
          <span data-testid="ctrl-val">{val}</span>
          <Slider
            aria-label="Opacity"
            min={0}
            max={1}
            step={0.1}
            value={val}
            onChange={(next) => setVal(next)}
          />
        </div>
      );
    }

    const { container } = render(
      <>
        <Slider
          ref={rootRef}
          name="volume"
          aria-label="Volume"
          min={10}
          max={50}
          step={5}
          defaultValue={20}
          showValue
          formatValue={(v) => `${v}%`}
          marks={[
            { value: 10, label: 'Low' },
            { value: 30, label: 'Mid' },
            { value: 50, label: 'Max' },
          ]}
          onChange={onChange}
          onChangeCommit={onCommit}
        />
        <ControlledSlider />
      </>
    );

    const slider = screen.getByRole('slider', { name: 'Volume' });
    expect(rootRef.current).toBeInstanceOf(HTMLDivElement);
    expect(slider).toHaveAttribute('aria-valuemin', '10');
    expect(slider).toHaveAttribute('aria-valuemax', '50');
    expect(slider).toHaveAttribute('aria-valuenow', '20');
    expect(slider).toHaveAttribute('aria-valuetext', '20%');
    expect(screen.getByText('20%')).toBeInTheDocument();

    const hiddenInput = container.querySelector(
      'input[type="hidden"][name="volume"]'
    ) as HTMLInputElement;
    expect(hiddenInput.value).toBe('20');

    // Keyboard adjustments + min/max clamping
    act(() => {
      slider.focus();
    });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider).toHaveAttribute('aria-valuenow', '25');
    expect(onChange).toHaveBeenLastCalledWith(25);
    expect(onCommit).toHaveBeenLastCalledWith(25);

    fireEvent.keyDown(slider, { key: 'ArrowDown' });
    expect(slider).toHaveAttribute('aria-valuenow', '20');

    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider).toHaveAttribute('aria-valuenow', '50');

    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(slider).toHaveAttribute('aria-valuenow', '50');

    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider).toHaveAttribute('aria-valuenow', '10');

    fireEvent.keyDown(slider, { key: 'PageUp' });
    expect(slider).toHaveAttribute('aria-valuenow', '50');

    fireEvent.keyDown(slider, { key: 'PageDown' });
    expect(slider).toHaveAttribute('aria-valuenow', '10');

    // Pointer drag across 200px track: x=150 -> 75% of [10..50] = 40
    const track = rootRef.current!.querySelector('.inpsrcl-slider__track')!;
    const control = rootRef.current!.querySelector('.inpsrcl-slider__control')!;
    mockRect(track, { left: 0, width: 200, right: 200 });

    expect(rootRef.current).not.toHaveClass('inpsrcl-slider--dragging');
    fireEvent.pointerDown(control, { button: 0, clientX: 100, clientY: 8 });
    expect(rootRef.current).toHaveClass('inpsrcl-slider--dragging');
    expect(slider).toHaveAttribute('aria-valuenow', '30');

    fireEvent.pointerMove(window, { clientX: 150, clientY: 8 });
    expect(slider).toHaveAttribute('aria-valuenow', '40');
    expect(hiddenInput.value).toBe('40');

    fireEvent.pointerUp(window);
    expect(rootRef.current).not.toHaveClass('inpsrcl-slider--dragging');
    expect(onCommit).toHaveBeenLastCalledWith(40);

    // Floating-point decimal step precision check (0.4 - 0.1 = 0.3, not 0.30000000000000004)
    const ctrlSlider = screen.getByRole('slider', { name: 'Opacity' });
    fireEvent.keyDown(ctrlSlider, { key: 'ArrowLeft' });
    expect(screen.getByTestId('ctrl-val')).toHaveTextContent('0.3');
  });

  it('supports RangeSlider dual thumbs, pointer dragging nearest thumb, minStepsBetweenThumbs, and keyboard bounds', () => {
    const rangeRef = createRef<HTMLDivElement>();
    const onRangeChange = vi.fn();

    const { container } = render(
      <RangeSlider
        ref={rangeRef}
        name="price"
        thumbLabels={['Min price', 'Max price']}
        min={0}
        max={100}
        step={5}
        minStepsBetweenThumbs={2}
        defaultValue={[20, 80]}
        showValue
        formatValue={(v) => `$${v}`}
        onChange={onRangeChange}
      />
    );

    const minThumb = screen.getByRole('slider', { name: 'Min price' });
    const maxThumb = screen.getByRole('slider', { name: 'Max price' });

    expect(minThumb).toHaveAttribute('aria-valuenow', '20');
    expect(minThumb).toHaveAttribute('aria-valuemax', '70');
    expect(maxThumb).toHaveAttribute('aria-valuenow', '80');
    expect(maxThumb).toHaveAttribute('aria-valuemin', '30');
    expect(screen.getByText('$20 – $80')).toBeInTheDocument();

    // Keyboard End on minThumb clamps to maxThumb - minStepsBetweenThumbs * step (= 70)
    fireEvent.keyDown(minThumb, { key: 'End' });
    expect(minThumb).toHaveAttribute('aria-valuenow', '70');
    expect(onRangeChange).toHaveBeenLastCalledWith([70, 80]);

    // Keyboard ArrowLeft on maxThumb respects minDistance (80 - 5 = 75 invalid; min is 70+10=80)
    fireEvent.keyDown(maxThumb, { key: 'ArrowLeft' });
    expect(maxThumb).toHaveAttribute('aria-valuenow', '80');

    // Home on minThumb jumps back to 0; pointer drag on track picks nearest thumb
    fireEvent.keyDown(minThumb, { key: 'Home' });
    expect(minThumb).toHaveAttribute('aria-valuenow', '0');

    const track = rangeRef.current!.querySelector('.inpsrcl-slider__track')!;
    const control = rangeRef.current!.querySelector('.inpsrcl-slider__control')!;
    mockRect(track, { left: 0, width: 200, right: 200 });

    // Click near upper thumb (90% -> value 90)
    expect(rangeRef.current).not.toHaveClass('inpsrcl-slider--dragging');
    fireEvent.pointerDown(control, { button: 0, clientX: 180, clientY: 8 });
    expect(rangeRef.current).toHaveClass('inpsrcl-slider--dragging');
    fireEvent.pointerMove(window, { clientX: 190, clientY: 8 });
    fireEvent.pointerUp(window);
    expect(rangeRef.current).not.toHaveClass('inpsrcl-slider--dragging');
    expect(maxThumb).toHaveAttribute('aria-valuenow', '95');

    const hiddenInputs = Array.from(
      container.querySelectorAll('input[type="hidden"][name="price"]')
    ) as HTMLInputElement[];
    expect(hiddenInputs.map((el) => el.value)).toEqual(['0', '95']);
  });

  it('supports vertical orientation, sizes, tones, invalid/disabled/readOnly states, and FormField integration', () => {
    const sizes: SliderSize[] = ['sm', 'md', 'lg'];
    const tones: SliderTone[] = ['accent', 'info', 'success', 'warning', 'danger', 'neutral'];

    render(
      <>
        <Slider aria-label="Vertical slider" orientation="vertical" defaultValue={40} />
        <Slider aria-label="Disabled slider" disabled defaultValue={30} />
        <Slider aria-label="Readonly slider" readOnly defaultValue={60} />
        <Slider aria-label="Invalid slider" invalid defaultValue={10} />
        {sizes.map((size) => (
          <Slider key={size} aria-label={`size-${size}`} size={size} />
        ))}
        {tones.map((tone) => (
          <Slider key={tone} aria-label={`tone-${tone}`} tone={tone} />
        ))}
        <FormField label="Threshold" hint="Recommended 50–80." error="Too high" required>
          <Slider defaultValue={90} />
        </FormField>
      </>
    );

    const verticalSlider = screen.getByRole('slider', { name: 'Vertical slider' });
    expect(verticalSlider).toHaveAttribute('aria-orientation', 'vertical');
    const verticalControl = verticalSlider
      .closest('.inpsrcl-slider')!
      .querySelector('.inpsrcl-slider__control')!;
    const verticalTrack = verticalSlider
      .closest('.inpsrcl-slider')!
      .querySelector('.inpsrcl-slider__track')!;
    mockRect(verticalTrack, { top: 0, bottom: 200, height: 200 });
    fireEvent.mouseDown(verticalControl, { button: 0, clientX: 8, clientY: 50 });
    fireEvent.mouseUp(window);
    expect(verticalSlider).toHaveAttribute('aria-valuenow', '75');

    const disabledSlider = screen.getByRole('slider', { name: 'Disabled slider' });
    expect(disabledSlider).toHaveAttribute('aria-disabled', 'true');
    expect(disabledSlider).toHaveAttribute('tabindex', '-1');
    fireEvent.keyDown(disabledSlider, { key: 'ArrowRight' });
    expect(disabledSlider).toHaveAttribute('aria-valuenow', '30');

    const readonlySlider = screen.getByRole('slider', { name: 'Readonly slider' });
    expect(readonlySlider).toHaveAttribute('aria-readonly', 'true');
    fireEvent.keyDown(readonlySlider, { key: 'ArrowRight' });
    expect(readonlySlider).toHaveAttribute('aria-valuenow', '60');

    const invalidSlider = screen.getByRole('slider', { name: 'Invalid slider' });
    expect(invalidSlider).toHaveAttribute('aria-invalid', 'true');

    for (const size of sizes) {
      expect(
        screen.getByRole('slider', { name: `size-${size}` }).closest('.inpsrcl-slider')
      ).toHaveClass(`inpsrcl-slider--${size}`);
    }
    for (const tone of tones) {
      expect(
        screen.getByRole('slider', { name: `tone-${tone}` }).closest('.inpsrcl-slider')
      ).toHaveClass(`inpsrcl-slider--${tone}`);
    }

    const fieldSlider = screen.getByRole('slider', { name: /Threshold/ });
    expect(fieldSlider).toHaveAttribute('aria-invalid', 'true');
    expect(fieldSlider).toHaveAttribute('aria-describedby');
  });

  it('defines smooth click/step feedback without pointer drag lag, dark invalid ring, and reduced-motion safeguards in Slider.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Slider aria-label="Dark invalid slider" invalid defaultValue={40} />
      </ThemeProvider>
    );

    const slider = screen.getByRole('slider', { name: 'Dark invalid slider' });
    expect(slider.closest('[data-inpsrcl-theme="dark"]')).not.toBeNull();
    expect(slider.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();
    expect(slider.closest('.inpsrcl-slider')).toHaveClass('inpsrcl-slider--invalid');

    const sliderCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/Slider/Slider.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(sliderCss).toContain('--inpsrcl-motion-duration-fast');
    expect(sliderCss).toContain('--inpsrcl-motion-easing-standard');
    expect(sliderCss).toContain("[data-inpsrcl-theme='dark'] .inpsrcl-slider--invalid");

    const draggingRangeMatch = sliderCss.match(
      /\.inpsrcl-slider--dragging \.inpsrcl-slider__range \{([^}]+)\}/
    );
    expect(draggingRangeMatch?.[1]).toContain('transition-property: background-color;');

    const draggingThumbMatch = sliderCss.match(
      /\.inpsrcl-slider--dragging \.inpsrcl-slider__thumb \{([^}]+)\}/
    );
    expect(draggingThumbMatch?.[1]).toContain(
      'transition-property: transform, box-shadow, border-color;'
    );

    expect(sliderCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-slider__range");
    expect(sliderCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-slider__thumb");
    expect(sliderCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
