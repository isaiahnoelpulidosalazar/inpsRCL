import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useEffect, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '../src/index';

describe('Tabs compound component', () => {
  it('links WAI-ARIA attributes, supports index-based matching, and forwards refs', () => {
    const tabsRef = createRef<HTMLDivElement>();
    const listRef = createRef<HTMLDivElement>();
    const tabRef = createRef<HTMLButtonElement>();
    const panelsRef = createRef<HTMLDivElement>();
    const panelRef = createRef<HTMLDivElement>();

    render(
      <Tabs ref={tabsRef} variant="enclosed" size="lg" fitted>
        <TabList ref={listRef} aria-label="Account sections">
          <Tab ref={tabRef} icon={<span data-testid="tab-icon">*</span>} badge={3}>
            Profile
          </Tab>
          <Tab>Security</Tab>
          <Tab disabled>Billing</Tab>
        </TabList>
        <TabPanels ref={panelsRef}>
          <TabPanel ref={panelRef}>Profile settings content</TabPanel>
          <TabPanel>Security settings content</TabPanel>
          <TabPanel>Billing settings content</TabPanel>
        </TabPanels>
      </Tabs>
    );

    const tabList = screen.getByRole('tablist', { name: 'Account sections' });
    const profileTab = screen.getByRole('tab', { name: /Profile/ });
    const securityTab = screen.getByRole('tab', { name: 'Security' });
    const billingTab = screen.getByRole('tab', { name: 'Billing' });
    const profilePanel = screen.getByRole('tabpanel', { name: /Profile/ });
    const allPanels = screen.getAllByRole('tabpanel', { hidden: true });

    expect(tabsRef.current).toHaveClass(
      'insrcl-tabs',
      'insrcl-tabs--horizontal',
      'insrcl-tabs--variant-enclosed',
      'insrcl-tabs--size-lg',
      'insrcl-tabs--fitted'
    );
    expect(listRef.current).toBe(tabList);
    expect(tabRef.current).toBe(profileTab);
    expect(panelsRef.current).toHaveClass('insrcl-tab-panels');
    expect(panelRef.current).toBe(profilePanel);

    expect(tabList).toHaveAttribute('aria-orientation', 'horizontal');
    expect(profileTab).toHaveAttribute('aria-selected', 'true');
    expect(profileTab).toHaveAttribute('aria-controls', profilePanel.id);
    expect(profileTab).toHaveAttribute('tabindex', '0');
    expect(securityTab).toHaveAttribute('aria-selected', 'false');
    expect(securityTab).toHaveAttribute('tabindex', '-1');
    expect(billingTab).toBeDisabled();
    expect(billingTab).toHaveAttribute('aria-disabled', 'true');
    expect(billingTab).toHaveAttribute('tabindex', '-1');

    expect(profilePanel).toBeVisible();
    expect(profilePanel).toHaveAttribute('aria-labelledby', profileTab.id);
    expect(profilePanel).toHaveAttribute('tabindex', '0');
    expect(allPanels).toHaveLength(3);
    expect(allPanels[1]).not.toBeVisible();
    expect(allPanels[1]).toHaveAttribute('aria-labelledby', securityTab.id);
    expect(screen.getByTestId('tab-icon')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('supports horizontal orientation with automatic activation, wrapping, and disabled skipping', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Tabs defaultValue="overview" onChange={onChange}>
        <Tabs.List aria-label="Project navigation">
          <Tabs.Tab value="overview">Overview</Tabs.Tab>
          <Tabs.Tab value="disabled-tab" disabled>
            Legacy
          </Tabs.Tab>
          <Tabs.Tab value="activity">Activity</Tabs.Tab>
          <Tabs.Tab value="settings">Settings</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panels>
          <Tabs.Panel value="overview">Overview Panel</Tabs.Panel>
          <Tabs.Panel value="disabled-tab">Legacy Panel</Tabs.Panel>
          <Tabs.Panel value="activity">Activity Panel</Tabs.Panel>
          <Tabs.Panel value="settings">Settings Panel</Tabs.Panel>
        </Tabs.Panels>
      </Tabs>
    );

    const overviewTab = screen.getByRole('tab', { name: 'Overview' });
    const activityTab = screen.getByRole('tab', { name: 'Activity' });
    const settingsTab = screen.getByRole('tab', { name: 'Settings' });

    act(() => {
      overviewTab.focus();
    });
    expect(screen.getByText('Overview Panel')).toBeVisible();

    // ArrowRight skips disabled tab and automatically activates Activity
    await user.keyboard('{ArrowRight}');
    expect(activityTab).toHaveFocus();
    expect(activityTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Activity Panel')).toBeVisible();
    expect(onChange).toHaveBeenLastCalledWith('activity');

    // ArrowDown does not change focus/selection in horizontal orientation
    await user.keyboard('{ArrowDown}');
    expect(activityTab).toHaveFocus();
    expect(activityTab).toHaveAttribute('aria-selected', 'true');

    // End jumps to last enabled tab; ArrowRight wraps to first enabled tab
    await user.keyboard('{End}');
    expect(settingsTab).toHaveFocus();
    expect(settingsTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowRight}');
    expect(overviewTab).toHaveFocus();
    expect(overviewTab).toHaveAttribute('aria-selected', 'true');

    // ArrowLeft wraps back to last enabled tab; Home returns to first
    await user.keyboard('{ArrowLeft}');
    expect(settingsTab).toHaveFocus();
    expect(settingsTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(overviewTab).toHaveFocus();
    expect(overviewTab).toHaveAttribute('aria-selected', 'true');
  });

  it('supports vertical orientation and manual activation with Enter/Space', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Tabs
        orientation="vertical"
        activationMode="manual"
        loop={false}
        variant="pills"
        onChange={onChange}
      >
        <TabList aria-label="Vertical settings">
          <Tab value="disabled-first" disabled>
            Disabled First
          </Tab>
          <Tab value="general">General</Tab>
          <Tab value="notifications">Notifications</Tab>
          <Tab value="api">API Keys</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="disabled-first">Disabled First Panel</TabPanel>
          <TabPanel value="general">General Panel</TabPanel>
          <TabPanel value="notifications">Notifications Panel</TabPanel>
          <TabPanel value="api">API Keys Panel</TabPanel>
        </TabPanels>
      </Tabs>
    );

    const tabList = screen.getByRole('tablist', { name: 'Vertical settings' });
    const generalTab = screen.getByRole('tab', { name: 'General' });
    const notificationsTab = screen.getByRole('tab', { name: 'Notifications' });
    const apiTab = screen.getByRole('tab', { name: 'API Keys' });

    // Auto-selects first enabled tab when first tab is disabled and no defaultValue is provided
    expect(tabList).toHaveAttribute('aria-orientation', 'vertical');
    expect(generalTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('General Panel')).toBeVisible();

    act(() => {
      generalTab.focus();
    });

    // ArrowDown moves focus without changing selection in manual mode
    await user.keyboard('{ArrowDown}');
    expect(notificationsTab).toHaveFocus();
    expect(notificationsTab).toHaveAttribute('tabindex', '0');
    expect(generalTab).toHaveAttribute('aria-selected', 'true');
    expect(notificationsTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('General Panel')).toBeVisible();
    expect(onChange).not.toHaveBeenCalled();

    // ArrowRight is ignored in vertical mode
    await user.keyboard('{ArrowRight}');
    expect(notificationsTab).toHaveFocus();

    // Space activates the focused tab
    await user.keyboard(' ');
    expect(notificationsTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Notifications Panel')).toBeVisible();
    expect(onChange).toHaveBeenCalledWith('notifications');

    // ArrowDown to API Keys and stop at end because loop={false}
    await user.keyboard('{ArrowDown}');
    expect(apiTab).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(apiTab).toHaveFocus();

    // Enter activates API Keys
    fireEvent.keyDown(apiTab, { key: 'Enter' });
    expect(apiTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('API Keys Panel')).toBeVisible();
    expect(onChange).toHaveBeenCalledWith('api');

    // ArrowUp stops at first enabled tab because loop={false}
    await user.keyboard('{ArrowUp}');
    expect(notificationsTab).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(generalTab).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(generalTab).toHaveFocus();

    // Clicking a tab activates it immediately even in manual mode
    await user.click(notificationsTab);
    expect(notificationsTab).toHaveAttribute('aria-selected', 'true');
  });

  it('supports controlled value updates and resets roving focus to selected tab on blur', async () => {
    const user = userEvent.setup();

    function ControlledTabsHarness() {
      const [active, setActive] = useState('one');
      return (
        <div>
          <button type="button" onClick={() => setActive('three')}>
            Jump to Three
          </button>
          <Tabs value={active} onChange={setActive} activationMode="manual">
            <TabList aria-label="Controlled tabs">
              <Tab value="one">One</Tab>
              <Tab value="two">Two</Tab>
              <Tab value="three">Three</Tab>
            </TabList>
            <TabPanels>
              <TabPanel value="one">Content One</TabPanel>
              <TabPanel value="two">Content Two</TabPanel>
              <TabPanel value="three">Content Three</TabPanel>
            </TabPanels>
          </Tabs>
        </div>
      );
    }

    render(<ControlledTabsHarness />);
    const tabOne = screen.getByRole('tab', { name: 'One' });
    const tabTwo = screen.getByRole('tab', { name: 'Two' });
    const tabThree = screen.getByRole('tab', { name: 'Three' });
    const externalButton = screen.getByRole('button', { name: 'Jump to Three' });

    act(() => {
      tabOne.focus();
    });
    await user.keyboard('{ArrowRight}');
    expect(tabTwo).toHaveFocus();
    expect(tabTwo).toHaveAttribute('tabindex', '0');
    expect(tabOne).toHaveAttribute('aria-selected', 'true');

    // Moving focus outside TabList resets roving tabindex back to selected tab
    act(() => {
      externalButton.focus();
    });
    expect(tabOne).toHaveAttribute('tabindex', '0');
    expect(tabTwo).toHaveAttribute('tabindex', '-1');

    // External state update updates active tab and roving tabindex
    await user.click(externalButton);
    expect(tabThree).toHaveAttribute('aria-selected', 'true');
    expect(tabThree).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('Content Three')).toBeVisible();
  });

  it('supports lazy and unmountOnExit panel lifecycle options', async () => {
    const user = userEvent.setup();
    const mountSpy = vi.fn();
    const unmountSpy = vi.fn();

    function TrackedPanelContent({ label }: { label: string }) {
      useEffect(() => {
        mountSpy(label);
        return () => {
          unmountSpy(label);
        };
      }, [label]);

      return <div>{label} Content</div>;
    }

    render(
      <Tabs defaultValue="first" lazy>
        <TabList aria-label="Lifecycle tabs">
          <Tab value="first">First</Tab>
          <Tab value="second">Second</Tab>
          <Tab value="third">Third</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="first">
            <TrackedPanelContent label="First" />
          </TabPanel>
          <TabPanel value="second">
            <TrackedPanelContent label="Second" />
          </TabPanel>
          <TabPanel value="third" unmountOnExit>
            <TrackedPanelContent label="Third" />
          </TabPanel>
        </TabPanels>
      </Tabs>
    );

    expect(mountSpy).toHaveBeenCalledWith('First');
    expect(mountSpy).not.toHaveBeenCalledWith('Second');
    expect(mountSpy).not.toHaveBeenCalledWith('Third');
    expect(screen.queryByText('Second Content')).not.toBeInTheDocument();

    // Selecting Second mounts it lazily and keeps it mounted when switching to Third
    await user.click(screen.getByRole('tab', { name: 'Second' }));
    expect(mountSpy).toHaveBeenCalledWith('Second');
    expect(screen.getByText('Second Content')).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Third' }));
    expect(mountSpy).toHaveBeenCalledWith('Third');
    expect(screen.getByText('Third Content')).toBeVisible();
    expect(unmountSpy).not.toHaveBeenCalledWith('Second');

    // Leaving Third with unmountOnExit unmounts its content
    await user.click(screen.getByRole('tab', { name: 'First' }));
    expect(unmountSpy).toHaveBeenCalledWith('Third');
    expect(screen.queryByText('Third Content')).not.toBeInTheDocument();
  });
});
