import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Alles komt in één index.html, zodat je het spel ook kunt openen door erop te dubbelklikken.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { chunkSizeWarningLimit: 2000 },
});
