import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.png', 'pwa-192.png', 'pwa-512.png'],
      manifest: {
        name: 'EMS Coach',
        short_name: 'EMS Coach',
        description: 'سامانه مدیریت شاگردان، پکیج‌ها، جلسات، پرداختی‌ها و تغییرات وزن EMS by NEG',
        theme_color: '#1E3A8A',
        background_color: '#F3F5F9',
        display: 'standalone',
        orientation: 'any',
        dir: 'rtl',
        lang: 'fa',
        start_url: './',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2,ttf,png}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024
      }
    })
  ]
});
