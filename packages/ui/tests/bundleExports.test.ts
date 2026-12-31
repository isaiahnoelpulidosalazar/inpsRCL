// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import esbuild from 'esbuild';
import { describe, expect, it } from 'vitest';

const uiRoot = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(uiRoot, '../..');
const srcDir = path.join(uiRoot, 'src');
const distDir = path.join(uiRoot, 'dist');

function walkSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSourceFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function measureTreeShakenGzipBytes(entryCode: string): {
  rawBytes: number;
  gzipBytes: number;
  text: string;
} {
  const result = esbuild.buildSync({
    stdin: {
      contents: entryCode,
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
  return {
    rawBytes: output.contents.length,
    gzipBytes: zlib.gzipSync(output.contents).length,
    text: output.text,
  };
}

describe('inpsrcl bundle size, tree-shaking, and public TypeScript exports', () => {
  it('configures check:bundle script, zero runtime dependencies, and CSS-only sideEffects', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(uiRoot, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      sideEffects?: string[];
      scripts?: Record<string, string>;
    };

    expect(manifest.dependencies).toBeUndefined();
    expect(manifest.sideEffects).toEqual(['**/*.css']);
    expect(manifest.scripts?.['check:bundle']).toBe('node scripts/check-bundle.mjs');
    expect(fs.existsSync(path.join(uiRoot, 'scripts/check-bundle.mjs'))).toBe(true);
  });

  it('builds production ESM, CJS, CSS, and .d.ts bundles without jsx-dev-runtime or CSS JS imports', () => {
    const esm = fs.readFileSync(path.join(distDir, 'index.js'), 'utf8');
    const cjs = fs.readFileSync(path.join(distDir, 'index.cjs'), 'utf8');
    const css = fs.readFileSync(path.join(distDir, 'styles.css'), 'utf8');
    const dts = fs.readFileSync(path.join(distDir, 'index.d.ts'), 'utf8');

    for (const bundle of [esm, cjs]) {
      expect(bundle).toContain('jsx-runtime');
      expect(bundle).not.toContain('jsx-dev-runtime');
      expect(bundle).not.toMatch(/\bjsxDEV\b/);
      expect(bundle).not.toMatch(/\b(?:import|require)\b[^;\n]*\.css\b/);
      expect(bundle).not.toContain('./styles.css');
    }

    expect(zlib.gzipSync(esm).length).toBeLessThanOrEqual(95 * 1024);
    expect(zlib.gzipSync(cjs).length).toBeLessThanOrEqual(82 * 1024);
    expect(zlib.gzipSync(css).length).toBeLessThanOrEqual(28 * 1024);
    expect(zlib.gzipSync(dts).length).toBeLessThanOrEqual(8 * 1024);
  });

  it('tree-shakes individual imports cleanly via the inpsrcl package entrypoint', () => {
    const cnBundle = measureTreeShakenGzipBytes(
      "import { cn } from 'inpsrcl'; console.log(cn('a', 'b'));"
    );
    const buttonBundle = measureTreeShakenGzipBytes(
      "import { Button } from 'inpsrcl'; console.log(Button);"
    );
    const selectBundle = measureTreeShakenGzipBytes(
      "import { Select } from 'inpsrcl'; console.log(Select);"
    );
    const modalBundle = measureTreeShakenGzipBytes(
      "import { Modal } from 'inpsrcl'; console.log(Modal);"
    );
    const tableBundle = measureTreeShakenGzipBytes(
      "import { DataTable } from 'inpsrcl'; console.log(DataTable);"
    );

    expect(cnBundle.gzipBytes).toBeLessThanOrEqual(1.5 * 1024);
    expect(buttonBundle.gzipBytes).toBeLessThanOrEqual(3 * 1024);
    expect(selectBundle.gzipBytes).toBeLessThanOrEqual(7 * 1024);
    expect(modalBundle.gzipBytes).toBeLessThanOrEqual(6 * 1024);
    expect(tableBundle.gzipBytes).toBeLessThanOrEqual(15 * 1024);

    for (const output of [cnBundle, buttonBundle, selectBundle, modalBundle, tableBundle]) {
      expect(output.text).not.toContain('jsx-dev-runtime');
    }
  });

  it('exports every public TypeScript interface, type, and enum in dist/index.d.ts', () => {
    const indexDts = fs.readFileSync(path.join(distDir, 'index.d.ts'), 'utf8');
    const exportedTypes = new Set<string>();

    for (const match of indexDts.matchAll(/^export type\s*\{([^}]+)\}/gm)) {
      for (const part of match[1].split(',')) {
        const symbol = part
          .trim()
          .split(/\s+as\s+/)
          .pop()
          ?.trim();
        if (symbol) exportedTypes.add(symbol);
      }
    }

    const sourceFiles = walkSourceFiles(srcDir).filter((file) => {
      const rel = path.relative(srcDir, file).split(path.sep).join('/');
      return path.basename(file) !== 'index.ts' && !rel.startsWith('cinema/');
    });
    const missingTypes: string[] = [];

    for (const file of sourceFiles) {
      const rel = path.relative(srcDir, file).split(path.sep).join('/');
      const content = fs.readFileSync(file, 'utf8');

      for (const match of content.matchAll(
        /^export\s+(?:type|interface|enum)\s+([A-Za-z0-9_]+)/gm
      )) {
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
            ?.trim();
          if (symbol && !exportedTypes.has(symbol)) {
            missingTypes.push(`${rel}: ${symbol}`);
          }
        }
      }
    }

    expect(missingTypes).toEqual([]);
    expect(exportedTypes.size).toBeGreaterThanOrEqual(450);
  });

  it('isolates inpsrcl/cinema and inpsrcl/cinema.css completely from the main entrypoint', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(uiRoot, 'package.json'), 'utf8')) as {
      exports?: Record<string, unknown>;
    };

    expect(manifest.exports?.['./cinema']).toEqual({
      types: './dist/cinema/index.d.ts',
      import: './dist/cinema.js',
      require: './dist/cinema.cjs',
    });
    expect(manifest.exports?.['./cinema.css']).toBe('./dist/cinema.css');

    for (const mainFile of ['index.js', 'index.cjs', 'styles.css', 'index.d.ts']) {
      const mainBundle = fs.readFileSync(path.join(distDir, mainFile), 'utf8');
      expect(mainBundle).not.toContain('inpsrcl-cinema');
      expect(mainBundle).not.toContain('useCinemaTimeline');
      expect(mainBundle).not.toContain('StickyStage');
    }

    const cinemaEsm = fs.readFileSync(path.join(distDir, 'cinema.js'), 'utf8');
    const cinemaCjs = fs.readFileSync(path.join(distDir, 'cinema.cjs'), 'utf8');
    const cinemaCss = fs.readFileSync(path.join(distDir, 'cinema.css'), 'utf8');
    const cinemaDts = fs.readFileSync(path.join(distDir, 'cinema/index.d.ts'), 'utf8');

    for (const bundle of [cinemaEsm, cinemaCjs]) {
      expect(bundle).toContain('jsx-runtime');
      expect(bundle).not.toContain('jsx-dev-runtime');
      expect(bundle).not.toContain('./cinema.css');
    }

    expect(cinemaCss).toContain('.inpsrcl-cinema-chapter');
    expect(cinemaCss).toContain('.inpsrcl-cinema-stage');
    expect(cinemaCss).toContain('.inpsrcl-cinema-cue');
    expect(cinemaCss).toContain('.inpsrcl-cinema-media');
    expect(cinemaDts).toContain('Chapter');
    expect(cinemaDts).toContain('StickyStage');
    expect(cinemaDts).toContain('useCinemaTimeline');

    const treeShakenHook = measureTreeShakenGzipBytes(
      "import { useCinemaTimeline } from 'inpsrcl/cinema'; console.log(useCinemaTimeline);"
    );
    expect(treeShakenHook.gzipBytes).toBeLessThanOrEqual(3.5 * 1024);
  });
});
