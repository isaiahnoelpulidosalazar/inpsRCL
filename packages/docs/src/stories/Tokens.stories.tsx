import { useState, type ReactElement } from 'react';
import {
  Badge,
  Box,
  Button,
  Card,
  Code,
  Grid,
  Heading,
  Stack,
  Text,
  ThemeProvider,
  darkTokens,
  lightShadows,
  lightTokens,
  radiiTokens,
  spacingTokens,
  typographyTokens,
  useTheme,
  type InpsRclColorTokens,
  type InpsRclTokenOverrides,
  type ThemeMode,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

interface TokensStoryProps {
  mode: ThemeMode;
  prefix: string;
}

const COLOR_KEYS = Object.keys(lightTokens.colors) as Array<keyof InpsRclColorTokens>;

function ThemeModeInspector(): ReactElement {
  const { mode, resolvedMode, setMode, toggleMode } = useTheme();

  return (
    <Card variant="outlined" padding="md">
      <Card.Header>
        <Stack direction="horizontal" align="center" justify="between" wrap="wrap" gap="3">
          <div>
            <Heading level={4}>Interactive Theme Context</Heading>
            <Text size="sm" muted>
              Configured: <Code>{mode}</Code> | Resolved: <Code>{resolvedMode}</Code>
            </Text>
          </div>
          <Stack direction="horizontal" gap="2">
            <Button
              size="sm"
              variant={mode === 'light' ? 'primary' : 'outline'}
              onClick={() => setMode('light')}
            >
              Light
            </Button>
            <Button
              size="sm"
              variant={mode === 'dark' ? 'primary' : 'outline'}
              onClick={() => setMode('dark')}
            >
              Dark
            </Button>
            <Button
              size="sm"
              variant={mode === 'system' ? 'primary' : 'outline'}
              onClick={() => setMode('system')}
            >
              System
            </Button>
            <Button size="sm" variant="ghost" onClick={toggleMode}>
              Toggle
            </Button>
          </Stack>
        </Stack>
      </Card.Header>
      <Card.Body>
        <Text size="sm">
          ThemeProvider injects semantic <Code>--inpsrcl-*</Code> CSS custom properties cleanly onto
          the wrapper or document root without external styling runtimes.
        </Text>
      </Card.Body>
    </Card>
  );
}

const meta: Meta<TokensStoryProps> = {
  title: 'Foundations/Design Tokens & Theme',
  tags: ['autodocs'],
  args: {
    mode: 'light',
    prefix: 'inpsrcl',
  },
  argTypes: {
    mode: {
      control: 'inline-radio',
      options: ['light', 'dark', 'system'],
    },
    prefix: {
      control: 'text',
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Semantic color, typography, spacing, border radius, shadow, and ThemeProvider CSS custom property tokens exported from inpsrcl.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ColorPalette: Story = {
  render: (args) => (
    <ThemeProvider mode={args.mode} prefix={args.prefix} applyToRoot={false}>
      <Box p="6" bg="bg" color="text" radius="lg" border>
        <Stack gap="5">
          <Stack direction="horizontal" align="center" justify="between">
            <div>
              <Heading level={3}>Semantic Color Palette</Heading>
              <Text size="sm" muted>
                25 semantic color tokens across light and dark modes.
              </Text>
            </div>
            <Badge tone="accent" variant="subtle">
              {args.mode} mode
            </Badge>
          </Stack>
          <Grid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} gap="3">
            {COLOR_KEYS.map((key) => {
              const activePalette = args.mode === 'dark' ? darkTokens.colors : lightTokens.colors;
              return (
                <Box key={key} p="3" radius="md" border bg="surface">
                  <Stack direction="horizontal" align="center" gap="3">
                    <div
                      aria-hidden="true"
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: radiiTokens.md,
                        backgroundColor: activePalette[key],
                        border: `1px solid ${activePalette.borderStrong}`,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <Text size="sm" weight="medium">
                        {key}
                      </Text>
                      <Code size="xs">{activePalette[key]}</Code>
                    </div>
                  </Stack>
                </Box>
              );
            })}
          </Grid>
        </Stack>
      </Box>
    </ThemeProvider>
  ),
};

export const TypographyScale: Story = {
  render: (args) => (
    <ThemeProvider mode={args.mode} applyToRoot={false}>
      <Box p="6" bg="bg" color="text" radius="lg" border>
        <Stack gap="4">
          <Heading level={3}>Typography Tokens</Heading>
          <Text size="sm" muted>
            Font families: <Code>{typographyTokens.fontFamily.sans}</Code> and{' '}
            <Code>{typographyTokens.fontFamily.mono}</Code>
          </Text>
          <Stack gap="2">
            {(
              Object.entries(typographyTokens.fontSize) as Array<
                [keyof typeof typographyTokens.fontSize, string]
              >
            ).map(([tokenKey, value]) => (
              <Stack key={tokenKey} direction="horizontal" align="baseline" gap="4">
                <Code size="xs">{tokenKey}</Code>
                <Code size="xs">{value}</Code>
                <span style={{ fontSize: value, lineHeight: typographyTokens.lineHeight.snug }}>
                  The quick brown fox jumps over the lazy dog
                </span>
              </Stack>
            ))}
          </Stack>
        </Stack>
      </Box>
    </ThemeProvider>
  ),
};

export const SpacingRadiiAndShadows: Story = {
  render: (args) => (
    <ThemeProvider mode={args.mode} applyToRoot={false}>
      <Box p="6" bg="bg" color="text" radius="lg" border>
        <Stack gap="6">
          <div>
            <Heading level={4}>Spacing Scale</Heading>
            <Stack gap="2" mt="3">
              {(Object.entries(spacingTokens) as Array<[keyof typeof spacingTokens, string]>).map(
                ([key, value]) => (
                  <Stack key={key} direction="horizontal" align="center" gap="3">
                    <Code size="xs">{key}</Code>
                    <Text size="xs" muted>
                      {value}
                    </Text>
                    <div
                      aria-hidden="true"
                      style={{
                        height: 12,
                        width: value,
                        minWidth: 2,
                        backgroundColor: lightTokens.colors.accent,
                        borderRadius: radiiTokens.xs,
                      }}
                    />
                  </Stack>
                )
              )}
            </Stack>
          </div>
          <div>
            <Heading level={4}>Radii & Elevation Shadows</Heading>
            <Grid columns={{ base: 2, md: 4 }} gap="3" mt="3">
              {(Object.entries(radiiTokens) as Array<[keyof typeof radiiTokens, string]>).map(
                ([radiusKey, radiusValue]) => (
                  <Box
                    key={radiusKey}
                    p="4"
                    bg="surface"
                    border
                    radius={radiusKey}
                    shadow={
                      radiusKey in lightShadows ? (radiusKey as keyof typeof lightShadows) : 'sm'
                    }
                  >
                    <Text size="sm" weight="medium">
                      {radiusKey}
                    </Text>
                    <Code size="xs">{radiusValue}</Code>
                  </Box>
                )
              )}
            </Grid>
          </div>
        </Stack>
      </Box>
    </ThemeProvider>
  ),
};

function ThemeSwitchingDemo() {
  const [brandOverridesEnabled, setBrandOverridesEnabled] = useState(false);

  const customTokens: InpsRclTokenOverrides | undefined = brandOverridesEnabled
    ? {
        colors: {
          accent: '#0f766e',
          accentHover: '#115e59',
          accentActive: '#134e4a',
          accentSubtle: '#ccfbf1',
          focusRing: '#14b8a6',
        },
        radii: {
          md: '0.75rem',
          lg: '1rem',
        },
      }
    : undefined;

  return (
    <ThemeProvider defaultMode="light" tokens={customTokens} applyToRoot={false}>
      <Box p="6" bg="bg" color="text" radius="lg" border>
        <Stack gap="4">
          <ThemeModeInspector />
          <Stack direction="horizontal" align="center" justify="between">
            <Text size="sm">
              Custom token override preset:{' '}
              <Code>{brandOverridesEnabled ? 'Teal Brand Overrides' : 'Default Tokens'}</Code>
            </Text>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setBrandOverridesEnabled((prev) => !prev)}
            >
              {brandOverridesEnabled ? 'Reset Brand Overrides' : 'Apply Teal Brand Overrides'}
            </Button>
          </Stack>
        </Stack>
      </Box>
    </ThemeProvider>
  );
}

export const ThemeSwitchingAndOverrides: Story = {
  render: () => <ThemeSwitchingDemo />,
};
