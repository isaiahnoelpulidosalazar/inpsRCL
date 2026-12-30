import { useState } from 'react';
import {
  Avatar,
  Badge,
  Box,
  Button,
  ButtonGroup,
  Card,
  Code,
  Heading,
  IconButton,
  ProgressBar,
  Skeleton,
  Stack,
  StatusDot,
  Tag,
  Text,
  ThemeProvider,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const meta: Meta<typeof Button> = {
  title: 'Components/Display',
  component: Button,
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
          'Typography, Button, IconButton, ButtonGroup, Badge, Tag, StatusDot, Avatar, Card, Skeleton, and ProgressBar components.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Typography: Story = {
  render: () => (
    <Stack gap="3">
      <Heading level={1}>Heading 1</Heading>
      <Heading level={2}>Heading 2</Heading>
      <Heading level={3}>Heading 3</Heading>
      <Heading level={4}>Heading 4</Heading>
      <Text size="base">
        Standard body text rendered via <Code>Text</Code> with inline{' '}
        <Code variant="outline">npm install inpsrcl</Code> snippets.
      </Text>
      <Text size="sm" muted lineClamp={2}>
        Secondary muted body text supporting truncation and multi-line clamping cleanly through CSS
        variables.
      </Text>
      <Code block variant="subtle">
        {"import { Button, ThemeProvider } from 'inpsrcl';\nimport 'inpsrcl/styles.css';"}
      </Code>
    </Stack>
  ),
};

function ButtonsAndGroupsDemo() {
  const [loading, setLoading] = useState(false);

  return (
    <Stack gap="5">
      <Stack direction="horizontal" wrap="wrap" gap="2" align="center">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button
          variant="primary"
          loading={loading}
          loadingText="Saving..."
          onClick={() => setLoading((v) => !v)}
        >
          Toggle Loading
        </Button>
        <IconButton aria-label="Add new item" variant="outline">
          +
        </IconButton>
      </Stack>
      <Stack direction="horizontal" wrap="wrap" gap="2" align="center">
        <Button size="xs">XS</Button>
        <Button size="sm">SM</Button>
        <Button size="md">MD</Button>
        <Button size="lg">LG</Button>
      </Stack>
      <Stack direction="horizontal" wrap="wrap" gap="4" align="start">
        <ButtonGroup attached variant="outline" size="sm" aria-label="Text alignment">
          <Button>Left</Button>
          <Button>Center</Button>
          <Button>Right</Button>
        </ButtonGroup>
        <ButtonGroup orientation="vertical" attached variant="secondary" size="sm">
          <Button>Top</Button>
          <Button>Middle</Button>
          <Button>Bottom</Button>
        </ButtonGroup>
      </Stack>
    </Stack>
  );
}

export const ButtonsAndGroups: Story = {
  render: () => <ButtonsAndGroupsDemo />,
};

function BadgesTagsAndStatusDemo() {
  const [tags, setTags] = useState(['React 19', 'TypeScript', 'Zero Deps', 'WAI-ARIA']);

  return (
    <Stack gap="4">
      <Stack direction="horizontal" wrap="wrap" gap="2">
        <Badge tone="neutral" variant="subtle">
          Neutral
        </Badge>
        <Badge tone="accent" variant="solid" pill>
          Accent Solid
        </Badge>
        <Badge tone="info" variant="outline">
          Info Outline
        </Badge>
        <Badge tone="success" dot>
          Healthy
        </Badge>
        <Badge tone="warning">Pending</Badge>
        <Badge tone="danger">Critical</Badge>
      </Stack>
      <Stack direction="horizontal" wrap="wrap" gap="2" align="center">
        {tags.map((tag) => (
          <Tag
            key={tag}
            tone="accent"
            variant="subtle"
            pill
            dismissible
            onDismiss={() => setTags((prev) => prev.filter((item) => item !== tag))}
          >
            {tag}
          </Tag>
        ))}
        {tags.length < 4 && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setTags(['React 19', 'TypeScript', 'Zero Deps', 'WAI-ARIA'])}
          >
            Restore tags
          </Button>
        )}
      </Stack>
      <Stack direction="horizontal" wrap="wrap" gap="4" align="center">
        <StatusDot status="online" pulse label="Online" />
        <StatusDot status="away" label="Away" />
        <StatusDot status="busy" label="Busy" />
        <StatusDot status="offline" label="Offline" />
      </Stack>
    </Stack>
  );
}

export const BadgesTagsAndStatus: Story = {
  render: () => <BadgesTagsAndStatusDemo />,
};

export const AvatarsAndCards: Story = {
  render: () => (
    <Stack gap="5">
      <Stack direction="horizontal" wrap="wrap" gap="3" align="center">
        <Avatar name="Ada Lovelace" size="xs" tone="accent" />
        <Avatar name="Grace Hopper" size="sm" tone="info" status="online" />
        <Avatar name="Alan Turing" size="md" tone="success" shape="rounded" ring />
        <Avatar name="Margaret Hamilton" size="lg" tone="warning" status="busy" />
        <Avatar name="Ken Thompson" size="xl" shape="square" status="away" />
      </Stack>
      <Stack direction="horizontal" wrap="wrap" gap="4">
        <Card
          variant="elevated"
          elevation="md"
          hoverElevation="lg"
          interactive
          divided
          style={{ width: 300 }}
        >
          <Card.Header>
            <Heading level={5}>Release Checklist</Heading>
          </Card.Header>
          <Card.Body>
            <Text size="sm" muted>
              All types, tokens, and scoped stylesheets compiled for distribution.
            </Text>
          </Card.Body>
          <Card.Footer align="end">
            <Button size="sm" variant="primary">
              Publish
            </Button>
          </Card.Footer>
        </Card>
        <Card variant="outlined" selected style={{ width: 280 }}>
          <Card.Header>
            <Heading level={5}>Selected Outlined Card</Heading>
          </Card.Header>
          <Card.Body>
            <Text size="sm" muted>
              Compound subcomponents adapt automatically to variant and padding props.
            </Text>
          </Card.Body>
        </Card>
      </Stack>
    </Stack>
  ),
};

function FeedbackLoadersDemo() {
  const [progress, setProgress] = useState(64);

  return (
    <Stack gap="5" maxW={480}>
      <Stack gap="3">
        <Stack direction="horizontal" gap="3" align="center">
          <Skeleton variant="circle" width={40} height={40} />
          <Box w="full">
            <Skeleton variant="text" lines={2} width="80%" />
          </Box>
        </Stack>
        <Skeleton variant="rect" height={64} radius="md" />
      </Stack>
      <Stack gap="3">
        <ProgressBar
          label="Bundle upload"
          value={progress}
          showValue
          tone="accent"
          striped
          animated
        />
        <ProgressBar label="Verification check" indeterminate tone="info" size="sm" />
        <Stack direction="horizontal" gap="2">
          <Button
            size="xs"
            variant="outline"
            onClick={() => setProgress((v) => Math.max(0, v - 15))}
          >
            -15%
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => setProgress((v) => Math.min(100, v + 15))}
          >
            +15%
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}

export const FeedbackLoaders: Story = {
  render: () => <FeedbackLoadersDemo />,
};
