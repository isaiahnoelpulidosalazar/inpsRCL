import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import esbuild from 'esbuild';

const uiRoot = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(uiRoot, '../..');
const srcDir = path.join(uiRoot, 'src');
const distDir = path.join(uiRoot, 'dist');
const manifestPath = path.join(uiRoot, 'package.json');

const ARTIFACT_BUDGETS = [
  { file: 'index.js', maxRawBytes: 380 * 1024, maxGzipBytes: 95 * 1024 },
  { file: 'index.cjs', maxRawBytes: 300 * 1024, maxGzipBytes: 82 * 1024 },
  { file: 'styles.css', maxRawBytes: 220 * 1024, maxGzipBytes: 28 * 1024 },
  { file: 'index.d.ts', maxRawBytes: 35 * 1024, maxGzipBytes: 8 * 1024 },
  { file: 'cinema.js', maxRawBytes: 35 * 1024, maxGzipBytes: 10 * 1024 },
  { file: 'cinema.cjs', maxRawBytes: 30 * 1024, maxGzipBytes: 9 * 1024 },
  { file: 'cinema.css', maxRawBytes: 15 * 1024, maxGzipBytes: 4 * 1024 },
  { file: 'cinema/index.d.ts', maxRawBytes: 12 * 1024, maxGzipBytes: 3 * 1024 },
];

const TREE_SHAKE_BUDGETS = [
  {
    name: 'cn',
    code: "import { cn } from 'inpsrcl'; console.log(cn('a', 'b'));",
    maxGzipBytes: 1.5 * 1024,
  },
  {
    name: 'tokens',
    code: "import { tokens } from 'inpsrcl'; console.log(tokens.colors.accent);",
    maxGzipBytes: 3 * 1024,
  },
  {
    name: 'ThemeProvider',
    code: "import { ThemeProvider } from 'inpsrcl'; console.log(ThemeProvider);",
    maxGzipBytes: 4 * 1024,
  },
  {
    name: 'Button',
    code: "import { Button } from 'inpsrcl'; console.log(Button);",
    maxGzipBytes: 3 * 1024,
  },
  {
    name: 'Input',
    code: "import { Input } from 'inpsrcl'; console.log(Input);",
    maxGzipBytes: 4 * 1024,
  },
  {
    name: 'Select',
    code: "import { Select } from 'inpsrcl'; console.log(Select);",
    maxGzipBytes: 7 * 1024,
  },
  {
    name: 'Modal',
    code: "import { Modal } from 'inpsrcl'; console.log(Modal);",
    maxGzipBytes: 6 * 1024,
  },
  {
    name: 'DataTable',
    code: "import { DataTable } from 'inpsrcl'; console.log(DataTable);",
    maxGzipBytes: 15 * 1024,
  },
  {
    name: 'useForm',
    code: "import { useForm } from 'inpsrcl'; console.log(useForm);",
    maxGzipBytes: 5 * 1024,
  },
  {
    name: 'cinema:Chapter',
    code: "import { Chapter } from 'inpsrcl/cinema'; console.log(Chapter);",
    maxGzipBytes: 4.5 * 1024,
  },
  {
    name: 'cinema:hook',
    code: "import { useCinemaTimeline } from 'inpsrcl/cinema'; console.log(useCinemaTimeline);",
    maxGzipBytes: 3.5 * 1024,
  },
];

function walkTsFiles(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkTsFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} kB`;
}

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function checkManifestAndArtifacts() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assertCondition(
    manifest.dependencies === undefined,
    'packages/ui/package.json must have zero runtime dependencies.'
  );
  assertCondition(
    Array.isArray(manifest.sideEffects) &&
      manifest.sideEffects.length === 1 &&
      manifest.sideEffects[0] === '**/*.css',
    'packages/ui/package.json sideEffects must be ["**/*.css"] for tree-shaking.'
  );

  for (const file of [
    'index.js',
    'index.cjs',
    'styles.css',
    'index.d.ts',
    'index.d.ts.map',
    'cinema.js',
    'cinema.cjs',
    'cinema.css',
    'cinema/index.d.ts',
    'cinema/index.d.ts.map',
  ]) {
    assertCondition(
      fs.existsSync(path.join(distDir, file)),
      `Missing build artifact packages/ui/dist/${file}. Run npm run build:ui first.`
    );
  }

  console.log('Artifacts & Size-Limit Check:');
  for (const budget of ARTIFACT_BUDGETS) {
    const raw = fs.readFileSync(path.join(distDir, budget.file));
    const gzip = zlib.gzipSync(raw);
    console.log(
      `  ${budget.file.padEnd(12)} raw=${formatKb(raw.length).padStart(9)} (max ${formatKb(budget.maxRawBytes)}) | gzip=${formatKb(gzip.length).padStart(8)} (max ${formatKb(budget.maxGzipBytes)})`
    );
    assertCondition(
      raw.length <= budget.maxRawBytes,
      `${budget.file} raw size ${formatKb(raw.length)} exceeds limit ${formatKb(budget.maxRawBytes)}.`
    );
    assertCondition(
      gzip.length <= budget.maxGzipBytes,
      `${budget.file} gzip size ${formatKb(gzip.length)} exceeds limit ${formatKb(budget.maxGzipBytes)}.`
    );
  }

  for (const runtimeFile of ['index.js', 'index.cjs', 'cinema.js', 'cinema.cjs']) {
    const code = fs.readFileSync(path.join(distDir, runtimeFile), 'utf8');
    assertCondition(
      !code.includes('jsx-dev-runtime') && !/\bjsxDEV\b/.test(code),
      `${runtimeFile} must use production react/jsx-runtime instead of react/jsx-dev-runtime.`
    );
    assertCondition(
      code.includes('jsx-runtime'),
      `${runtimeFile} is expected to reference external react/jsx-runtime.`
    );
    assertCondition(
      !/\b(?:import|require)\b[^;\n]*\.css\b/.test(code) &&
        !code.includes('./styles.css') &&
        !code.includes('./cinema.css'),
      `${runtimeFile} must not bundle CSS imports inside JS outputs.`
    );
  }

  for (const mainFile of ['index.js', 'index.cjs', 'styles.css', 'index.d.ts']) {
    const content = fs.readFileSync(path.join(distDir, mainFile), 'utf8');
    assertCondition(
      !content.includes('inpsrcl-cinema') && !content.includes('useCinemaTimeline'),
      `Main ${mainFile} must stay isolated from opt-in inpsrcl/cinema modules.`
    );
  }
}

function checkTreeShaking() {
  console.log('\nTree-Shaking Size-Limit Check:');
  for (const entry of TREE_SHAKE_BUDGETS) {
    const result = esbuild.buildSync({
      stdin: {
        contents: entry.code,
        resolveDir: repoRoot,
        loader: 'js',
      },
      bundle: true,
      minify: true,
      write: false,
      format: 'esm',
      external: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
      treeShaking: true,
    });
    const output = result.outputFiles[0];
    const gzip = zlib.gzipSync(output.contents);
    console.log(
      `  ${entry.name.padEnd(16)} raw=${formatKb(output.contents.length).padStart(8)} | gzip=${formatKb(gzip.length).padStart(8)} (max ${formatKb(entry.maxGzipBytes)})`
    );
    assertCondition(
      gzip.length <= entry.maxGzipBytes,
      `Tree-shaken ${entry.name} gzip size ${formatKb(gzip.length)} exceeds limit ${formatKb(entry.maxGzipBytes)}.`
    );
    assertCondition(
      !output.text.includes('jsx-dev-runtime'),
      `Tree-shaken ${entry.name} must not depend on react/jsx-dev-runtime.`
    );
  }
}

function checkTypeScriptExports() {
  const indexDtsPath = path.join(distDir, 'index.d.ts');
  const indexDts = fs.readFileSync(indexDtsPath, 'utf8');

  const exportedTypes = new Set();
  for (const match of indexDts.matchAll(/^export type\s*\{([^}]+)\}/gm)) {
    for (const part of match[1].split(',')) {
      const symbol = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        .trim();
      if (symbol) exportedTypes.add(symbol);
    }
  }

  const sourceFiles = walkTsFiles(srcDir).filter((file) => {
    const rel = path.relative(srcDir, file).split(path.sep).join('/');
    return path.basename(file) !== 'index.ts' && !rel.startsWith('cinema/');
  });
  const missingTypes = [];

  for (const file of sourceFiles) {
    const rel = path.relative(srcDir, file).split(path.sep).join('/');
    const content = fs.readFileSync(file, 'utf8');

    for (const match of content.matchAll(/^export\s+(?:type|interface|enum)\s+([A-Za-z0-9_]+)/gm)) {
      if (!exportedTypes.has(match[1])) {
        missingTypes.push(`${rel}: ${match[1]}`);
      }
    }

    for (const match of content.matchAll(/^export\s+type\s*\{([^}]+)\}/gm)) {
      for (const part of match[1].split(',')) {
        const symbol = part
          .trim()
          .split(/\s+as\s+/)
          .pop()
          .trim();
        if (symbol && !exportedTypes.has(symbol)) {
          missingTypes.push(`${rel}: ${symbol}`);
        }
      }
    }
  }

  assertCondition(
    missingTypes.length === 0,
    `Public TypeScript types missing from dist/index.d.ts:\n  ${missingTypes.join('\n  ')}`
  );

  // Verify consumer compilation against emitted .d.ts with skipLibCheck: false
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inpsrcl-dts-audit-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: false,
          noEmit: true,
          jsx: 'react-jsx',
          moduleResolution: 'bundler',
          module: 'ESNext',
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        },
        include: ['consumer.ts'],
      })
    );
    fs.writeFileSync(
      path.join(tmpDir, 'consumer.ts'),
      [
        `import type * as InpsrclTypes from ${JSON.stringify(indexDtsPath)};`,
        `import * as InpsrclRuntime from ${JSON.stringify(path.join(distDir, 'index.js'))};`,
        `export type ConsumerTypeSurface =`,
        `  | InpsrclTypes.ThemeProviderProps`,
        `  | InpsrclTypes.BoxProps`,
        `  | InpsrclTypes.ButtonProps`,
        `  | InpsrclTypes.SelectProps`,
        `  | InpsrclTypes.NumberInputProps`,
        `  | InpsrclTypes.UseFormReturn<{ email: string }>`,
        `  | InpsrclTypes.ModalProps`,
        `  | InpsrclTypes.ToastOptions`,
        `  | InpsrclTypes.TabsProps`,
        `  | InpsrclTypes.DataTableProps<{ id: string }>`,
        `  | InpsrclTypes.CommandPaletteProps`,
        `  | InpsrclTypes.DatePickerProps`,
        `  | InpsrclTypes.DateRangePickerProps`,
        `  | InpsrclTypes.FileDropzoneProps`,
        `  | InpsrclTypes.StepperProps;`,
        `export const runtimeMeta = InpsrclRuntime.INPSRCL_LIBRARY_INFO;`,
      ].join('\n')
    );

    execFileSync(
      path.join(repoRoot, 'node_modules/.bin/tsc'),
      ['-p', path.join(tmpDir, 'tsconfig.json')],
      { stdio: 'pipe' }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(
    `\nTypeScript Exports Check:\n  Verified ${exportedTypes.size} exported types in dist/index.d.ts across ${sourceFiles.length} source modules (skipLibCheck: false PASSED).`
  );

  // Verify cinema subpath exports independently with skipLibCheck: false
  const cinemaDtsPath = path.join(distDir, 'cinema/index.d.ts');
  const cinemaDts = fs.readFileSync(cinemaDtsPath, 'utf8');
  const cinemaTypes = new Set();
  for (const match of cinemaDts.matchAll(/^export type\s*\{([^}]+)\}/gm)) {
    for (const part of match[1].split(',')) {
      const symbol = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        .trim();
      if (symbol) cinemaTypes.add(symbol);
    }
  }
  assertCondition(
    cinemaTypes.has('CinemaChapterProps') &&
      cinemaTypes.has('CinemaStickyStageProps') &&
      cinemaTypes.has('CinemaSequenceProps') &&
      cinemaTypes.has('CinemaCueProps') &&
      cinemaTypes.has('CinemaFocalMediaProps') &&
      cinemaTypes.has('UseCinemaTimelineOptions'),
    'dist/cinema/index.d.ts is missing required public cinema types.'
  );
  console.log(
    `  Verified ${cinemaTypes.size} exported types in dist/cinema/index.d.ts (isolated from main bundle).`
  );
}

checkManifestAndArtifacts();
checkTreeShaking();
checkTypeScriptExports();
