import { useState } from 'react';
import {
  Button,
  Card,
  Code,
  Drawer,
  DropdownMenu,
  FormField,
  Heading,
  Input,
  Modal,
  Popover,
  SlideOver,
  Stack,
  Text,
  Tooltip,
  useToast,
  type DrawerPlacement,
} from 'inpsrcl';

export function OverlaysSection() {
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [drawerEdge, setDrawerEdge] = useState<DrawerPlacement | null>(null);
  const [workspaceTitle, setWorkspaceTitle] = useState('inpsRCL Core');
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [showGrid, setShowGrid] = useState(true);
  const [lastMenuAction, setLastMenuAction] = useState('None');

  return (
    <section id="overlays" aria-labelledby="overlays-heading" className="space-y-6">
      <div>
        <Heading level={2} size="2xl" id="overlays-heading">
          Overlays, Menus &amp; Portals
        </Heading>
        <Text size="sm" muted>
          Focus-trapped, Escape-stacked, portal-mounted <Code>Modal</Code>, <Code>Drawer</Code> /{' '}
          <Code>SlideOver</Code>, <Code>Popover</Code>, <Code>Tooltip</Code>, and{' '}
          <Code>DropdownMenu</Code> with automatic viewport collision handling.
        </Text>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Modal &amp; Alert Dialog
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <Text size="sm" muted>
                Locks body scrolling, traps focus inside the portal, and restores trigger focus on
                dismissal.
              </Text>
              <Stack direction="horizontal" wrap="wrap" gap="2">
                <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                  Edit Settings Modal
                </Button>
                <Button variant="danger" size="sm" onClick={() => setAlertOpen(true)}>
                  Delete AlertDialog
                </Button>
              </Stack>
            </Stack>
          </Card.Body>
        </Card>

        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Drawer / SlideOver
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <Text size="sm" muted>
                Edge-anchored panels across <Code>right</Code>, <Code>left</Code>, <Code>top</Code>,
                and <Code>bottom</Code> viewports.
              </Text>
              <Stack direction="horizontal" wrap="wrap" gap="2">
                {(['right', 'left', 'top', 'bottom'] as const).map((edge) => (
                  <Button
                    key={edge}
                    variant="outline"
                    size="sm"
                    onClick={() => setDrawerEdge(edge)}
                  >
                    {edge.charAt(0).toUpperCase() + edge.slice(1)}
                  </Button>
                ))}
              </Stack>
            </Stack>
          </Card.Body>
        </Card>

        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Popover, Tooltip &amp; Menu
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <Stack direction="horizontal" wrap="wrap" gap="2" align="center">
                <Popover placement="bottom-start" showArrow>
                  <Popover.Trigger>
                    <Button variant="outline" size="sm">
                      Open Popover
                    </Button>
                  </Popover.Trigger>
                  <Popover.Content size="sm">
                    <Popover.Header>Viewport Positioning</Popover.Header>
                    <Popover.Body>
                      <Text size="xs">
                        Automatically flips and shifts within viewport bounds across 12 placements.
                      </Text>
                    </Popover.Body>
                  </Popover.Content>
                </Popover>

                <Tooltip content="Dark default tooltip (focus or hover)" placement="top" showArrow>
                  <Button variant="secondary" size="sm">
                    Tooltip
                  </Button>
                </Tooltip>

                <DropdownMenu placement="bottom-start">
                  <DropdownMenu.Trigger>
                    <Button variant="primary" size="sm">
                      Menu
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.List size="md">
                    <DropdownMenu.Item
                      shortcut="Cmd+C"
                      onSelect={() => {
                        setLastMenuAction('Copied import');
                        toast.info('Copied ESM import snippet.');
                      }}
                    >
                      Copy Import
                    </DropdownMenu.Item>
                    <DropdownMenu.Separator />
                    <DropdownMenu.Item
                      role="menuitemcheckbox"
                      checked={showGrid}
                      closeOnSelect={false}
                      onSelect={() => setShowGrid((prev) => !prev)}
                    >
                      Show Grid Guides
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
                    <DropdownMenu.Item
                      tone="danger"
                      onSelect={() => setLastMenuAction('Archived draft')}
                    >
                      Archive Draft
                    </DropdownMenu.Item>
                  </DropdownMenu.List>
                </DropdownMenu>
              </Stack>

              <Text size="xs" muted>
                Last menu event: <Code>{lastMenuAction}</Code> · Density: <Code>{density}</Code>
              </Text>
            </Stack>
          </Card.Body>
        </Card>
      </div>

      {/* Modal Dialog */}
      <Modal open={modalOpen} onOpenChange={setModalOpen} size="md">
        <Modal.Header>Workspace Configuration</Modal.Header>
        <Modal.Body>
          <Stack gap="3">
            <Text size="sm" muted>
              Changes apply immediately to your active preview configuration.
            </Text>
            <FormField label="Workspace Display Name">
              <Input value={workspaceTitle} onChange={(e) => setWorkspaceTitle(e.target.value)} />
            </FormField>
          </Stack>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setModalOpen(false);
              toast.success(`Saved settings for "${workspaceTitle}"`);
            }}
          >
            Save Settings
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Alert Dialog */}
      <Modal open={alertOpen} onOpenChange={setAlertOpen} role="alertdialog" size="sm">
        <Modal.Header>Discard Preview Tag?</Modal.Header>
        <Modal.Body>
          <Text size="sm">
            Removing the release candidate tag cannot be reversed once pushed to the registry.
          </Text>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" onClick={() => setAlertOpen(false)}>
            Keep Tag
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setAlertOpen(false);
              toast.warning('Removed preview tag rc.1');
            }}
          >
            Discard Tag
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Drawer / SlideOver */}
      <Drawer
        open={drawerEdge !== null}
        onOpenChange={(next) => {
          if (!next) setDrawerEdge(null);
        }}
        placement={drawerEdge ?? 'right'}
        size="md"
      >
        <SlideOver.Header>Inspector Panel ({drawerEdge ?? 'right'})</SlideOver.Header>
        <SlideOver.Body>
          <Stack gap="3">
            <Text size="sm" muted>
              <Code>Drawer</Code> and <Code>SlideOver</Code> support keyboard focus trapping and
              multi-edge animations without layout shift.
            </Text>
            <FormField label="Stylesheet Entrypoint">
              <Input defaultValue="inpsrcl/styles.css" readOnly />
            </FormField>
          </Stack>
        </SlideOver.Body>
        <SlideOver.Footer>
          <Button variant="ghost" onClick={() => setDrawerEdge(null)}>
            Close
          </Button>
          <Button variant="primary" onClick={() => setDrawerEdge(null)}>
            Done
          </Button>
        </SlideOver.Footer>
      </Drawer>
    </section>
  );
}
