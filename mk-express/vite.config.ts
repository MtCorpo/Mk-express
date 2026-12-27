import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// base './' = ścieżki względne, wymagane dla GitHub Pages pod
// https://mtcorpo.github.io/Mk-express/mk-express/dist/
// Usunięto wtyczkę "copy-unbundled-src-assets": po przejściu na importy
// grafik (catalog-images.ts) Vite sam umieszcza je w dist/assets/,
// a kopiowanie całego src/assets tylko dublowało ~4,2 MB w repo.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
