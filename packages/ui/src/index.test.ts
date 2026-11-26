import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INSRCL_LIBRARY_INFO,
  INSRCL_VERSION,
  WORKSPACE_PACKAGES,
  getWorkspacePackage,
} from './index';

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
