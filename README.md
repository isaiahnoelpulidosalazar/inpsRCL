# inpsRCL

![inpsRCL — Zero-runtime-dependency React + TypeScript component library](./public/og-cover.jpg)

Zero-runtime-dependency React + TypeScript component library (`inpsrcl`) structured as an npm workspaces monorepo (`packages/ui` and `packages/docs`), built for WAI-ARIA accessibility, keyboard navigation, CSS custom-property theming (`--inpsrcl-*`), and clean ESM/CJS distribution.

**[Live Demo](https://inpsstudio.com/apps/inpsrcl)** · **[Documentation](https://inpsstudio.com/apps/inpsrcl-docs)**

## Workspaces

- `packages/ui` (`inpsrcl`) — Publishable React + TypeScript component library with zero runtime dependencies, tree-shakeable ESM/CJS builds, `.d.ts` declarations, core stylesheet (`inpsrcl/styles.css`), and an isolated opt-in motion subpath (`inpsrcl/cinema` + `inpsrcl/cinema.css`).
- `packages/docs` (`@inpsrcl/docs`) — Interactive [documentation site](https://inpsstudio.com/apps/inpsrcl-docs), Storybook CSF3 stories (`packages/docs/src/stories/`, including `Cinema.stories.tsx`), and consumer playground.
- `src/` — Complete interactive [showcase website](https://inpsstudio.com/apps/inpsrcl) demonstrating tokens, theming, primitives, form controls, schema validation, overlays, navigation, data widgets, and opt-in `inpsrcl/cinema` scroll choreography.

---

## Installation & Quick Start

### Install the Library

```bash
npm install inpsrcl
```

### Peer Dependencies

`inpsrcl` has **zero runtime dependencies** and requires React 18 or React 19:

```bash
npm install react react-dom
```

| Peer Dependency | Supported Range        |
| --------------- | ---------------------- |
| `react`         | `^18.0.0 \|\| ^19.0.0` |
| `react-dom`     | `^18.0.0 \|\| ^19.0.0` |

### Stylesheet Import & ThemeProvider Setup

Import `inpsrcl/styles.css` **once** at your application root and wrap your component tree with `ThemeProvider` to inject `--inpsrcl-*` CSS custom properties, support `light` / `dark` / `system` color modes, and apply optional design token overrides:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'inpsrcl/styles.css';
import { ThemeProvider } from 'inpsrcl';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider
      defaultMode="system"
      applyToRoot
      tokens={{
        colors: {
          accent: '#0f766e',
          accentHover: '#115e59',
        },
        radii: {
          md: '0.5rem',
        },
      }}
    >
      <App />
    </ThemeProvider>
  </StrictMode>
);
```

To read or toggle the active theme anywhere inside `ThemeProvider`, use `useTheme()`:

```tsx
import { Button, Stack, Text, useTheme } from 'inpsrcl';

export function ThemeSwitcher() {
  const { mode, resolvedMode, setMode, toggleMode } = useTheme();

  return (
    <Stack direction="horizontal" align="center" gap={3}>
      <Text size="sm" muted>
        Mode: {mode} ({resolvedMode})
      </Text>
      <Button size="sm" variant="outline" onClick={toggleMode}>
        Toggle theme
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setMode('system')}>
        Use system
      </Button>
    </Stack>
  );
}
```

---

## Key Component Examples

### Layout, Typography & Interactive Display

```tsx
import { Avatar, Badge, Button, Card, Heading, Stack, Text } from 'inpsrcl';

export function ReleaseCard() {
  return (
    <Card variant="outlined" elevation="sm" divided>
      <Card.Header>
        <Stack direction="horizontal" align="center" justify="between" gap={3}>
          <Stack direction="horizontal" align="center" gap={3}>
            <Avatar name="Ada Lovelace" status="online" />
            <div>
              <Heading level={3} size="lg">
                inpsRCL v1.1.0
              </Heading>
              <Text size="sm" muted>
                Zero-runtime-dependency React component suite
              </Text>
            </div>
          </Stack>
          <Badge tone="success" variant="subtle" dot>
            Verified
          </Badge>
        </Stack>
      </Card.Header>
      <Card.Body>
        <Text>
          Built with semantic WAI-ARIA landmarks, keyboard navigation, and scoped CSS tokens.
        </Text>
      </Card.Body>
      <Card.Footer align="end" gap="sm">
        <Button variant="secondary" size="sm">
          Docs
        </Button>
        <Button variant="primary" size="sm">
          Publish
        </Button>
      </Card.Footer>
    </Card>
  );
}
```

### Accessible Forms with `FormField`, Controls & `useForm`

```tsx
import { Button, Checkbox, FormField, Input, Select, Stack, useForm } from 'inpsrcl';

interface InviteFormValues {
  email: string;
  role: string;
  notify: boolean;
}

export function InviteMemberForm() {
  const form = useForm<InviteFormValues>({
    initialValues: { email: '', role: 'member', notify: true },
    validators: {
      email: (value) => (!value.includes('@') ? 'Please enter a valid email.' : undefined),
    },
    onSubmit: async (values, { reset }) => {
      console.log('Invited member:', values);
      reset();
    },
  });

  const emailMeta = form.getFieldMeta('email');

  return (
    <form onSubmit={form.handleSubmit} noValidate>
      <Stack gap={4}>
        <FormField
          label="Email address"
          required
          hint="An invitation link will be sent here."
          error={emailMeta.touched ? emailMeta.error : undefined}
        >
          <Input type="email" placeholder="teammate@company.com" {...form.getFieldProps('email')} />
        </FormField>

        <FormField label="Workspace role">
          <Select
            value={form.values.role}
            onValueChange={(value) => form.setFieldValue('role', value)}
            options={[
              { value: 'admin', label: 'Administrator' },
              { value: 'member', label: 'Member' },
              { value: 'viewer', label: 'Viewer' },
            ]}
          />
        </FormField>

        <Checkbox
          label="Send onboarding guide email"
          {...form.getFieldProps('notify', { type: 'checkbox' })}
        />

        <Button type="submit" loading={form.isSubmitting} loadingText="Sending...">
          Send invitation
        </Button>
      </Stack>
    </form>
  );
}
```

### Modals, Dropdown Menus & Toast Notifications

```tsx
import { useState } from 'react';
import { Button, DropdownMenu, Modal, Text, ToastProvider, useToast } from 'inpsrcl';

function ActionsWithModal() {
  const [open, setOpen] = useState(false);
  const toast = useToast();

  return (
    <>
      <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <Button variant="outline">Actions</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.List>
          <DropdownMenu.Item onSelect={() => toast.info({ title: 'Copied link to clipboard' })}>
            Copy link
          </DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item tone="danger" onSelect={() => setOpen(true)}>
            Delete item
          </DropdownMenu.Item>
        </DropdownMenu.List>
      </DropdownMenu>

      <Modal open={open} onClose={() => setOpen(false)} role="alertdialog" size="sm">
        <Modal.Header>Confirm deletion</Modal.Header>
        <Modal.Body>
          <Text size="sm" muted>
            This action permanently removes the item from your workspace.
          </Text>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setOpen(false);
              toast.success({ title: 'Item deleted' });
            }}
          >
            Delete
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export function OverlayExample() {
  return (
    <ToastProvider placement="bottom-right" maxVisible={5}>
      <ActionsWithModal />
    </ToastProvider>
  );
}
```

### Complex Widgets: `DataTable`, `CommandPalette` & `DatePicker`

```tsx
import { useState } from 'react';
import { CommandPalette, DataTable, DatePicker, Stack, type DataTableColumn } from 'inpsrcl';

interface TaskRow {
  id: string;
  title: string;
  priority: string;
}

const columns: DataTableColumn<TaskRow>[] = [
  { id: 'title', header: 'Task', accessorKey: 'title', sortable: true },
  { id: 'priority', header: 'Priority', accessorKey: 'priority', sortable: true },
];

export function DashboardWidgets() {
  const [dueDate, setDueDate] = useState<string | null>('2026-07-01');

  return (
    <Stack gap={4}>
      <DatePicker value={dueDate} onValueChange={setDueDate} placeholder="Pick a target date" />

      <DataTable
        data={[
          { id: '1', title: 'Audit bundle exports', priority: 'High' },
          { id: '2', title: 'Publish inpsrcl docs', priority: 'Medium' },
        ]}
        columns={columns}
        rowKey="id"
        searchable
        selectable="multiple"
        pagination
        defaultPageSize={5}
      />

      <CommandPalette
        items={[
          { id: 'search', label: 'Search packages', shortcut: 'S', group: 'Workspace' },
          { id: 'theme', label: 'Switch color mode', shortcut: 'T', group: 'Preferences' },
        ]}
        onSelect={(item) => console.log('Selected command:', item.id)}
      />
    </Stack>
  );
}
```

### Cinema & Scroll Choreography (`inpsrcl/cinema`)

Cinematic motion primitives and the imperative `useCinemaTimeline` hook live behind isolated, opt-in subpath exports (`inpsrcl/cinema` and `inpsrcl/cinema.css`) so core `inpsrcl` consumers incur zero JS, CSS, or bundle-size overhead:

```tsx
import 'inpsrcl/cinema.css';
import {
  Chapter,
  ChapterNav,
  Cue,
  FocalMedia,
  ScrollProgress,
  Sequence,
  StickyStage,
  useCinemaTimeline,
} from 'inpsrcl/cinema';

export function StoryShowcase() {
  const { ref } = useCinemaTimeline({
    mode: 'auto',
    reducedMotion: 'auto',
    startOffset: 0.95,
    endOffset: 0.15,
  });

  return (
    <Chapter id="launch" hero>
      <ChapterNav items={[{ id: 'launch-stage', label: 'Stage' }]} />
      <StickyStage id="launch-stage" height="175vh" pinTop="5rem">
        <ScrollProgress label="Stage progress" />
        <Sequence staggerMs={90}>
          <Cue preset="rise" exitPreset="fade" enterAt={0} exitAt={0.6}>
            Zero-runtime choreography
          </Cue>
          <Cue preset="reveal" exitPreset="rise" enterAt={0.35} exitAt={1}>
            Native CSS scroll timelines + reactive WAAPI
          </Cue>
        </Sequence>
        <FocalMedia aspectRatio="16 / 9" focalPoint="50% 50%">
          <img src="https://inpsstudio.com/apps/inpsrcl/og-cover.jpg" alt="inpsRCL cover artwork" />
        </FocalMedia>
      </StickyStage>
      <div ref={ref} />
    </Chapter>
  );
}
```

- **Stage-synced choreography & navigation**: `StickyStage` broadcasts pinned progress directly to nested `Cue` (`enterAt`/`exitAt` + `exitPreset` + `data-phase`), `FocalMedia`, and `ScrollProgress` with zero per-frame React re-renders. `ChapterNav` adds accessible scrollspy navigation, and `Sequence` auto-indexes direct `Cue` children by default.
- **Horizontal & bounded scroll containers**: Supports `axis="y" | "x"` and custom `scrollContainer` elements/refs with root-scoped `IntersectionObserver` pooling and passive rAF scroll channels.
- **Reduced motion, LCP, CLS & print safety**: Supports `auto` (with live `prefers-reduced-motion` listeners and `ThemeProvider reducedMotion="reduce"`), `crossfade`, and `instant` modes, visible defaults (`opacity: 1`), overscanned parallax media, `:focus-within` reveal safeguards, and `@media print` resets.
- **Live debug & reactive WAAPI**: `debug` updates `[data-cinema-debug-live]` readouts imperatively in dev builds (direct `process.env.NODE_ENV` check for bundler folding), and `useCinemaTimeline` recreates/cancels WAAPI animations cleanly when options change.
- **Isolated bundle footprint**: `cinema.js` (`24.26 kB raw / 7.47 kB gzip`), `cinema.cjs` (`19.19 kB raw / 6.53 kB gzip`), and `cinema.css` (`13.35 kB raw / 2.46 kB gzip`).

---

## Design Tokens, Theming, Hooks & Utilities

- `packages/ui/src/tokens/tokens.ts` — Light and dark design token scales (`colors`, `spacing`, `radii`, `shadows`, `zIndices`, `typography`) and `tokensToCssVariables`.
- `packages/ui/src/theme/ThemeProvider.tsx` — React `ThemeProvider`, `useTheme` hook, `mergeThemeTokens`, and `generateThemeStylesheet` supporting `light`, `dark`, and `system` modes, partial token overrides, configurable custom property prefixes (`--inpsrcl-*` default or `--ui-*`), and optional root document syncing (`applyToRoot`).
- `packages/ui/src/hooks/useControllableState.ts` — `useControllableState` hook managing both controlled (`value` + `onChange`) and uncontrolled (`defaultValue`) component state patterns with functional updaters.
- `packages/ui/src/hooks/useClickOutside.ts` — `useClickOutside` hook detecting outside pointer/mouse/click interactions against single or multiple refs with `enabled` toggles and listener cleanup.
- `packages/ui/src/hooks/useEscapeKey.ts` — `useEscapeKey` hook handling `Escape` key dismissal with `enabled` toggles, IME composition guards, `preventDefault`/`stopPropagation` options, and cleanup.
- `packages/ui/src/hooks/useFocusTrap.ts` — `useFocusTrap` hook and `getFocusableElements` helper cycling `Tab`/`Shift+Tab` inside a container and restoring focus on unmount or deactivation.
- `packages/ui/src/hooks/useDebounce.ts` — Generic `useDebounce` and `useDebouncedCallback` hooks delaying rapid updates with timer cleanup, `.cancel()`, and `.flush()`.
- `packages/ui/src/hooks/useThrottle.ts` — Generic `useThrottle` and `useThrottledCallback` hooks rate-limiting updates with `leading`/`trailing` options and cleanup.
- `packages/ui/src/hooks/useMediaQuery.ts` — SSR-safe `useMediaQuery` and `useBreakpoint` hooks powered by `useSyncExternalStore` and `matchMedia` with configurable fallback states.
- `packages/ui/src/hooks/useClipboard.ts` — `useClipboard` hook wrapping async `navigator.clipboard.writeText` with error state, manual `reset`, and configurable `copied` timeout reset.
- `packages/ui/src/hooks/useKeyboardShortcut.ts` — `useKeyboardShortcut` hook and shortcut parser/matcher helpers supporting `Ctrl`, `Meta`, `Alt`, `Shift`, and `Mod` modifiers plus editable-element ignore options.
- `packages/ui/src/hooks/useLockBodyScroll.ts` — `useLockBodyScroll` hook with per-document reference counting (`getBodyScrollLockCount`) and scrollbar gap compensation for nested modals and drawers.
- `packages/ui/src/hooks/useVirtualList.ts` — `useVirtualList` hook and `computeVirtualListLayout` helper computing visible start/end indices, overscan buffer, total height, item offsets, and `scrollToIndex`/`scrollToOffset` controls for fixed and variable row sizes.
- `packages/ui/src/hooks/useForm.ts` — Generic `useForm` hook managing field values, touched/dirty tracking, schema-based and race-safe asynchronous field/form validators, `getFieldProps`/`getFieldMeta` bindings, submit handling, and `reset`.
- `packages/ui/src/validation/schema.ts` — Zero-runtime-dependency shared schema validation layer (`schema`, `stringSchema`, `numberSchema`, `booleanSchema`, `enumSchema`, `arraySchema`, `objectSchema`, `fileSchema`, `customSchema`, `validateWithSchema`, `assertValidInput`, `clampFiniteNumber`, `sanitizeStringInput`, and `SchemaValidationError`) enforced at `useForm` and `FileDropzone` public API boundaries.
- `packages/ui/src/utils/cn.ts` — Zero-runtime-dependency class name combiner (`cn`) supporting strings, arrays, finite numbers, and conditional dictionaries.
- `packages/ui/src/utils/refs.ts` — `mergeRefs` and `assignRef` utilities combining internal and forwarded callback/object refs (with React 19 cleanup support).
- `packages/ui/src/primitives/styleProps.ts` — Polymorphic prop helpers and token CSS variable resolvers for spacing, sizing, colors, radii, and shadows.
- `packages/ui/src/primitives/Box.tsx` — Polymorphic `Box` layout primitive with `forwardRef`, token spacing/color/radius/shadow props, and scoped CSS styling.
- `packages/ui/src/primitives/Stack.tsx` — Polymorphic `Stack` flex primitive supporting `vertical`/`horizontal` directions, `gap`, `align`, `justify`, `wrap`, `inline`, `fullWidth`, and all `Box` token props.
- `packages/ui/src/primitives/Grid.tsx` — Polymorphic `Grid` and `GridItem` primitives with fixed/responsive breakpoint column templates, `minChildWidth` auto-fit layouts, `gap`/`rowGap`/`columnGap`, and span controls.
- `packages/ui/src/primitives/Container.tsx` — Polymorphic `Container` responsive primitive with max-width breakpoint scales (`xs`–`2xl`, `full`, `prose`), horizontal gutters, centering, and fluid mode.
- `packages/ui/src/primitives/Portal.tsx` — SSR-safe `Portal` primitive mounting children into `document.body` or a custom `Element`, `DocumentFragment`, `RefObject`, or getter container with `disabled` and `fallback` support.
- `packages/ui/src/primitives/VisuallyHidden.tsx` — Polymorphic `VisuallyHidden` screen-reader-only wrapper with `forwardRef` and optional `focusable` skip-link reveal behavior.
- `packages/ui/src/components/Typography/Heading.tsx` — Semantic polymorphic `Heading` (`<h1>`–`<h6>` via `level` 1–6) with font size/weight/leading/tracking tokens, `forwardRef`, and single/multi-line truncation.
- `packages/ui/src/components/Typography/Text.tsx` — Polymorphic `Text` body component (`<p>` default) with size/weight tokens, `muted` state, text decorations, `truncate`, and `lineClamp`.
- `packages/ui/src/components/Typography/Code.tsx` — Monospace `Code` component supporting inline `<code>` and `<pre><code>` `block` modes with `subtle`, `outline`, and `plain` variants.
- `packages/ui/src/components/Button/Button.tsx` — Accessible polymorphic `Button` component with `primary`, `secondary`, `outline`, `ghost`, and `danger` variants, `xs`–`lg` sizes, `iconOnly`/`fullWidth` modes, `leftIcon`/`rightIcon` slots, `loading`/`loadingText`/`spinner`/`spinnerPlacement` states, `aria-busy`/`aria-disabled` handling, and `forwardRef`.
- `packages/ui/src/components/Button/IconButton.tsx` — Polymorphic square `IconButton` requiring `aria-label` for accessibility, forwarding refs, and supporting all `Button` variants, sizes, and loading states.
- `packages/ui/src/components/Button/ButtonGroup.tsx` — Accessible `ButtonGroup` container supporting horizontal/vertical orientations, `attached` border/radius collapsing, context-propagated `variant`/`size`/`disabled` defaults, and WAI-ARIA roving Arrow/Home/End keyboard navigation.
- `packages/ui/src/components/Badge/Badge.tsx` — Polymorphic `Badge` component with `subtle`/`solid`/`outline` variants, semantic color tones, `sm`–`lg` sizes, `pill` borders, optional leading indicator dot, and icons.
- `packages/ui/src/components/Badge/Tag.tsx` — Polymorphic `Tag` label component with semantic tones, icons, disabled state, and an accessible `dismissible`/`onDismiss` button.
- `packages/ui/src/components/Badge/StatusDot.tsx` — Semantic `StatusDot` indicator supporting `online`/`offline`/`away`/`busy`/semantic tones, `sm`–`lg` sizes, optional `pulse` animation, visible labels, and accessible ARIA defaults.
- `packages/ui/src/components/Avatar/Avatar.tsx` — Polymorphic `Avatar` component with `src` image rendering, automatic image-error fallback to `getAvatarInitials` or custom `fallback`/default icon, `xs`–`xl` sizes, `circle`/`rounded`/`square` shapes, semantic tones, `ring`, and presence `status` indicator.
- `packages/ui/src/components/Card/Card.tsx` — Polymorphic `Card` compound component (`Card`, `CardHeader`, `CardBody`, `CardFooter`, plus `Card.Header`/`Card.Body`/`Card.Footer`) with `elevated`/`outlined`/`filled`/`ghost` variants, `none`–`xl` elevation levels, `hoverElevation`, `divided` sections, `selected`/`disabled` states, and keyboard-accessible `interactive` hover/focus support.
- `packages/ui/src/components/Feedback/Skeleton.tsx` — Polymorphic `Skeleton` shimmer placeholder supporting `text` (single and multi-line), `circle`, and `rect` shapes, configurable dimensions/radii, `animated` toggle with reduced-motion support, and optional `status` label announcements.
- `packages/ui/src/components/Feedback/ProgressBar.tsx` — Accessible `ProgressBar` component supporting determinate (`aria-valuenow`/`aria-valuetext`, clamped `min`/`max` ranges) and indeterminate modes, semantic tones, `xs`–`lg` sizes, `striped`/`animated` fills, and `aria-labelledby` label linking.
- `packages/ui/src/components/FormField/FormField.tsx` — Accessible `FormField` wrapper and `FormFieldContext`/`useFormField` connecting `<label>`, required indicator, helper hint, and `role="alert"` error message via generated `aria-describedby` and `aria-invalid` IDs.
- `packages/ui/src/components/Input/Input.tsx` — Accessible `Input` component supporting `sm`–`lg` sizes, `outline`/`filled`/`underline` variants, `invalid` state, joined `leftAddon`/`rightAddon` caps, inline `prefix`/`suffix` slots, `clearable` button, `FormField` integration, and `forwardRef`.
- `packages/ui/src/components/Textarea/Textarea.tsx` — Accessible `Textarea` component supporting `sm`–`lg` sizes, `outline`/`filled` variants, `autoResize` height adjustment, `maxLength` character counter with `aria-describedby` linking, configurable `resize` modes, `FormField` integration, and `forwardRef`.
- `packages/ui/src/components/Checkbox/Checkbox.tsx` — Accessible `Checkbox` and `CheckboxGroup` components supporting controlled/uncontrolled boolean and string-array states, `indeterminate` (`aria-checked="mixed"`) visuals, descriptions, `sm`–`lg` sizes, semantic tones, and `FormField` integration.
- `packages/ui/src/components/RadioGroup/RadioGroup.tsx` — Accessible `RadioGroup` and `RadioItem` components implementing WAI-ARIA `radiogroup`/`radio` roles, `ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`/`Home`/`End` roving `tabindex` navigation, controlled/uncontrolled selection, descriptions, `sm`–`lg` sizes, semantic tones, and `FormField` integration.
- `packages/ui/src/components/Switch/Switch.tsx` — Accessible `Switch` toggle component implementing `role="switch"`, `aria-checked`, keyboard `Space`/`Enter` toggling, `start`/`end` label placement and alignment, `sm`–`lg` sizes, semantic tones, and `FormField` integration.
- `packages/ui/src/components/Select/Select.tsx` — Accessible custom `Select` dropdown (`role="combobox"`) with `Portal`-mounted `listbox`, `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`/`Escape` keyboard navigation, typeahead character matching, disabled option skipping, clearable state, and `FormField` integration.
- `packages/ui/src/components/Combobox/Combobox.tsx` & `packages/ui/src/components/Combobox/MultiSelect.tsx` — Accessible `Combobox` and `MultiSelect` components (`role="combobox"`, `aria-autocomplete="list"`) with search input filtering, `Portal`-mounted `listbox`, removable selected `Tag` pills, `Backspace` tag removal, `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`/`Escape` navigation, single/multi modes, and `FormField` integration.
- `packages/ui/src/components/Slider/Slider.tsx` & `packages/ui/src/components/Slider/RangeSlider.tsx` — Accessible single-thumb `Slider` and dual-thumb `RangeSlider` components (`role="slider"`) supporting pointer/mouse dragging, decimal/integer step snapping, `min`/`max` bounds, `minStepsBetweenThumbs`, horizontal/vertical orientations, `Arrow`/`PageUp`/`PageDown`/`Home`/`End` keyboard adjustments, step marks, and `FormField` integration.
- `packages/ui/src/components/NumberInput/NumberInput.tsx` — Accessible `NumberInput` spinbutton component (`role="spinbutton"`) with `stacked`/`split`/`none` increment/decrement step buttons, `min`/`max` clamping, decimal precision formatting, `ArrowUp`/`ArrowDown`/`PageUp`/`PageDown`/`Home`/`End` keyboard adjustments, `sm`–`lg` sizes, `outline`/`filled`/`underline` variants, `prefix`/`suffix` slots, and `FormField` integration.
- `packages/ui/src/components/Modal/Modal.tsx` — Accessible `Modal` compound component (`Modal`, `ModalHeader`, `ModalBody`, `ModalFooter`, plus `Modal.Header`/`Modal.Body`/`Modal.Footer` and `ModalContext`/`useModalContext`) built with `Portal`, `useLockBodyScroll`, `useFocusTrap`, and `useEscapeKey` supporting nested Escape stacking, backdrop click guards, `dialog`/`alertdialog` roles, auto-linked `aria-labelledby`/`aria-describedby`, `xs`–`full` sizes, `center`/`top` placement, and `inside`/`outside` scroll behavior.
- `packages/ui/src/components/Drawer/Drawer.tsx` — Accessible `Drawer` / `SlideOver` compound component (`Drawer`, `DrawerHeader`, `DrawerBody`, `DrawerFooter`, `Drawer.Header`/`Drawer.Body`/`Drawer.Footer`, plus `SlideOver` aliases and `DrawerContext`/`useDrawerContext`) supporting `left`, `right`, `top`, and `bottom` placements, `xs`–`full` sizes, `Portal` mounting, `useLockBodyScroll`, `useFocusTrap`, `useEscapeKey` stacking, `showBackdrop` toggles, and backdrop click dismissal.
- `packages/ui/src/components/Popover/Popover.tsx` — Accessible `Popover` compound component (`Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverHeader`, `PopoverBody`, `PopoverFooter`, `Popover.Trigger`/`Popover.Content`/`Popover.Header`/`Popover.Body`/`Popover.Footer`, plus `PopoverContext`/`usePopoverContext` and `computePopoverPosition`) supporting 12 trigger/anchor placements, viewport boundary flipping and cross-axis shifting, optional directional arrows, `matchAnchorWidth`, click-outside and `Escape` dismissal, `aria-expanded`/`aria-controls`/`aria-haspopup` states, and focus management.
- `packages/ui/src/components/Tooltip/Tooltip.tsx` — Accessible `Tooltip` component (`role="tooltip"`) supporting configurable hover/focus `openDelay`/`closeDelay`/`focusOpenDelay`/`focusCloseDelay` timers, `aria-describedby` merging and linkage, 12 placements with viewport boundary flipping/shifting, `dark`/`light`/`accent` variants, `sm`–`lg` sizes, directional arrows, WCAG hoverable `interactive` support, and `Escape` dismissal.
- `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` — Accessible `DropdownMenu` compound component (`DropdownMenu`, `MenuTrigger`, `MenuList`, `MenuItem`, `MenuSeparator`, `DropdownMenu.Trigger`/`List`/`Item`/`Separator`, plus `DropdownMenuContext`/`useDropdownMenuContext`) implementing WAI-ARIA `aria-haspopup="menu"`, `role="menu"`, `menuitem`/`menuitemcheckbox`/`menuitemradio` roles, `ArrowUp`/`ArrowDown`/`Home`/`End` and character typeahead navigation, disabled-item skipping, `Portal` mounting with viewport flipping, and `Escape`/`Tab`/click-outside dismissal.
- `packages/ui/src/components/Alert/Alert.tsx` & `packages/ui/src/components/Alert/Callout.tsx` — Accessible `Alert` banner (`role="alert"`) and inline `Callout` (`role="note"`) components supporting `info`, `success`, `warning`, and `error` statuses, `subtle`/`solid`/`outline`/`left-accent` variants, full-width `banner` and compact `inline` modes, custom `icon`/`actions` slots, and controlled/uncontrolled `dismissible` actions.
- `packages/ui/src/components/Toast/ToastProvider.tsx` & `packages/ui/src/components/Toast/ToastViewport.tsx` — Accessible `Toast` notification system (`ToastProvider`, `useToast` hook with `.info`/`.success`/`.warning`/`.error`/`.neutral` helpers, and `ToastViewport`) supporting FIFO queued notifications (`maxVisible`), auto-dismiss timers with hover/focus pause and resume, `update`/`dismiss`/`dismissAll`, `Portal` mounting with 6 placements, `role="status"`/`role="alert"` live regions, and manual/Escape close.
- `packages/ui/src/components/Tabs/Tabs.tsx` — Accessible `Tabs` compound component (`Tabs`, `TabList`, `Tab`, `TabPanels`, `TabPanel`, `Tabs.List`/`Tab`/`Panels`/`Panel`, plus `TabsContext`/`useTabsContext`) supporting `horizontal`/`vertical` orientations, `automatic`/`manual` activation modes, WAI-ARIA roving `tabindex` and Arrow/Home/End keyboard navigation, `line`/`enclosed`/`pills`/`soft` variants, `sm`–`lg` sizes, `fitted` layout, `keepMounted`/`lazyMount` panel lifecycle, and `forwardRef`.
- `packages/ui/src/components/Accordion/Accordion.tsx` — Accessible `Accordion` compound component (`Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`, `Accordion.Item`/`Trigger`/`Content`, plus `AccordionContext`/`AccordionItemContext`) supporting `single` (`collapsible` toggle) and `multiple` modes, `bordered`/`separated`/`ghost`/`filled` variants, `sm`–`lg` sizes, `chevronPlacement`, `headerAs`, `keepMounted`, WAI-ARIA `ArrowUp`/`ArrowDown`/`Home`/`End` trigger navigation, and `forwardRef`.
- `packages/ui/src/components/Navigation/Breadcrumbs.tsx` & `packages/ui/src/components/Navigation/Pagination.tsx` — Accessible `Breadcrumbs` (`BreadcrumbItem`, declarative `items`, automatic `aria-current="page"`, ellipsis collapse/expand) and `Pagination` (`computePaginationRange`/`computePageCount`/`computePageRangeInfo`, ellipsis windows, `pageSizeOptions` selector, range info, first/last/prev/next controls).
- `packages/ui/src/components/DataTable/DataTable.tsx` — Generic typed `DataTable` component supporting custom cell renderers, multi-column sorting, global search and per-column filtering, single/multi row selection with contextual bulk actions, column resizing, sticky headers, integrated pagination, and skeleton/empty states.
- `packages/ui/src/components/CommandPalette/CommandPalette.tsx` — Accessible `CommandPalette` modal dialog triggered by `Cmd+K`/`Ctrl+K` with grouped commands, fuzzy subsequence matching and score ranking, highlighted match fragments, keyboard navigation, and empty-state customization.
- `packages/ui/src/components/DatePicker/DatePicker.tsx` & `packages/ui/src/components/DatePicker/DateRangePicker.tsx` — Accessible `DatePicker` and `DateRangePicker` components featuring calendar grids, month/year dropdowns, live hover range previews, `minDate`/`maxDate`/`isDateDisabled` constraints, ISO/formatted output, keyboard navigation, and `FormField` integration.
- `packages/ui/src/components/FileDropzone/FileDropzone.tsx` — Accessible `FileDropzone` component supporting drag-and-drop, native file-input fallback, MIME type/extension, byte size, file-count, and custom validation, live rejection alerts, and a removable file preview list with image thumbnails.
- `packages/ui/src/components/Stepper/Stepper.tsx` — Accessible `Stepper` / `Wizard` progress component (`Stepper`, `StepperStep`, `Stepper.Step`, `Wizard`, `StepperContext`/`useStepperContext`) supporting horizontal (`right`/`bottom` labels) and vertical orientations, `completed`/`active`/`error`/`upcoming` states, clickable and `linear` step navigation, Arrow/Home/End keyboard navigation, and optional wizard step panels.
- `packages/ui/src/cinema/` — Isolated zero-runtime motion & scroll-choreography subpath (`cinema.css`, `types.ts`, `engine.ts`, `useCinemaTimeline.ts`, `ChapterContext.ts`, `Chapter.tsx`, `StickyStage.tsx`, `Sequence.tsx`, `Cue.tsx`, `FocalMedia.tsx`, `ScrollProgress.tsx`, `ChapterNav.tsx`, `index.ts`) providing `Chapter`, `StickyStage`, `Sequence`, `Cue`, `FocalMedia`, `ScrollProgress`, `ChapterNav`, and `useCinemaTimeline` with CSS scroll-driven animations, reactive WAAPI scrubbing, horizontal (`axis="x"`) and custom `scrollContainer` support, `enterAt`/`exitAt` + `exitPreset` phases, live reduced-motion listeners, `Sequence` auto-indexing, pooled `IntersectionObserver`, LCP/print/focus-within safeguards, and live dev-only debug overlays.

## Storybook CSF3 Stories (`packages/docs/src/stories/`)

- `packages/docs/src/stories/storyTypes.ts` — Zero-runtime-dependency Storybook CSF3 TypeScript definitions (`Meta`, `StoryObj`, `Decorator`, `ArgTypes`, `StoryContext`).
- `packages/docs/src/stories/Tokens.stories.tsx` — CSF3 stories for semantic light/dark color palettes, typography scales, spacing/radii/shadows, and interactive `ThemeProvider` overrides.
- `packages/docs/src/stories/LayoutPrimitives.stories.tsx` — CSF3 stories for `Box`, `Stack`, `Grid`/`GridItem`, `Container`, `Portal`, and `VisuallyHidden`.
- `packages/docs/src/stories/Display.stories.tsx` — CSF3 stories for `Heading`, `Text`, `Code`, `Button`, `IconButton`, `ButtonGroup`, `Badge`, `Tag`, `StatusDot`, `Avatar`, `Card`, `Skeleton`, and `ProgressBar`.
- `packages/docs/src/stories/FormControls.stories.tsx` — CSF3 stories for `FormField`, `Input`, `Textarea`, `Checkbox`/`CheckboxGroup`, `RadioGroup`/`RadioItem`, `Switch`, `Select`, `Combobox`, `MultiSelect`, `Slider`, `RangeSlider`, `NumberInput`, and `useForm`.
- `packages/docs/src/stories/Overlays.stories.tsx` — CSF3 stories for `Modal`, `Drawer`/`SlideOver`, `Popover`, `Tooltip`, and `DropdownMenu`.
- `packages/docs/src/stories/Navigation.stories.tsx` — CSF3 stories for `Tabs`, `Accordion`, `Breadcrumbs`, `Pagination`, and `Stepper`/`Wizard`.
- `packages/docs/src/stories/Toast.stories.tsx` — CSF3 stories for `Alert`, `Callout`, and interactive `ToastProvider`/`useToast`/`ToastViewport` notifications.
- `packages/docs/src/stories/DataTable.stories.tsx` — CSF3 stories for typed `DataTable` sorting, filtering, selection, bulk actions, resizing, sticky header, pagination, and loading/empty states.
- `packages/docs/src/stories/CommandPalette.stories.tsx` — CSF3 stories for `CommandPalette` grouped commands, `Cmd+K`/`Ctrl+K` shortcut, fuzzy search, and empty states.
- `packages/docs/src/stories/DatePicker.stories.tsx` — CSF3 stories for `DatePicker` and `DateRangePicker` calendar grids, constraints, dual-month previews, and `FormField` integration.
- `packages/docs/src/stories/FileDropzone.stories.tsx` — CSF3 stories for `FileDropzone` drag-and-drop, MIME/size/count/custom validation, previews, and `FormField` states.
- `packages/docs/src/stories/Cinema.stories.tsx` — CSF3 stories for opt-in `inpsrcl/cinema` (`Overview`, `ReducedMotionModes`, `WaapiTimeline`, `FocalMediaParallax`, and `CustomContainerAndHorizontal`).
- `packages/docs/src/stories/index.ts` — Barrel exports for CSF3 story modules and types.

## Tooling, Testing & CI

- `package-lock.json` — Committed npm workspaces lockfile (`lockfileVersion: 3`) ensuring reproducible fresh-clone installs via `npm ci`.
- `.github/dependabot.yml` — Weekly Dependabot update configuration for npm workspaces (`/` + `packages/*`) and GitHub Actions.
- `.github/workflows/dependency-check.yml` — Weekly and manifest-triggered workflow verifying lockfile sync (`npm run deps:check`), outdated packages (`npm run deps:outdated`), and high/critical security advisories (`npm run deps:audit`).
- `scripts/check-deps.mjs` — Zero-runtime-dependency script validating `package-lock.json` alignment across root and all workspaces alongside `npm outdated` and `npm audit`.
- `.github/workflows/ci.yml` — GitHub Actions CI pipeline running `npm ci` with npm caching, lockfile/audit checks, `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run build:ui`, `npm run check:ui`, `npm run test:coverage`, `npm run build-storybook --workspace=@inpsrcl/docs`, and `npm run build` on every push and pull request.
- `.github/workflows/release.yml` — GitHub Actions release pipeline triggered on version tags (`v*`, `inpsrcl@*`) or published GitHub Releases, running `npm ci` with full CI verification and publishing `packages/ui` (`inpsrcl`) to npm with `--provenance`.
- `Dockerfile`, `.dockerignore`, `docker-compose.yml` & `scripts/serve-static.mjs` — Multi-stage reproducible Docker builds and Docker Compose services running the complete `inpsRCL` demo website (`web` on port `3000`) and Storybook documentation (`storybook` on port `6006`).
- `CHANGELOG.md`, `packages/ui/CHANGELOG.md` & `CONTRIBUTING.md` — Keep a Changelog release notes, contributor guidelines, verification checklists, and Changesets release workflow documentation.
- `eslint.config.js` — ESLint flat configuration enforcing `@eslint/js`, `typescript-eslint`, and `eslint-plugin-react-hooks` rules.
- `.prettierrc` & `.prettierignore` — Consistent code formatting across TypeScript, JavaScript, CSS, JSON, and Markdown.
- `tsconfig.base.json` — Shared strict compiler baseline (`target: "ES2022"`, `jsx: "react-jsx"`, `strict: true`, `verbatimModuleSyntax: true`, `noUnusedLocals`, `noUnusedParameters`).
- `packages/ui/tsconfig.json` — Extends `tsconfig.base.json` and emits `.d.ts` and `.d.ts.map` declarations into `packages/ui/dist` (excluding `src/cinema`).
- `packages/ui/tsconfig.cinema.json` — Isolated strict declaration build for `packages/ui/src/cinema` emitting `packages/ui/dist/cinema/*.d.ts`.
- `packages/ui/vite.config.ts` — Vite library mode build with `vite-plugin-dts`, forced production JSX emit, tree-shaking configuration, and externalized `react` / `react-dom` (`dist/index.js`, `dist/index.cjs`, `dist/styles.css`, `dist/index.d.ts`).
- `packages/ui/vite.cinema.config.ts` — Separate Vite library build outputting isolated `dist/cinema.js`, `dist/cinema.cjs`, `dist/cinema.css`, and `dist/cinema/index.d.ts` without touching the main bundle.
- `packages/ui/scripts/check-bundle.mjs` — Bundle size-limit, `esbuild` tree-shaking verification, production JSX runtime audit, subpath isolation check (zero cinema leakage into main `inpsrcl`), and `skipLibCheck: false` public TypeScript declaration export verification script (`npm run check:ui`).
- `packages/ui/vitest.config.ts` & `packages/ui/tests/setup.ts` — Vitest (`jsdom` environment), React Testing Library (`@testing-library/jest-dom/vitest`), and `@vitest/coverage-v8` coverage threshold enforcement (`statements`, `branches`, `functions`, `lines`).
- `packages/ui/tests/bundleExports.test.ts` — Vitest audit verifying bundle size budgets, production `react/jsx-runtime` emit, single-component tree-shaking, `inpsrcl/cinema` isolation, and full `.d.ts` public type export coverage.
- `packages/ui/tests/cinema.test.tsx` — Unit and SSR tests verifying `inpsrcl/cinema` progress math (`axis="y"`/`"x"`), LCP-safe visibility, `renderToString` safety, `StickyStage` progress broadcasting (`enterAt`/`exitAt` + `exitPreset` phases), `ScrollProgress` and `ChapterNav`, `Sequence` auto-indexing, custom `scrollContainer` pooling, live reduced-motion listeners, reactive WAAPI recreation, live debug badge updates, focus-within/print CSS safeguards, and bundler-foldable `NODE_ENV` checks.
- `packages/ui/tests/validation.test.tsx` — Unit tests verifying shared schema builders, `useForm` schema integration, runtime option guards, and `FileDropzone` `fileSchema` / thrown-validator error boundaries.
- `.changeset/config.json` & `.changeset/README.md` — `@changesets/cli` configuration for Semantic Versioning (`major`/`minor`/`patch`) and automated `CHANGELOG.md` generation for `inpsrcl`.
- `packages/ui/tests/changesets.test.ts` — Vitest verification covering `.changeset/config.json` and root `changeset` / `version` / `release` scripts.
- `packages/ui/tests/releaseWorkflow.test.ts` — Vitest verification covering `.github/workflows/release.yml` triggers, CI checks, and npm provenance publishing.
- `packages/ui/tests/lockfileFreshness.test.ts` — Vitest verification covering `package-lock.json` workspace integrity, `npm ci` workflow pinning, Dependabot, and dependency freshness scripts.

## Package Publishing Surface (`inpsrcl`)

`packages/ui/package.json` is configured for dual ESM/CJS distribution and TypeScript declarations:

- `main`: `./dist/index.cjs`
- `module`: `./dist/index.js`
- `types`: `./dist/index.d.ts`
- `exports`:
  - `.`: `{ types: "./dist/index.d.ts", import: "./dist/index.js", require: "./dist/index.cjs" }`
  - `./styles.css`: `./dist/styles.css`
  - `./cinema`: `{ types: "./dist/cinema/index.d.ts", import: "./dist/cinema.js", require: "./dist/cinema.cjs" }`
  - `./cinema.css`: `./dist/cinema.css`
  - `./package.json`: `./package.json`
- `peerDependencies`: `react` (`^18.0.0 || ^19.0.0`), `react-dom` (`^18.0.0 || ^19.0.0`)
- `sideEffects`: `["**/*.css"]`
- `files`: `["dist", "README.md"]`

## Scripts

```bash
npm run dev                             # Start the root preview app on port 3000
npm run lint                            # Run ESLint across the monorepo
npm run typecheck                       # Typecheck root and all workspace packages
npm run format                          # Format codebase with Prettier
npm run format:check                    # Verify Prettier formatting
npm run build:ui                        # Build inpsrcl ESM, CJS, styles.css, and .d.ts outputs
npm run check:ui                        # Audit inpsrcl bundle size limits, tree-shaking, and .d.ts exports
npm run build:types --workspace=inpsrcl  # Emit packages/ui/dist/*.d.ts declarations
npm test                                # Run Vitest + React Testing Library tests
npm run test:coverage                   # Run Vitest with V8 coverage threshold enforcement
npm run deps:check                      # Verify package-lock.json synchronization across workspaces
npm run deps:outdated                   # Report outdated packages across root and workspaces
npm run deps:audit                      # Run npm audit (--audit-level=high)
npm run changeset                       # Create a new Changeset entry for Semantic Versioning
npm run version                         # Bump inpsrcl version and generate CHANGELOG.md
npm run release                         # Run full verification suite and publish via Changesets
npm run build                           # Build the root Vite showcase application
docker compose up --build               # Run containerized demo site (:3000) and Storybook (:6006)
```
