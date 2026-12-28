import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({

  // Enable React support
  plugins: [
    react(),
  ],

  // Development server configuration
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    open: true,

    // Connect frontend with NestJS backend
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },

  // Production build configuration
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },

  // Preview server configuration
  preview: {
    port: 4173,
    strictPort: true,
  },

});