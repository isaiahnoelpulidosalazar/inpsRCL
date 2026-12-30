import { useState, type ReactElement } from 'react';
import {
  Alert,
  Box,
  Button,
  Callout,
  Select,
  Stack,
  ThemeProvider,
  ToastProvider,
  ToastViewport,
  useToast,
  type ToastPlacement,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

function ToastPlaygroundControls(): ReactElement {
  const { toast, update, dismissAll, toasts, queuedToasts } = useToast();
  const [lastId, setLastId] = useState<string | null>(null);

  const launchUploadToast = () => {
    const id = toast.info({
      title: 'Publishing release...',
      description: 'Uploading ESM, CJS, and TypeScript declarations.',
      duration: Infinity,
    });
    setLastId(id);
  };

  const completeUploadToast = () => {
    if (!lastId) return;
    update(lastId, {
      status: 'success',
      title: 'Release published',
      description: 'inpsrcl@0.1.0 is now live on the registry.',
      duration: 4000,
    });
  };

  return (
    <Stack gap="3">
      <Stack direction="horizontal" gap="2" wrap="wrap">
        <Button
          size="sm"
          variant="primary"
          onClick={() =>
            toast.success({
              title: 'Changes saved',
              description: 'Your token configuration was updated.',
              action: {
                label: 'Undo',
                closeOnClick: true,
                onClick: () => toast.neutral('Reverted previous token change.'),
              },
            })
          }
        >
          Trigger Success + Undo
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => toast.warning('Approaching bundle size threshold.')}
        >
          Trigger Warning
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() =>
            toast.error({
              title: 'Deployment failed',
              description: 'Check build logs and retry.',
            })
          }
        >
          Trigger Error
        </Button>
        <Button size="sm" variant="secondary" onClick={launchUploadToast}>
          Start Persistent Upload
        </Button>
        <Button size="sm" variant="outline" disabled={!lastId} onClick={completeUploadToast}>
          Resolve Upload Toast
        </Button>
        <Button size="sm" variant="ghost" onClick={dismissAll}>
          Dismiss All ({toasts.length} visible / {queuedToasts.length} queued)
        </Button>
      </Stack>
    </Stack>
  );
}

const meta: Meta<typeof Alert> = {
  title: 'Components/Feedback & Toast',
  component: Alert,
  tags: ['autodocs'],
  decorators: [
    (Story, context) => (
      <ThemeProvider applyToRoot={false}>
        <Box p="4" bg="bg" color="text" maxW={720}>
          {Story(context.args, context)}
        </Box>
      </ThemeProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Feedback banners and toast notifications: Alert, Callout, ToastProvider, useToast, and ToastViewport.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function AlertVariantsAndBannerDemo() {
  const [bannerOpen, setBannerOpen] = useState(true);

  return (
    <Stack gap="3">
      <Alert
        status="info"
        variant="subtle"
        title="Documentation Ready"
        description="Storybook CSF3 examples mirror real consumer imports from inpsrcl."
      />
      <Alert
        status="success"
        variant="left-accent"
        title="Build Succeeded"
        description="All 30+ modules compiled with zero warnings."
      />
      <Alert
        status="warning"
        variant="outline"
        title="Deprecations Scheduled"
        description="Verify legacy prop aliases before releasing v1.0."
      />
      <Alert
        status="error"
        variant="solid"
        title="Validation Blocked"
        description="Fix failing checks before tagging."
        actions={
          <Button size="xs" variant="outline">
            Retry
          </Button>
        }
      />
      {bannerOpen ? (
        <Alert
          banner
          status="info"
          dismissible
          open={bannerOpen}
          onOpenChange={setBannerOpen}
          title="Dismissible Banner Alert"
          description="Full-width notification bar with controlled open state."
        />
      ) : (
        <Button size="xs" variant="outline" onClick={() => setBannerOpen(true)}>
          Restore Banner Alert
        </Button>
      )}
    </Stack>
  );
}

export const AlertVariantsAndBanner: Story = {
  render: () => <AlertVariantsAndBannerDemo />,
};

export const CalloutNotes: Story = {
  render: () => (
    <Stack gap="3" align="start">
      <Callout
        status="info"
        variant="left-accent"
        title="Accessibility Note"
        description="ToastViewport assigns role='alert' to error toasts and role='status' to informational toasts."
      />
      <Callout
        status="warning"
        variant="subtle"
        inline
        description="Compact inline callout tailored for dense forms."
      />
    </Stack>
  ),
};

function ToastNotificationsDemo() {
  const [placement, setPlacement] = useState<ToastPlacement>('bottom-right');

  return (
    <ToastProvider maxVisible={3} defaultDuration={5000} placement={placement}>
      <Stack gap="4">
        <Box maxW={260}>
          <Select
            aria-label="Toast placement"
            value={placement}
            onValueChange={(next) => setPlacement(next as ToastPlacement)}
            options={[
              { value: 'top-left', label: 'Top Left' },
              { value: 'top-center', label: 'Top Center' },
              { value: 'top-right', label: 'Top Right' },
              { value: 'bottom-left', label: 'Bottom Left' },
              { value: 'bottom-center', label: 'Bottom Center' },
              { value: 'bottom-right', label: 'Bottom Right' },
            ]}
          />
        </Box>
        <ToastPlaygroundControls />
        <ToastViewport placement={placement} />
      </Stack>
    </ToastProvider>
  );
}

export const ToastNotifications: Story = {
  render: () => <ToastNotificationsDemo />,
};
