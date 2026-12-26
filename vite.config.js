import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import pkg from './package.json' with { type: 'json' };

// Alles komt in één index.html, zodat je het spel ook kunt openen door erop te dubbelklikken.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(pkg.version) },
  plugins: [viteSingleFile()],
  build: { chunkSizeWarningLimit: 2000 },
});
