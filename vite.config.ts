import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { basisWorker } from './scripts/basis-worker.ts';

export default defineConfig({
  plugins: [react(), basisWorker()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  // Lets a phone reach the build through a temporary public address, see README.
  preview: { allowedHosts: ['.trycloudflare.com'] },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
