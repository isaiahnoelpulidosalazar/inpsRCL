# Changelog

All notable changes to the **inpsRCL** monorepo and the `inpsrcl` package are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and `inpsrcl` adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) managed with [Changesets](https://github.com/changesets/changesets).

## [1.1.0] - 2026-12-31

### Added

- **Opt-In Cinema Subpath (`inpsrcl/cinema` & `inpsrcl/cinema.css`)**:
  - Zero-runtime-dependency cinematic motion and scroll-choreography primitives isolated from the main `inpsrcl` bundle: `Chapter`, `StickyStage`, `Sequence`, `Cue`, `FocalMedia`, `ScrollProgress`, `ChapterNav`, and `useCinemaTimeline`.
  - Pinned stage progress broadcasting (`enterAt` / `exitAt` beats), `exitPreset` exit transitions, `data-phase` (`before`/`enter`/`active`/`exit`/`after`) lifecycle attributes, and `Sequence` auto-indexing (`autoIndex`).
  - Custom `scrollContainer` support, horizontal `axis="x"` choreography, root-scoped `IntersectionObserver` pooling, and per-root passive `requestAnimationFrame` scroll channels.
  - Built-in LCP-safe rendering, live `prefers-reduced-motion` subscription (`crossfade` / `instant` / `full`), `:focus-within` visibility safeguard, and `@media print` reset.
  - Live imperative debug overlay (`debug` flag updating `[data-cinema-debug-live]` without React re-renders, bundler-foldable via `process.env.NODE_ENV`) and reactive WAAPI timeline recreation that preserves scrubbed progress.
- **Showcase, Storybook & Tests**:
  - Added interactive Cinema showcase to the landing page (`src/sections/CinemaSection.tsx`) and five CSF3 Storybook stories (`packages/docs/src/stories/Cinema.stories.tsx`).
  - Expanded bundle/isolation audit checks and Cinema Vitest coverage (19/19 Cinema & export tests).

## [1.0.0] - 2026-11-29

### Added

- **Core Architecture & Distribution (`inpsrcl`)**:
  - Zero-runtime-dependency React 18/19 + TypeScript (`ES2022`, `strict: true`) component library in an npm workspaces monorepo (`packages/ui`, `packages/docs`).
  - Dual ESM (`dist/index.js`) and CommonJS (`dist/index.cjs`) builds, complete `.d.ts` declarations (`dist/index.d.ts`), and single stylesheet entry (`inpsrcl/styles.css`).
  - Tree-shaking, bundle size budget, and declaration verification suite (`npm run check:ui`).
- **Design Tokens & Theming**:
  - Light and dark token scales (`colors`, `spacing`, `radii`, `shadows`, `zIndices`, `typography`) and `tokensToCssVariables`.
  - `ThemeProvider`, `useTheme`, `mergeThemeTokens`, and `generateThemeStylesheet` supporting `light`, `dark`, and `system` modes plus `--inpsrcl-*` overrides.
- **Primitives, Hooks & Shared Validation**:
  - Primitives: `Box`, `Stack`, `Grid`, `GridItem`, `Container`, `Portal`, `VisuallyHidden`, and `cn` / `mergeRefs` utilities.
  - Hooks: `useControllableState`, `useClickOutside`, `useEscapeKey`, `useFocusTrap`, `useDebounce`, `useDebouncedCallback`, `useThrottle`, `useThrottledCallback`, `useMediaQuery`, `useBreakpoint`, `useClipboard`, `useKeyboardShortcut`, `useLockBodyScroll`, `useVirtualList`, and `useForm`.
  - Zero-runtime-dependency schema & boundary validation layer (`schema`, `stringSchema`, `numberSchema`, `booleanSchema`, `enumSchema`, `arraySchema`, `objectSchema`, `fileSchema`, `customSchema`, `validateWithSchema`, `assertValidInput`, `clampFiniteNumber`, `sanitizeStringInput`, and `SchemaValidationError`) integrated with `useForm` and `FileDropzone`.
- **UI Components**:
  - Typography & Display: `Heading`, `Text`, `Code`, `Button`, `IconButton`, `ButtonGroup`, `Badge`, `Tag`, `StatusDot`, `Avatar`, `Card`, `Skeleton`, `ProgressBar`.
  - Form Controls: `FormField`, `Input`, `Textarea`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `RadioItem`, `Switch`, `Select`, `Combobox`, `MultiSelect`, `Slider`, `RangeSlider`, `NumberInput`.
  - Overlays & Portals: `Modal`, `Drawer` / `SlideOver`, `Popover`, `Tooltip`, `DropdownMenu`.
  - Navigation & Feedback: `Alert`, `Callout`, `ToastProvider`, `useToast`, `ToastViewport`, `Tabs`, `Accordion`, `Breadcrumbs`, `Pagination`, `Stepper`, `Wizard`.
  - Complex Data & Widgets: `DataTable`, `CommandPalette`, `DatePicker`, `DateRangePicker`, `FileDropzone`.
- **Documentation, Testing, Containers & CI Tooling**:
  - Interactive `inpsRCL` showcase website in the root application (`src/`), plus Storybook 8 (`@inpsrcl/docs`) with light/dark theme switching.
  - Comprehensive Vitest + React Testing Library test suite with V8 coverage thresholds enforced in CI.
  - Committed `package-lock.json`, Dependabot configuration, dependency audit scripts (`npm run deps:check`), Changesets release pipeline, and `Dockerfile` / `docker-compose.yml`.
