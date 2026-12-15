import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // Amplify Gen 3 injects these at build and dev-server time. Only the
    // publishable key reaches the browser; RLS protects the data.
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(
      process.env.AMPLIFY_BACKEND_URL ?? '',
    ),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
    ),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'leaflet-vendor',
              test: /node_modules[\\/]leaflet[\\/]/,
              priority: 25,
            },
            {
              name: 'amplify-vendor',
              test: /node_modules[\\/]@aws-amplifygen3[\\/]/,
              priority: 25,
            },
            {
              name: 'ui-vendor',
              test: /node_modules[\\/](@base-ui|lucide-react|class-variance-authority|tailwind-merge|clsx)[\\/]/,
              priority: 20,
            },
            {
              name: 'vendor',
              test: /node_modules[\\/]/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
