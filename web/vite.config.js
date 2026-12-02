/** Vite config: React, PWA (offline app shell) and Vitest. */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,json}'], navigateFallback: '/index.html' },
      manifest: {
        name: 'Community Adventure Passport',
        short_name: 'Passport',
        description: 'Discover, track and share adventures in your community.',
        theme_color: '#1f6f5c',
        background_color: '#fffaf0',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  test: { environment: 'jsdom', setupFiles: ['./tests/setup.js'], globals: true },
});
