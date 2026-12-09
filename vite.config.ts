import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Configuración de Vite con polling para HMR estable en Windows
export default defineConfig({
  plugins: [react()],
  server: {
    watch: { usePolling: true },
  },
});
