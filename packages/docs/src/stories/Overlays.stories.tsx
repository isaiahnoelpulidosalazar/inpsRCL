import { useState } from 'react';
import {
  Box,
  Button,
  Code,
  Drawer,
  DropdownMenu,
  FormField,
  Input,
  Modal,
  Popover,
  SlideOver,
  Stack,
  Text,
  ThemeProvider,
  Tooltip,
  type DrawerPlacement,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const meta: Meta<typeof Modal> = {
  title: 'Components/Overlays',
  component: Modal,
  tags: ['autodocs'],
  decorators: [
    (Story, context) => (
      <ThemeProvider applyToRoot={false}>
        <Box p="4" bg="bg" color="text">
          {Story(context.args, context)}
        </Box>
      </ThemeProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Portal-mounted overlay primitives and compound components: Modal, Drawer / SlideOver, Popover, Tooltip, and DropdownMenu.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function ModalAndAlertDialogDemo() {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <Stack direction="horizontal" gap="3" wrap="wrap">
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open Modal Dialog
      </Button>
      <Button variant="danger" onClick={() => setConfirmOpen(true)}>
        Open Alert Dialog
      </Button>

      <Modal open={open} onOpenChange={setOpen} size="md">
        <Modal.Header>Workspace Settings</Modal.Header>
        <Modal.Body>
          <Stack gap="3">
            <Text size="sm" muted>
              Focus is trapped inside the open dialog while body scrolling is locked.
            </Text>
            <FormField label="Workspace Display Name">
              <Input defaultValue="inpsRCL Core" />
            </FormField>
          </Stack>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => setOpen(false)}>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal open={confirmOpen} onOpenChange={setConfirmOpen} role="alertdialog" size="sm">
        <Modal.Header>Delete Package Tag?</Modal.Header>
        <Modal.Body>
          <Text size="sm">
            This removes the release preview tag immediately and cannot be undone.
          </Text>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Keep Tag
          </Button>
          <Button variant="danger" onClick={() => setConfirmOpen(false)}>
            Delete Tag
          </Button>
        </Modal.Footer>
      </Modal>
    </Stack>
  );
}

export const ModalAndAlertDialog: Story = {
  render: () => <ModalAndAlertDialogDemo />,
};

function DrawerAndSlideOverDemo() {
  const [placement, setPlacement] = useState<DrawerPlacement | null>(null);

  return (
    <Stack gap="3">
      <Stack direction="horizontal" gap="2" wrap="wrap">
        {(['right', 'left', 'top', 'bottom'] as const).map((edge) => (
          <Button key={edge} variant="outline" onClick={() => setPlacement(edge)}>
            Open {edge} Drawer
          </Button>
        ))}
      </Stack>

      <Drawer
        open={placement !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setPlacement(null);
        }}
        placement={placement ?? 'right'}
        size="md"
      >
        <SlideOver.Header>Inspect Resource ({placement ?? 'right'})</SlideOver.Header>
        <SlideOver.Body>
          <Stack gap="3">
            <Text size="sm" muted>
              SlideOver is exported as a convenience alias for Drawer with full Escape stacking and
              focus restoration.
            </Text>
            <FormField label="API Endpoint">
              <Input defaultValue="/api/v1/components" />
            </FormField>
          </Stack>
        </SlideOver.Body>
        <SlideOver.Footer>
          <Button variant="ghost" onClick={() => setPlacement(null)}>
            Close
          </Button>
          <Button variant="primary" onClick={() => setPlacement(null)}>
            Apply
          </Button>
        </SlideOver.Footer>
      </Drawer>
    </Stack>
  );
}

export const DrawerAndSlideOver: Story = {
  render: () => <DrawerAndSlideOverDemo />,
};

export const PopoverAndTooltip: Story = {
  render: () => (
    <Stack direction="horizontal" gap="4" wrap="wrap" align="center">
      <Popover placement="bottom-start" showArrow>
        <Popover.Trigger>
          <Button variant="outline">Open Popover</Button>
        </Popover.Trigger>
        <Popover.Content size="md">
          <Popover.Header>Filter Tokens</Popover.Header>
          <Popover.Body>
            <Text size="sm">
              Anchor positioning automatically flips and shifts inside viewport boundaries.
            </Text>
          </Popover.Body>
          <Popover.Footer align="end">
            <Button size="xs" variant="primary">
              Done
            </Button>
          </Popover.Footer>
        </Popover.Content>
      </Popover>

      <Tooltip content="Dark default tooltip (top)" placement="top" variant="dark" showArrow>
        <Button variant="secondary">Hover or Focus (Dark)</Button>
      </Tooltip>

      <Tooltip
        content="Interactive light tooltip with clickable status info"
        placement="right"
        variant="light"
        size="lg"
        interactive
        showArrow
      >
        <Button variant="outline">Light Interactive Tooltip</Button>
      </Tooltip>

      <Tooltip content="Accent quick hint" placement="bottom" variant="accent" size="sm" showArrow>
        <Button variant="ghost">Accent Hint</Button>
      </Tooltip>
    </Stack>
  ),
};

function DropdownMenuActionsDemo() {
  const [showGrid, setShowGrid] = useState(true);
  const [density, setDensity] = useState<'compact' | 'comfortable'>('comfortable');
  const [lastAction, setLastAction] = useState<string>('None');

  return (
    <Stack direction="horizontal" gap="4" align="center" wrap="wrap">
      <DropdownMenu placement="bottom-start">
        <DropdownMenu.Trigger>
          <Button variant="primary">Actions Menu</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.List size="md">
          <DropdownMenu.Item shortcut="Cmd+C" onSelect={() => setLastAction('Copy token')}>
            Copy Token
          </DropdownMenu.Item>
          <DropdownMenu.Item shortcut="Cmd+D" onSelect={() => setLastAction('Duplicate row')}>
            Duplicate
          </DropdownMenu.Item>
          <DropdownMenu.Item disabled onSelect={() => setLastAction('Export disabled')}>
            Export (Disabled)
          </DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item
            role="menuitemcheckbox"
            checked={showGrid}
            closeOnSelect={false}
            onSelect={() => setShowGrid((v) => !v)}
          >
            Show Layout Grid
          </DropdownMenu.Item>
          <DropdownMenu.Item
            role="menuitemradio"
            checked={density === 'comfortable'}
            closeOnSelect={false}
            onSelect={() => setDensity('comfortable')}
          >
            Comfortable Density
          </DropdownMenu.Item>
          <DropdownMenu.Item
            role="menuitemradio"
            checked={density === 'compact'}
            closeOnSelect={false}
            onSelect={() => setDensity('compact')}
          >
            Compact Density
          </DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item tone="danger" onSelect={() => setLastAction('Archive entry')}>
            Archive Entry
          </DropdownMenu.Item>
        </DropdownMenu.List>
      </DropdownMenu>
      <Text size="sm" muted>
        Last action: <Code>{lastAction}</Code> | Grid: <Code>{String(showGrid)}</Code> | Density:{' '}
        <Code>{density}</Code>
      </Text>
    </Stack>
  );
}

export const DropdownMenuActions: Story = {
  render: () => <DropdownMenuActionsDemo />,
};
