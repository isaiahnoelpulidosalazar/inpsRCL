import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  FormField,
  RadioGroup,
  RadioItem,
  ThemeProvider,
  type RadioGroupOrientation,
  type RadioSize,
  type RadioTone,
} from '../src/index';

describe('RadioGroup and RadioItem components', () => {
  it('supports WAI-ARIA radiogroup/radio roles, controlled/uncontrolled selection, descriptions, and hidden input', () => {
    const groupRef = createRef<HTMLDivElement>();
    const itemRef = createRef<HTMLButtonElement>();
    const onUncontrolledChange = vi.fn();

    function ControlledRadioGroup() {
      const [plan, setPlan] = useState('pro');
      return (
        <div>
          <span data-testid="controlled-plan">{plan}</span>
          <RadioGroup label="Billing Plan" value={plan} onChange={setPlan}>
            <RadioItem value="starter">Starter</RadioItem>
            <RadioItem value="pro">Pro</RadioItem>
            <RadioItem value="team">Team</RadioItem>
          </RadioGroup>
        </div>
      );
    }

    const { container } = render(
      <>
        <RadioGroup
          ref={groupRef}
          name="tier"
          label="Account Tier"
          defaultValue="standard"
          onChange={onUncontrolledChange}
        >
          <RadioItem ref={itemRef} value="basic" description="Up to 3 projects">
            Basic
          </RadioItem>
          <RadioItem value="standard">Standard</RadioItem>
          <RadioItem value="enterprise">Enterprise</RadioItem>
        </RadioGroup>
        <ControlledRadioGroup />
      </>
    );

    const tierGroup = screen.getByRole('radiogroup', { name: 'Account Tier' });
    expect(groupRef.current).toBe(tierGroup);
    expect(tierGroup).toHaveAttribute('aria-orientation', 'vertical');

    const basic = screen.getByRole('radio', { name: /Basic/ });
    const standard = screen.getByRole('radio', { name: 'Standard' });
    const enterprise = screen.getByRole('radio', { name: 'Enterprise' });

    expect(itemRef.current).toBe(basic);
    expect(basic).toHaveAttribute('aria-checked', 'false');
    expect(standard).toHaveAttribute('aria-checked', 'true');
    expect(enterprise).toHaveAttribute('aria-checked', 'false');

    const desc = screen.getByText('Up to 3 projects');
    expect(basic).toHaveAttribute('aria-describedby', desc.getAttribute('id')!);

    const hiddenInput = container.querySelector(
      'input[type="hidden"][name="tier"]'
    ) as HTMLInputElement;
    expect(hiddenInput.value).toBe('standard');

    fireEvent.click(basic);
    expect(basic).toHaveAttribute('aria-checked', 'true');
    expect(standard).toHaveAttribute('aria-checked', 'false');
    expect(hiddenInput.value).toBe('basic');
    expect(onUncontrolledChange).toHaveBeenCalledTimes(1);
    expect(onUncontrolledChange.mock.calls[0]?.[0]).toBe('basic');

    const team = screen.getByRole('radio', { name: 'Team' });
    expect(screen.getByRole('radio', { name: 'Pro' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(team);
    expect(screen.getByTestId('controlled-plan')).toHaveTextContent('team');
    expect(team).toHaveAttribute('aria-checked', 'true');
  });

  it('implements ArrowUp/ArrowDown/ArrowLeft/ArrowRight and Home/End roving tabindex skipping disabled items', () => {
    const onChange = vi.fn();

    render(
      <RadioGroup label="Delivery Speed" onChange={onChange}>
        <RadioItem value="economy">Economy</RadioItem>
        <RadioItem value="overnight" disabled>
          Overnight
        </RadioItem>
        <RadioItem value="express">Express</RadioItem>
        <RadioItem value="courier">Courier</RadioItem>
      </RadioGroup>
    );

    const economy = screen.getByRole('radio', { name: 'Economy' });
    const overnight = screen.getByRole('radio', { name: 'Overnight' });
    const express = screen.getByRole('radio', { name: 'Express' });
    const courier = screen.getByRole('radio', { name: 'Courier' });

    // No initial selection: first enabled item receives tabIndex 0
    expect(economy.tabIndex).toBe(0);
    expect(overnight).toBeDisabled();
    expect(overnight.tabIndex).toBe(-1);
    expect(express.tabIndex).toBe(-1);
    expect(courier.tabIndex).toBe(-1);

    act(() => {
      economy.focus();
    });
    fireEvent.keyDown(economy, { key: 'ArrowDown' });

    expect(document.activeElement).toBe(express);
    expect(express).toHaveAttribute('aria-checked', 'true');
    expect(express.tabIndex).toBe(0);
    expect(economy.tabIndex).toBe(-1);

    fireEvent.keyDown(express, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(courier);
    expect(courier).toHaveAttribute('aria-checked', 'true');
    expect(courier.tabIndex).toBe(0);
    expect(express.tabIndex).toBe(-1);

    // Wraps from last enabled item back to first enabled item
    fireEvent.keyDown(courier, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(economy);
    expect(economy).toHaveAttribute('aria-checked', 'true');
    expect(economy.tabIndex).toBe(0);
    expect(courier.tabIndex).toBe(-1);

    // ArrowLeft and ArrowUp wrap backward and skip disabled items
    fireEvent.keyDown(economy, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(courier);
    expect(courier).toHaveAttribute('aria-checked', 'true');

    fireEvent.keyDown(courier, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(express);
    expect(express).toHaveAttribute('aria-checked', 'true');

    fireEvent.keyDown(express, { key: 'Home' });
    expect(document.activeElement).toBe(economy);
    expect(economy).toHaveAttribute('aria-checked', 'true');

    fireEvent.keyDown(economy, { key: 'End' });
    expect(document.activeElement).toBe(courier);
    expect(courier).toHaveAttribute('aria-checked', 'true');
  });

  it('supports loop=false, readOnly roving focus, orientations, gap, sizes, tones, and FormField integration', () => {
    const orientations: RadioGroupOrientation[] = ['vertical', 'horizontal'];
    const sizes: RadioSize[] = ['sm', 'md', 'lg'];
    const tones: RadioTone[] = ['accent', 'neutral', 'danger'];
    const onReadOnlyChange = vi.fn();

    render(
      <>
        <RadioGroup aria-label="Bounded group" defaultValue="one" loop={false}>
          <RadioItem value="one">One</RadioItem>
          <RadioItem value="two">Two</RadioItem>
        </RadioGroup>

        <RadioGroup
          aria-label="Readonly group"
          defaultValue="alpha"
          readOnly
          onChange={onReadOnlyChange}
        >
          <RadioItem value="alpha">Alpha</RadioItem>
          <RadioItem value="beta">Beta</RadioItem>
        </RadioGroup>

        {orientations.map((orientation) => (
          <RadioGroup
            key={orientation}
            aria-label={`orient-${orientation}`}
            orientation={orientation}
            gap={3}
            data-testid={`rg-${orientation}`}
          >
            <RadioItem value="x">Item X</RadioItem>
          </RadioGroup>
        ))}

        {sizes.map((size) => (
          <RadioGroup key={size} aria-label={`size-group-${size}`} size={size}>
            <RadioItem value={size}>{`size-${size}`}</RadioItem>
          </RadioGroup>
        ))}

        {tones.map((tone) => (
          <RadioGroup key={tone} aria-label={`tone-group-${tone}`} tone={tone}>
            <RadioItem value={tone}>{`tone-${tone}`}</RadioItem>
          </RadioGroup>
        ))}

        <FormField
          label="Support Level"
          hint="Choose SLA tier."
          error="Selection required"
          required
        >
          <RadioGroup>
            <RadioItem value="community">Community</RadioItem>
            <RadioItem value="dedicated">Dedicated</RadioItem>
          </RadioGroup>
        </FormField>
      </>
    );

    const one = screen.getByRole('radio', { name: 'One' });
    const two = screen.getByRole('radio', { name: 'Two' });
    act(() => {
      two.focus();
    });
    fireEvent.keyDown(two, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(two);
    act(() => {
      one.focus();
    });
    fireEvent.keyDown(one, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(one);

    // readOnly allows roving focus via arrow keys without mutating checked selection
    const alpha = screen.getByRole('radio', { name: 'Alpha' });
    const beta = screen.getByRole('radio', { name: 'Beta' });
    expect(alpha).toHaveAttribute('aria-checked', 'true');
    act(() => {
      alpha.focus();
    });
    fireEvent.keyDown(alpha, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(beta);
    expect(beta.tabIndex).toBe(0);
    expect(alpha).toHaveAttribute('aria-checked', 'true');
    expect(beta).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(beta);
    expect(onReadOnlyChange).not.toHaveBeenCalled();

    for (const orientation of orientations) {
      const group = screen.getByTestId(`rg-${orientation}`);
      expect(group).toHaveClass(`inpsrcl-radio-group--${orientation}`);
      expect(group).toHaveAttribute('aria-orientation', orientation);
      expect(group.style.getPropertyValue('--inpsrcl-radio-group-gap')).toBe(
        'var(--inpsrcl-space-3, 0.75rem)'
      );
    }

    for (const size of sizes) {
      expect(screen.getByRole('radio', { name: `size-${size}` })).toHaveClass(
        `inpsrcl-radio--${size}`
      );
    }
    for (const tone of tones) {
      expect(screen.getByRole('radio', { name: `tone-${tone}` })).toHaveClass(
        `inpsrcl-radio--${tone}`
      );
    }

    const supportGroup = screen.getByRole('radiogroup', { name: /Support Level/ });
    expect(supportGroup).toHaveAttribute('aria-invalid', 'true');
    expect(supportGroup).toHaveAttribute('aria-required', 'true');
    expect(screen.getByRole('radio', { name: 'Community' })).toHaveAttribute(
      'aria-invalid',
      'true'
    );
  });

  it('defines token-driven radio dot indicator transitions and reduced-motion safeguards in RadioGroup.css', () => {
    render(
      <ThemeProvider reducedMotion="reduce">
        <RadioGroup aria-label="Reduced choices" defaultValue="a">
          <RadioItem value="a">Choice A</RadioItem>
          <RadioItem value="b">Choice B</RadioItem>
        </RadioGroup>
      </ThemeProvider>
    );

    const choiceA = screen.getByRole('radio', { name: 'Choice A' });
    const choiceB = screen.getByRole('radio', { name: 'Choice B' });
    expect(choiceA).toHaveClass('inpsrcl-radio--checked');
    expect(choiceA.querySelector('.inpsrcl-radio__dot')).not.toBeNull();
    expect(choiceB).not.toHaveClass('inpsrcl-radio--checked');
    expect(choiceA.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();

    const radioCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/RadioGroup/RadioGroup.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(radioCss).toContain('--inpsrcl-motion-duration-fast');
    expect(radioCss).toContain('--inpsrcl-motion-easing-standard');
    expect(radioCss).toContain('--inpsrcl-motion-easing-enter');
    expect(radioCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(radioCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-radio__control");
    expect(radioCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-radio__dot");
    expect(radioCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
