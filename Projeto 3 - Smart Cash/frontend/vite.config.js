import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return undefined;
          }
          if (id.includes('chart.js')) {
            return 'chart-vendor';
          }
          if (id.includes('axios')) {
            return 'http-vendor';
          }
          if (id.includes('primereact')) {
            return 'primereact-vendor';
          }
          return 'react-vendor';
        },
      },
    },
  },
});
