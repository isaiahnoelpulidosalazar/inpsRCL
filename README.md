# insRCL

Zero-runtime-dependency React + TypeScript component library (`insrcl`) structured as an npm workspaces monorepo.

## Workspaces

- `packages/ui` (`insrcl`) — Publishable React + TypeScript component library with zero runtime dependencies and a single CSS entrypoint (`insrcl/styles.css`).
- `packages/docs` (`@insrcl/docs`) — Interactive documentation and consumer playground.

## Design Tokens (`packages/ui/src/tokens/tokens.ts`)

`insrcl` exports strongly typed light and dark design token scales plus a `tokensToCssVariables` mapper for `--insrcl-*` CSS custom properties:

- **Colors**: `lightColors` / `darkColors` (`bg`, `bgSubtle`, `surface`, `surfaceRaised`, `surfaceInteractive`, `border`, `borderStrong`, `text`, `muted`, `textInverse`, `accent`, `accentHover`, `accentActive`, `accentSubtle`, `accentContrast`, `focusRing`, `info`, `success`, `warning`, `danger`, `overlay`).
- **Spacing**: `spacingTokens` (`0`, `px`, `0.5`–`24`).
- **Border Radii**: `radiiTokens` (`none`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `full`).
- **Shadows**: `lightShadows` / `darkShadows` (`none`, `xs`, `sm`, `md`, `lg`, `xl`, `focus`).
- **Z-Indices**: `zIndexTokens` (`base`, `raised`, `dropdown`, `sticky`, `overlay`, `modal`, `popover`, `toast`, `tooltip`).
- **Typography**: `typographyTokens` (`fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`).

## Tooling & Quality Gates

- `eslint.config.js` — ESLint flat configuration enforcing `@eslint/js`, `typescript-eslint`, and `eslint-plugin-react-hooks` rules.
- `.prettierrc` & `.prettierignore` — Consistent code formatting across TypeScript, JavaScript, CSS, JSON, and Markdown.
- `tsconfig.base.json` — Shared strict compiler baseline (`target: "ES2022"`, `jsx: "react-jsx"`, `strict: true`, `verbatimModuleSyntax: true`, `noUnusedLocals`, `noUnusedParameters`).
- `packages/ui/tsconfig.json` — Extends `tsconfig.base.json` and emits `.d.ts` and `.d.ts.map` declarations into `packages/ui/dist`.
- `packages/ui/vite.config.ts` — Vite library mode build with `vite-plugin-dts` and externalized `react` / `react-dom` (`dist/index.js`, `dist/index.cjs`, `dist/styles.css`, `dist/index.d.ts`).
- `packages/ui/vitest.config.ts` & `packages/ui/tests/setup.ts` — Vitest (`jsdom` environment) + React Testing Library (`@testing-library/jest-dom/vitest`) test suite.

## Package Publishing Surface (`insrcl`)

`packages/ui/package.json` is configured for dual ESM/CJS distribution and TypeScript declarations:

- `main`: `./dist/index.cjs`
- `module`: `./dist/index.js`
- `types`: `./dist/index.d.ts`
- `exports`:
  - `.`: `{ types: "./dist/index.d.ts", import: "./dist/index.js", require: "./dist/index.cjs" }`
  - `./styles.css`: `./dist/styles.css`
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
npm run build:ui                        # Build insrcl ESM, CJS, styles.css, and .d.ts outputs
npm run build:types --workspace=insrcl  # Emit packages/ui/dist/*.d.ts declarations
npm test                                # Run Vitest + React Testing Library tests
npm run build                           # Build the root Vite application
```
