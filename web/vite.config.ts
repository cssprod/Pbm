import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Emits static SPA fallback entrypoints required by *.hanzo.app hosting:
 *  - dist/auth/callback/index.html (Hanzo IAM OIDC PKCE callback)
 *  - dist/404.html (deep client routes)
 */
function hanzoStaticSpaFallbacks(): Plugin {
  let outDir = 'dist';
  return {
    name: 'hanzo-static-spa-fallbacks',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distRoot = resolve(process.cwd(), outDir);
      const indexHtml = resolve(distRoot, 'index.html');
      const callbackDir = resolve(distRoot, 'auth/callback');
      mkdirSync(callbackDir, { recursive: true });
      copyFileSync(indexHtml, resolve(callbackDir, 'index.html'));
      copyFileSync(indexHtml, resolve(distRoot, '404.html'));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), hanzoStaticSpaFallbacks()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
