import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    tailwindcss(),
    TanStackRouterVite({ autoCodeSplitting: true }),
    react(),
    VitePWA({
      /**
       * 'prompt', NOT 'autoUpdate'.
       *
       * `autoUpdate` injects a registration that reloads the page unconditionally every time
       * it sees a waiting worker, with nothing to bound it — when the update fails to settle
       * that is a reload loop, many times a second. `prompt` hands control to
       * `src/workers/register-sw.ts`, which auto-applies the first update of a tab session
       * and then deliberately stops.
       */
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'robots.txt'],
      manifest: {
        name: 'ລະບົບຕິດຕາມພັນທະ',
        short_name: 'ຕິດຕາມພັນທະ',
        description:
          'ລະບົບຕິດຕາມພັນທະ — ກົມກວດກາສິ່ງແວດລ້ອມ',
        theme_color: '#0b6e5f',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Our single-bundle build can exceed Workbox's default 2 MiB (eagerly loaded i18n
        // bundles, one per module × 7 locales, dominate it).
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https?:\/\/.*\/api\/.*/i,
            // NetworkOnly, deliberately. This used to be NetworkFirst with a 5-minute
            // `api-cache`, which cached every authenticated GET — including /me — keyed by
            // URL alone. `Authorization` is not part of a Cache Storage key, so after a
            // re-login (or a login as a DIFFERENT user) a request slower than the network
            // timeout was served the PREVIOUS session's body. `statuses: [0, 200]` also
            // stored opaque responses. This console is online-only and must never replay a
            // stale session.
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(fileURLToPath(new URL('./src', import.meta.url))),
    },
  },
  optimizeDeps: {
    // Radix primitives that only appear behind code-split routes must be pre-bundled, or
    // their first visit loads a second React copy → "Invalid hook call" / "Cannot read
    // properties of null".
    include: [
      '@radix-ui/react-radio-group',
      '@radix-ui/react-toggle',
      '@radix-ui/react-toggle-group',
      '@radix-ui/react-collapsible',
    ],
  },
  build: {
    // Keep the precache-able bundle small by splitting heavy vendors into
    // their own chunks instead of one multi-MB monolith.
    chunkSizeWarningLimit: 10000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id))
            return 'react-vendor'
          if (id.includes('@tanstack')) return 'tanstack'
          if (id.includes('@radix-ui') || id.includes('radix-ui'))
            return 'radix'
          if (id.includes('recharts') || id.includes('d3-')) return 'charts'
          if (id.includes('motion')) return 'motion'
          if (id.includes('i18next')) return 'i18n'
          if (id.includes('react-hook-form') || id.includes('zod'))
            return 'forms'
          if (id.includes('lucide-react')) return 'icons'
          if (id.includes('date-fns')) return 'date'
          // Own chunk so the dynamic import in barcode-encoder.ts actually stays lazy — the
          // catch-all below assigns every unmatched node_modules id to 'vendor', which is in
          // the initial graph, and Rollup honours manualChunks over dynamic-import splitting.
          if (id.includes('jsbarcode')) return 'barcode'
          return 'vendor'
        },
      },
    },
  },
  preview: {
    port: 3100,
    // Own 3100 or fail — never cascade onto a sibling app's port
    strictPort: true,
    headers: {
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy':
        'camera=(), microphone=(), geolocation=(self), payment=(), usb=()',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    },
  },
  server: {
    port: 3100,
    // Own 3100 or fail — never cascade onto a sibling app's port. A second instance
    // hopping to 3101 would hijack the app that lives there.
    strictPort: true,
    headers: {
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy':
        'camera=(), microphone=(), geolocation=(self), payment=(), usb=()',
    },
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:8080',
        changeOrigin: true,
      },
      // Image URLs from the backend's `local` storage driver are relative (`/uploads/<key>`)
      // whenever PUBLIC_API_URL is blank, which is the dev default. Without this entry the
      // browser asks THIS dev server for them and Vite answers index.html — 200 text/html, so
      // the <img> renders broken with no 404 anywhere to see. Proxying keeps them same-origin,
      // which also means they keep working when the app is opened over the LAN IP.
      '/uploads': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
