import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/field/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png', 'offline.html'],
      manifest: {
        name: 'AquaBaseline Field',
        short_name: 'AB Field',
        description: 'Mobile-first water leak repair & verification demo for maintenance workers.',
        theme_color: '#0D9488',
        background_color: '#F0F9FF',
        display: 'standalone',
        start_url: '/field/',
        scope: '/field/',
        icons: [
          { src: '/field/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/field/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/field/icons/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/field/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
      },
    }),
  ],
  server: {
    port: 5174,
    host: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
    },
  },
})

