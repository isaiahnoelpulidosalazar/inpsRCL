import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as InpsRcl from '../src/index';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Box,
  Combobox,
  CommandPalette,
  Container,
  DatePicker,
  DateRangePicker,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DropdownMenu,
  Grid,
  GridItem,
  MenuItem,
  MenuList,
  MenuTrigger,
  Modal,
  ModalBody,
  ModalHeader,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Portal,
  Select,
  SlideOver,
  SlideOverBody,
  SlideOverFooter,
  SlideOverHeader,
  Stack,
  ThemeProvider,
  ToastProvider,
  Tooltip,
  VisuallyHidden,
  getBodyScrollLockCount,
  useReducedMotion,
  useToast,
} from '../src/index';

function walkCssFiles(dir: string): string[] {
  let results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkCssFiles(fullPath));
    } else if (entry.name.endsWith('.css')) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('Phase 11 library-wide audit, reduced motion, primitives, and edge cases', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    vi.restoreAllMocks();
  });

  it('exports all runtime symbols cleanly with no undefined exports', () => {
    const entries = Object.entries(InpsRcl);
    expect(entries.length).toBeGreaterThanOrEqual(240);
    for (const [symbol, value] of entries) {
      expect(value, `Exported symbol "${symbol}" must be defined`).toBeDefined();
    }
  });

  it('enforces motion token timing consistency and reduced-motion rules across all library CSS files', () => {
    const srcDir = path.resolve(import.meta.dirname, '../src');
    const cssFiles = walkCssFiles(srcDir);
    expect(cssFiles.length).toBeGreaterThanOrEqual(35);

    for (const file of cssFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (/(transition-duration|animation-duration)\s*:/.test(content)) {
        expect(
          content.includes('--inpsrcl-motion-duration-'),
          `${path.relative(srcDir, file)} must source durations from --inpsrcl-motion-duration-* tokens`
        ).toBe(true);
      }
    }

    const stylesCss = fs.readFileSync(path.join(srcDir, 'styles.css'), 'utf8');
    expect(stylesCss).toContain("[data-inpsrcl-reduced-motion='reduce']");
    expect(stylesCss).toContain("[data-inpsrcl-reduced-motion='reduce'][class*='inpsrcl-']");
    expect(stylesCss).toContain('animation-duration: 0.001ms !important;');
    expect(stylesCss).toContain('transition-duration: 0.001ms !important;');
    expect(stylesCss).toContain('@media (prefers-reduced-motion: reduce)');

    // Static layout primitives & typography must stay calm with zero CSS transitions/animations
    const primitivesCss = fs.readFileSync(path.join(srcDir, 'primitives/primitives.css'), 'utf8');
    const typographyCss = fs.readFileSync(
      path.join(srcDir, 'components/Typography/Typography.css'),
      'utf8'
    );
    expect(primitivesCss).not.toMatch(/\b(transition|animation)\b/);
    expect(typographyCss).not.toMatch(/\b(transition|animation)\b/);
  });

  it('propagates reducedMotion="reduce" across every portaled surface rendered outside ThemeProvider DOM root', () => {
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (
        el instanceof HTMLElement &&
        (el.classList.contains('inpsrcl-toast-slot') ||
          el.classList.contains('inpsrcl-toast') ||
          el.classList.contains('inpsrcl-modal') ||
          el.classList.contains('inpsrcl-drawer'))
      ) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration' || prop === 'animationDuration') return '180ms';
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    function PortaledAuditHarness() {
      const { toast, dismiss } = useToast();
      const [modalOpen, setModalOpen] = useState(true);
      const [slideOverOpen, setSlideOverOpen] = useState(true);

      return (
        <div>
          <button
            type="button"
            onClick={() =>
              toast({ id: 'portaled-toast', title: 'Portaled notice', duration: Infinity })
            }
          >
            Push Toast
          </button>
          <button type="button" onClick={() => dismiss('portaled-toast')}>
            Dismiss Toast
          </button>

          <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
            <ModalHeader title="Portaled Modal" />
            <ModalBody>Body</ModalBody>
          </Modal>

          <SlideOver open={slideOverOpen} onClose={() => setSlideOverOpen(false)}>
            <SlideOverHeader title="Portaled SlideOver" />
            <SlideOverBody>Body</SlideOverBody>
          </SlideOver>

          <CommandPalette
            open={true}
            items={[{ id: 'cmd-1', label: 'Open file' }]}
            aria-label="Portaled CommandPalette"
          />

          <Tooltip content="Portaled Tip" open={true}>
            <button type="button">Tip Anchor</button>
          </Tooltip>

          <Popover open={true}>
            <PopoverTrigger>Popover Anchor</PopoverTrigger>
            <PopoverContent aria-label="Portaled Popover">
              <PopoverBody>Popover details</PopoverBody>
            </PopoverContent>
          </Popover>

          <DropdownMenu open={true}>
            <MenuTrigger>Menu Anchor</MenuTrigger>
            <MenuList aria-label="Portaled Menu">
              <MenuItem>First Action</MenuItem>
            </MenuList>
          </DropdownMenu>

          <Select
            open={true}
            aria-label="Portaled Select"
            options={[{ value: 'alpha', label: 'Alpha' }]}
          />

          <Combobox
            open={true}
            aria-label="Portaled Combobox"
            options={[{ value: 'beta', label: 'Beta' }]}
          />

          <DatePicker open={true} aria-label="Portaled Date" calendarLabel="Portaled Date Dialog" />

          <DateRangePicker
            open={true}
            aria-label="Portaled Range"
            calendarLabel="Portaled Range Dialog"
          />
        </div>
      );
    }

    const { container } = render(
      <ThemeProvider reducedMotion="reduce">
        <ToastProvider>
          <PortaledAuditHarness />
        </ToastProvider>
      </ThemeProvider>
    );

    // Trigger portaled toast
    fireEvent.click(screen.getByRole('button', { name: 'Push Toast' }));
    const toastRegion = screen.getByRole('region', { name: 'Notifications' });
    expect(container).not.toContainElement(toastRegion);
    expect(toastRegion).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    expect(screen.getByText('Portaled notice')).toBeInTheDocument();

    // Portaled toast unmounts synchronously on dismiss despite 180ms computedStyle mock
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Toast' }));
    expect(screen.queryByText('Portaled notice')).not.toBeInTheDocument();

    // Remaining portaled overlays/popups
    const checks: HTMLElement[] = [
      screen.getByRole('dialog', { name: 'Portaled Modal' }),
      screen.getByRole('dialog', { name: 'Portaled SlideOver' }),
      screen.getByRole('dialog', { name: 'Portaled CommandPalette' }),
      screen.getByRole('tooltip'),
      screen.getByRole('dialog', { name: 'Portaled Popover' }),
      screen.getByRole('menu', { name: 'Portaled Menu' }),
      screen.getByRole('listbox', { name: 'Portaled Select' }),
      screen.getByRole('listbox', { name: 'Portaled Combobox' }),
      screen.getByRole('dialog', { name: 'Portaled Date Dialog' }),
      screen.getByRole('dialog', { name: 'Portaled Range Dialog' }),
    ];

    for (const surface of checks) {
      expect(container).not.toContainElement(surface);
      expect(document.body).toContainElement(surface);
      expect(surface).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    }
  });

  it('respects OS prefers-reduced-motion media query inside useReducedMotion without ThemeProvider', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    function MediaProbe() {
      const reduced = useReducedMotion();
      return <span data-testid="reduced-probe">{String(reduced)}</span>;
    }

    render(<MediaProbe />);
    expect(screen.getByTestId('reduced-probe')).toHaveTextContent('true');

    window.matchMedia = originalMatchMedia;
  });

  it('keeps layout, Portal, and VisuallyHidden primitives static with forwarded refs', () => {
    const boxRef = createRef<HTMLDivElement>();
    const stackRef = createRef<HTMLDivElement>();
    const gridRef = createRef<HTMLDivElement>();
    const gridItemRef = createRef<HTMLDivElement>();
    const containerRef = createRef<HTMLElement>();
    const hiddenRef = createRef<HTMLSpanElement>();

    const { container } = render(
      <Container ref={containerRef} as="main" maxWidth="lg" data-testid="audit-container">
        <Box ref={boxRef} p={3} data-testid="audit-box">
          <Stack ref={stackRef} gap={2} data-testid="audit-stack">
            <Grid ref={gridRef} columns={2} gap={2} data-testid="audit-grid">
              <GridItem ref={gridItemRef} colSpan={1} data-testid="audit-grid-item">
                Static Item
              </GridItem>
            </Grid>
          </Stack>
        </Box>
        <VisuallyHidden ref={hiddenRef} data-testid="audit-hidden">
          Screen reader context
        </VisuallyHidden>
        <Portal>
          <span data-testid="audit-portal-node">Mounted outside</span>
        </Portal>
      </Container>
    );

    const nodes = [
      containerRef.current!,
      boxRef.current!,
      stackRef.current!,
      gridRef.current!,
      gridItemRef.current!,
      hiddenRef.current!,
    ];

    for (const node of nodes) {
      expect(node).toBeInTheDocument();
      expect(node).not.toHaveAttribute('data-presence');
      expect(node).not.toHaveAttribute('data-state');
      expect(node.style.transition).toBe('');
      expect(node.style.animation).toBe('');
    }

    const portaled = screen.getByTestId('audit-portal-node');
    expect(container).not.toContainElement(portaled);
    expect(document.body).toContainElement(portaled);
  });

  it('maintains 100% behavioral and transition parity between SlideOver* aliases and Drawer*', () => {
    expect(SlideOver).toBe(Drawer);
    expect(SlideOverHeader).toBe(DrawerHeader);
    expect(SlideOverBody).toBe(DrawerBody);
    expect(SlideOverFooter).toBe(DrawerFooter);

    vi.useFakeTimers();
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (el instanceof HTMLElement && el.classList.contains('inpsrcl-drawer')) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration') return '220ms';
            if (prop === 'animationDuration') return '0s';
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) =>
      window.setTimeout(() => cb(16), 16)
    );
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => window.clearTimeout(id));

    function ParityHarness() {
      const [open, setOpen] = useState(true);
      return (
        <SlideOver open={open} placement="bottom" size="lg" onClose={() => setOpen(false)}>
          <SlideOverHeader title="Parity Sheet" subtitle="Synced with Drawer" />
          <SlideOverBody>Content</SlideOverBody>
          <SlideOverFooter>
            <button type="button" onClick={() => setOpen(false)}>
              Confirm
            </button>
          </SlideOverFooter>
        </SlideOver>
      );
    }

    render(<ParityHarness />);
    const panel = screen.getByRole('dialog', { name: 'Parity Sheet' });
    expect(panel).toHaveClass(
      'inpsrcl-drawer',
      'inpsrcl-drawer--placement-bottom',
      'inpsrcl-drawer--size-lg'
    );
    expect(panel).toHaveAccessibleDescription('Synced with Drawer');
    expect(getBodyScrollLockCount()).toBe(1);

    act(() => {
      vi.advanceTimersByTime(16);
    });
    expect(panel).toHaveAttribute('data-presence', 'open');

    fireEvent.click(within(panel).getByRole('button', { name: 'Confirm' }));
    expect(panel).toHaveAttribute('data-presence', 'closing');
    expect(getBodyScrollLockCount()).toBe(1);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.queryByRole('dialog', { name: 'Parity Sheet' })).not.toBeInTheDocument();
    expect(getBodyScrollLockCount()).toBe(0);
  });

  it('handles rapid open/close toggles, keyboard escape, and ARIA cleanup without leaked scroll locks or timers', () => {
    vi.useFakeTimers();
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (
        el instanceof HTMLElement &&
        (el.classList.contains('inpsrcl-tooltip') ||
          el.classList.contains('inpsrcl-popover') ||
          el.classList.contains('inpsrcl-menu-list') ||
          el.classList.contains('inpsrcl-accordion__content') ||
          el.classList.contains('inpsrcl-modal'))
      ) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration') return '160ms';
            if (prop === 'animationDuration') return '0s';
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) =>
      window.setTimeout(() => cb(16), 16)
    );
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => window.clearTimeout(id));

    function RapidToggleHarness() {
      const [modalOpen, setModalOpen] = useState(false);

      return (
        <div>
          <Tooltip content="Quick tip" openDelay={150} closeDelay={80}>
            <button type="button">Hover Me</button>
          </Tooltip>

          <Popover>
            <PopoverTrigger>Toggle Popover</PopoverTrigger>
            <PopoverContent aria-label="Rapid Popover">
              <button type="button">Popover Action</button>
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <MenuTrigger>Toggle Menu</MenuTrigger>
            <MenuList aria-label="Rapid Menu">
              <MenuItem>Copy</MenuItem>
              <MenuItem>Delete</MenuItem>
            </MenuList>
          </DropdownMenu>

          <Accordion type="single" defaultValue="">
            <AccordionItem value="sec-1">
              <AccordionTrigger>Section One</AccordionTrigger>
              <AccordionContent>Section Body</AccordionContent>
            </AccordionItem>
          </Accordion>

          <button type="button" onClick={() => setModalOpen(true)}>
            Launch Modal
          </button>
          <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
            <ModalHeader title="Rapid Modal" />
            <ModalBody>Modal body</ModalBody>
          </Modal>
        </div>
      );
    }

    render(<RapidToggleHarness />);

    // 1. Tooltip rapid hover-enter -> hover-leave cancels pending open before tooltip mounts
    const tipTrigger = screen.getByRole('button', { name: 'Hover Me' });
    fireEvent.mouseEnter(tipTrigger);
    act(() => {
      vi.advanceTimersByTime(60);
    });
    fireEvent.mouseLeave(tipTrigger);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(tipTrigger).not.toHaveAttribute('aria-describedby');

    // Open tooltip fully then hit Escape
    fireEvent.mouseEnter(tipTrigger);
    act(() => {
      vi.advanceTimersByTime(170);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    expect(tipTrigger).toHaveAttribute('aria-describedby');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(tipTrigger).not.toHaveAttribute('aria-describedby');
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // 2. Popover rapid open -> close -> reopen mid-exit -> Escape restores focus
    const popBtn = screen.getByRole('button', { name: 'Toggle Popover' });
    fireEvent.click(popBtn);
    act(() => {
      vi.advanceTimersByTime(16);
    });
    expect(popBtn).toHaveAttribute('aria-expanded', 'true');
    const popDialog = screen.getByRole('dialog', { name: 'Rapid Popover' });
    expect(popDialog).toHaveAttribute('data-presence', 'open');
    fireEvent.click(popBtn);
    expect(popDialog).toHaveAttribute('data-presence', 'closing');
    expect(popDialog).toHaveAttribute('aria-hidden', 'true');
    // Reopen mid-exit cancels unmount
    fireEvent.click(popBtn);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(popDialog).toHaveAttribute('data-presence', 'open');
    expect(popDialog).not.toHaveAttribute('aria-hidden');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(popBtn).toHaveFocus();
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByRole('dialog', { name: 'Rapid Popover' })).not.toBeInTheDocument();

    // 3. DropdownMenu keyboard open with ArrowUp -> navigates to last item -> Escape closes cleanly
    const menuBtn = screen.getByRole('button', { name: 'Toggle Menu' });
    fireEvent.keyDown(menuBtn, { key: 'ArrowUp' });
    act(() => {
      vi.advanceTimersByTime(16);
    });
    const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
    expect(deleteItem).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menuBtn).toHaveFocus();
    expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByRole('menu', { name: 'Rapid Menu' })).not.toBeInTheDocument();

    // 4. Accordion rapid toggle rescues panel mid-exit without getting stuck hidden
    const accTrigger = screen.getByRole('button', { name: 'Section One' });
    fireEvent.click(accTrigger);
    act(() => {
      vi.advanceTimersByTime(16);
    });
    const accRegion = screen.getByRole('region', { name: 'Section One' });
    expect(accRegion).toHaveAttribute('data-presence', 'open');
    fireEvent.click(accTrigger);
    expect(accRegion).toHaveAttribute('data-presence', 'closing');
    fireEvent.click(accTrigger);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(accRegion).toHaveAttribute('data-presence', 'open');
    expect(accRegion.hidden).toBe(false);

    // Collapse fully and confirm hidden
    fireEvent.click(accTrigger);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(accTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(accRegion.hidden).toBe(true);

    // 5. Modal rapid toggle mid-exit retains & releases body scroll lock without leaks
    const modalLaunch = screen.getByRole('button', { name: 'Launch Modal' });
    fireEvent.click(modalLaunch);
    act(() => {
      vi.advanceTimersByTime(16);
    });
    expect(getBodyScrollLockCount()).toBe(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(getBodyScrollLockCount()).toBe(1);
    fireEvent.click(modalLaunch);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getByRole('dialog', { name: 'Rapid Modal' })).toHaveAttribute(
      'data-presence',
      'open'
    );
    expect(getBodyScrollLockCount()).toBe(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByRole('dialog', { name: 'Rapid Modal' })).not.toBeInTheDocument();
    expect(getBodyScrollLockCount()).toBe(0);
  });
});
