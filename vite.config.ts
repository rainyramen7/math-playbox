import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/math-playbox/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icons/icon.svg',
        'icons/apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
      ],
      manifest: {
        name: 'Math Playbox',
        short_name: 'Math Play',
        description:
          'Offline colorful math playbox for toddlers: Stepping Stones (1-50), Rainbow Add, and Pop & Take Away Subtraction',
        start_url: '/math-playbox/',
        scope: '/math-playbox/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#FFFBF2',
        theme_color: '#FFFBF2',
        icons: [
          {
            src: '/math-playbox/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/math-playbox/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
  },
});
