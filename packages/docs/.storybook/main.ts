import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';

const require = createRequire(import.meta.url);
const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcRoot = resolve(currentDir, '../../ui/src');

function getAbsolutePath(packageName: string): string {
  return dirname(require.resolve(`${packageName}/package.json`));
}

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: [getAbsolutePath('@storybook/addon-docs')],
  staticDirs: ['../public'],
  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },
  viteFinal: (viteConfig) => {
    const existingAlias = viteConfig.resolve?.alias;
    const aliasEntries = Array.isArray(existingAlias)
      ? existingAlias
      : existingAlias && typeof existingAlias === 'object'
        ? Object.entries(existingAlias).map(([find, replacement]) => ({ find, replacement }))
        : [];

    const existingDedupe = viteConfig.resolve?.dedupe ?? [];

    return {
      ...viteConfig,
      base: './',
      resolve: {
        ...viteConfig.resolve,
        alias: [
          {
            find: 'inpsrcl/cinema.css',
            replacement: resolve(uiSrcRoot, 'cinema/cinema.css'),
          },
          { find: 'inpsrcl/cinema', replacement: resolve(uiSrcRoot, 'cinema/index.ts') },
          { find: 'inpsrcl/styles.css', replacement: resolve(uiSrcRoot, 'styles.css') },
          { find: 'inpsrcl', replacement: resolve(uiSrcRoot, 'index.ts') },
          ...aliasEntries,
        ],
        dedupe: Array.from(new Set([...existingDedupe, 'react', 'react-dom'])),
      },
    };
  },
};

export default config;
