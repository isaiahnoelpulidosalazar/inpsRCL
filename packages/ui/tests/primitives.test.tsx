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
  VISUALLY_HIDDEN_STYLE,
  VisuallyHidden,
  resolveContainerMaxWidth,
  resolvePortalContainer,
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
    expect(card).toHaveClass('inpsrcl-box', 'custom-box');

    expect(card.style.paddingTop).toBe('var(--inpsrcl-space-2, 0.5rem)');
    expect(card.style.paddingRight).toBe('var(--inpsrcl-space-6, 1.5rem)');
    expect(card.style.paddingBottom).toBe('var(--inpsrcl-space-4, 1rem)');
    expect(card.style.paddingLeft).toBe('var(--inpsrcl-space-6, 1.5rem)');
    expect(card.style.marginTop).toBe('auto');
    expect(card.style.backgroundColor).toBe('var(--inpsrcl-color-surface, #ffffff)');
    expect(card.style.color).toBe('var(--inpsrcl-color-text, #0f172a)');
    expect(card.style.borderRadius).toBe('var(--inpsrcl-radius-lg, 0.75rem)');
    expect(card.style.boxShadow).toBe(
      'var(--inpsrcl-shadow-md, 0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.05))'
    );
    expect(card.style.border).toBe('1px solid var(--inpsrcl-color-border, #e2e8f0)');
    expect(card.style.width).toBe('100%');
    expect(card.style.maxWidth).toBe('480px');
  });

  it('supports Box edge spacing precedence, sizing constraints, custom CSS values, and style overrides', () => {
    render(
      <>
        <Box
          data-testid="box-edges"
          display="grid"
          p={2}
          py={4}
          pb={6}
          pl={1}
          m={1}
          mx={3}
          mr={5}
          mb={8}
          h={120}
          minW={200}
          minH="4rem"
          maxH="90vh"
          bg="#123456"
          color="accent"
          border="2px dashed currentColor"
          borderColor="danger"
          radius="12px"
          shadow="none"
        >
          Edge Box
        </Box>
        <Box data-testid="override-box" p={4} style={{ paddingTop: '24px' }}>
          Override
        </Box>
      </>
    );

    const edges = screen.getByTestId('box-edges');
    expect(edges.style.display).toBe('grid');
    expect(edges.style.paddingTop).toBe('var(--inpsrcl-space-4, 1rem)');
    expect(edges.style.paddingRight).toBe('var(--inpsrcl-space-2, 0.5rem)');
    expect(edges.style.paddingBottom).toBe('var(--inpsrcl-space-6, 1.5rem)');
    expect(edges.style.paddingLeft).toBe('var(--inpsrcl-space-1, 0.25rem)');
    expect(edges.style.marginTop).toBe('var(--inpsrcl-space-1, 0.25rem)');
    expect(edges.style.marginRight).toBe('var(--inpsrcl-space-5, 1.25rem)');
    expect(edges.style.marginBottom).toBe('var(--inpsrcl-space-8, 2rem)');
    expect(edges.style.marginLeft).toBe('var(--inpsrcl-space-3, 0.75rem)');
    expect(edges.style.height).toBe('120px');
    expect(edges.style.minWidth).toBe('200px');
    expect(edges.style.minHeight).toBe('4rem');
    expect(edges.style.maxHeight).toBe('90vh');
    expect(edges.style.backgroundColor).toBe('rgb(18, 52, 86)');
    expect(edges.style.color).toBe('var(--inpsrcl-color-accent, #0f766e)');
    expect(edges.style.borderWidth).toBe('2px');
    expect(edges.style.borderStyle).toBe('dashed');
    expect(edges.style.borderColor).toBe('var(--inpsrcl-color-danger, #b91c1c)');
    expect(edges.style.borderRadius).toBe('12px');
    expect(edges.style.boxShadow).toBe('var(--inpsrcl-shadow-none, none)');

    const el = screen.getByTestId('override-box');
    expect(el.style.paddingTop).toBe('24px');
    expect(el.style.paddingBottom).toBe('var(--inpsrcl-space-4, 1rem)');
  });

  it('renders Stack with vertical default layout and horizontal/gap/align/justify/wrap options', () => {
    const stackRef = createRef<HTMLUListElement>();

    const { rerender } = render(
      <Stack data-testid="v-stack" gap={3} align="stretch" justify="start" p="4">
        <span>Item 1</span>
        <span>Item 2</span>
      </Stack>
    );

    const vertical = screen.getByTestId('v-stack');
    expect(vertical).toHaveClass(
      'inpsrcl-stack',
      'inpsrcl-stack--vertical',
      'inpsrcl-stack--align-stretch',
      'inpsrcl-stack--justify-start'
    );
    expect(vertical.style.display).toBe('flex');
    expect(vertical.style.flexDirection).toBe('column');
    expect(vertical.style.gap).toBe('var(--inpsrcl-space-3, 0.75rem)');
    expect(vertical.style.alignItems).toBe('stretch');
    expect(vertical.style.justifyContent).toBe('flex-start');
    expect(vertical.style.paddingTop).toBe('var(--inpsrcl-space-4, 1rem)');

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
      'inpsrcl-stack',
      'inpsrcl-stack--horizontal',
      'inpsrcl-stack--inline',
      'inpsrcl-stack--wrap',
      'inpsrcl-stack--full-width',
      'inpsrcl-stack--align-center',
      'inpsrcl-stack--justify-between'
    );
    expect(horizontal.style.display).toBe('inline-flex');
    expect(horizontal.style.flexDirection).toBe('row');
    expect(horizontal.style.gap).toBe('var(--inpsrcl-space-5, 1.25rem)');
    expect(horizontal.style.alignItems).toBe('center');
    expect(horizontal.style.justifyContent).toBe('space-between');
    expect(horizontal.style.flexWrap).toBe('wrap');
    expect(horizontal.style.width).toBe('100%');

    rerender(
      <Stack
        data-testid="reverse-stack"
        direction="row-reverse"
        rowGap={2}
        columnGap={6}
        align="baseline"
        justify="evenly"
        wrap="wrap-reverse"
      >
        <span>A</span>
        <span>B</span>
      </Stack>
    );

    const reversed = screen.getByTestId('reverse-stack');
    expect(reversed).toHaveClass(
      'inpsrcl-stack--row-reverse',
      'inpsrcl-stack--wrap-reverse',
      'inpsrcl-stack--align-baseline',
      'inpsrcl-stack--justify-evenly'
    );
    expect(reversed.style.flexDirection).toBe('row-reverse');
    expect(reversed.style.rowGap).toBe('var(--inpsrcl-space-2, 0.5rem)');
    expect(reversed.style.columnGap).toBe('var(--inpsrcl-space-6, 1.5rem)');
    expect(reversed.style.alignItems).toBe('baseline');
    expect(reversed.style.justifyContent).toBe('space-evenly');
    expect(reversed.style.flexWrap).toBe('wrap-reverse');

    rerender(
      <Stack data-testid="nowrap-stack" wrap={false}>
        <span>C</span>
      </Stack>
    );
    const nowrapStack = screen.getByTestId('nowrap-stack');
    expect(nowrapStack).toHaveClass('inpsrcl-stack--nowrap');
    expect(nowrapStack.style.flexWrap).toBe('nowrap');
  });

  it('renders Grid and GridItem with column templates, placement, responsive breakpoints, minChildWidth, and gaps', () => {
    const gridRef = createRef<HTMLDivElement>();
    const itemRef = createRef<HTMLDivElement>();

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
        alignContent="between"
        justifyContent="around"
        flow="column dense"
        autoRows="minmax(80px, auto)"
        autoColumns="1fr"
        fullWidth
      >
        <GridItem
          ref={itemRef}
          data-testid="span-item"
          colSpan={2}
          rowSpan="full"
          p={3}
          bg="surface"
        >
          Spanning Cell
        </GridItem>
        <GridItem data-testid="positioned-item" colStart={1} colEnd={4} rowStart={2} rowEnd={3}>
          Cell 2
        </GridItem>
        <GridItem data-testid="area-item" area="footer">
          Footer Area
        </GridItem>
      </Grid>
    );

    const fixedGrid = screen.getByTestId('fixed-grid');
    expect(gridRef.current).toBe(fixedGrid);
    expect(fixedGrid).toHaveClass('inpsrcl-grid', 'inpsrcl-grid--full-width');
    expect(fixedGrid.style.display).toBe('grid');
    expect(fixedGrid.style.gridTemplateColumns).toMatch(/^repeat\(3, minmax\(0(?:px)?, 1fr\)\)$/);
    expect(fixedGrid.style.gridTemplateRows).toMatch(/^repeat\(2, minmax\(0(?:px)?, 1fr\)\)$/);
    expect(fixedGrid.style.rowGap).toBe('var(--inpsrcl-space-2, 0.5rem)');
    expect(fixedGrid.style.columnGap).toBe('var(--inpsrcl-space-6, 1.5rem)');
    expect(fixedGrid.style.alignItems).toBe('center');
    expect(fixedGrid.style.justifyItems).toBe('stretch');
    expect(fixedGrid.style.alignContent).toBe('space-between');
    expect(fixedGrid.style.justifyContent).toBe('space-around');
    expect(fixedGrid.style.gridAutoFlow).toBe('column dense');
    expect(fixedGrid.style.gridAutoRows).toBe('minmax(80px, auto)');
    expect(fixedGrid.style.gridAutoColumns).toBe('1fr');
    expect(fixedGrid.style.width).toBe('100%');

    const spanItem = screen.getByTestId('span-item');
    expect(itemRef.current).toBe(spanItem);
    expect(spanItem).toHaveClass('inpsrcl-grid-item');
    expect(spanItem.style.gridColumn).toBe('span 2 / span 2');
    expect(spanItem.style.gridRow).toBe('1 / -1');
    expect(spanItem.style.paddingTop).toBe('var(--inpsrcl-space-3, 0.75rem)');
    expect(spanItem.style.backgroundColor).toBe('var(--inpsrcl-color-surface, #ffffff)');

    const positionedItem = screen.getByTestId('positioned-item');
    expect(positionedItem.style.gridColumnStart).toBe('1');
    expect(positionedItem.style.gridColumnEnd).toBe('4');
    expect(positionedItem.style.gridRowStart).toBe('2');
    expect(positionedItem.style.gridRowEnd).toBe('3');
    expect(screen.getByTestId('area-item').style.gridArea).toBe('footer');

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
      'inpsrcl-grid',
      'inpsrcl-grid--inline',
      'inpsrcl-grid--responsive'
    );
    expect(responsiveGrid.style.display).toBe('inline-grid');
    expect(responsiveGrid.style.getPropertyValue('--inpsrcl-grid-cols')).toBe(
      'repeat(1, minmax(0, 1fr))'
    );
    expect(responsiveGrid.style.getPropertyValue('--inpsrcl-grid-cols-sm')).toBe(
      'repeat(2, minmax(0, 1fr))'
    );
    expect(responsiveGrid.style.getPropertyValue('--inpsrcl-grid-cols-lg')).toBe(
      'repeat(4, minmax(0, 1fr))'
    );
    expect(responsiveGrid.style.getPropertyValue('--inpsrcl-grid-cols-2xl')).toBe('240px 1fr');

    rerender(
      <Grid data-testid="autofit-grid" minChildWidth={220} gap={3}>
        <div>Auto</div>
      </Grid>
    );
    const autofitGrid = screen.getByTestId('autofit-grid');
    expect(autofitGrid.style.gridTemplateColumns).toBe(
      'repeat(auto-fit, minmax(min(100%, 220px), 1fr))'
    );
    expect(autofitGrid.style.gap).toBe('var(--inpsrcl-space-3, 0.75rem)');
  });

  it('renders Container with breakpoint max-widths, maxW alias, centering, fluid mode, and gutters', () => {
    expect(resolveContainerMaxWidth(undefined)).toBe(CONTAINER_MAX_WIDTHS.xl);
    expect(resolveContainerMaxWidth('prose')).toBe('65ch');
    expect(resolveContainerMaxWidth(960)).toBe('960px');
    expect(resolveContainerMaxWidth('72rem')).toBe('72rem');
    expect(resolveContainerMaxWidth('md', true)).toBe('100%');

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
      'inpsrcl-container',
      'inpsrcl-container--centered',
      'inpsrcl-container--md'
    );
    expect(main.style.width).toBe('100%');
    expect(main.style.maxWidth).toBe(CONTAINER_MAX_WIDTHS.md);
    expect(main.style.marginLeft).toBe('auto');
    expect(main.style.marginRight).toBe('auto');
    expect(main.style.paddingLeft).toBe('var(--inpsrcl-space-4, 1rem)');
    expect(main.style.paddingRight).toBe('var(--inpsrcl-space-4, 1rem)');

    rerender(
      <Container data-testid="prose-container" maxW="prose" px={0}>
        Prose Content
      </Container>
    );
    const prose = screen.getByTestId('prose-container');
    expect(prose).toHaveClass('inpsrcl-container--prose');
    expect(prose.style.maxWidth).toBe('65ch');
    expect(prose.style.paddingLeft).toBe('var(--inpsrcl-space-0, 0px)');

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
      'inpsrcl-container',
      'inpsrcl-container--fluid',
      'inpsrcl-container--center-content'
    );
    expect(fluidEl).not.toHaveClass('inpsrcl-container--lg');
    expect(fluidEl.style.maxWidth).toBe('100%');
    expect(fluidEl.style.marginLeft).toBe('');
    expect(fluidEl.style.display).toBe('flex');
    expect(fluidEl.style.flexDirection).toBe('column');
    expect(fluidEl.style.alignItems).toBe('center');
    expect(fluidEl.style.paddingLeft).toBe('var(--inpsrcl-space-8, 2rem)');
  });

  it('renders Portal into document.body, custom elements, DocumentFragments, refs, and inline when disabled', () => {
    const customRoot = document.createElement('div');
    customRoot.setAttribute('data-testid', 'custom-portal-root');
    document.body.appendChild(customRoot);

    const fragment = document.createDocumentFragment();
    expect(resolvePortalContainer(null)).toBeNull();
    expect(resolvePortalContainer(undefined)).toBe(document.body);
    expect(resolvePortalContainer(undefined, null)).toBeNull();
    expect(resolvePortalContainer(fragment)).toBe(fragment);
    expect(resolvePortalContainer(() => null)).toBeNull();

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
        <Portal container={fragment}>
          <div data-testid="fragment-portal-child">Fragment Portal</div>
        </Portal>
      </div>
    );
    expect(fragment.querySelector('[data-testid="fragment-portal-child"]')).toHaveTextContent(
      'Fragment Portal'
    );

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
        <VisuallyHidden ref={spanRef} data-testid="sr-label" style={{ opacity: 0.9 }}>
          Close dialog
        </VisuallyHidden>
        <VisuallyHidden ref={linkRef} as="a" href="#main-content" focusable data-testid="skip-link">
          Skip to main content
        </VisuallyHidden>
      </>
    );

    expect(VISUALLY_HIDDEN_STYLE.clipPath).toBe('inset(50%)');

    const srLabel = screen.getByTestId('sr-label');
    expect(srLabel.tagName).toBe('SPAN');
    expect(spanRef.current).toBe(srLabel);
    expect(srLabel).toHaveClass('inpsrcl-visually-hidden');
    expect(srLabel).not.toHaveClass('inpsrcl-visually-hidden--focusable');
    expect(srLabel.style.position).toBe('absolute');
    expect(srLabel.style.width).toBe('1px');
    expect(srLabel.style.height).toBe('1px');
    expect(srLabel.style.overflow).toBe('hidden');
    expect(srLabel.style.whiteSpace).toBe('nowrap');
    expect(srLabel.style.margin).toBe('-1px');
    expect(srLabel.style.opacity).toBe('0.9');

    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink.tagName).toBe('A');
    expect(linkRef.current).toBe(skipLink);
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(skipLink).toHaveClass('inpsrcl-visually-hidden', 'inpsrcl-visually-hidden--focusable');
    expect(skipLink.style.position).toBe('');
  });
});
