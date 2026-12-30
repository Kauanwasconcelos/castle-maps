import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { localApiPlugin } from './vite-plugin-local-api';

export default defineConfig({
  base: './',
  plugins: [react(), localApiPlugin()],
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
});
