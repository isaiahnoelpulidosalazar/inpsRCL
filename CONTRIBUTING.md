# Contributing to inpsRCL

Thank you for contributing to **inpsRCL**! This guide covers local workspace setup, coding standards, accessibility and validation requirements, coverage enforcement, and the Changesets release process.

## Monorepo Layout

- `packages/ui` (`inpsrcl`) — Publishable, zero-runtime-dependency React + TypeScript component library.
- `packages/docs` (`@inpsrcl/docs`) — Storybook 8 documentation and CSF3 story suite.
- `src/` — Root interactive demo application showcasing the full `inpsrcl` component library.

## Prerequisites & Fresh Setup

- Node.js `>= 20` (`22` recommended, matching `.github/workflows/ci.yml`)
- npm `>= 10`

Install dependencies reproducibly from `package-lock.json`:

```bash
npm ci
```

Verify lockfile integrity at any time with:

```bash
npm run deps:check
```

## Development Workflows

```bash
npm run dev                             # Start the root showcase website on http://localhost:3000
npm run storybook --workspace=@inpsrcl/docs  # Start Storybook 8 on http://localhost:6006
npm test                                # Run the Vitest test suite once
npm run test:coverage                   # Run Vitest with V8 coverage threshold enforcement
```

## Engineering Standards

1. **Zero Runtime Dependencies (`packages/ui`)**:
   - `packages/ui/package.json` must never define a `dependencies` block; only `react` and `react-dom` are declared in `peerDependencies`.
   - `sideEffects` must remain `["**/*.css"]` so tree-shaking works cleanly for consumers.
2. **Barrel Exports & TypeScript Surface**:
   - Export every new token, utility, validation helper, hook, component, and TypeScript type/interface from `packages/ui/src/index.ts`.
   - Keep `packages/ui/scripts/check-bundle.mjs` (`npm run check:ui`) passing: it checks bundle size budgets, `react/jsx-runtime` emit, single-import tree-shaking, and `skipLibCheck: false` declaration compilation.
3. **Accessibility First**:
   - Interactive components must support keyboard navigation (`Tab`, `Escape`, `Arrow*`, `Home`/`End`), WAI-ARIA attributes, `forwardRef`, and focus restoration for overlays.
4. **Scoped Styling & Theme Tokens**:
   - Drive colors, spacing, radii, shadows, and typography with `--inpsrcl-*` CSS custom properties injected by `ThemeProvider`, and import component styles into `packages/ui/src/styles.css`.
5. **Public API Boundary Validation**:
   - Validate untrusted external values, form payloads, and file inputs via the shared schema helpers in `packages/ui/src/validation/schema.ts` and guard custom callbacks/numeric bounds against malformed inputs.

## Verification Before Opening a Pull Request

All pull requests must pass the exact checks enforced by `.github/workflows/ci.yml`:

```bash
npm run deps:check
npm run lint
npm run format:check
npm run typecheck
npm run build:ui
npm run check:ui
npm run test:coverage
npm run build-storybook --workspace=@inpsrcl/docs
npm run build
```

## Releases & Versioning with Changesets

We use `@changesets/cli` to version `inpsrcl` and maintain `CHANGELOG.md`:

1. Record a change in your PR branch:
   ```bash
   npm run changeset
   ```
   Choose the SemVer bump level (`patch`, `minor`, or `major`) and write a clear user-facing summary.
2. When preparing a release on `main`:
   ```bash
   npm run version
   ```
   This applies queued changesets, bumps `packages/ui/package.json`, and updates `packages/ui/CHANGELOG.md`.
3. Tagging (`v*` or `inpsrcl@*`) or publishing a GitHub Release runs `.github/workflows/release.yml`, verifying the full CI gate before publishing `inpsrcl` to npm with `--provenance`.
