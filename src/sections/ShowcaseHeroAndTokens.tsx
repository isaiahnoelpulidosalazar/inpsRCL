import {
  Box,
  Button,
  ButtonGroup,
  Card,
  Code,
  Grid,
  Heading,
  Stack,
  Text,
  radiiTokens,
  spacingTokens,
  typographyTokens,
  useTheme,
  type InpsRclColorTokens,
  type ThemeMode,
} from 'inpsrcl';
import { MonitorIcon, MoonIcon, SunIcon } from '../components/BrandIcons';

export interface AccentPreset {
  id: string;
  label: string;
  accent: string;
  accentHover: string;
  accentActive: string;
  accentSubtleLight: string;
  accentSubtleDark: string;
  focusRing: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'teal',
    label: 'Teal',
    accent: '#0f766e',
    accentHover: '#115e59',
    accentActive: '#134e4a',
    accentSubtleLight: '#f0fdfa',
    accentSubtleDark: 'rgba(20, 184, 166, 0.14)',
    focusRing: '#0d9488',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    accent: '#1d4ed8',
    accentHover: '#1e40af',
    accentActive: '#1e3a8a',
    accentSubtleLight: '#eff6ff',
    accentSubtleDark: 'rgba(59, 130, 246, 0.16)',
    focusRing: '#2563eb',
  },
  {
    id: 'amber',
    label: 'Amber',
    accent: '#b45309',
    accentHover: '#92400e',
    accentActive: '#78350f',
    accentSubtleLight: '#fffbeb',
    accentSubtleDark: 'rgba(245, 158, 11, 0.16)',
    focusRing: '#d97706',
  },
  {
    id: 'crimson',
    label: 'Crimson',
    accent: '#be123c',
    accentHover: '#9f1239',
    accentActive: '#881337',
    accentSubtleLight: '#fff1f2',
    accentSubtleDark: 'rgba(244, 63, 94, 0.16)',
    focusRing: '#e11d48',
  },
];

interface ShowcaseHeroAndTokensProps {
  accentPresetId: string;
  onAccentPresetChange: (presetId: string) => void;
  onOpenCommandPalette: () => void;
}

const FEATURED_COLOR_TOKENS: Array<keyof InpsRclColorTokens> = [
  'bg',
  'surface',
  'border',
  'text',
  'muted',
  'accent',
  'accentSubtle',
  'info',
  'success',
  'warning',
  'danger',
  'focusRing',
];

export function ShowcaseHeroAndTokens({
  accentPresetId,
  onAccentPresetChange,
  onOpenCommandPalette,
}: ShowcaseHeroAndTokensProps) {
  const { mode, resolvedMode, setMode, tokens } = useTheme();

  return (
    <section id="tokens" aria-labelledby="hero-title" className="space-y-12">
      {/* Editorial Hero */}
      <div
        className="rounded-xl border p-8 sm:p-10"
        style={{
          backgroundColor: 'var(--inpsrcl-color-surface)',
          borderColor: 'var(--inpsrcl-color-border)',
        }}
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <p
              className="font-mono text-xs tracking-wide uppercase"
              style={{ color: 'var(--inpsrcl-color-muted)' }}
            >
              inpsrcl · v1.1.0 · ESM + CJS + CSS Tokens
            </p>
            <h1
              id="hero-title"
              className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]"
              style={{ color: 'var(--inpsrcl-color-text)' }}
            >
              Zero-runtime-dependency React components built for accessibility and speed.
            </h1>
            <p
              className="max-w-2xl text-base leading-relaxed"
              style={{ color: 'var(--inpsrcl-color-muted)' }}
            >
              Production-ready UI primitives, accessible overlays, keyboard-first navigation, a
              shared schema validation layer, and scoped <Code>--inpsrcl-*</Code> design tokens
              packaged cleanly without runtime dependencies.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="primary" size="md" onClick={onOpenCommandPalette}>
                Launch Command Palette
              </Button>
              <Button variant="outline" size="md" as="a" href="#forms">
                Explore Form Validation
              </Button>
              <Code variant="outline">npm install inpsrcl</Code>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card variant="filled" padding="md">
              <Card.Header>
                <div className="flex items-center justify-between gap-4">
                  <Heading level={4} size="base">
                    Theme &amp; Token Workbench
                  </Heading>
                  <span
                    className="font-mono text-xs tabular-nums"
                    style={{ color: 'var(--inpsrcl-color-muted)' }}
                  >
                    {resolvedMode}
                  </span>
                </div>
              </Card.Header>
              <Card.Body>
                <Stack gap="4">
                  <div>
                    <Text size="xs" weight="medium" muted>
                      Color Mode
                    </Text>
                    <div className="mt-2">
                      <ButtonGroup attached size="sm" variant="outline" aria-label="Color mode">
                        {(['light', 'dark', 'system'] as ThemeMode[]).map((item) => (
                          <Button
                            key={item}
                            variant={mode === item ? 'primary' : 'outline'}
                            onClick={() => setMode(item)}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {item === 'light' ? (
                                <SunIcon size={13} />
                              ) : item === 'dark' ? (
                                <MoonIcon size={13} />
                              ) : (
                                <MonitorIcon size={13} />
                              )}
                              <span>{item.charAt(0).toUpperCase() + item.slice(1)}</span>
                            </span>
                          </Button>
                        ))}
                      </ButtonGroup>
                    </div>
                  </div>

                  <div>
                    <Text size="xs" weight="medium" muted>
                      Runtime Accent Override
                    </Text>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {ACCENT_PRESETS.map((preset) => {
                        const active = preset.id === accentPresetId;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onAccentPresetChange(preset.id)}
                            className="flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors"
                            style={{
                              backgroundColor: active
                                ? 'var(--inpsrcl-color-accent-subtle)'
                                : 'var(--inpsrcl-color-surface)',
                              borderColor: active
                                ? 'var(--inpsrcl-color-accent)'
                                : 'var(--inpsrcl-color-border)',
                              color: 'var(--inpsrcl-color-text)',
                            }}
                          >
                            <span
                              aria-hidden="true"
                              className="h-3 w-3 shrink-0 rounded-sm"
                              style={{ backgroundColor: preset.accent }}
                            />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-3 border-t pt-3 tabular-nums"
                    style={{ borderColor: 'var(--inpsrcl-color-border)' }}
                  >
                    <div>
                      <div className="font-mono text-lg font-semibold">0</div>
                      <Text size="xs" muted>
                        Runtime deps
                      </Text>
                    </div>
                    <div>
                      <div className="font-mono text-lg font-semibold">30+</div>
                      <Text size="xs" muted>
                        Components
                      </Text>
                    </div>
                    <div>
                      <div className="font-mono text-lg font-semibold">100%</div>
                      <Text size="xs" muted>
                        Strict TS
                      </Text>
                    </div>
                  </div>
                </Stack>
              </Card.Body>
            </Card>
          </div>
        </div>
      </div>

      {/* Tokens, Typography & Layout Primitives */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Heading level={2} size="2xl">
              Tokens, Typography &amp; Layout Primitives
            </Heading>
            <Text size="sm" muted>
              Live <Code>--inpsrcl-*</Code> design tokens paired with polymorphic <Code>Box</Code>,{' '}
              <Code>Stack</Code>, <Code>Grid</Code>, <Code>Container</Code>, <Code>Heading</Code>,
              and <Code>Text</Code> primitives.
            </Text>
          </div>
          <span
            className="font-mono text-xs tabular-nums"
            style={{ color: 'var(--inpsrcl-color-muted)' }}
          >
            {Object.keys(tokens.colors).length} semantic colors ·{' '}
            {Object.keys(spacingTokens).length} spacing stops
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Card variant="outlined" padding="md">
              <Card.Header>
                <Heading level={3} size="lg">
                  Semantic Palette ({resolvedMode})
                </Heading>
              </Card.Header>
              <Card.Body>
                <Grid columns={{ base: 2, sm: 3 }} gap="3">
                  {FEATURED_COLOR_TOKENS.map((key) => (
                    <Box key={key} p="3" bg="bgSubtle" border radius="md">
                      <Stack direction="horizontal" align="center" gap="3">
                        <div
                          aria-hidden="true"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: radiiTokens.sm,
                            backgroundColor: tokens.colors[key],
                            border: `1px solid ${tokens.colors.borderStrong}`,
                            flexShrink: 0,
                          }}
                        />
                        <div className="min-w-0">
                          <Text size="xs" weight="semibold" truncate>
                            {key}
                          </Text>
                          <div
                            className="truncate font-mono text-[11px] tabular-nums"
                            style={{ color: 'var(--inpsrcl-color-muted)' }}
                          >
                            {tokens.colors[key]}
                          </div>
                        </div>
                      </Stack>
                    </Box>
                  ))}
                </Grid>
              </Card.Body>
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card variant="outlined" padding="md">
              <Card.Header>
                <Heading level={3} size="lg">
                  Typography &amp; Code
                </Heading>
              </Card.Header>
              <Card.Body>
                <Stack gap="3">
                  <Heading level={4} size="xl">
                    Display Heading XL
                  </Heading>
                  <Heading level={5} size="base">
                    Section Heading Base
                  </Heading>
                  <Text size="sm" muted>
                    Semantic body text supports <Code>inline code</Code>, weight tokens, line
                    clamping, and polymorphic element rendering.
                  </Text>
                  <Code block variant="subtle">
                    {`<ThemeProvider defaultMode="system">\n  <Button variant="primary">Ship it</Button>\n</ThemeProvider>`}
                  </Code>
                  <div
                    className="flex flex-wrap items-center gap-3 border-t pt-3 font-mono text-xs tabular-nums"
                    style={{
                      borderColor: 'var(--inpsrcl-color-border)',
                      color: 'var(--inpsrcl-color-muted)',
                    }}
                  >
                    <span>leading-snug: {typographyTokens.lineHeight.snug}</span>
                    <span>·</span>
                    <span>radius-md: {radiiTokens.md}</span>
                  </div>
                </Stack>
              </Card.Body>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
