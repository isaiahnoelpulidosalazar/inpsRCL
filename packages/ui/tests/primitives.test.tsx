import { render, screen } from '@testing-library/react';
import { createRef, useRef } from 'react';
import { describe, expect, it } from 'vitest';
import {
  Box,
  CONTAINER_MAX_WIDTHS,
  Container,
  Grid,
  GridItem,
  Portal,
  Stack,
  VisuallyHidden,
} from '../src/index';

describe('Box, Stack, Grid, Container, Portal, and VisuallyHidden primitives', () => {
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

  it('renders Grid and GridItem with column templates, responsive breakpoints, minChildWidth, and gaps', () => {
    const gridRef = createRef<HTMLDivElement>();

    const { rerender } = render(
      <Grid
        ref={gridRef}
        data-testid="fixed-grid"
        columns={3}
        rows={2}
        gap={4}
        rowGap={2}
        columnGap={6}
        align="center"
        justify="stretch"
        fullWidth
      >
        <GridItem data-testid="span-item" colSpan={2} rowSpan="full">
          Spanning Cell
        </GridItem>
        <GridItem>Cell 2</GridItem>
      </Grid>
    );

    const fixedGrid = screen.getByTestId('fixed-grid');
    expect(gridRef.current).toBe(fixedGrid);
    expect(fixedGrid).toHaveClass('insrcl-grid', 'insrcl-grid--full-width');
    expect(fixedGrid.style.display).toBe('grid');
    expect(fixedGrid.style.gridTemplateColumns).toBe('repeat(3, minmax(0px, 1fr))');
    expect(fixedGrid.style.gridTemplateRows).toBe('repeat(2, minmax(0px, 1fr))');
    expect(fixedGrid.style.rowGap).toBe('var(--insrcl-space-2, 0.5rem)');
    expect(fixedGrid.style.columnGap).toBe('var(--insrcl-space-6, 1.5rem)');
    expect(fixedGrid.style.width).toBe('100%');

    const spanItem = screen.getByTestId('span-item');
    expect(spanItem).toHaveClass('insrcl-grid-item');
    expect(spanItem.style.gridColumn).toBe('span 2 / span 2');
    expect(spanItem.style.gridRow).toBe('1 / -1');

    rerender(
      <Grid
        data-testid="responsive-grid"
        columns={{ base: 1, sm: 2, lg: 4, '2xl': '240px 1fr' }}
        inline
      >
        <div>Item</div>
      </Grid>
    );

    const responsiveGrid = screen.getByTestId('responsive-grid');
    expect(responsiveGrid).toHaveClass(
      'insrcl-grid',
      'insrcl-grid--inline',
      'insrcl-grid--responsive'
    );
    expect(responsiveGrid.style.display).toBe('inline-grid');
    expect(responsiveGrid.style.getPropertyValue('--insrcl-grid-cols')).toBe(
      'repeat(1, minmax(0, 1fr))'
    );
    expect(responsiveGrid.style.getPropertyValue('--insrcl-grid-cols-sm')).toBe(
      'repeat(2, minmax(0, 1fr))'
    );
    expect(responsiveGrid.style.getPropertyValue('--insrcl-grid-cols-lg')).toBe(
      'repeat(4, minmax(0, 1fr))'
    );
    expect(responsiveGrid.style.getPropertyValue('--insrcl-grid-cols-2xl')).toBe('240px 1fr');

    rerender(
      <Grid data-testid="autofit-grid" minChildWidth={220} gap={3}>
        <div>Auto</div>
      </Grid>
    );
    const autofitGrid = screen.getByTestId('autofit-grid');
    expect(autofitGrid.style.gridTemplateColumns).toBe(
      'repeat(auto-fit, minmax(min(100%, 220px), 1fr))'
    );
    expect(autofitGrid.style.gap).toBe('var(--insrcl-space-3, 0.75rem)');
  });

  it('renders Container with breakpoint max-widths, centering, fluid mode, and gutters', () => {
    const containerRef = createRef<HTMLElement>();

    const { rerender } = render(
      <Container ref={containerRef} as="main" data-testid="main-container" maxWidth="md">
        Main Content
      </Container>
    );

    const main = screen.getByTestId('main-container');
    expect(main.tagName).toBe('MAIN');
    expect(containerRef.current).toBe(main);
    expect(main).toHaveClass(
      'insrcl-container',
      'insrcl-container--centered',
      'insrcl-container--md'
    );
    expect(main.style.width).toBe('100%');
    expect(main.style.maxWidth).toBe(CONTAINER_MAX_WIDTHS.md);
    expect(main.style.marginLeft).toBe('auto');
    expect(main.style.marginRight).toBe('auto');
    expect(main.style.paddingLeft).toBe('var(--insrcl-space-4, 1rem)');
    expect(main.style.paddingRight).toBe('var(--insrcl-space-4, 1rem)');

    rerender(
      <Container
        data-testid="fluid-container"
        maxWidth="lg"
        fluid
        centered={false}
        centerContent
        px={8}
      >
        Fluid Content
      </Container>
    );

    const fluidEl = screen.getByTestId('fluid-container');
    expect(fluidEl).toHaveClass(
      'insrcl-container',
      'insrcl-container--fluid',
      'insrcl-container--center-content'
    );
    expect(fluidEl.style.maxWidth).toBe('100%');
    expect(fluidEl.style.marginLeft).toBe('');
    expect(fluidEl.style.display).toBe('flex');
    expect(fluidEl.style.alignItems).toBe('center');
    expect(fluidEl.style.paddingLeft).toBe('var(--insrcl-space-8, 2rem)');
  });

  it('renders Portal into document.body, custom elements, refs, and inline when disabled', () => {
    const customRoot = document.createElement('div');
    customRoot.setAttribute('data-testid', 'custom-portal-root');
    document.body.appendChild(customRoot);

    function RefPortalHost() {
      const targetRef = useRef<HTMLDivElement | null>(null);
      return (
        <div data-testid="inline-wrapper">
          <div ref={targetRef} data-testid="ref-portal-root" />
          <Portal container={targetRef}>
            <span data-testid="ref-portal-child">Mounted via ref</span>
          </Portal>
        </div>
      );
    }

    const { rerender, unmount } = render(
      <div data-testid="local-parent">
        <Portal>
          <div data-testid="body-portal-child">Body Portal</div>
        </Portal>
      </div>
    );

    const localParent = screen.getByTestId('local-parent');
    const bodyChild = screen.getByTestId('body-portal-child');
    expect(localParent).not.toContainElement(bodyChild);
    expect(bodyChild.parentElement).toBe(document.body);

    rerender(
      <div data-testid="local-parent">
        <Portal container={() => customRoot}>
          <div data-testid="custom-portal-child">Custom Portal</div>
        </Portal>
      </div>
    );
    const customChild = screen.getByTestId('custom-portal-child');
    expect(customRoot).toContainElement(customChild);

    rerender(
      <div data-testid="local-parent">
        <Portal disabled container={customRoot}>
          <div data-testid="disabled-portal-child">Inline Portal</div>
        </Portal>
      </div>
    );
    expect(localParent).toContainElement(screen.getByTestId('disabled-portal-child'));
    expect(customRoot).toBeEmptyDOMElement();

    rerender(
      <div data-testid="local-parent">
        <Portal container={null} fallback={<span data-testid="portal-fallback">Waiting</span>}>
          <div data-testid="never-mounted">Hidden</div>
        </Portal>
      </div>
    );
    expect(screen.getByTestId('portal-fallback')).toBeInTheDocument();
    expect(screen.queryByTestId('never-mounted')).not.toBeInTheDocument();

    unmount();

    render(<RefPortalHost />);
    const refRoot = screen.getByTestId('ref-portal-root');
    const refChild = screen.getByTestId('ref-portal-child');
    expect(refRoot).toContainElement(refChild);

    customRoot.remove();
  });

  it('renders VisuallyHidden with sr-only styles, polymorphic tags, refs, and focusable modifier', () => {
    const spanRef = createRef<HTMLSpanElement>();
    const linkRef = createRef<HTMLAnchorElement>();

    render(
      <>
        <VisuallyHidden ref={spanRef} data-testid="sr-label">
          Close dialog
        </VisuallyHidden>
        <VisuallyHidden ref={linkRef} as="a" href="#main-content" focusable data-testid="skip-link">
          Skip to main content
        </VisuallyHidden>
      </>
    );

    const srLabel = screen.getByTestId('sr-label');
    expect(srLabel.tagName).toBe('SPAN');
    expect(spanRef.current).toBe(srLabel);
    expect(srLabel).toHaveClass('insrcl-visually-hidden');
    expect(srLabel).not.toHaveClass('insrcl-visually-hidden--focusable');
    expect(srLabel.style.position).toBe('absolute');
    expect(srLabel.style.width).toBe('1px');
    expect(srLabel.style.height).toBe('1px');
    expect(srLabel.style.overflow).toBe('hidden');
    expect(srLabel.style.whiteSpace).toBe('nowrap');

    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink.tagName).toBe('A');
    expect(linkRef.current).toBe(skipLink);
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(skipLink).toHaveClass('insrcl-visually-hidden', 'insrcl-visually-hidden--focusable');
  });
});
