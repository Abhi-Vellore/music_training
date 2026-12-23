import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import basicSsl from '@vitejs/plugin-basic-ssl';

// `npm run phone` serves over HTTPS on the LAN. iOS treats a plain-http LAN
// address as an insecure context, which disables both service workers and
// mediaSession — the two things the spike needs.
const forPhone = process.env.PHONE === '1';

// GitHub Pages serves from /<repo>/; the deploy workflow sets this.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  server: forPhone ? { host: true, port: 5173 } : undefined,
  plugins: [
    ...(forPhone ? [basicSsl()] : []),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered from main.ts so a failed registration (e.g. a reload mid-install) is handled.
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Commute Music',
        short_name: 'Commute',
        description: 'Offline music training for commutes.',
        theme_color: '#0f0f10',
        background_color: '#0f0f10',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
