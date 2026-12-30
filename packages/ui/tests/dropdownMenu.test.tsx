import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DropdownMenu,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuTrigger,
  ThemeProvider,
  type DropdownMenuCloseReason,
} from '../src/index';

describe('DropdownMenu component', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('links WAI-ARIA trigger/menu attributes, mounts via Portal, and forwards refs', async () => {
    const user = userEvent.setup();
    const triggerRef = createRef<HTMLButtonElement>();
    const listRef = createRef<HTMLDivElement>();
    const itemRef = createRef<HTMLButtonElement>();
    const separatorRef = createRef<HTMLDivElement>();

    const { container } = render(
      <DropdownMenu id="actions-menu">
        <MenuTrigger ref={triggerRef}>
          <button type="button">Actions</button>
        </MenuTrigger>
        <MenuList ref={listRef} size="lg" className="custom-menu-list">
          <MenuItem ref={itemRef} shortcut="⌘E" icon={<span data-testid="edit-icon">E</span>}>
            Edit
          </MenuItem>
          <MenuSeparator ref={separatorRef} />
          <MenuItem tone="danger" description="Permanently remove item">
            Delete
          </MenuItem>
        </MenuList>
      </DropdownMenu>
    );

    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(triggerRef.current).toBe(trigger);
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).not.toHaveAttribute('aria-controls');
    expect(trigger).toHaveAttribute('data-state', 'closed');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);

    const menu = screen.getByRole('menu', { name: 'Actions' });
    expect(menu).toHaveAttribute('aria-orientation', 'vertical');
    expect(menu).toHaveClass('inpsrcl-menu-list', 'inpsrcl-menu-list--size-lg', 'custom-menu-list');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', menu.id);
    expect(trigger).toHaveAttribute('data-state', 'open');
    expect(document.body).toContainElement(menu);
    expect(container).not.toContainElement(menu);

    const editItem = within(menu).getByRole('menuitem', { name: /Edit/ });
    const separator = within(menu).getByRole('separator');
    const deleteItem = within(menu).getByRole('menuitem', { name: /Delete/ });

    expect(listRef.current).toBe(menu);
    expect(itemRef.current).toBe(editItem);
    expect(separatorRef.current).toBe(separator);
    expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
    expect(editItem).toHaveFocus();
    expect(editItem).toHaveAttribute('tabindex', '0');
    expect(deleteItem).toHaveClass('inpsrcl-menu-item--tone-danger');
    expect(within(menu).getByText('Permanently remove item')).toBeInTheDocument();
  });

  it('supports WAI-ARIA ArrowUp/ArrowDown/Home/End wrapping, disabled item skipping, and typeahead', async () => {
    const user = userEvent.setup();
    const onSelectDisabled = vi.fn();
    const onSelectArchive = vi.fn();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>
          <button type="button">File</button>
        </DropdownMenu.Trigger>
        <DropdownMenu.List>
          <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
          <DropdownMenu.Item disabled={true} onSelect={onSelectDisabled}>
            Share
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={onSelectArchive}>Archive</DropdownMenu.Item>
          <DropdownMenu.Item textValue="Settings">Preferences</DropdownMenu.Item>
        </DropdownMenu.List>
      </DropdownMenu>
    );

    const trigger = screen.getByRole('button', { name: 'File' });
    trigger.focus();

    // ArrowUp opens menu and focuses last enabled item
    await user.keyboard('{ArrowUp}');
    const menu = screen.getByRole('menu', { name: 'File' });
    const duplicate = within(menu).getByRole('menuitem', { name: 'Duplicate' });
    const share = within(menu).getByRole('menuitem', { name: 'Share' });
    const archive = within(menu).getByRole('menuitem', { name: 'Archive' });
    const prefs = within(menu).getByRole('menuitem', { name: 'Preferences' });

    expect(share).toHaveAttribute('aria-disabled', 'true');
    expect(prefs).toHaveFocus();

    // ArrowDown wraps from last enabled item to first enabled item
    await user.keyboard('{ArrowDown}');
    expect(duplicate).toHaveFocus();

    // ArrowDown skips disabled 'Share' item and focuses 'Archive'
    await user.keyboard('{ArrowDown}');
    expect(archive).toHaveFocus();

    // ArrowUp skips disabled 'Share' back to 'Duplicate'
    await user.keyboard('{ArrowUp}');
    expect(duplicate).toHaveFocus();

    // End / Home jump to last and first enabled items
    await user.keyboard('{End}');
    expect(prefs).toHaveFocus();
    await user.keyboard('{Home}');
    expect(duplicate).toHaveFocus();

    // Typeahead matches textValue ('Settings' -> Preferences) and item text ('ar' -> Archive)
    await user.keyboard('s');
    expect(prefs).toHaveFocus();
    await user.keyboard('a');
    expect(archive).toHaveFocus();

    // Clicking disabled item does not activate or close menu
    await user.click(share);
    expect(onSelectDisabled).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // Pressing Enter on focused enabled item activates it, closes menu, and restores trigger focus
    act(() => {
      archive.focus();
    });
    await user.keyboard('{Enter}');
    expect(onSelectArchive).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('opens with Enter/Space on trigger and dismisses on Escape, Tab, and click outside', async () => {
    const user = userEvent.setup();
    const reasons: DropdownMenuCloseReason[] = [];

    render(
      <div>
        <button type="button">Outside Button</button>
        <DropdownMenu onClose={(reason) => reasons.push(reason)}>
          <MenuTrigger asChild={false}>Menu Button</MenuTrigger>
          <MenuList>
            <MenuItem>Profile</MenuItem>
            <MenuItem>Billing</MenuItem>
          </MenuList>
        </DropdownMenu>
      </div>
    );

    const trigger = screen.getByRole('button', { name: 'Menu Button' });
    expect(trigger).toHaveClass('inpsrcl-menu-trigger');
    trigger.focus();

    // Enter opens menu and focuses first item
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();

    // Escape closes and restores focus to trigger
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(reasons).toEqual(['escape']);
    expect(trigger).toHaveFocus();

    // Space opens menu and focuses first item
    await user.keyboard(' ');
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();

    // Tab closes menu with 'tab' reason and restores focus
    await user.keyboard('{Tab}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(reasons).toEqual(['escape', 'tab']);
    expect(trigger).toHaveFocus();

    // Click outside dismisses menu without stealing focus back
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Outside Button' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(reasons).toEqual(['escape', 'tab', 'click-outside']);
  });

  it('supports menuitemcheckbox, menuitemradio, closeOnSelect={false}, disablePortal, and matchTriggerWidth', async () => {
    const user = userEvent.setup();

    function CheckableMenuHarness() {
      const [showGrid, setShowGrid] = useState(true);
      const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

      return (
        <DropdownMenu disablePortal={true} matchTriggerWidth={true}>
          <MenuTrigger>
            <button
              type="button"
              ref={(el) => {
                if (el) {
                  Object.defineProperty(el, 'getBoundingClientRect', {
                    configurable: true,
                    value: () => ({
                      top: 50,
                      left: 100,
                      right: 280,
                      bottom: 86,
                      width: 180,
                      height: 36,
                      x: 100,
                      y: 50,
                      toJSON: () => ({}),
                    }),
                  });
                }
              }}
            >
              View Options
            </button>
          </MenuTrigger>
          <MenuList>
            <MenuItem
              role="menuitemcheckbox"
              checked={showGrid}
              closeOnSelect={false}
              onSelect={() => setShowGrid((prev) => !prev)}
            >
              Show Grid
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              role="menuitemradio"
              checked={sortOrder === 'asc'}
              onSelect={() => setSortOrder('asc')}
            >
              Ascending
            </MenuItem>
            <MenuItem
              role="menuitemradio"
              checked={sortOrder === 'desc'}
              onSelect={() => setSortOrder('desc')}
            >
              Descending
            </MenuItem>
          </MenuList>
        </DropdownMenu>
      );
    }

    const { container } = render(<CheckableMenuHarness />);
    const trigger = screen.getByRole('button', { name: 'View Options' });

    await user.click(trigger);
    const menu = screen.getByRole('menu', { name: 'View Options' });
    expect(container).toContainElement(menu);
    expect(menu).toHaveStyle({ minWidth: '180px' });

    const gridCheckbox = within(menu).getByRole('menuitemcheckbox', { name: 'Show Grid' });
    const ascRadio = within(menu).getByRole('menuitemradio', { name: 'Ascending' });
    const descRadio = within(menu).getByRole('menuitemradio', { name: 'Descending' });

    expect(gridCheckbox).toHaveAttribute('aria-checked', 'true');
    expect(ascRadio).toHaveAttribute('aria-checked', 'true');
    expect(descRadio).toHaveAttribute('aria-checked', 'false');

    // Selecting checkbox with closeOnSelect={false} toggles checked and keeps menu open
    fireEvent.keyDown(gridCheckbox, { key: ' ' });
    expect(gridCheckbox).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // Selecting radio item closes menu
    await user.click(descRadio);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    expect(screen.getByRole('menuitemradio', { name: 'Descending' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  });

  it('prevents opening when DropdownMenu disabled={true}', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu disabled={true}>
        <MenuTrigger>
          <button type="button">Locked Menu</button>
        </MenuTrigger>
        <MenuList>
          <MenuItem>Hidden</MenuItem>
        </MenuList>
      </DropdownMenu>
    );

    const trigger = screen.getByRole('button', { name: 'Locked Menu' });
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('animates directional presence cleanly, cancels close on rapid ArrowUp/ArrowDown re-open, and restores focus immediately', () => {
    vi.useFakeTimers();
    const baseGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = baseGetComputedStyle(el);
      if (el instanceof HTMLElement && el.classList.contains('inpsrcl-menu-list')) {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === 'transitionDuration') return '120ms';
            if (prop === 'animationDuration') return '0s';
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      return window.setTimeout(() => cb(16), 16);
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      window.clearTimeout(id);
    });

    const onSelect = vi.fn();
    render(
      <DropdownMenu id="motion-menu" placement="bottom-start">
        <MenuTrigger>
          <button type="button">Options</button>
        </MenuTrigger>
        <MenuList>
          <MenuItem onSelect={onSelect}>Edit</MenuItem>
          <MenuItem>Duplicate</MenuItem>
        </MenuList>
      </DropdownMenu>
    );

    const trigger = screen.getByRole('button', { name: 'Options' });
    trigger.focus();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const menuEl = screen.getByRole('menu', { name: 'Options' });
    expect(menuEl).toHaveAttribute('data-presence', 'opening');
    expect(menuEl).toHaveAttribute('data-side', 'bottom');
    const editItem = within(menuEl).getByRole('menuitem', { name: 'Edit' });
    const duplicateItem = within(menuEl).getByRole('menuitem', { name: 'Duplicate' });
    expect(editItem).toHaveFocus();

    act(() => {
      vi.advanceTimersByTime(16);
    });
    expect(menuEl).toHaveAttribute('data-presence', 'open');

    // Escape closes menu, restores focus to trigger immediately, and blocks activation while closing
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    const closingEl = document.getElementById('motion-menu-list') as HTMLElement;
    expect(closingEl).toHaveAttribute('data-presence', 'closing');
    expect(closingEl).toHaveAttribute('aria-hidden', 'true');

    fireEvent.click(editItem);
    expect(onSelect).not.toHaveBeenCalled();

    // Pressing ArrowUp on trigger while menu is closing cancels exit and focuses last item
    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(closingEl).toHaveAttribute('data-presence', 'open');
    expect(closingEl).not.toHaveAttribute('aria-hidden');
    expect(duplicateItem).toHaveFocus();

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByRole('menu', { name: 'Options' })).toBe(closingEl);

    // Selecting item restores focus immediately and unmounts after transitionend
    fireEvent.click(editItem);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();
    const transitionEvent = new Event('transitionend', { bubbles: true }) as Event & {
      propertyName: string;
    };
    Object.defineProperty(transitionEvent, 'propertyName', { value: 'transform' });
    act(() => {
      closingEl.dispatchEvent(transitionEvent);
    });
    expect(document.getElementById('motion-menu-list')).not.toBeInTheDocument();

    // Reduced-motion mode bypasses exit delay + CSS verification
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <DropdownMenu id="reduced-menu" defaultOpen={true}>
          <MenuTrigger>
            <button type="button">Reduced Menu</button>
          </MenuTrigger>
          <MenuList>
            <MenuItem>Only Item</MenuItem>
          </MenuList>
        </DropdownMenu>
      </ThemeProvider>
    );
    const reducedMenu = screen.getByRole('menu', { name: 'Reduced Menu' });
    expect(reducedMenu).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.getElementById('reduced-menu-list')).not.toBeInTheDocument();

    const menuCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/DropdownMenu/DropdownMenu.css'),
      'utf8'
    );
    expect(menuCss).toContain('--inpsrcl-motion-duration-fast');
    expect(menuCss).toContain('--inpsrcl-motion-easing-enter');
    expect(menuCss).toContain('--inpsrcl-z-popover, 500');
    expect(menuCss).toContain('color-mix');
    expect(menuCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
