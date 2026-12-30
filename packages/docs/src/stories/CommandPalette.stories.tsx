import { useState } from 'react';
import {
  Box,
  Button,
  Code,
  CommandPalette,
  Stack,
  Text,
  ThemeProvider,
  type CommandPaletteGroup,
  type CommandPaletteItem,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const COMMAND_GROUPS: CommandPaletteGroup[] = [
  {
    id: 'navigation',
    heading: 'Navigation',
    items: [
      {
        id: 'nav-tokens',
        label: 'Go to Design Tokens',
        description: 'Inspect colors, spacing, radii, and ThemeProvider overrides',
        shortcut: ['G', 'T'],
        keywords: ['theme', 'palette', 'css'],
      },
      {
        id: 'nav-forms',
        label: 'Go to Form Controls',
        description: 'Inputs, Select, Combobox, Slider, and useForm validation',
        shortcut: ['G', 'F'],
        keywords: ['input', 'select', 'checkbox'],
      },
      {
        id: 'nav-datatable',
        label: 'Go to DataTable',
        description: 'Sorting, filtering, selection, and pagination demo',
        shortcut: ['G', 'D'],
        keywords: ['grid', 'table'],
      },
    ],
  },
  {
    id: 'actions',
    heading: 'Actions',
    items: [
      {
        id: 'act-build',
        label: 'Run Package Build',
        description: 'Compile ESM, CJS, styles.css, and .d.ts bundle',
        shortcut: 'Cmd+B',
        keywords: ['vite', 'dist', 'npm'],
      },
      {
        id: 'act-disabled',
        label: 'Force Publish (Requires Admin)',
        disabled: true,
      },
    ],
  },
];

const FLAT_COMMANDS: CommandPaletteItem[] = [
  { id: 'cmd-1', label: 'Toggle Light / Dark Theme', group: 'Appearance', shortcut: 'Cmd+Shift+L' },
  { id: 'cmd-2', label: 'Open Keyboard Shortcuts', group: 'Help', shortcut: '?' },
  { id: 'cmd-3', label: 'Copy Import Statement', shortcut: 'Cmd+Shift+C' },
];

const meta: Meta<typeof CommandPalette> = {
  title: 'Components/CommandPalette',
  component: CommandPalette,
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
          'Keyboard-first CommandPalette modal dialog supporting Cmd+K / Ctrl+K shortcut triggering, grouped items, fuzzy subsequence scoring, highlighted matches, and custom empty states.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function GroupedCommandPaletteDemo() {
  const [open, setOpen] = useState(false);
  const [executed, setExecuted] = useState<string>('None yet');

  return (
    <Stack gap="3" align="start">
      <Stack direction="horizontal" align="center" gap="3">
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open Command Palette
        </Button>
        <Text size="sm" muted>
          Or press <Code>Cmd+K</Code> / <Code>Ctrl+K</Code>
        </Text>
      </Stack>
      <Text size="sm">
        Last executed command: <Code>{executed}</Code>
      </Text>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        groups={COMMAND_GROUPS}
        onSelect={(item) => setExecuted(`${item.label} (${item.id})`)}
      />
    </Stack>
  );
}

export const GroupedCommandPalette: Story = {
  render: () => <GroupedCommandPaletteDemo />,
};

function FlatItemsAndCustomEmptyDemo() {
  const [open, setOpen] = useState(false);

  return (
    <Stack gap="3" align="start">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open Flat Command List
      </Button>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        enableShortcut={false}
        items={FLAT_COMMANDS}
        defaultGroupHeading="Quick Actions"
        emptyMessage="Nothing found in quick actions"
        emptyDescription="Try searching for theme, shortcuts, or import."
        size="lg"
      />
    </Stack>
  );
}

export const FlatItemsAndCustomEmpty: Story = {
  render: () => <FlatItemsAndCustomEmptyDemo />,
};
