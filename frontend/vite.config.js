import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('recharts') || id.includes('d3-')) return 'charts';
          if (id.includes('html2canvas')) return 'html2canvas';
          if (id.includes('jspdf')) return 'jspdf';
          if (id.includes('exceljs')) return 'exceljs';
          if (id.includes('archiver') || id.includes('zip-stream') || id.includes('compress-commons') || id.includes('crc32-stream')) return 'archiver';
          if (id.includes('unzipper') || id.includes('duplexer2')) return 'unzipper';
          if (id.includes('jszip') || id.includes('pako')) return 'zip';
          if (id.includes('fast-csv') || id.includes('saxes') || id.includes('dayjs')) return 'data-utils';
          if (id.includes('i18next')) return 'i18n';
          if (id.includes('axios')) return 'api';
          if (id.includes('react-router') || id.includes('@remix-run')) return 'router';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('scheduler')) return 'react-vendor';
          return 'vendor';
        },
      },
    },
  },
});
