import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  INSRCL_LIBRARY_INFO,
  INSRCL_VERSION,
  WORKSPACE_PACKAGES,
  getWorkspacePackage,
} from './index';

interface PackageManifest {
  name: string;
  version: string;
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
    './package.json': string;
  };
  publishConfig?: {
    access: string;
  };
}

test('INSRCL_LIBRARY_INFO declares zero runtime dependencies', () => {
  assert.equal(INSRCL_LIBRARY_INFO.name, 'insrcl');
  assert.equal(INSRCL_LIBRARY_INFO.version, INSRCL_VERSION);
  assert.equal(INSRCL_LIBRARY_INFO.runtimeDependencies, 0);
  assert.equal(INSRCL_LIBRARY_INFO.stylesheetExport, 'insrcl/styles.css');
});

test('WORKSPACE_PACKAGES scaffolds both ui and docs workspaces', () => {
  assert.equal(WORKSPACE_PACKAGES.length, 2);
  const uiPkg = getWorkspacePackage('ui');
  const docsPkg = getWorkspacePackage('docs');

  assert.equal(uiPkg.packageName, 'insrcl');
  assert.equal(uiPkg.path, 'packages/ui');
  assert.deepEqual(uiPkg.directories, [
    'packages/ui/src/tokens',
    'packages/ui/src/hooks',
    'packages/ui/src/primitives',
    'packages/ui/src/components',
  ]);

  assert.equal(docsPkg.packageName, '@insrcl/docs');
  assert.equal(docsPkg.path, 'packages/docs');
  assert.deepEqual(docsPkg.directories, [
    'packages/docs/src/pages',
    'packages/docs/src/components',
  ]);
});

test('packages/ui/package.json is configured for npm publishing with zero runtime deps', () => {
  const manifestPath = path.resolve(import.meta.dirname, '../package.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as PackageManifest;

  assert.equal(manifest.name, 'insrcl');
  assert.equal(manifest.type, 'module');
  assert.equal(manifest.dependencies, undefined);
  assert.deepEqual(manifest.peerDependencies, {
    react: '^18.0.0 || ^19.0.0',
    'react-dom': '^18.0.0 || ^19.0.0',
  });
  assert.equal(manifest.main, './dist/index.cjs');
  assert.equal(manifest.module, './dist/index.js');
  assert.equal(manifest.types, './dist/index.d.ts');
  assert.deepEqual(manifest.exports, {
    '.': {
      types: './dist/index.d.ts',
      import: './dist/index.js',
      require: './dist/index.cjs',
    },
    './styles.css': './dist/styles.css',
    './package.json': './package.json',
  });
  assert.deepEqual(manifest.sideEffects, ['**/*.css']);
  assert.deepEqual(manifest.files, ['dist', 'README.md']);
  assert.equal(manifest.publishConfig?.access, 'public');
});
