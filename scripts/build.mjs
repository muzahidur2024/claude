// Builds main, preloads and pages into dist/.
import { build } from 'vite';
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { builtinModules } from 'node:module';

const root = resolve(import.meta.dirname, '..');
const out = (p) => resolve(root, 'dist', p);
const src = (p) => resolve(root, 'src', p);
await rm(out(''), { recursive: true, force: true });

const node = (entry, outDir, name) => build({
  configFile: false, root, logLevel: 'warn', publicDir: false,
  resolve: { conditions: ['node'] },
  build: {
    outDir: out(outDir), emptyOutDir: false, target: 'node22', minify: false,
    lib: { entry: src(entry), formats: ['cjs'], fileName: () => `${name}.cjs` },
    rollupOptions: { external: ['electron', 'koffi', ...builtinModules, /^node:/] },
  },
});
await node('main/main.ts', 'main', 'main');
await node('preload/pet.ts', 'preload', 'pet');
await node('preload/panel.ts', 'preload', 'panel');
await build({
  configFile: false, root: src('renderer'), base: './', logLevel: 'warn',
  build: {
    outDir: out('renderer'), emptyOutDir: true, target: 'chrome140', assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rollupOptions: { input: { pet: src('renderer/pet/index.html'), panel: src('renderer/panel/index.html') } },
  },
});
console.log('built dist/');
