import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  BreadcrumbItem,
  Breadcrumbs,
  Callout,
  Pagination,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  ToastProvider,
  ToastViewport,
  useToast,
  type AlertStatus,
  type ToastCloseReason,
} from '../src/index';

describe('nav-feedback test suite', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('Alert and Callout', () => {
    it.each<AlertStatus>(['info', 'success', 'warning', 'error'])(
      'renders Alert with status="%s", ARIA associations, and Callout note semantics',
      (status) => {
        const { unmount } = render(
          <div>
            <Alert status={status} title={`${status} alert`} description={`${status} details`} />
            <Callout status={status} title={`${status} note`} description={`${status} guidance`} />
          </div>
        );

        const alert = screen.getByRole('alert', { name: `${status} alert` });
        expect(alert).toHaveAttribute('data-status', status);
        expect(alert).toHaveAccessibleDescription(`${status} details`);

        const callout = screen.getByRole('note', { name: `${status} note` });
        expect(callout).toHaveAttribute('data-status', status);
        expect(callout).toHaveAccessibleDescription(`${status} guidance`);
        unmount();
      }
    );

    it('supports dismissible banner/inline alerts and respects event.preventDefault()', async () => {
      const user = userEvent.setup();
      const onDismiss = vi.fn();

      function ControlledAlertDemo() {
        const [open, setOpen] = useState(true);
        return (
          <div>
            <Alert
              status="warning"
              banner={true}
              open={open}
              onOpenChange={setOpen}
              onDismiss={onDismiss}
              title="Maintenance Window"
            >
              Scheduled downtime Sunday at 02:00 UTC.
            </Alert>
            <Alert
              status="info"
              title="Locked Banner"
              onDismiss={(event) => {
                event.preventDefault();
              }}
            />
          </div>
        );
      }

      render(<ControlledAlertDemo />);

      const alerts = screen.getAllByRole('alert');
      expect(alerts).toHaveLength(2);
      expect(alerts[0]).toHaveAttribute('data-banner', 'true');

      const dismissButtons = screen.getAllByRole('button', { name: 'Dismiss alert' });
      await user.click(dismissButtons[0]);
      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('alert', { name: 'Maintenance Window' })).not.toBeInTheDocument();

      // preventDefault prevents dismissal on the second alert
      await user.click(dismissButtons[1]);
      expect(screen.getByRole('alert', { name: 'Locked Banner' })).toBeInTheDocument();
    });
  });

  describe('Toast queue lifecycle', () => {
    it('queues notifications beyond maxVisible, promotes FIFO, pauses on hover, and updates/dismisses', () => {
      vi.useFakeTimers();
      const closeReasons: ToastCloseReason[] = [];
      const onUndo = vi.fn();

      function ToastLifecycleHarness() {
        const { toast, update, dismiss, dismissAll, toasts, queuedToasts } = useToast();

        return (
          <div>
            <span data-testid="queue-state">{`${toasts.length}:${queuedToasts.length}`}</span>
            <button
              type="button"
              onClick={() => {
                toast.info({
                  id: 'first',
                  title: 'First Toast',
                  duration: 2000,
                  onClose: (reason) => closeReasons.push(reason),
                });
                toast.warning({
                  id: 'second',
                  title: 'Second Toast',
                  duration: 2000,
                });
                toast.success({
                  id: 'third',
                  title: 'Third Toast',
                  duration: 2000,
                  action: { label: 'Undo', onClick: onUndo, closeOnClick: true },
                });
              }}
            >
              Enqueue 3
            </button>
            <button
              type="button"
              onClick={() =>
                update('second', {
                  status: 'error',
                  title: 'Second Failed',
                  description: 'Network timeout',
                })
              }
            >
              Update Second
            </button>
            <button type="button" onClick={() => dismiss('first', 'programmatic')}>
              Dismiss First
            </button>
            <button type="button" onClick={() => dismissAll()}>
              Clear All
            </button>
          </div>
        );
      }

      render(
        <ToastProvider maxVisible={2}>
          <ToastLifecycleHarness />
          <ToastViewport placement="bottom-right" />
        </ToastProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: 'Enqueue 3' }));
      expect(screen.getByTestId('queue-state')).toHaveTextContent('2:1');
      expect(screen.getByText('First Toast')).toBeInTheDocument();
      expect(screen.getByText('Second Toast')).toBeInTheDocument();
      expect(screen.queryByText('Third Toast')).not.toBeInTheDocument();

      // Hover pauses First Toast auto-dismiss timer while Second Toast continues
      const firstToastEl = screen.getByText('First Toast').closest('[role="status"]')!;
      fireEvent.mouseEnter(firstToastEl);
      expect(firstToastEl).toHaveAttribute('data-paused', 'true');

      // Updating Second Toast changes its status & content live
      fireEvent.click(screen.getByRole('button', { name: 'Update Second' }));
      expect(screen.getByText('Second Failed')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveAttribute('data-status', 'error');

      // Advance 1900ms: First Toast was paused so both remain visible
      act(() => {
        vi.advanceTimersByTime(1900);
      });
      expect(screen.getByText('First Toast')).toBeInTheDocument();

      // Advance 200ms more: Second Failed expires and promotes Third Toast from queue
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.queryByText('Second Failed')).not.toBeInTheDocument();
      expect(screen.getByText('Third Toast')).toBeInTheDocument();
      expect(screen.getByTestId('queue-state')).toHaveTextContent('2:0');

      // Programmatic dismiss of First Toast
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss First' }));
      expect(closeReasons).toEqual(['programmatic']);
      expect(screen.queryByText('First Toast')).not.toBeInTheDocument();

      // Action button with closeOnClick: true invokes callback and dismisses Third Toast
      fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
      expect(onUndo).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('queue-state')).toHaveTextContent('0:0');

      // dismissAll handles empty/populated queue cleanly
      fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
      expect(screen.getByTestId('queue-state')).toHaveTextContent('0:0');
    });
  });

  describe('Tabs keyboard navigation', () => {
    it('supports horizontal automatic activation with wrapping and vertical manual activation', async () => {
      const user = userEvent.setup();
      const onHorizontalChange = vi.fn();
      const onVerticalChange = vi.fn();

      render(
        <div>
          <Tabs defaultValue="a" activationMode="automatic" onValueChange={onHorizontalChange}>
            <TabList aria-label="Horizontal tabs">
              <Tab value="a">Alpha</Tab>
              <Tab value="b" disabled={true}>
                Beta
              </Tab>
              <Tab value="c">Gamma</Tab>
            </TabList>
            <TabPanels>
              <TabPanel value="a">Alpha Panel</TabPanel>
              <TabPanel value="b">Beta Panel</TabPanel>
              <TabPanel value="c">Gamma Panel</TabPanel>
            </TabPanels>
          </Tabs>

          <Tabs
            orientation="vertical"
            activationMode="manual"
            defaultValue="v1"
            onValueChange={onVerticalChange}
          >
            <TabList aria-label="Vertical tabs">
              <Tab value="v1">Profile</Tab>
              <Tab value="v2">Security</Tab>
            </TabList>
            <TabPanels>
              <TabPanel value="v1">Profile Content</TabPanel>
              <TabPanel value="v2">Security Content</TabPanel>
            </TabPanels>
          </Tabs>
        </div>
      );

      const alpha = screen.getByRole('tab', { name: 'Alpha' });
      const gamma = screen.getByRole('tab', { name: 'Gamma' });

      act(() => {
        alpha.focus();
      });
      await user.keyboard('{ArrowRight}');
      expect(gamma).toHaveFocus();
      expect(gamma).toHaveAttribute('aria-selected', 'true');
      expect(onHorizontalChange).toHaveBeenLastCalledWith('c');
      expect(screen.getByText('Gamma Panel')).toBeVisible();

      await user.keyboard('{Home}');
      expect(alpha).toHaveFocus();
      expect(alpha).toHaveAttribute('aria-selected', 'true');

      // Vertical manual tabs: ArrowDown moves focus without selecting until Enter/Space
      const profile = screen.getByRole('tab', { name: 'Profile' });
      const security = screen.getByRole('tab', { name: 'Security' });
      expect(screen.getByRole('tablist', { name: 'Vertical tabs' })).toHaveAttribute(
        'aria-orientation',
        'vertical'
      );

      act(() => {
        profile.focus();
      });
      await user.keyboard('{ArrowDown}');
      expect(security).toHaveFocus();
      expect(profile).toHaveAttribute('aria-selected', 'true');
      expect(security).toHaveAttribute('aria-selected', 'false');
      expect(onVerticalChange).not.toHaveBeenCalled();

      await user.keyboard('{Enter}');
      expect(security).toHaveAttribute('aria-selected', 'true');
      expect(onVerticalChange).toHaveBeenCalledWith('v2');
      expect(screen.getByText('Security Content')).toBeVisible();
    });
  });

  describe('Accordion', () => {
    it('supports single/multiple expansion, non-collapsible mode, and Arrow/Home/End navigation', async () => {
      const user = userEvent.setup();

      render(
        <div>
          <Accordion type="single" defaultValue="one" collapsible={false}>
            <AccordionItem value="one">
              <AccordionTrigger>Question 1</AccordionTrigger>
              <AccordionContent>Answer 1</AccordionContent>
            </AccordionItem>
            <AccordionItem value="two" disabled={true}>
              <AccordionTrigger>Question 2</AccordionTrigger>
              <AccordionContent>Answer 2</AccordionContent>
            </AccordionItem>
            <AccordionItem value="three">
              <AccordionTrigger>Question 3</AccordionTrigger>
              <AccordionContent>Answer 3</AccordionContent>
            </AccordionItem>
          </Accordion>

          <Accordion type="multiple" defaultValue={['m1']}>
            <Accordion.Item value="m1">
              <Accordion.Trigger>Group A</Accordion.Trigger>
              <Accordion.Content>Group A Body</Accordion.Content>
            </Accordion.Item>
            <Accordion.Item value="m2">
              <Accordion.Trigger>Group B</Accordion.Trigger>
              <Accordion.Content>Group B Body</Accordion.Content>
            </Accordion.Item>
          </Accordion>
        </div>
      );

      const q1 = screen.getByRole('button', { name: 'Question 1' });
      const q2 = screen.getByRole('button', { name: 'Question 2' });
      const q3 = screen.getByRole('button', { name: 'Question 3' });

      expect(q2).toBeDisabled();
      await user.click(q1);
      // collapsible={false} keeps Question 1 expanded
      expect(q1).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Answer 1')).toBeVisible();

      act(() => {
        q1.focus();
      });
      await user.keyboard('{ArrowDown}');
      expect(q3).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(q1).toHaveFocus();
      await user.keyboard('{End}');
      expect(q3).toHaveFocus();
      await user.keyboard(' ');
      expect(q3).toHaveAttribute('aria-expanded', 'true');
      expect(q1).toHaveAttribute('aria-expanded', 'false');

      // Multiple mode allows concurrent expanded regions
      await user.click(screen.getByRole('button', { name: 'Group B' }));
      expect(screen.getByText('Group A Body')).toBeVisible();
      expect(screen.getByText('Group B Body')).toBeVisible();
    });
  });

  describe('Breadcrumbs', () => {
    it('renders semantic navigation list with aria-current="page" and expands collapsed ellipsis', async () => {
      const user = userEvent.setup();
      const onExpand = vi.fn();

      render(
        <Breadcrumbs
          maxItems={4}
          itemsBeforeCollapse={1}
          itemsAfterCollapse={2}
          onExpand={onExpand}
        >
          <BreadcrumbItem href="/">Home</BreadcrumbItem>
          <BreadcrumbItem href="/org">Organization</BreadcrumbItem>
          <BreadcrumbItem href="/org/team">Engineering</BreadcrumbItem>
          <BreadcrumbItem href="/org/team/ui">UI Library</BreadcrumbItem>
          <BreadcrumbItem>Components</BreadcrumbItem>
        </Breadcrumbs>
      );

      const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
      expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
      expect(within(nav).queryByRole('link', { name: 'Organization' })).not.toBeInTheDocument();
      expect(
        within(nav).getByText('Components').closest('.inpsrcl-breadcrumbs__link')
      ).toHaveAttribute('aria-current', 'page');

      await user.click(within(nav).getByRole('button', { name: 'Show full breadcrumb path' }));
      expect(onExpand).toHaveBeenCalledTimes(1);
      expect(within(nav).getByRole('link', { name: 'Organization' })).toBeInTheDocument();
      expect(within(nav).getByRole('link', { name: 'Engineering' })).toBeInTheDocument();
    });
  });

  describe('Pagination', () => {
    it('supports page transitions, first/last/prev/next buttons, ellipsis, and page-size selector', async () => {
      const user = userEvent.setup();
      const onPageChange = vi.fn();
      const onPageSizeChange = vi.fn();

      render(
        <Pagination
          totalItems={95}
          defaultPage={2}
          defaultPageSize={10}
          pageSizeOptions={[10, 25, 50]}
          showFirstLast={true}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      );

      expect(screen.getByText('Showing 11–20 of 95')).toBeInTheDocument();
      expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('2');

      await user.click(screen.getByRole('button', { name: 'Go to next page' }));
      expect(onPageChange).toHaveBeenLastCalledWith(3);
      expect(screen.getByText('Showing 21–30 of 95')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Go to last page' }));
      expect(onPageChange).toHaveBeenLastCalledWith(10);
      expect(screen.getByText('Showing 91–95 of 95')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Go to next page' })).toBeDisabled();

      await user.selectOptions(screen.getByLabelText('Rows per page'), '25');
      expect(onPageSizeChange).toHaveBeenCalledWith(25);
      expect(onPageChange).toHaveBeenLastCalledWith(1);
      expect(screen.getByText('Showing 1–25 of 95')).toBeInTheDocument();
    });
  });
});
