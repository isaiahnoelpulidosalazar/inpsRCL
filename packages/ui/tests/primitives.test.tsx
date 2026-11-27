import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Box, Stack } from '../src/index';

describe('Box and Stack primitives', () => {
  it('renders Box with polymorphic elements, forwarded refs, and token spacing/color props', () => {
    const sectionRef = createRef<HTMLElement>();

    render(
      <Box
        ref={sectionRef}
        as="section"
        aria-label="Summary card"
        p={4}
        px={6}
        pt="2"
        m="auto"
        bg="surface"
        color="text"
        radius="lg"
        shadow="md"
        border
        w="full"
        maxW={480}
        className="custom-box"
      >
        Card Content
      </Box>
    );

    const card = screen.getByRole('region', { name: 'Summary card' });
    expect(card.tagName).toBe('SECTION');
    expect(sectionRef.current).toBe(card);
    expect(card).toHaveClass('insrcl-box', 'custom-box');

    expect(card.style.paddingTop).toBe('var(--insrcl-space-2, 0.5rem)');
    expect(card.style.paddingRight).toBe('var(--insrcl-space-6, 1.5rem)');
    expect(card.style.paddingBottom).toBe('var(--insrcl-space-4, 1rem)');
    expect(card.style.paddingLeft).toBe('var(--insrcl-space-6, 1.5rem)');
    expect(card.style.marginTop).toBe('auto');
    expect(card.style.backgroundColor).toBe('var(--insrcl-color-surface, #ffffff)');
    expect(card.style.color).toBe('var(--insrcl-color-text, #0f172a)');
    expect(card.style.borderRadius).toBe('var(--insrcl-radius-lg, 0.75rem)');
    expect(card.style.boxShadow).toBe(
      'var(--insrcl-shadow-md, 0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.05))'
    );
    expect(card.style.border).toBe('1px solid var(--insrcl-color-border, #e2e8f0)');
    expect(card.style.width).toBe('100%');
    expect(card.style.maxWidth).toBe('480px');
  });

  it('renders Stack with vertical default layout and horizontal/gap/align/justify options', () => {
    const stackRef = createRef<HTMLUListElement>();

    const { rerender } = render(
      <Stack data-testid="v-stack" gap={3} align="stretch" justify="start" p="4">
        <span>Item 1</span>
        <span>Item 2</span>
      </Stack>
    );

    const vertical = screen.getByTestId('v-stack');
    expect(vertical).toHaveClass(
      'insrcl-stack',
      'insrcl-stack--vertical',
      'insrcl-stack--align-stretch',
      'insrcl-stack--justify-start'
    );
    expect(vertical.style.display).toBe('flex');
    expect(vertical.style.flexDirection).toBe('column');
    expect(vertical.style.gap).toBe('var(--insrcl-space-3, 0.75rem)');
    expect(vertical.style.alignItems).toBe('stretch');
    expect(vertical.style.justifyContent).toBe('flex-start');
    expect(vertical.style.paddingTop).toBe('var(--insrcl-space-4, 1rem)');

    rerender(
      <Stack
        ref={stackRef}
        as="ul"
        data-testid="h-stack"
        direction="horizontal"
        gap={5}
        align="center"
        justify="between"
        wrap
        inline
        fullWidth
      >
        <li>First</li>
        <li>Second</li>
      </Stack>
    );

    const horizontal = screen.getByTestId('h-stack');
    expect(horizontal.tagName).toBe('UL');
    expect(stackRef.current).toBe(horizontal);
    expect(horizontal).toHaveClass(
      'insrcl-stack',
      'insrcl-stack--horizontal',
      'insrcl-stack--inline',
      'insrcl-stack--wrap',
      'insrcl-stack--full-width',
      'insrcl-stack--align-center',
      'insrcl-stack--justify-between'
    );
    expect(horizontal.style.display).toBe('inline-flex');
    expect(horizontal.style.flexDirection).toBe('row');
    expect(horizontal.style.gap).toBe('var(--insrcl-space-5, 1.25rem)');
    expect(horizontal.style.alignItems).toBe('center');
    expect(horizontal.style.justifyContent).toBe('space-between');
    expect(horizontal.style.flexWrap).toBe('wrap');
    expect(horizontal.style.width).toBe('100%');
  });

  it('allows explicit style overrides to take precedence over computed token styles', () => {
    render(
      <Box data-testid="override-box" p={4} style={{ paddingTop: '24px' }}>
        Override
      </Box>
    );

    const el = screen.getByTestId('override-box');
    expect(el.style.paddingTop).toBe('24px');
    expect(el.style.paddingBottom).toBe('var(--insrcl-space-4, 1rem)');
  });
});
