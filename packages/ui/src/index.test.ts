import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  INPSRCL_LIBRARY_INFO,
  INPSRCL_VERSION,
  WORKSPACE_PACKAGES,
  getWorkspacePackage,
} from './index';

interface PackageManifest {
  name: string;
  version: string;
  license: string;
  homepage?: string;
  repository?: {
    type: string;
    url: string;
    directory?: string;
  };
  bugs?: {
    url: string;
  };
  keywords?: string[];
  type: string;
  main: string;
  module: string;
  types: string;
  sideEffects: string[];
  files: string[];
  dependencies?: Record<string, string>;
  peerDependencies: Record<string, string>;
  exports: {
    '.': {
      types: string;
      import: string;
      require: string;
    };
    './styles.css': string;
    './cinema': {
      types: string;
      import: string;
      require: string;
    };
    './cinema.css': string;
    './package.json': string;
  };
  publishConfig?: {
    access: string;
  };
}

interface TsConfigFile {
  extends?: string;
  compilerOptions?: {
    target?: string;
    jsx?: string;
    strict?: boolean;
    declaration?: boolean;
    declarationMap?: boolean;
    emitDeclarationOnly?: boolean;
    rootDir?: string;
    outDir?: string;
  };
}

describe('inpsrcl package configuration and exports', () => {
  it('declares zero runtime dependencies in INPSRCL_LIBRARY_INFO', () => {
    expect(INPSRCL_LIBRARY_INFO.name).toBe('inpsrcl');
    expect(INPSRCL_LIBRARY_INFO.version).toBe(INPSRCL_VERSION);
    expect(INPSRCL_LIBRARY_INFO.runtimeDependencies).toBe(0);
    expect(INPSRCL_LIBRARY_INFO.stylesheetExport).toBe('inpsrcl/styles.css');
  });

  it('scaffolds both ui and docs workspaces', () => {
    expect(WORKSPACE_PACKAGES).toHaveLength(2);
    const uiPkg = getWorkspacePackage('ui');
    const docsPkg = getWorkspacePackage('docs');

    expect(uiPkg.packageName).toBe('inpsrcl');
    expect(uiPkg.path).toBe('packages/ui');
    expect(uiPkg.directories).toEqual([
      'packages/ui/src/tokens',
      'packages/ui/src/hooks',
      'packages/ui/src/primitives',
      'packages/ui/src/components',
    ]);

    expect(docsPkg.packageName).toBe('@inpsrcl/docs');
    expect(docsPkg.path).toBe('packages/docs');
    expect(docsPkg.directories).toEqual([
      'packages/docs/src/pages',
      'packages/docs/src/components',
    ]);
  });

  it('configures packages/ui/package.json for npm publishing with zero runtime deps', () => {
    const manifestPath = path.resolve(import.meta.dirname, '../package.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as PackageManifest;

    expect(manifest.name).toBe('inpsrcl');
    expect(manifest.version).toBe('1.1.0');
    expect(manifest.license).toBe('MIT');
    expect(manifest.homepage).toBe('https://github.com/isaiahnoelpulidosalazar/inpsRCL#readme');
    expect(manifest.repository).toEqual({
      type: 'git',
      url: 'git+https://github.com/isaiahnoelpulidosalazar/inpsRCL.git',
      directory: 'packages/ui',
    });
    expect(manifest.bugs).toEqual({
      url: 'https://github.com/isaiahnoelpulidosalazar/inpsRCL/issues',
    });
    expect(manifest.keywords).toEqual(
      expect.arrayContaining(['react', 'typescript', 'ui', 'accessibility', 'inpsrcl'])
    );
    expect(manifest.type).toBe('module');
    expect(manifest.dependencies).toBeUndefined();
    expect(manifest.peerDependencies).toEqual({
      react: '^18.0.0 || ^19.0.0',
      'react-dom': '^18.0.0 || ^19.0.0',
    });
    expect(manifest.main).toBe('./dist/index.cjs');
    expect(manifest.module).toBe('./dist/index.js');
    expect(manifest.types).toBe('./dist/index.d.ts');
    expect(manifest.exports).toEqual({
      '.': {
        types: './dist/index.d.ts',
        import: './dist/index.js',
        require: './dist/index.cjs',
      },
      './styles.css': './dist/styles.css',
      './cinema': {
        types: './dist/cinema/index.d.ts',
        import: './dist/cinema.js',
        require: './dist/cinema.cjs',
      },
      './cinema.css': './dist/cinema.css',
      './package.json': './package.json',
    });
    expect(manifest.sideEffects).toEqual(['**/*.css']);
    expect(manifest.files).toEqual(['dist', 'README.md']);
    expect(manifest.publishConfig?.access).toBe('public');
  });

  it('enforces ES2022, react-jsx, strict mode, and .d.ts emit in TypeScript configs', () => {
    const basePath = path.resolve(import.meta.dirname, '../../../tsconfig.base.json');
    const uiTsConfigPath = path.resolve(import.meta.dirname, '../tsconfig.json');

    const baseConfig = JSON.parse(fs.readFileSync(basePath, 'utf8')) as TsConfigFile;
    const uiConfig = JSON.parse(fs.readFileSync(uiTsConfigPath, 'utf8')) as TsConfigFile;

    expect(baseConfig.compilerOptions?.target).toBe('ES2022');
    expect(baseConfig.compilerOptions?.jsx).toBe('react-jsx');
    expect(baseConfig.compilerOptions?.strict).toBe(true);

    expect(uiConfig.extends).toBe('../../tsconfig.base.json');
    expect(uiConfig.compilerOptions?.rootDir).toBe('./src');
    expect(uiConfig.compilerOptions?.outDir).toBe('./dist');
    expect(uiConfig.compilerOptions?.declaration).toBe(true);
    expect(uiConfig.compilerOptions?.declarationMap).toBe(true);
    expect(uiConfig.compilerOptions?.emitDeclarationOnly).toBe(true);
  });

  it('emits ESM, CJS, styles.css, and .d.ts declarations in packages/ui/dist', () => {
    const pkgDir = path.resolve(import.meta.dirname, '..');
    const distDir = path.join(pkgDir, 'dist');
    const requiredFiles = ['index.js', 'index.cjs', 'index.d.ts', 'styles.css'];
    if (requiredFiles.some((file) => !fs.existsSync(path.join(distDir, file)))) {
      execSync('npm run build', { cwd: pkgDir, stdio: 'pipe' });
    }
    for (const file of requiredFiles) {
      const filePath = path.join(distDir, file);
      expect(fs.existsSync(filePath), `Expected ${file} in packages/ui/dist`).toBe(true);
    }
  }, 30_000);

  it('defines CI workflow for push and pull_request running install, lint, typecheck, test, and build:ui', () => {
    const ciPath = path.resolve(import.meta.dirname, '../../../.github/workflows/ci.yml');
    const ciYaml = fs.readFileSync(ciPath, 'utf8');

    expect(ciYaml).toContain('push:');
    expect(ciYaml).toContain('pull_request:');
    expect(ciYaml).toContain('npm ci');
    expect(ciYaml).toContain('npm run lint');
    expect(ciYaml).toContain('npm run typecheck');
    expect(ciYaml).toContain('npm run test:coverage');
    expect(ciYaml).toContain('npm run build:ui');
    expect(ciYaml).toContain('npm run check:ui');
  });
});
