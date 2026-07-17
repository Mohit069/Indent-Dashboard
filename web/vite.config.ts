import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  build: {
    rollupOptions: {
      output: {
        /*
         * Split the heavy, rarely-changing libraries into their own chunks so the
         * browser caches them across app deploys — a one-line copy tweak then ships
         * a small chunk, not the whole 190KB bundle again. framer-motion and the
         * date picker are the two big ones; everything else stays in the app chunk.
         */
        manualChunks: {
          react: ['react', 'react-dom'],
          motion: ['framer-motion'],
          datepicker: ['react-day-picker', 'date-fns'],
        },
      },
    },
  },
});
