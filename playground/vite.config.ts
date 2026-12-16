// The playground: a Vite + React page that imports the library by its package name; the aliases
// point the name at src/ so edits show without a build. Port 5190 (strict: fails if taken).
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repo = resolve(import.meta.dirname, '..');

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^vernia-ui\/experimental$/, replacement: resolve(repo, 'src/experimental.ts') },
      { find: /^vernia-ui\/styles\.css$/, replacement: resolve(repo, 'src/styles.css') },
      { find: /^vernia-ui$/, replacement: resolve(repo, 'src/index.ts') },
    ],
  },
  server: { port: 5190, strictPort: true, open: false },
  build: { outDir: resolve(repo, 'dist-playground'), emptyOutDir: true },
});
