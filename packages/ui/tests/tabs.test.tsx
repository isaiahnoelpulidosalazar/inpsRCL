import fs from 'node:fs';
import path from 'node:path';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tab, TabList, TabPanel, TabPanels, Tabs, ThemeProvider } from '../src/index';

describe('Tabs component', () => {
  it('links WAI-ARIA tab/tabpanel attributes, auto-selects first enabled tab, and forwards refs', async () => {
    const user = userEvent.setup();
    const rootRef = createRef<HTMLDivElement>();
    const listRef = createRef<HTMLDivElement>();
    const tabRef = createRef<HTMLButtonElement>();
    const panelsRef = createRef<HTMLDivElement>();
    const panelRef = createRef<HTMLDivElement>();

    render(
      <Tabs ref={rootRef} variant="pills" size="lg" fitted={true} className="custom-tabs">
        <TabList ref={listRef} aria-label="Account sections">
          <Tab ref={tabRef} value="overview" icon={<span data-testid="tab-icon">*</span>}>
            Overview
          </Tab>
          <Tab value="security" badge={<span data-testid="tab-badge">2</span>}>
            Security
          </Tab>
          <Tab value="billing">Billing</Tab>
        </TabList>
        <TabPanels ref={panelsRef}>
          <TabPanel ref={panelRef} value="overview">
            Overview panel content
          </TabPanel>
          <TabPanel value="security">Security panel content</TabPanel>
          <TabPanel value="billing">Billing panel content</TabPanel>
        </TabPanels>
      </Tabs>
    );

    const tablist = screen.getByRole('tablist', { name: 'Account sections' });
    const overviewTab = screen.getByRole('tab', { name: 'Overview' });
    const securityTab = screen.getByRole('tab', { name: /Security/ });
    const overviewPanel = screen.getByRole('tabpanel', { name: 'Overview' });

    expect(rootRef.current).toHaveClass(
      'inpsrcl-tabs',
      'inpsrcl-tabs--pills',
      'inpsrcl-tabs--size-lg',
      'custom-tabs'
    );
    expect(listRef.current).toBe(tablist);
    expect(tablist).toHaveAttribute('aria-orientation', 'horizontal');
    expect(tablist).toHaveClass('inpsrcl-tabs__list--fitted');
    expect(tabRef.current).toBe(overviewTab);
    expect(panelsRef.current).toHaveClass('inpsrcl-tabs__panels');
    expect(panelRef.current).toBe(overviewPanel);

    expect(overviewTab).toHaveAttribute('aria-selected', 'true');
    expect(overviewTab).toHaveAttribute('tabindex', '0');
    expect(overviewTab).toHaveAttribute('aria-controls', overviewPanel.id);
    expect(overviewPanel).toHaveAttribute('aria-labelledby', overviewTab.id);
    expect(overviewPanel).toHaveTextContent('Overview panel content');

    expect(securityTab).toHaveAttribute('aria-selected', 'false');
    expect(securityTab).toHaveAttribute('tabindex', '-1');
    expect(screen.queryByText('Security panel content')).not.toBeInTheDocument();

    await user.click(securityTab);
    expect(securityTab).toHaveAttribute('aria-selected', 'true');
    expect(overviewTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tabpanel', { name: /Security/ })).toHaveTextContent(
      'Security panel content'
    );
    expect(screen.queryByText('Overview panel content')).not.toBeInTheDocument();
  });

  it('supports horizontal automatic activation with ArrowLeft/ArrowRight/Home/End and skips disabled tabs', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Tabs defaultValue="tab-1" activationMode="automatic" onValueChange={onValueChange}>
        <Tabs.List aria-label="Horizontal automatic">
          <Tabs.Tab value="tab-1">First</Tabs.Tab>
          <Tabs.Tab value="tab-2" disabled={true}>
            Disabled
          </Tabs.Tab>
          <Tabs.Tab value="tab-3">Third</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panels>
          <Tabs.Panel value="tab-1">Panel 1</Tabs.Panel>
          <Tabs.Panel value="tab-2">Panel 2</Tabs.Panel>
          <Tabs.Panel value="tab-3">Panel 3</Tabs.Panel>
        </Tabs.Panels>
      </Tabs>
    );

    const first = screen.getByRole('tab', { name: 'First' });
    const disabled = screen.getByRole('tab', { name: 'Disabled' });
    const third = screen.getByRole('tab', { name: 'Third' });

    expect(disabled).toBeDisabled();
    act(() => {
      first.focus();
    });

    // ArrowDown does nothing in horizontal orientation
    await user.keyboard('{ArrowDown}');
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute('aria-selected', 'true');

    // ArrowRight skips disabled tab, focuses and immediately activates Third
    await user.keyboard('{ArrowRight}');
    expect(third).toHaveFocus();
    expect(third).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith('tab-3');
    expect(screen.getByText('Panel 3')).toBeVisible();

    // ArrowRight wraps around to First
    await user.keyboard('{ArrowRight}');
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith('tab-1');

    // ArrowLeft wraps to Third
    await user.keyboard('{ArrowLeft}');
    expect(third).toHaveFocus();
    expect(third).toHaveAttribute('aria-selected', 'true');

    // Home / End
    await user.keyboard('{Home}');
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{End}');
    expect(third).toHaveFocus();
    expect(third).toHaveAttribute('aria-selected', 'true');
  });

  it('supports vertical orientation with ArrowUp/ArrowDown and manual activation via Enter/Space', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Tabs
        orientation="vertical"
        activationMode="manual"
        defaultValue="profile"
        onValueChange={onValueChange}
      >
        <TabList aria-label="Settings navigation">
          <Tab value="profile">Profile</Tab>
          <Tab value="notifications">Notifications</Tab>
          <Tab value="api">API Keys</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="profile">Profile settings</TabPanel>
          <TabPanel value="notifications">Notification preferences</TabPanel>
          <TabPanel value="api">API keys list</TabPanel>
        </TabPanels>
      </Tabs>
    );

    const tablist = screen.getByRole('tablist', { name: 'Settings navigation' });
    expect(tablist).toHaveAttribute('aria-orientation', 'vertical');

    const profileTab = screen.getByRole('tab', { name: 'Profile' });
    const notifTab = screen.getByRole('tab', { name: 'Notifications' });
    const apiTab = screen.getByRole('tab', { name: 'API Keys' });

    act(() => {
      profileTab.focus();
    });

    // ArrowRight does nothing in vertical orientation
    await user.keyboard('{ArrowRight}');
    expect(profileTab).toHaveFocus();

    // ArrowDown moves focus WITHOUT activating Notifications in manual mode
    await user.keyboard('{ArrowDown}');
    expect(notifTab).toHaveFocus();
    expect(notifTab).toHaveAttribute('aria-selected', 'false');
    expect(profileTab).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByText('Profile settings')).toBeVisible();

    // Pressing Enter activates focused tab
    await user.keyboard('{Enter}');
    expect(notifTab).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).toHaveBeenCalledWith('notifications');
    expect(screen.getByText('Notification preferences')).toBeVisible();

    // ArrowDown moves focus to API Keys; Space activates it
    await user.keyboard('{ArrowDown}');
    expect(apiTab).toHaveFocus();
    expect(apiTab).toHaveAttribute('aria-selected', 'false');
    await user.keyboard(' ');
    expect(apiTab).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith('api');
    expect(screen.getByText('API keys list')).toBeVisible();

    // ArrowUp moves focus back to Notifications without activating it
    await user.keyboard('{ArrowUp}');
    expect(notifTab).toHaveFocus();
    expect(apiTab).toHaveAttribute('aria-selected', 'true');
  });

  it('supports controlled mode, keepMounted + lazyMount, and nested Tabs isolation', async () => {
    const user = userEvent.setup();

    function ControlledTabs() {
      const [active, setActive] = useState('one');
      return (
        <Tabs value={active} onValueChange={setActive} keepMounted={true} lazyMount={true}>
          <TabList aria-label="Controlled tabs">
            <Tab value="one">One</Tab>
            <Tab value="two">Two</Tab>
            <Tab value="three">Three</Tab>
          </TabList>
          <TabPanels>
            <TabPanel value="one">
              Panel One Content
              <Tabs defaultValue="nested-a">
                <TabList aria-label="Nested tabs">
                  <Tab value="nested-a">Nested A</Tab>
                  <Tab value="nested-b">Nested B</Tab>
                </TabList>
                <TabPanels>
                  <TabPanel value="nested-a">Nested A Body</TabPanel>
                  <TabPanel value="nested-b">Nested B Body</TabPanel>
                </TabPanels>
              </Tabs>
            </TabPanel>
            <TabPanel value="two">Panel Two Content</TabPanel>
            <TabPanel value="three">Panel Three Content</TabPanel>
          </TabPanels>
        </Tabs>
      );
    }

    render(<ControlledTabs />);

    expect(screen.getByText('Panel One Content')).toBeVisible();
    // lazyMount=true: Panel Two & Three have not been visited yet
    expect(screen.queryByText('Panel Two Content')).not.toBeInTheDocument();
    expect(screen.queryByText('Panel Three Content')).not.toBeInTheDocument();

    // Nested tab keyboard navigation stays scoped to the nested TabList
    const nestedA = screen.getByRole('tab', { name: 'Nested A' });
    const nestedB = screen.getByRole('tab', { name: 'Nested B' });
    act(() => {
      nestedA.focus();
    });
    await user.keyboard('{ArrowRight}');
    expect(nestedB).toHaveFocus();
    expect(screen.getByText('Nested B Body')).toBeVisible();

    // Switch outer tab to Two, then back to One: Panel Two remains mounted inside hidden panel
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByText('Panel Two Content')).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'One' }));
    expect(screen.getByText('Panel One Content')).toBeVisible();
    const hiddenPanelTwo = screen.getByText('Panel Two Content');
    expect(hiddenPanelTwo).toBeInTheDocument();
    expect(hiddenPanelTwo).toHaveAttribute('hidden');
  });

  it('respects loop={false} and root disabled={true}', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    const { rerender } = render(
      <Tabs defaultValue="b" loop={false} onValueChange={onValueChange}>
        <TabList aria-label="No loop">
          <Tab value="a">A</Tab>
          <Tab value="b">B</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="a">Body A</TabPanel>
          <TabPanel value="b">Body B</TabPanel>
        </TabPanels>
      </Tabs>
    );

    const tabA = screen.getByRole('tab', { name: 'A' });
    const tabB = screen.getByRole('tab', { name: 'B' });

    act(() => {
      tabB.focus();
    });
    await user.keyboard('{ArrowRight}');
    expect(tabB).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();

    act(() => {
      tabA.focus();
    });
    await user.keyboard('{ArrowLeft}');
    expect(tabA).toHaveFocus();

    rerender(
      <Tabs defaultValue="a" disabled={true}>
        <TabList aria-label="Disabled tabs">
          <Tab value="a">A</Tab>
          <Tab value="b">B</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="a">Body A</TabPanel>
          <TabPanel value="b">Body B</TabPanel>
        </TabPanels>
      </Tabs>
    );

    const disabledList = screen.getByRole('tablist', { name: 'Disabled tabs' });
    expect(within(disabledList).getByRole('tab', { name: 'A' })).toBeDisabled();
    expect(within(disabledList).getByRole('tab', { name: 'B' })).toBeDisabled();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('tracks the active tab indicator across tab switches, ResizeObserver, window resize, and vertical mode', async () => {
    const user = userEvent.setup();

    type ObserverEntry = { callback: ResizeObserverCallback; targets: Set<Element> };
    const observers: ObserverEntry[] = [];
    class MockResizeObserver implements ResizeObserver {
      private entry: ObserverEntry;
      constructor(callback: ResizeObserverCallback) {
        this.entry = { callback, targets: new Set() };
        observers.push(this.entry);
      }
      observe(target: Element) {
        this.entry.targets.add(target);
      }
      unobserve(target: Element) {
        this.entry.targets.delete(target);
      }
      disconnect() {
        this.entry.targets.clear();
      }
      trigger() {
        this.entry.callback([], this);
      }
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    let rafCallback: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const mockRects: Record<string, { x: number; y: number; w: number; h: number }> = {
      overview: { x: 0, y: 0, w: 80, h: 36 },
      security: { x: 96, y: 0, w: 92, h: 36 },
      billing: { x: 204, y: 0, w: 72, h: 36 },
    };

    const installLayoutMocks = (tablist: HTMLElement) => {
      for (const tab of tablist.querySelectorAll<HTMLElement>('[role="tab"]')) {
        const key = tab.dataset.value ?? '';
        Object.defineProperties(tab, {
          offsetLeft: { configurable: true, get: () => mockRects[key]?.x ?? 0 },
          offsetTop: { configurable: true, get: () => mockRects[key]?.y ?? 0 },
          offsetWidth: { configurable: true, get: () => mockRects[key]?.w ?? 0 },
          offsetHeight: { configurable: true, get: () => mockRects[key]?.h ?? 0 },
        });
      }
    };

    const { rerender } = render(
      <Tabs defaultValue="overview" variant="line" orientation="horizontal">
        <TabList aria-label="Indicator tabs">
          <Tab value="overview">Overview</Tab>
          <Tab value="security">Security</Tab>
          <Tab value="billing">Billing</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="overview">Overview Panel</TabPanel>
          <TabPanel value="security">Security Panel</TabPanel>
          <TabPanel value="billing">Billing Panel</TabPanel>
        </TabPanels>
      </Tabs>
    );

    const tablist = screen.getByRole('tablist', { name: 'Indicator tabs' });
    installLayoutMocks(tablist);

    // Trigger resize so initial layout mock measurements apply
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    const indicator = tablist.querySelector('.inpsrcl-tabs__indicator') as HTMLSpanElement;
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
    expect(indicator).toHaveAttribute('data-visible', 'true');
    expect(tablist).toHaveAttribute('data-indicator-active', 'true');
    // Initial measurement renders without initial slide-in transition until next animation frame
    expect(indicator).not.toHaveAttribute('data-animated');
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-x')).toBe('0px');
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-w')).toBe('80px');

    act(() => {
      rafCallback?.(16);
    });
    expect(indicator).toHaveAttribute('data-animated', 'true');

    // Switching tabs glides indicator to Security coordinates
    await user.click(screen.getByRole('tab', { name: 'Security' }));
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-x')).toBe('96px');
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-w')).toBe('92px');

    // Resizing via ResizeObserver updates indicator dimensions
    mockRects.security = { x: 120, y: 0, w: 140, h: 36 };
    act(() => {
      observers.forEach((entry) => entry.callback([], {} as ResizeObserver));
    });
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-x')).toBe('120px');
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-w')).toBe('140px');

    // Switching to vertical orientation tracks vertical Y/H coordinates
    mockRects.security = { x: 0, y: 40, w: 176, h: 38 };
    await act(async () => {
      rerender(
        <Tabs defaultValue="overview" variant="line" orientation="vertical">
          <TabList aria-label="Indicator tabs">
            <Tab value="overview">Overview</Tab>
            <Tab value="security">Security</Tab>
            <Tab value="billing">Billing</Tab>
          </TabList>
          <TabPanels>
            <TabPanel value="overview">Overview Panel</TabPanel>
            <TabPanel value="security">Security Panel</TabPanel>
            <TabPanel value="billing">Billing Panel</TabPanel>
          </TabPanels>
        </Tabs>
      );
    });
    expect(tablist).toHaveAttribute('data-orientation', 'vertical');
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-y')).toBe('40px');
    expect(indicator.style.getPropertyValue('--inpsrcl-tabs-indicator-h')).toBe('38px');
  });

  it('handles dynamic tab additions and active tab removal cleanly', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    function DynamicTabsHarness() {
      const [items, setItems] = useState([
        { id: 'alpha', label: 'Alpha' },
        { id: 'beta', label: 'Beta' },
      ]);
      return (
        <div>
          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, { id: 'gamma', label: 'Gamma' }])}
          >
            Add Gamma
          </button>
          <button
            type="button"
            onClick={() => setItems((prev) => prev.filter((item) => item.id !== 'beta'))}
          >
            Remove Beta
          </button>
          <Tabs defaultValue="alpha" onValueChange={onValueChange}>
            <TabList aria-label="Dynamic tabs">
              {items.map((item) => (
                <Tab key={item.id} value={item.id}>
                  {item.label}
                </Tab>
              ))}
            </TabList>
            <TabPanels>
              {items.map((item) => (
                <TabPanel key={item.id} value={item.id}>
                  {`${item.label} Body`}
                </TabPanel>
              ))}
            </TabPanels>
          </Tabs>
        </div>
      );
    }

    render(<DynamicTabsHarness />);

    await user.click(screen.getByRole('button', { name: 'Add Gamma' }));
    expect(screen.getByRole('tab', { name: 'Gamma' })).toBeInTheDocument();

    // Activate Beta, then dynamically remove Beta: Tabs falls back to Alpha
    await user.click(screen.getByRole('tab', { name: 'Beta' }));
    expect(screen.getByText('Beta Body')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Remove Beta' }));
    expect(screen.queryByRole('tab', { name: 'Beta' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Alpha Body')).toBeVisible();
    expect(onValueChange).toHaveBeenLastCalledWith('alpha');
  });

  it('defines active indicator motion tokens, dark pill surface, and reduced-motion safeguards in Tabs.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Tabs defaultValue="one" variant="pills">
          <TabList aria-label="Themed tabs">
            <Tab value="one">One</Tab>
            <Tab value="two">Two</Tab>
          </TabList>
          <TabPanels>
            <TabPanel value="one">One Content</TabPanel>
            <TabPanel value="two">Two Content</TabPanel>
          </TabPanels>
        </Tabs>
      </ThemeProvider>
    );

    const tabs = screen.getByRole('tablist', { name: 'Themed tabs' }).closest('.inpsrcl-tabs')!;
    expect(tabs.closest('[data-inpsrcl-theme]')).toHaveAttribute('data-inpsrcl-theme', 'dark');
    expect(tabs.closest('[data-inpsrcl-reduced-motion]')).toHaveAttribute(
      'data-inpsrcl-reduced-motion',
      'reduce'
    );

    const tabsCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Tabs/Tabs.css'),
      'utf8'
    );
    expect(tabsCss).toContain('--inpsrcl-motion-duration-normal');
    expect(tabsCss).toContain('--inpsrcl-motion-easing-standard');
    expect(tabsCss).toContain('--inpsrcl-motion-easing-enter');
    expect(tabsCss).toContain('--inpsrcl-color-surface-raised');
    expect(tabsCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(tabsCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-tabs__indicator");
  });
});
