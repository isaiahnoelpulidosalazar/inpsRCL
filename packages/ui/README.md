# inpsrcl

A zero-runtime-dependency React + TypeScript component library (`inpsrcl`) built for WAI-ARIA accessibility, keyboard navigation, strict TypeScript ergonomics, CSS custom-property theming (`--inpsrcl-*`), and clean ESM/CJS tree-shaking.

- **Zero runtime dependencies** (`dependencies` is empty; only `react` and `react-dom` peer dependencies)
- **Single stylesheet entry** (`import 'inpsrcl/styles.css'`)
- **40+ accessible components, primitives, and hooks** with `forwardRef`, roving focus, Escape stacking, and focus traps
- **Strict TypeScript** (`strict: true`, bundled `.d.ts` + source maps, `skipLibCheck: false` verified)
- **Tree-shakeable** (`"sideEffects": ["**/*.css"]`)

---

## Installation

```bash
npm install inpsrcl
```

### Peer Dependencies

`inpsrcl` requires React 18 or React 19:

```json
{
  "peerDependencies": {
    "react": "^18.0.0 || ^19.0.0",
    "react-dom": "^18.0.0 || ^19.0.0"
  }
}
```

If they are not already installed in your application:

```bash
npm install react react-dom
```

---

## Stylesheet Import

Import `inpsrcl/styles.css` **once** at your application entry point (before rendering components). JavaScript bundles do not inject CSS automatically, preserving clean tree-shaking.

```tsx
// src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'inpsrcl/styles.css';
import { ThemeProvider } from 'inpsrcl';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider defaultMode="system" applyToRoot>
      <App />
    </ThemeProvider>
  </StrictMode>
);
```

---

## ThemeProvider Setup

Wrap your application with `ThemeProvider` to inject `--inpsrcl-*` CSS custom properties, toggle between `light`, `dark`, and `system` modes, and override design tokens cleanly.

```tsx
import { ThemeProvider, useTheme, Button, Stack, Text } from 'inpsrcl';

function ThemeToggleBanner() {
  const { mode, resolvedMode, toggleMode } = useTheme();

  return (
    <Stack direction="horizontal" align="center" justify="between" gap={4}>
      <Text size="sm" muted>
        Active theme: {mode} (resolved: {resolvedMode})
      </Text>
      <Button variant="outline" size="sm" onClick={toggleMode}>
        Toggle theme
      </Button>
    </Stack>
  );
}

export function ThemedApp({ children }: { children: React.ReactNode }) {
  return (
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
      <ThemeToggleBanner />
      {children}
    </ThemeProvider>
  );
}
```

### ThemeProvider Options

| Prop                    | Default     | Description                                                                                         |
| ----------------------- | ----------- | --------------------------------------------------------------------------------------------------- |
| `defaultMode`           | `'light'`   | Initial mode (`'light' \| 'dark' \| 'system'`) for uncontrolled usage                               |
| `mode` / `onModeChange` | —           | Controlled theme mode and change handler                                                            |
| `tokens`                | —           | Partial overrides merged into `colors`, `spacing`, `radii`, `shadows`, `zIndices`, and `typography` |
| `prefix`                | `'inpsrcl'` | Custom property prefix (`--inpsrcl-*` by default)                                                   |
| `applyToRoot`           | `false`     | Syncs CSS custom properties and `data-inpsrcl-theme` onto `document.documentElement`                |

For SSR or static HTML documents, `generateThemeStylesheet(tokens, { selector: ':root', prefix: 'inpsrcl' })` produces a CSS variable block directly.

---

## Usage Examples

### Layout, Typography & Actions

```tsx
import { Avatar, Badge, Button, Card, Heading, Stack, Text } from 'inpsrcl';

export function ProjectSummaryCard() {
  return (
    <Card variant="outlined" elevation="sm" divided>
      <Card.Header>
        <Stack direction="horizontal" align="center" justify="between" gap={3}>
          <Stack direction="horizontal" align="center" gap={3}>
            <Avatar name="Ada Lovelace" status="online" />
            <div>
              <Heading level={3} size="lg">
                Analytical Engine
              </Heading>
              <Text size="sm" muted>
                Release readiness pipeline
              </Text>
            </div>
          </Stack>
          <Badge tone="success" variant="subtle" dot>
            Healthy
          </Badge>
        </Stack>
      </Card.Header>
      <Card.Body>
        <Text>All accessibility, bundle budget, and TypeScript declaration checks passed.</Text>
      </Card.Body>
      <Card.Footer align="end" gap="sm">
        <Button variant="ghost" size="sm">
          View logs
        </Button>
        <Button variant="primary" size="sm">
          Deploy release
        </Button>
      </Card.Footer>
    </Card>
  );
}
```

### Forms & Validation (`FormField` + `useForm`)

```tsx
import { Button, Checkbox, FormField, Input, Select, Stack, useForm } from 'inpsrcl';

interface SignupValues {
  email: string;
  role: string;
  acceptedTerms: boolean;
}

export function SignupForm() {
  const form = useForm<SignupValues>({
    initialValues: { email: '', role: 'engineer', acceptedTerms: false },
    validators: {
      email: (value) => (!value.includes('@') ? 'Enter a valid email address.' : undefined),
      acceptedTerms: (value) => (!value ? 'You must accept the terms to continue.' : undefined),
    },
    onSubmit: async (values, { reset }) => {
      console.log('Submitted:', values);
      reset();
    },
  });

  const emailMeta = form.getFieldMeta('email');
  const termsMeta = form.getFieldMeta('acceptedTerms');

  return (
    <form onSubmit={form.handleSubmit} noValidate>
      <Stack gap={4}>
        <FormField
          label="Work email"
          required
          hint="Used for release notifications."
          error={emailMeta.touched ? emailMeta.error : undefined}
        >
          <Input type="email" placeholder="ada@analytical.dev" {...form.getFieldProps('email')} />
        </FormField>

        <FormField label="Role">
          <Select
            value={form.values.role}
            onValueChange={(value) => form.setFieldValue('role', value)}
            options={[
              { value: 'engineer', label: 'Software Engineer' },
              { value: 'designer', label: 'Design Systems' },
              { value: 'pm', label: 'Product Manager' },
            ]}
          />
        </FormField>

        <Checkbox
          label="I agree to the terms of service"
          invalid={Boolean(termsMeta.touched && termsMeta.error)}
          {...form.getFieldProps('acceptedTerms', { type: 'checkbox' })}
        />

        <Button type="submit" loading={form.isSubmitting} loadingText="Submitting...">
          Create account
        </Button>
      </Stack>
    </form>
  );
}
```

### Overlays & Toast Notifications

```tsx
import { useState } from 'react';
import { Button, Modal, Text, ToastProvider, useToast } from 'inpsrcl';

function WorkspaceControls() {
  const [open, setOpen] = useState(false);
  const toast = useToast();

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Archive project
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} role="alertdialog" size="sm">
        <Modal.Header>Archive this project?</Modal.Header>
        <Modal.Body>
          <Text size="sm" muted>
            Archived projects become read-only until restored by an administrator.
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
              toast.success({
                title: 'Project archived',
                description: 'You can restore it anytime from Settings.',
              });
            }}
          >
            Confirm archive
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export function AppWithToasts() {
  return (
    <ToastProvider placement="bottom-right" maxVisible={4}>
      <WorkspaceControls />
    </ToastProvider>
  );
}
```

### DataTable, CommandPalette & DatePicker

```tsx
import { useState } from 'react';
import { Badge, CommandPalette, DataTable, DatePicker, Stack, type DataTableColumn } from 'inpsrcl';

interface Member {
  id: string;
  name: string;
  status: 'active' | 'invited';
}

const columns: DataTableColumn<Member>[] = [
  { id: 'name', header: 'Member', accessorKey: 'name', sortable: true },
  {
    id: 'status',
    header: 'Status',
    accessorKey: 'status',
    cell: ({ value }) => (
      <Badge tone={value === 'active' ? 'success' : 'warning'} variant="subtle">
        {String(value)}
      </Badge>
    ),
  },
];

export function OperationsPanel() {
  const [date, setDate] = useState<string | null>('2026-06-15');

  return (
    <Stack gap={4}>
      <DatePicker value={date} onValueChange={setDate} placeholder="Select target release date" />

      <DataTable
        data={[
          { id: '1', name: 'Grace Hopper', status: 'active' },
          { id: '2', name: 'Alan Turing', status: 'invited' },
        ]}
        columns={columns}
        rowKey="id"
        searchable
        selectable="multiple"
        pagination
        defaultPageSize={10}
      />

      <CommandPalette
        items={[
          { id: 'new-release', label: 'Create Release', shortcut: 'N', group: 'Actions' },
          { id: 'open-docs', label: 'Open Documentation', shortcut: 'D', group: 'Navigation' },
        ]}
        onSelect={(item) => console.log('Executed:', item.id)}
      />
    </Stack>
  );
}
```

---

## Package Entrypoints

- `inpsrcl` — ESM (`./dist/index.js`), CommonJS (`./dist/index.cjs`), and TypeScript types (`./dist/index.d.ts`)
- `inpsrcl/styles.css` — Single compiled stylesheet (`./dist/styles.css`)
- `inpsrcl/cinema` — Opt-in zero-runtime scroll choreography (`Chapter`, `StickyStage`, `Sequence`, `Cue`, `FocalMedia`, `ScrollProgress`, `ChapterNav`, `useCinemaTimeline`): ESM (`./dist/cinema.js`), CommonJS (`./dist/cinema.cjs`), and types (`./dist/cinema/index.d.ts`)
- `inpsrcl/cinema.css` — Isolated stylesheet for `inpsrcl/cinema` (`./dist/cinema.css`)

## Build & Export Verification

Run `npm run build` followed by `npm run check:bundle` (or `npm run build:ui && npm run check:ui` from the monorepo root) to verify production bundle size budgets, `esbuild` tree-shaking across single imports, and complete `.d.ts` type coverage with `skipLibCheck: false`.

## License

MIT
