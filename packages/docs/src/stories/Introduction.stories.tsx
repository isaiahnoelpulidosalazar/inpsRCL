import type { Meta, StoryObj } from '@storybook/react';
import { Badge, Button, Card, Heading, INPSRCL_LIBRARY_INFO, Stack, Text, useTheme } from 'inpsrcl';

function ThemeOverviewPreview() {
  const { mode, resolvedMode, toggleMode } = useTheme();

  return (
    <Card variant="elevated" padding="lg" style={{ maxWidth: '34rem' }}>
      <Card.Header>
        <Stack direction="horizontal" justify="between" align="center" gap="md">
          <Heading level={3}>{INPSRCL_LIBRARY_INFO.name} Storybook</Heading>
          <Badge tone="accent" variant="subtle">
            v{INPSRCL_LIBRARY_INFO.version}
          </Badge>
        </Stack>
      </Card.Header>
      <Card.Body>
        <Stack gap="md">
          <Text>
            All stories load <code>inpsrcl/styles.css</code> once and are wrapped in{' '}
            <code>ThemeProvider</code> synced with the toolbar theme toggle.
          </Text>
          <Stack direction="horizontal" gap="sm" align="center">
            <Badge tone="info">Mode: {mode}</Badge>
            <Badge tone="success">Resolved: {resolvedMode}</Badge>
          </Stack>
        </Stack>
      </Card.Body>
      <Card.Footer>
        <Button variant="primary" size="sm" onClick={toggleMode}>
          Toggle Theme Inside Story
        </Button>
      </Card.Footer>
    </Card>
  );
}

const meta: Meta<typeof ThemeOverviewPreview> = {
  title: 'Foundations/Theme Overview',
  component: ThemeOverviewPreview,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ThemeOverviewPreview>;

export const Default: Story = {};
