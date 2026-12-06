import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Used by `npm run dev:full` (Express on 8787). `netlify dev` handles /api itself.
    proxy: { '/api': 'http://localhost:8787' },
  },
});
