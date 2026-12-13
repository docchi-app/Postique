import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths, so the built site works at any address, such as
  // https://<user>.github.io/<repo>/ on GitHub Pages.
  base: './',
  plugins: [react()],
  server: { port: 5173 },
});
