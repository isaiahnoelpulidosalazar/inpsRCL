import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import dts from 'vite-plugin-dts';

const entryFile = path.resolve(import.meta.dirname, 'src/index.ts');
const stylesFile = path.resolve(import.meta.dirname, 'src/styles.css');

function bundleRootStylesPlugin(): Plugin {
  return {
    name: 'inpsrcl-bundle-root-styles',
    enforce: 'pre',
    transform(code, id) {
      if (path.resolve(id) === entryFile) {
        return {
          code: `import ${JSON.stringify(stylesFile)};\n${code}`,
          map: null,
        };
      }
      return null;
    },
  };
}

export default defineConfig(({ command }) => {
  if (command === 'build') {
    process.env.NODE_ENV = 'production';
  }

  return {
    plugins: [
      bundleRootStylesPlugin(),
      react(),
      dts({
        tsconfigPath: path.resolve(import.meta.dirname, 'tsconfig.json'),
        entryRoot: path.resolve(import.meta.dirname, 'src'),
        outDirs: path.resolve(import.meta.dirname, 'dist'),
        insertTypesEntry: true,
      }),
    ],
    build: {
      outDir: path.resolve(import.meta.dirname, 'dist'),
      emptyOutDir: true,
      cssCodeSplit: false,
      sourcemap: true,
      lib: {
        entry: entryFile,
        name: 'inpsRCL',
        formats: ['es', 'cjs'],
        fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
        cssFileName: 'styles',
      },
      rollupOptions: {
        external: ['react', 'react-dom', /^react\//, /^react-dom\//],
        treeshake: {
          moduleSideEffects: (id) => id.endsWith('.css'),
        },
        output: {
          globals: {
            react: 'React',
            'react-dom': 'ReactDOM',
            'react/jsx-runtime': 'jsxRuntime',
          },
        },
      },
    },
  };
});
