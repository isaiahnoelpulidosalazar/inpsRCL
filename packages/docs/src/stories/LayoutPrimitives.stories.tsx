import { useRef, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Code,
  Container,
  Grid,
  GridItem,
  Heading,
  Portal,
  Stack,
  Text,
  ThemeProvider,
  VisuallyHidden,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const meta: Meta<typeof Box> = {
  title: 'Primitives/Layout',
  component: Box,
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
          'Foundational layout and accessibility primitives: Box, Stack, Grid, GridItem, Container, Portal, and VisuallyHidden.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const BoxSurface: Story = {
  render: () => (
    <Stack gap="4">
      <Box as="section" p="5" bg="surface" border radius="lg" shadow="sm">
        <Heading level={4}>Polymorphic Box Container</Heading>
        <Text size="sm" muted mt="1">
          Styled via spacing, color, border, radius, and shadow tokens mapped to CSS custom
          properties.
        </Text>
      </Box>
      <Box as="article" px="4" py="3" bg="accentSubtle" borderColor="accent" border radius="md">
        <Text size="sm" weight="medium">
          Semantic accent subtle surface rendered as an <Code>&lt;article&gt;</Code> element.
        </Text>
      </Box>
    </Stack>
  ),
};

export const StackDirectionsAndAlignment: Story = {
  render: () => (
    <Stack gap="5">
      <div>
        <Heading level={5}>Horizontal Stack with Wrap & Justification</Heading>
        <Box p="3" mt="2" border radius="md" bg="surface">
          <Stack direction="horizontal" align="center" justify="between" wrap="wrap" gap="3">
            <Badge tone="accent">Item A</Badge>
            <Badge tone="info">Item B</Badge>
            <Badge tone="success">Item C</Badge>
            <Button size="sm" variant="outline">
              Action
            </Button>
          </Stack>
        </Box>
      </div>
      <div>
        <Heading level={5}>Vertical Stack</Heading>
        <Stack gap="2" mt="2">
          <Box p="3" bg="surface" border radius="sm">
            Row 1
          </Box>
          <Box p="3" bg="surface" border radius="sm">
            Row 2
          </Box>
          <Box p="3" bg="surface" border radius="sm">
            Row 3
          </Box>
        </Stack>
      </div>
    </Stack>
  ),
};

export const GridAndGridItems: Story = {
  render: () => (
    <Stack gap="5">
      <div>
        <Heading level={5}>Responsive Bento Grid (with colSpan)</Heading>
        <Grid columns={{ base: 1, md: 3 }} gap="3" mt="2">
          <GridItem colSpan={2}>
            <Box p="4" bg="surface" border radius="md" h="full">
              <Text weight="semibold">Featured Wide Panel (colSpan=2)</Text>
            </Box>
          </GridItem>
          <GridItem>
            <Box p="4" bg="surface" border radius="md">
              <Text weight="semibold">Sidebar Panel</Text>
            </Box>
          </GridItem>
          <GridItem colSpan="full">
            <Box p="4" bg="bgSubtle" border radius="md">
              <Text size="sm" muted>
                Full-width footer span (colSpan=&quot;full&quot;)
              </Text>
            </Box>
          </GridItem>
        </Grid>
      </div>
      <div>
        <Heading level={5}>Auto-fit Grid (minChildWidth=&quot;160px&quot;)</Heading>
        <Grid minChildWidth="160px" gap="3" mt="2">
          {['Alpha', 'Beta', 'Gamma', 'Delta'].map((label) => (
            <Box key={label} p="3" bg="surface" border radius="md">
              <Text size="sm" weight="medium">
                {label}
              </Text>
            </Box>
          ))}
        </Grid>
      </div>
    </Stack>
  ),
};

export const ContainerBreakpoints: Story = {
  render: () => (
    <Stack gap="3">
      {(['sm', 'md', 'lg', 'prose'] as const).map((maxWidth) => (
        <Container key={maxWidth} maxWidth={maxWidth} bg="surface" border radius="md" py="3">
          <Text size="sm">
            Container maxWidth: <Code>{maxWidth}</Code>
          </Text>
        </Container>
      ))}
    </Stack>
  ),
};

function VisuallyHiddenAndPortalDemo() {
  const portalHostRef = useRef<HTMLDivElement | null>(null);
  const [portalEnabled, setPortalEnabled] = useState(true);

  return (
    <Stack gap="4">
      <Box p="4" bg="surface" border radius="md">
        <Stack gap="2">
          <Heading level={5}>VisuallyHidden & Focusable Skip Link</Heading>
          <VisuallyHidden as="a" href="#portal-target" focusable>
            Skip to portal preview
          </VisuallyHidden>
          <Text size="sm" muted>
            Tab into this frame to reveal the focusable skip link, or inspect screen-reader-only
            status text:
            <VisuallyHidden>Screen reader announcement only.</VisuallyHidden>
          </Text>
        </Stack>
      </Box>
      <Box p="4" bg="surface" border radius="md">
        <Stack gap="3">
          <Stack direction="horizontal" align="center" justify="between">
            <Heading level={5}>Portal Target Demonstration</Heading>
            <Button size="sm" variant="outline" onClick={() => setPortalEnabled((v) => !v)}>
              {portalEnabled ? 'Disable Portal (Inline)' : 'Mount via Portal'}
            </Button>
          </Stack>
          <div id="portal-target" ref={portalHostRef}>
            <Box p="3" bg="bgSubtle" border radius="sm">
              <Text size="xs" muted>
                Dedicated Portal Mount Node
              </Text>
            </Box>
          </div>
          <Portal container={portalHostRef} disabled={!portalEnabled}>
            <Box p="2" mt="2" bg="accentSubtle" borderColor="accent" border radius="sm">
              <Text size="sm">
                Mounted {portalEnabled ? 'inside target Portal node' : 'inline in source tree'}.
              </Text>
            </Box>
          </Portal>
        </Stack>
      </Box>
    </Stack>
  );
}

export const VisuallyHiddenAndPortal: Story = {
  render: () => <VisuallyHiddenAndPortalDemo />,
};
