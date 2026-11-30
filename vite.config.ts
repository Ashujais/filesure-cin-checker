import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base ensures builds work on GitHub Pages subpaths as well as Vercel/Netlify roots
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
