import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: {
    host: true,
    port: 5173,
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo-nero.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      workbox: {
        // Purge automatiquement les anciens caches Workbox à chaque nouveau déploiement
        cleanupOutdatedCaches: true,
        // Active immédiatement le nouveau Service Worker sans attendre la fermeture des onglets PC
        skipWaiting: true,
        clientsClaim: true,
        navigateFallbackDenylist: [/^\/api/],
      },
      manifest: {
        name: 'Nero Compta',
        short_name: 'Nero Compta',
        description: 'Gestion financière, abonnements et services numériques',
        theme_color: '#090B0A',
        background_color: '#090B0A',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});