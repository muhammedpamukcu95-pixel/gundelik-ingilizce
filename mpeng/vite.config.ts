import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The browser itself refuses every address but our own, inline scripts, frames and form posts.
export const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";
const csp: Plugin = { name: 'csp', apply: 'build', transformIndexHtml: { order: 'post', handler: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }] } };

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 },
  plugins: [
    csp,
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: {
        name: 'MPenG', short_name: 'MPenG', description: 'YDS ve günlük İngilizce, yolculuk süresine göre.', lang: 'tr',
        display: 'standalone', start_url: './', scope: './', background_color: '#EEF2F4', theme_color: '#1443B8',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'], navigateFallback: 'index.html', clientsClaim: true, skipWaiting: true },
    }),
  ],
});
