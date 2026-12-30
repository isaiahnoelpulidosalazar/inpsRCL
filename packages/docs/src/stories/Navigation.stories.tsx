import { useState } from 'react';
import {
  Accordion,
  Box,
  Breadcrumbs,
  Button,
  Code,
  Heading,
  Pagination,
  Stack,
  Stepper,
  Tabs,
  Text,
  ThemeProvider,
  Wizard,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const meta: Meta<typeof Tabs> = {
  title: 'Components/Navigation',
  component: Tabs,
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
          'WAI-ARIA navigation and progressive disclosure components: Tabs, Accordion, Breadcrumbs, Pagination, Stepper, and Wizard.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const TabsVariantsAndOrientations: Story = {
  render: () => (
    <Stack gap="6">
      <Tabs defaultValue="overview" variant="line">
        <Tabs.List aria-label="Package sections">
          <Tabs.Tab value="overview">Overview</Tabs.Tab>
          <Tabs.Tab value="tokens">Tokens</Tabs.Tab>
          <Tabs.Tab value="changelog" disabled>
            Changelog (Locked)
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panels>
          <Tabs.Panel value="overview">
            <Box p="3" bg="surface" border radius="md" mt="2">
              <Text size="sm">
                Overview panel rendered with line indicator and automatic focus activation.
              </Text>
            </Box>
          </Tabs.Panel>
          <Tabs.Panel value="tokens">
            <Box p="3" bg="surface" border radius="md" mt="2">
              <Text size="sm">
                CSS custom property tokens are scoped cleanly under --inpsrcl-*.
              </Text>
            </Box>
          </Tabs.Panel>
          <Tabs.Panel value="changelog">
            <Text size="sm">Disabled tab panel.</Text>
          </Tabs.Panel>
        </Tabs.Panels>
      </Tabs>

      <Tabs defaultValue="general" orientation="vertical" variant="pills" activationMode="manual">
        <Tabs.List aria-label="Workspace settings">
          <Tabs.Tab value="general">General</Tabs.Tab>
          <Tabs.Tab value="security">Security</Tabs.Tab>
          <Tabs.Tab value="billing">Billing</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panels>
          <Tabs.Panel value="general">
            <Box p="3" bg="surface" border radius="md">
              <Text size="sm">
                Vertical pills tab list with manual Enter/Space activation mode.
              </Text>
            </Box>
          </Tabs.Panel>
          <Tabs.Panel value="security">
            <Box p="3" bg="surface" border radius="md">
              <Text size="sm">Security and two-factor policies.</Text>
            </Box>
          </Tabs.Panel>
          <Tabs.Panel value="billing">
            <Box p="3" bg="surface" border radius="md">
              <Text size="sm">Subscription and invoice preferences.</Text>
            </Box>
          </Tabs.Panel>
        </Tabs.Panels>
      </Tabs>
    </Stack>
  ),
};

export const AccordionSingleAndMultiple: Story = {
  render: () => (
    <Stack gap="5">
      <div>
        <Heading level={5}>Single Collapsible Accordion (Bordered)</Heading>
        <Box mt="2">
          <Accordion type="single" defaultValue="item-1" collapsible variant="bordered">
            <Accordion.Item value="item-1">
              <Accordion.Trigger>Does inpsrcl require runtime CSS-in-JS?</Accordion.Trigger>
              <Accordion.Content>
                No. inpsrcl uses plain scoped stylesheets bundled into a single inpsrcl/styles.css
                artifact paired with ThemeProvider CSS variables.
              </Accordion.Content>
            </Accordion.Item>
            <Accordion.Item value="item-2">
              <Accordion.Trigger>Are components React 19 compatible?</Accordion.Trigger>
              <Accordion.Content>
                Yes. Peer dependencies support React 18 and React 19 with forwardRef support across
                interactive primitives.
              </Accordion.Content>
            </Accordion.Item>
          </Accordion>
        </Box>
      </div>

      <div>
        <Heading level={5}>Multiple Accordion (Separated)</Heading>
        <Box mt="2">
          <Accordion
            type="multiple"
            defaultValue={['faq-a']}
            variant="separated"
            chevronPlacement="start"
          >
            <Accordion.Item value="faq-a">
              <Accordion.Trigger>Zero runtime dependencies</Accordion.Trigger>
              <Accordion.Content>
                Every hook, portal, focus trap, and widget is self-contained inside inpsrcl.
              </Accordion.Content>
            </Accordion.Item>
            <Accordion.Item value="faq-b">
              <Accordion.Trigger>Keyboard navigation built in</Accordion.Trigger>
              <Accordion.Content>
                ArrowUp, ArrowDown, Home, and End keys move focus cleanly across triggers.
              </Accordion.Content>
            </Accordion.Item>
          </Accordion>
        </Box>
      </div>
    </Stack>
  ),
};

function BreadcrumbsAndPaginationDemo() {
  const [page, setPage] = useState(3);
  const [pageSize, setPageSize] = useState(25);

  return (
    <Stack gap="5">
      <Breadcrumbs
        maxItems={3}
        items={[
          { id: 'home', label: 'Home', href: '#home' },
          { id: 'packages', label: 'Packages', href: '#packages' },
          { id: 'inpsrcl', label: 'inpsrcl', href: '#inpsrcl' },
          { id: 'docs', label: 'Documentation', href: '#docs' },
          { id: 'navigation', label: 'Navigation', isCurrent: true },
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
      />
      <Text size="sm" muted>
        Current page: <Code>{page}</Code> | Page size: <Code>{pageSize}</Code>
      </Text>
    </Stack>
  );
}

export const BreadcrumbsAndPagination: Story = {
  render: () => <BreadcrumbsAndPaginationDemo />,
};

function StepperAndWizardDemo() {
  const [step, setStep] = useState(1);

  return (
    <Stack gap="5">
      <Wizard
        activeStep={step}
        onStepChange={setStep}
        clickable
        linear
        orientation="vertical"
        aria-label="Package release workflow"
      >
        <Wizard.Step title="Configure Metadata" description="Set package name and exports">
          <Text size="sm" muted>
            Step 1 content: verify package.json exports map and peerDependencies.
          </Text>
        </Wizard.Step>
        <Wizard.Step title="Run Verification" description="Typecheck, ESLint, Prettier, Vitest">
          <Text size="sm" muted>
            Step 2 content: all unit and accessibility tests pass without warnings.
          </Text>
        </Wizard.Step>
        <Wizard.Step title="Publish Package" description="Generate ESM, CJS, and DTS artifacts">
          <Text size="sm" muted>
            Step 3 content: bundle dist/ ready for npm release.
          </Text>
        </Wizard.Step>
      </Wizard>

      <Stepper
        activeStep={step}
        onStepChange={setStep}
        clickable
        labelPlacement="bottom"
        steps={[
          { id: 'meta', title: 'Metadata' },
          { id: 'verify', title: 'Verify' },
          { id: 'publish', title: 'Publish' },
        ]}
      />

      <Stack direction="horizontal" gap="2">
        <Button
          size="sm"
          variant="outline"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          Back
        </Button>
        <Button
          size="sm"
          variant="primary"
          disabled={step === 2}
          onClick={() => setStep((s) => Math.min(2, s + 1))}
        >
          Next Step
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setStep(0)}>
          Reset
        </Button>
      </Stack>
    </Stack>
  );
}

export const StepperAndWizardFlow: Story = {
  render: () => <StepperAndWizardDemo />,
};
