import { useState } from 'react';
import {
  Accordion,
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Callout,
  Card,
  Code,
  Heading,
  Pagination,
  Select,
  Stack,
  Stepper,
  Tabs,
  Text,
  Wizard,
  useToast,
  type ToastPlacement,
} from 'inpsrcl';

interface NavigationFeedbackSectionProps {
  toastPlacement: ToastPlacement;
  onToastPlacementChange: (placement: ToastPlacement) => void;
}

export function NavigationFeedbackSection({
  toastPlacement,
  onToastPlacementChange,
}: NavigationFeedbackSectionProps) {
  const { toast, update, dismissAll, toasts, queuedToasts } = useToast();
  const [bannerOpen, setBannerOpen] = useState(true);
  const [page, setPage] = useState(2);
  const [pageSize, setPageSize] = useState(25);
  const [activeStep, setActiveStep] = useState(1);
  const [hasStepError, setHasStepError] = useState(false);
  const [uploadToastId, setUploadToastId] = useState<string | null>(null);

  const launchUpload = () => {
    const id = toast.info({
      title: 'Auditing package bundle...',
      description: 'Checking tree-shaking and public .d.ts exports.',
      duration: Infinity,
    });
    setUploadToastId(id);
  };

  const resolveUpload = () => {
    if (!uploadToastId) return;
    update(uploadToastId, {
      status: 'success',
      title: 'Verification complete',
      description: 'All 488 public TypeScript types verified.',
      duration: 4500,
    });
    setUploadToastId(null);
  };

  return (
    <section id="navigation" aria-labelledby="navigation-heading" className="space-y-6">
      <div>
        <Heading level={2} size="2xl" id="navigation-heading">
          Navigation, Disclosure &amp; Live Feedback
        </Heading>
        <Text size="sm" muted>
          WAI-ARIA <Code>Tabs</Code>, <Code>Accordion</Code>, <Code>Breadcrumbs</Code>,{' '}
          <Code>Pagination</Code>, <Code>Stepper</Code>, <Code>Wizard</Code>, <Code>Alert</Code>,{' '}
          <Code>Callout</Code>, and queued <Code>ToastProvider</Code> notifications.
        </Text>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Alerts, Callouts & Toast Queue */}
        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Alerts, Callouts &amp; Toast Queue
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              {bannerOpen ? (
                <Alert
                  status="info"
                  variant="left-accent"
                  dismissible
                  open={bannerOpen}
                  onOpenChange={setBannerOpen}
                  title="Zero-Runtime Styling"
                  description="Single inpsrcl/styles.css bundle paired with CSS custom properties."
                />
              ) : (
                <Button size="xs" variant="outline" onClick={() => setBannerOpen(true)}>
                  Restore Dismissed Alert
                </Button>
              )}

              <Callout
                status="success"
                variant="subtle"
                title="WCAG Focus & Live Regions"
                description="Informational toasts announce via role='status' while errors use role='alert'."
              />

              <div
                className="space-y-3 border-t pt-4"
                style={{ borderColor: 'var(--inpsrcl-color-border)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Text size="sm" weight="medium">
                    Toast Placement &amp; Queue Controls
                  </Text>
                  <Box maxW={180}>
                    <Select
                      aria-label="Toast viewport placement"
                      size="sm"
                      value={toastPlacement}
                      onValueChange={(next) => onToastPlacementChange(next as ToastPlacement)}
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
                </div>

                <Stack direction="horizontal" wrap="wrap" gap="2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() =>
                      toast.success({
                        title: 'Token preset saved',
                        description: 'Theme variables synchronized cleanly.',
                        action: {
                          label: 'Undo',
                          closeOnClick: true,
                          onClick: () => toast.neutral('Reverted token preset change.'),
                        },
                      })
                    }
                  >
                    Success + Action
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.warning('Coverage report threshold is close to 75%.')}
                  >
                    Warning
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      toast.error({
                        title: 'Publish rejected',
                        description: 'Run npm run check:ui before releasing.',
                      })
                    }
                  >
                    Error
                  </Button>
                  <Button size="sm" variant="secondary" onClick={launchUpload}>
                    Persistent
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!uploadToastId}
                    onClick={resolveUpload}
                  >
                    Resolve
                  </Button>
                  <Button size="sm" variant="ghost" onClick={dismissAll}>
                    Clear ({toasts.length}/{queuedToasts.length})
                  </Button>
                </Stack>
              </div>
            </Stack>
          </Card.Body>
        </Card>

        {/* Tabs & Accordion */}
        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Tabs &amp; Accordion
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="5">
              <Tabs defaultValue="esm" variant="line">
                <Tabs.List aria-label="Distribution targets">
                  <Tabs.Tab value="esm">ESM Output</Tabs.Tab>
                  <Tabs.Tab value="cjs">CommonJS</Tabs.Tab>
                  <Tabs.Tab value="types">Declarations</Tabs.Tab>
                </Tabs.List>
                <Tabs.Panels>
                  <Tabs.Panel value="esm">
                    <Box p="3" bg="bgSubtle" border radius="md" mt="2">
                      <Text size="sm">
                        Tree-shakeable ES module bundle (<Code>dist/index.js</Code>) with{' '}
                        <Code>sideEffects: [&quot;**/*.css&quot;]</Code>.
                      </Text>
                    </Box>
                  </Tabs.Panel>
                  <Tabs.Panel value="cjs">
                    <Box p="3" bg="bgSubtle" border radius="md" mt="2">
                      <Text size="sm">
                        Dual CommonJS bundle (<Code>dist/index.cjs</Code>) for legacy SSR runners.
                      </Text>
                    </Box>
                  </Tabs.Panel>
                  <Tabs.Panel value="types">
                    <Box p="3" bg="bgSubtle" border radius="md" mt="2">
                      <Text size="sm">
                        Full strict <Code>dist/index.d.ts</Code> verified with{' '}
                        <Code>skipLibCheck: false</Code>.
                      </Text>
                    </Box>
                  </Tabs.Panel>
                </Tabs.Panels>
              </Tabs>

              <Accordion type="single" defaultValue="faq-1" collapsible variant="bordered">
                <Accordion.Item value="faq-1">
                  <Accordion.Trigger>Keyboard roving tabindex support</Accordion.Trigger>
                  <Accordion.Content>
                    Tabs and Accordion triggers support Arrow keys, Home, and End navigation out of
                    the box.
                  </Accordion.Content>
                </Accordion.Item>
                <Accordion.Item value="faq-2">
                  <Accordion.Trigger>Zero third-party UI runtime dependencies</Accordion.Trigger>
                  <Accordion.Content>
                    Only <Code>react</Code> and <Code>react-dom</Code> are required as peer
                    dependencies.
                  </Accordion.Content>
                </Accordion.Item>
              </Accordion>
            </Stack>
          </Card.Body>
        </Card>
      </div>

      {/* Breadcrumbs, Pagination & Stepper / Wizard */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card variant="outlined" padding="md">
            <Card.Header>
              <Heading level={3} size="lg">
                Breadcrumbs &amp; Pagination
              </Heading>
            </Card.Header>
            <Card.Body>
              <Stack gap="5">
                <Breadcrumbs
                  maxItems={3}
                  items={[
                    { id: 'home', label: 'inpsRCL', href: '#tokens' },
                    { id: 'packages', label: 'Packages', href: '#display' },
                    { id: 'ui', label: 'inpsrcl', href: '#forms' },
                    { id: 'nav', label: 'Navigation', isCurrent: true },
                  ]}
                />

                <Pagination
                  page={page}
                  onPageChange={setPage}
                  totalItems={248}
                  pageSize={pageSize}
                  onPageSizeChange={setPageSize}
                  pageSizeOptions={[10, 25, 50]}
                  showFirstLast
                  variant="outline"
                  size="sm"
                />

                <Text size="xs" muted className="tabular-nums">
                  Page {page} · Showing {pageSize} records per page
                </Text>
              </Stack>
            </Card.Body>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card variant="outlined" padding="md">
            <Card.Header>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Heading level={3} size="lg">
                  Stepper &amp; Release Wizard
                </Heading>
                <Button
                  size="xs"
                  variant={hasStepError ? 'danger' : 'outline'}
                  onClick={() => setHasStepError((prev) => !prev)}
                >
                  {hasStepError ? 'Clear Error State' : 'Simulate Step Error'}
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              <Stack gap="4">
                <Stepper
                  activeStep={activeStep}
                  onStepChange={setActiveStep}
                  clickable
                  labelPlacement="bottom"
                  steps={[
                    { id: 'schema', title: 'Validate Schema' },
                    {
                      id: 'verify',
                      title: 'Run CI Checks',
                      status: hasStepError ? 'error' : undefined,
                    },
                    { id: 'publish', title: 'Publish npm' },
                  ]}
                />

                <Wizard
                  activeStep={activeStep}
                  onStepChange={setActiveStep}
                  clickable
                  orientation="vertical"
                  aria-label="Release pipeline wizard"
                >
                  <Wizard.Step
                    title="Schema & Type Checks"
                    description="Validate public boundaries and emit declarations"
                  >
                    <Text size="sm" muted>
                      All form schemas, file bounds, and TypeScript exports are verified strictly.
                    </Text>
                  </Wizard.Step>
                  <Wizard.Step
                    title="Test & Coverage Gate"
                    description="Enforce V8 statements, branches, functions, and lines"
                    status={hasStepError ? 'error' : undefined}
                  >
                    <Text size="sm" muted>
                      {hasStepError
                        ? 'Simulated check failure on step 2 — click Clear Error State to recover.'
                        : 'Vitest coverage thresholds pass before packaging.'}
                    </Text>
                  </Wizard.Step>
                  <Wizard.Step
                    title="Container & npm Release"
                    description="Changesets + Docker build"
                  >
                    <Text size="sm" muted>
                      Artifact ready for npm provenance publish and Docker deployment.
                    </Text>
                  </Wizard.Step>
                </Wizard>

                <Stack direction="horizontal" gap="2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activeStep === 0}
                    onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={activeStep === 2}
                    onClick={() => setActiveStep((s) => Math.min(2, s + 1))}
                  >
                    Next Step
                  </Button>
                </Stack>
              </Stack>
            </Card.Body>
          </Card>
        </div>
      </div>
    </section>
  );
}
