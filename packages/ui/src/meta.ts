export interface InpsRclLibraryInfo {
  readonly name: string;
  readonly version: string;
  readonly runtimeDependencies: number;
  readonly stylesheetExport: string;
}

export interface WorkspacePackageMeta {
  readonly id: 'ui' | 'docs';
  readonly packageName: string;
  readonly path: string;
  readonly role: string;
  readonly entryPoint: string;
  readonly directories: readonly string[];
}

export const INPSRCL_VERSION = '1.0.0';

export const INPSRCL_LIBRARY_INFO: InpsRclLibraryInfo = {
  name: 'inpsrcl',
  version: INPSRCL_VERSION,
  runtimeDependencies: 0,
  stylesheetExport: 'inpsrcl/styles.css',
};

export const WORKSPACE_PACKAGES: readonly WorkspacePackageMeta[] = [
  {
    id: 'ui',
    packageName: 'inpsrcl',
    path: 'packages/ui',
    role: 'Publishable zero-runtime-dependency React + TypeScript component library',
    entryPoint: 'packages/ui/src/index.ts',
    directories: [
      'packages/ui/src/tokens',
      'packages/ui/src/hooks',
      'packages/ui/src/primitives',
      'packages/ui/src/components',
    ],
  },
  {
    id: 'docs',
    packageName: '@inpsrcl/docs',
    path: 'packages/docs',
    role: 'Interactive documentation, accessibility demos, and consumer playground',
    entryPoint: 'packages/docs/src/App.tsx',
    directories: ['packages/docs/src/pages', 'packages/docs/src/components'],
  },
];

export function getWorkspacePackage(id: WorkspacePackageMeta['id']): WorkspacePackageMeta {
  const pkg = WORKSPACE_PACKAGES.find((item) => item.id === id);
  if (!pkg) {
    throw new Error(`Unknown workspace package: ${id}`);
  }
  return pkg;
}
