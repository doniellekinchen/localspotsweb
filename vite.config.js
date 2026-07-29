import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'favicon.svg',
        'favicon-32x32.png',
        'favicon-16x16.png',
        'apple-touch-icon.png',
        'placeholder.svg',
      ],
      manifest: {
        name: 'We Be In The City',
        short_name: 'WBITC',
        description: "Find Atlanta spots that match your vibe, budget, and who you're with.",
        theme_color: '#C8553D',
        background_color: '#FFF9F6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/vibematch',
        scope: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache the app shell. Deliberately excludes jpg/mp4 so the heavy
        // hero media is never bundled into the service worker cache.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // Supabase data/auth: fresh-first, fall back to cache when offline.
            urlPattern: ({ url }) =>
              url.href.includes('/rest/v1/') || url.href.includes('/auth/v1/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'supabase-api',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Images (Supabase storage + any <img>): cache-first.
            urlPattern: ({ request, url }) =>
              request.destination === 'image' || url.href.includes('/storage/v1/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
