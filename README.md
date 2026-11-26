# insRCL

Zero-runtime-dependency React + TypeScript component library (`insrcl`) structured as an npm workspaces monorepo.

## Workspaces

- `packages/ui` (`insrcl`) — Publishable React + TypeScript component library with zero runtime dependencies and a single CSS entrypoint (`insrcl/styles.css`).
- `packages/docs` (`@insrcl/docs`) — Interactive documentation and consumer playground.

## TypeScript Configuration

- `tsconfig.base.json` — Shared strict compiler baseline (`target: "ES2022"`, `jsx: "react-jsx"`, `strict: true`, `verbatimModuleSyntax: true`, `noUnusedLocals`, `noUnusedParameters`).
- `packages/ui/tsconfig.json` — Extends `tsconfig.base.json` and emits `.d.ts` and `.d.ts.map` declarations into `packages/ui/dist`.
- `packages/docs/tsconfig.json` & `tsconfig.json` — Extend `tsconfig.base.json` with workspace path resolution for `insrcl`.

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
npm run dev                        # Start the root preview app on port 3000
npm run typecheck                  # Typecheck root and all workspace packages
npm run build:types --workspace=insrcl  # Emit packages/ui/dist/*.d.ts declarations
npm test                           # Run unit tests via tsx --test
npm run build                      # Build the Vite application
```
