import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import dts from 'vite-plugin-dts';

const entryFile = path.resolve(import.meta.dirname, 'src/cinema/index.ts');
const stylesFile = path.resolve(import.meta.dirname, 'src/cinema/cinema.css');

function bundleCinemaStylesPlugin(): Plugin {
  return {
    name: 'inpsrcl-bundle-cinema-styles',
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
      bundleCinemaStylesPlugin(),
      react(),
      dts({
        tsconfigPath: path.resolve(import.meta.dirname, 'tsconfig.cinema.json'),
        entryRoot: path.resolve(import.meta.dirname, 'src/cinema'),
        outDirs: path.resolve(import.meta.dirname, 'dist/cinema'),
        insertTypesEntry: true,
      }),
    ],
    build: {
      outDir: path.resolve(import.meta.dirname, 'dist'),
      emptyOutDir: false,
      cssCodeSplit: false,
      sourcemap: true,
      lib: {
        entry: entryFile,
        name: 'inpsRCLCinema',
        formats: ['es', 'cjs'],
        fileName: (format) => (format === 'es' ? 'cinema.js' : 'cinema.cjs'),
        cssFileName: 'cinema',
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
