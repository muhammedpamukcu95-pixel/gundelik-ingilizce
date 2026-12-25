import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteStaticCopy } from 'vite-plugin-static-copy';

// The onnxruntime wasm files (14–28 MB each) are copied next to the app but are
// NOT precached: they are only needed for speech practice, so they are cached
// at runtime the first time the speech model is downloaded.
export default defineConfig({
  base: './',
  plugins: [
    preact(),
    viteStaticCopy({
      targets: [
        { src: 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.{wasm,mjs}', dest: 'ort', rename: { stripBase: true } },
        { src: 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.{wasm,mjs}', dest: 'ort', rename: { stripBase: true } },
      ],
    }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/icon.svg'],
      manifest: {
        name: 'MPenG',
        short_name: 'MPenG',
        description: 'YDS kelimeleri, çıkmış soru çözümü, okuma, dinleme ve konuşma alıştırması.',
        lang: 'tr',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#f7f7f5',
        theme_color: '#0f766e',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,json,svg,png,webmanifest}', '**/pdf.worker*.mjs'],
        globIgnores: ['ort/**'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        navigateFallback: 'index.html',
        // The new MPenG lives in a folder of this site and has its own service worker.
        navigateFallbackDenylist: [/\/mpeng(\/|$)/],
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/ort/') || url.pathname.endsWith('.wasm'),
            handler: 'CacheFirst',
            options: { cacheName: 'ort-runtime', expiration: { maxEntries: 16 } },
          },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
});
