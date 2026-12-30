import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isMobile = mode === 'mobile' || mode === 'mobile-online';
  const outDir =
    mode === 'mobile'
      ? 'dist-mobile'
      : mode === 'mobile-online'
      ? 'dist-mobile-online'
      : 'dist';

  return {
    plugins: [react()],
    base: isMobile ? './' : '/',
    build: {
      outDir,
    },
    server: {
      port: 3000,
      host: true,
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
