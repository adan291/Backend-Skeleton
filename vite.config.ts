import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const VENDOR_CHUNKS: Array<[RegExp, string]> = [
  [/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/, 'react'],
  [/[\\/]node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/, 'motion'],
  [/[\\/]node_modules[\\/]lucide-react[\\/]/, 'icons'],
];

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const factoryUrl = env.VITE_FACTORY_URL || 'http://127.0.0.1:3100';
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        '/factory': {target: factoryUrl, changeOrigin: false},
      },
    },
    build: {
      rollupOptions: {
        output: {
          // Solo se agrupan dependencias que se cargan siempre. mermaid y jszip
          // quedan en chunks diferidos porque se importan de forma dinámica.
          manualChunks(id) {
            for (const [re, name] of VENDOR_CHUNKS) {
              if (re.test(id)) return name;
            }
            return undefined;
          },
        },
      },
    },
  };
});
