# inpsrcl

## 1.1.1

### Patch Changes

- Updated `inpsrcl/cinema.css` to source transition durations from `--inpsrcl-motion-duration-*` design tokens with standalone fallbacks, passing the library-wide motion token audit.
- Aligned monorepo versioning with Prettier formatting fixes and updated package manifest tests for `./cinema` and `./cinema.css` subpath exports.

## 1.1.0

### Minor Changes

- Added opt-in `inpsrcl/cinema` and `inpsrcl/cinema.css` subpath exports with zero runtime dependencies: `Chapter`, `StickyStage`, `Sequence`, `Cue`, `FocalMedia`, `ScrollProgress`, `ChapterNav`, and `useCinemaTimeline`.
- Added pinned stage progress broadcasting (`enterAt`/`exitAt`), `exitPreset` and `data-phase` states, `Sequence` auto-indexing, custom `scrollContainer` and horizontal `axis="x"` support, root-scoped observer/scroll pooling, live `prefers-reduced-motion` handling, imperative debug overlays, and reactive WAAPI timeline updates.

## 1.0.0

### Major Changes

- Initial public release of `inpsrcl` — zero-runtime-dependency React 18/19 + TypeScript component library with WAI-ARIA accessibility, keyboard navigation, `--inpsrcl-*` CSS custom-property theming, shared schema validation (`useForm` & `FileDropzone`), tree-shakeable ESM/CJS outputs, and full `.d.ts` declarations.
