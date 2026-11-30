function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  // Vite exposes DEV/PROD, not NODE_ENV — empty base URL makes the SPA call
  // same-origin /api/* which nginx must proxy to the backend.
  if (import.meta.env.DEV) return 'http://localhost:8080'
  return ''
}

function resolveAppName(): string {
  const raw = import.meta.env.VITE_APP_NAME
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  return 'ຕິດຕາມພັນທະ'
}

export const env = {
  apiBaseUrl: resolveApiBaseUrl(),
  appName: resolveAppName(),
  // Vite defines DEV/PROD, NOT NODE_ENV. This read was `undefined` in every build, which
  // silently disabled the stale-service-worker escape hatch in main.tsx — so a SW left by
  // an earlier production build on the same origin/port (:3100 and :3104 serve both `dev`
  // and `preview`) kept serving its precached bundle in dev, forever.
  isDev: import.meta.env.DEV,
} as const
