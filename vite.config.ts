import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api = 'http://127.0.0.1:3000';

export default defineConfig({
  root: 'src/web',
  plugins: [react()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
    // The content security policy has no data: sources, so nothing may be inlined.
    assetsInlineLimit: 0,
  },
  server: { proxy: { '^/api/': api, '^/mcp$': api } },
});
