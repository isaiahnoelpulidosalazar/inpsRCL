import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../src/index';

describe('Accordion component', () => {
  it('supports uncontrolled single mode with collapsible=true (default) and WAI-ARIA links', async () => {
    const user = userEvent.setup();
    const rootRef = createRef<HTMLDivElement>();
    const itemRef = createRef<HTMLDivElement>();
    const triggerRef = createRef<HTMLButtonElement>();
    const contentRef = createRef<HTMLDivElement>();
    const onValueChange = vi.fn();

    render(
      <Accordion
        ref={rootRef}
        defaultValue="shipping"
        onValueChange={onValueChange}
        variant="separated"
        size="lg"
        radius="md"
        className="custom-accordion"
      >
        <AccordionItem ref={itemRef} value="shipping" className="custom-item">
          <AccordionTrigger ref={triggerRef} subtitle="Standard and expedited rates">
            Shipping Policy
          </AccordionTrigger>
          <AccordionContent ref={contentRef}>
            <p>Free shipping on orders over $50.</p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionTrigger>Return Policy</AccordionTrigger>
          <AccordionContent>
            <p>30-day hassle-free returns.</p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    const shippingTrigger = screen.getByRole('button', { name: /Shipping Policy/ });
    const returnsTrigger = screen.getByRole('button', { name: /Return Policy/ });

    expect(rootRef.current).toHaveClass(
      'insrcl-accordion',
      'insrcl-accordion--separated',
      'insrcl-accordion--size-lg',
      'insrcl-accordion--radius-md',
      'custom-accordion'
    );
    expect(itemRef.current).toHaveClass(
      'insrcl-accordion__item',
      'insrcl-accordion__item--open',
      'custom-item'
    );
    expect(triggerRef.current).toBe(shippingTrigger);
    expect(contentRef.current).toBe(screen.getByRole('region', { name: /Shipping Policy/ }));

    expect(shippingTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(shippingTrigger).toHaveAttribute('data-state', 'open');
    expect(returnsTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(returnsTrigger).toHaveAttribute('data-state', 'closed');

    const shippingRegion = screen.getByRole('region', { name: /Shipping Policy/ });
    expect(shippingTrigger).toHaveAttribute('aria-controls', shippingRegion.id);
    expect(shippingRegion).toHaveAttribute('aria-labelledby', shippingTrigger.id);
    expect(screen.getByText('Free shipping on orders over $50.')).toBeVisible();
    expect(screen.queryByText('30-day hassle-free returns.')).not.toBeInTheDocument();

    // Clicking the second item expands it and collapses the first item
    await user.click(returnsTrigger);
    expect(onValueChange).toHaveBeenLastCalledWith('returns');
    expect(shippingTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(returnsTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('Free shipping on orders over $50.')).not.toBeInTheDocument();
    expect(screen.getByText('30-day hassle-free returns.')).toBeVisible();

    // Clicking the open item again collapses it when collapsible=true
    await user.click(returnsTrigger);
    expect(onValueChange).toHaveBeenLastCalledWith('');
    expect(returnsTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('30-day hassle-free returns.')).not.toBeInTheDocument();
  });

  it('keeps an expanded item open in single mode when collapsible={false}', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Accordion type="single" defaultValue="one" collapsible={false} onValueChange={onValueChange}>
        <Accordion.Item value="one">
          <Accordion.Trigger>Section One</Accordion.Trigger>
          <Accordion.Content>Content One</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="two">
          <Accordion.Trigger>Section Two</Accordion.Trigger>
          <Accordion.Content>Content Two</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    );

    const oneTrigger = screen.getByRole('button', { name: 'Section One' });
    const twoTrigger = screen.getByRole('button', { name: 'Section Two' });

    await user.click(oneTrigger);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(oneTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Content One')).toBeVisible();

    await user.click(twoTrigger);
    expect(onValueChange).toHaveBeenCalledWith('two');
    expect(oneTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(twoTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('supports multiple expanded items simultaneously in type="multiple" mode', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Accordion type="multiple" defaultValue={['alpha', 'gamma']} onValueChange={onValueChange}>
        <Accordion.Item value="alpha">
          <Accordion.Trigger>Alpha</Accordion.Trigger>
          <Accordion.Content>Alpha content</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="beta">
          <Accordion.Trigger>Beta</Accordion.Trigger>
          <Accordion.Content>Beta content</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="gamma">
          <Accordion.Trigger>Gamma</Accordion.Trigger>
          <Accordion.Content>Gamma content</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    );

    expect(screen.getByText('Alpha content')).toBeVisible();
    expect(screen.queryByText('Beta content')).not.toBeInTheDocument();
    expect(screen.getByText('Gamma content')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Beta' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['alpha', 'gamma', 'beta']);
    expect(screen.getByText('Alpha content')).toBeVisible();
    expect(screen.getByText('Beta content')).toBeVisible();
    expect(screen.getByText('Gamma content')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['gamma', 'beta']);
    expect(screen.queryByText('Alpha content')).not.toBeInTheDocument();
    expect(screen.getByText('Beta content')).toBeVisible();
    expect(screen.getByText('Gamma content')).toBeVisible();
  });

  it('supports controlled single and multiple modes', async () => {
    const user = userEvent.setup();

    function ControlledHarness() {
      const [single, setSingle] = useState('first');
      const [multi, setMulti] = useState<string[]>(['m1']);

      return (
        <div>
          <Accordion type="single" value={single} onValueChange={setSingle}>
            <Accordion.Item value="first">
              <Accordion.Trigger>Single First</Accordion.Trigger>
              <Accordion.Content>Single First Body</Accordion.Content>
            </Accordion.Item>
            <Accordion.Item value="second">
              <Accordion.Trigger>Single Second</Accordion.Trigger>
              <Accordion.Content>Single Second Body</Accordion.Content>
            </Accordion.Item>
          </Accordion>

          <Accordion type="multiple" value={multi} onValueChange={setMulti}>
            <Accordion.Item value="m1">
              <Accordion.Trigger>Multi 1</Accordion.Trigger>
              <Accordion.Content>Multi 1 Body</Accordion.Content>
            </Accordion.Item>
            <Accordion.Item value="m2">
              <Accordion.Trigger>Multi 2</Accordion.Trigger>
              <Accordion.Content>Multi 2 Body</Accordion.Content>
            </Accordion.Item>
          </Accordion>
        </div>
      );
    }

    render(<ControlledHarness />);

    expect(screen.getByText('Single First Body')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Single Second' }));
    expect(screen.queryByText('Single First Body')).not.toBeInTheDocument();
    expect(screen.getByText('Single Second Body')).toBeVisible();

    expect(screen.getByText('Multi 1 Body')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Multi 2' }));
    expect(screen.getByText('Multi 1 Body')).toBeVisible();
    expect(screen.getByText('Multi 2 Body')).toBeVisible();
  });

  it('supports WAI-ARIA ArrowUp, ArrowDown, Home, End keyboard navigation and skips disabled items', async () => {
    const user = userEvent.setup();

    render(
      <Accordion>
        <Accordion.Item value="first">
          <Accordion.Trigger>First Trigger</Accordion.Trigger>
          <Accordion.Content>First Content</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="second" disabled={true}>
          <Accordion.Trigger>Second Trigger</Accordion.Trigger>
          <Accordion.Content>Second Content</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="third">
          <Accordion.Trigger>Third Trigger</Accordion.Trigger>
          <Accordion.Content>Third Content</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    );

    const first = screen.getByRole('button', { name: 'First Trigger' });
    const second = screen.getByRole('button', { name: 'Second Trigger' });
    const third = screen.getByRole('button', { name: 'Third Trigger' });

    expect(second).toBeDisabled();
    await user.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'false');

    first.focus();
    expect(first).toHaveFocus();

    // ArrowDown skips disabled Second Trigger -> Third Trigger
    await user.keyboard('{ArrowDown}');
    expect(third).toHaveFocus();

    // ArrowDown wraps around to First Trigger when loop=true
    await user.keyboard('{ArrowDown}');
    expect(first).toHaveFocus();

    // ArrowUp wraps around to Third Trigger
    await user.keyboard('{ArrowUp}');
    expect(third).toHaveFocus();

    // Home / End jump to first and last enabled triggers
    await user.keyboard('{Home}');
    expect(first).toHaveFocus();
    await user.keyboard('{End}');
    expect(third).toHaveFocus();

    // Enter / Space toggles focused trigger
    await user.keyboard('{Enter}');
    expect(third).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(third).toHaveAttribute('aria-expanded', 'false');
  });

  it('respects keepMounted, nested accordions, custom chevronPlacement, headerAs, and root disabled', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <Accordion keepMounted={true} chevronPlacement="start" variant="filled">
          <Accordion.Item value="outer">
            <Accordion.Trigger headerAs="h2" icon={<span data-testid="lead-icon">*</span>}>
              Outer Item
            </Accordion.Trigger>
            <Accordion.Content data-testid="outer-panel">
              <p>Kept in DOM</p>
              <Accordion data-testid="nested-accordion">
                <Accordion.Item value="inner-1">
                  <Accordion.Trigger>Inner 1</Accordion.Trigger>
                  <Accordion.Content>Inner 1 body</Accordion.Content>
                </Accordion.Item>
                <Accordion.Item value="inner-2">
                  <Accordion.Trigger>Inner 2</Accordion.Trigger>
                  <Accordion.Content>Inner 2 body</Accordion.Content>
                </Accordion.Item>
              </Accordion>
            </Accordion.Content>
          </Accordion.Item>
          <Accordion.Item value="outer-2">
            <Accordion.Trigger hideChevron={true}>Outer 2</Accordion.Trigger>
            <Accordion.Content>Outer 2 body</Accordion.Content>
          </Accordion.Item>
        </Accordion>

        <Accordion disabled={true} data-testid="disabled-accordion">
          <Accordion.Item value="locked">
            <Accordion.Trigger>Locked Trigger</Accordion.Trigger>
            <Accordion.Content>Locked Content</Accordion.Content>
          </Accordion.Item>
        </Accordion>
      </div>
    );

    const outerPanel = screen.getByTestId('outer-panel');
    expect(outerPanel).toHaveAttribute('hidden');
    expect(screen.getByText('Kept in DOM')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Outer Item' })).toBeInTheDocument();

    const outerTrigger = screen.getByRole('button', { name: 'Outer Item' });
    expect(outerTrigger).toHaveClass('insrcl-accordion__trigger--chevron-start');
    expect(within(outerTrigger).getByTestId('lead-icon')).toBeInTheDocument();

    await user.click(outerTrigger);
    expect(outerPanel).not.toHaveAttribute('hidden');

    // Nested accordion keyboard navigation stays scoped to inner triggers
    const inner1 = screen.getByRole('button', { name: 'Inner 1' });
    const inner2 = screen.getByRole('button', { name: 'Inner 2' });
    inner1.focus();
    await user.keyboard('{ArrowDown}');
    expect(inner2).toHaveFocus();

    // Disabled root disables all triggers
    const locked = screen.getByRole('button', { name: 'Locked Trigger' });
    expect(locked).toBeDisabled();
    await user.click(locked);
    expect(locked).toHaveAttribute('aria-expanded', 'false');
  });
});
