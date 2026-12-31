import { useMemo, useState } from 'react';
import {
  CommandPalette,
  Container,
  ThemeProvider,
  ToastProvider,
  ToastViewport,
  useTheme,
  useToast,
  type CommandPaletteGroup,
  type InpsRclTokenOverrides,
  type ThemeMode,
  type ToastPlacement,
} from 'inpsrcl';
import { CommandIcon, InpsRclLogoMark } from './components/BrandIcons';
import { CinemaSection } from './sections/CinemaSection';
import { DisplaySection } from './sections/DisplaySection';
import { FormsSection } from './sections/FormsSection';
import { NavigationFeedbackSection } from './sections/NavigationFeedbackSection';
import { OverlaysSection } from './sections/OverlaysSection';
import { ACCENT_PRESETS, ShowcaseHeroAndTokens } from './sections/ShowcaseHeroAndTokens';
import { WidgetsSection } from './sections/WidgetsSection';

const NAV_LINKS = [
  { href: '#tokens', label: 'Tokens' },
  { href: '#display', label: 'Display' },
  { href: '#forms', label: 'Forms' },
  { href: '#overlays', label: 'Overlays' },
  { href: '#widgets', label: 'Widgets' },
  { href: '#cinema', label: 'Cinema' },
];

interface ShowcaseShellProps {
  accentPresetId: string;
  onAccentPresetChange: (presetId: string) => void;
  toastPlacement: ToastPlacement;
  onToastPlacementChange: (placement: ToastPlacement) => void;
}

function ShowcaseShell({
  accentPresetId,
  onAccentPresetChange,
  toastPlacement,
  onToastPlacementChange,
}: ShowcaseShellProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { setMode, toggleMode } = useTheme();
  const { toast } = useToast();

  const commandGroups = useMemo<CommandPaletteGroup[]>(
    () => [
      {
        id: 'sections',
        heading: 'Jump to Section',
        items: [
          {
            id: 'jump-tokens',
            label: 'Tokens & Theme Workbench',
            description: 'Inspect semantic color variables, typography, and accent overrides',
            shortcut: ['G', 'T'],
            onSelect: () => document.getElementById('tokens')?.scrollIntoView(),
          },
          {
            id: 'jump-display',
            label: 'Buttons, Badges & Cards',
            description: 'Buttons, Tags, StatusDots, Avatars, Skeleton, and ProgressBar',
            shortcut: ['G', 'D'],
            onSelect: () => document.getElementById('display')?.scrollIntoView(),
          },
          {
            id: 'jump-forms',
            label: 'Form Controls & Schema Validation',
            description: 'Inputs, Selects, Sliders, and useForm + schema.object',
            shortcut: ['G', 'F'],
            onSelect: () => document.getElementById('forms')?.scrollIntoView(),
          },
          {
            id: 'jump-overlays',
            label: 'Overlays & Portals',
            description: 'Modal, AlertDialog, Drawer, Popover, Tooltip, and DropdownMenu',
            shortcut: ['G', 'O'],
            onSelect: () => document.getElementById('overlays')?.scrollIntoView(),
          },
          {
            id: 'jump-navigation',
            label: 'Navigation & Feedback',
            description: 'Tabs, Accordion, Breadcrumbs, Pagination, Stepper, and Toasts',
            shortcut: ['G', 'N'],
            onSelect: () => document.getElementById('navigation')?.scrollIntoView(),
          },
          {
            id: 'jump-widgets',
            label: 'DataTable, DatePicker & FileDropzone',
            description: 'Sorting, filtering, date ranges, and schema-guarded uploads',
            shortcut: ['G', 'W'],
            onSelect: () => document.getElementById('widgets')?.scrollIntoView(),
          },
          {
            id: 'jump-cinema',
            label: 'Cinema & Scroll Choreography',
            description: 'Opt-in Chapter, StickyStage, Sequence, Cue, FocalMedia, and WAAPI hook',
            shortcut: ['G', 'C'],
            onSelect: () => document.getElementById('cinema')?.scrollIntoView(),
          },
        ],
      },
      {
        id: 'theme',
        heading: 'Appearance & Actions',
        items: [
          {
            id: 'theme-toggle',
            label: 'Toggle Light / Dark Mode',
            shortcut: 'T',
            onSelect: () => toggleMode(),
          },
          {
            id: 'theme-system',
            label: 'Use System Theme',
            onSelect: () => setMode('system'),
          },
          ...ACCENT_PRESETS.map((preset) => ({
            id: `accent-${preset.id}`,
            label: `Set Accent: ${preset.label}`,
            onSelect: () => {
              onAccentPresetChange(preset.id);
              toast.info(`Switched accent preset to ${preset.label}.`);
            },
          })),
        ],
      },
    ],
    [onAccentPresetChange, setMode, toast, toggleMode]
  );

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: 'var(--inpsrcl-color-bg)',
        color: 'var(--inpsrcl-color-text)',
      }}
    >
      {/* Top Bar: 3 clean single-line zones */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--inpsrcl-color-surface) 90%, transparent)',
          borderColor: 'var(--inpsrcl-color-border)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a
            href="#tokens"
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-tight"
            style={{ color: 'var(--inpsrcl-color-text)' }}
          >
            <InpsRclLogoMark size={26} />
            <span>inpsRCL</span>
          </a>

          <nav aria-label="Component sections" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="shrink-0 whitespace-nowrap text-sm font-medium transition-colors hover:opacity-80"
                style={{ color: 'var(--inpsrcl-color-muted)' }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors"
            style={{
              backgroundColor: 'var(--inpsrcl-color-accent)',
              color: 'var(--inpsrcl-color-accent-contrast)',
            }}
          >
            <CommandIcon size={15} />
            <span>Command Palette</span>
          </button>
        </div>
      </header>

      <main className="py-10 sm:py-14">
        <Container maxWidth="xl">
          <div className="space-y-16">
            <ShowcaseHeroAndTokens
              accentPresetId={accentPresetId}
              onAccentPresetChange={onAccentPresetChange}
              onOpenCommandPalette={() => setPaletteOpen(true)}
            />
            <DisplaySection />
            <FormsSection />
            <OverlaysSection />
            <NavigationFeedbackSection
              toastPlacement={toastPlacement}
              onToastPlacementChange={onToastPlacementChange}
            />
            <WidgetsSection />
            <CinemaSection />
          </div>
        </Container>
      </main>

      <footer
        className="border-t py-8"
        style={{
          borderColor: 'var(--inpsrcl-color-border)',
          backgroundColor: 'var(--inpsrcl-color-surface)',
        }}
      >
        <Container maxWidth="xl">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <span
              className="inline-flex items-center gap-2"
              style={{ color: 'var(--inpsrcl-color-muted)' }}
            >
              <InpsRclLogoMark size={16} />
              <span>inpsRCL Component Library · MIT License · Zero Runtime Dependencies</span>
            </span>
            <span className="font-mono" style={{ color: 'var(--inpsrcl-color-muted)' }}>
              Press Cmd+K / Ctrl+K anywhere to navigate
            </span>
          </div>
        </Container>
      </footer>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} groups={commandGroups} />
      <ToastViewport placement={toastPlacement} />
    </div>
  );
}

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [accentPresetId, setAccentPresetId] = useState<string>('teal');
  const [toastPlacement, setToastPlacement] = useState<ToastPlacement>('bottom-right');

  const activePreset =
    ACCENT_PRESETS.find((preset) => preset.id === accentPresetId) ?? ACCENT_PRESETS[0];

  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const tokenOverrides = useMemo<InpsRclTokenOverrides>(
    () => ({
      colors: {
        accent: activePreset.accent,
        accentHover: activePreset.accentHover,
        accentActive: activePreset.accentActive,
        accentSubtle: isDark ? activePreset.accentSubtleDark : activePreset.accentSubtleLight,
        focusRing: activePreset.focusRing,
      },
    }),
    [activePreset, isDark]
  );

  return (
    <ThemeProvider mode={themeMode} onModeChange={setThemeMode} applyToRoot tokens={tokenOverrides}>
      <ToastProvider placement={toastPlacement} maxVisible={4} defaultDuration={4500}>
        <ShowcaseShell
          accentPresetId={accentPresetId}
          onAccentPresetChange={setAccentPresetId}
          toastPlacement={toastPlacement}
          onToastPlacementChange={setToastPlacement}
        />
      </ToastProvider>
    </ThemeProvider>
  );
}
