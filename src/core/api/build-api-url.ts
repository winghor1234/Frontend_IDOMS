import { env } from '@/app/config/env'

/**
 * Resolve a path from `endpoints` into a request URL. All versioned routes live under
 * `/api/v1`, and that prefix is stated here and nowhere else.
 *
 * `apiClient` calls this for every request. It is exported for the handful of callers that
 * cannot go through `apiClient` — a `fetcher.delete` needing custom headers, a download link
 * — which previously each pasted `${env.apiBaseUrl}/api/v1` inline.
 */
export function buildApiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`
  if (p.startsWith('/api/v1')) return p

  const base = env.apiBaseUrl.replace(/\/$/, '')
  if (base === '/api' || base === '') {
    const root = base === '' ? '/api' : base
    return `${root}/v1${p}`
  }
  return `${base}/api/v1${p}`
}

/**
 * Resolve a backend path OUTSIDE `/api/v1` (e.g. `/static/...`) against the API's bare origin.
 * `buildApiUrl` always injects the `/api/v1` prefix, so it can't serve this — same origin,
 * different mount point (mirrors the ad-hoc `${env.apiBaseUrl}${path}` pattern already used by
 * `session-manager.ts`, `me-request.ts`, `notification-stream.ts` and `reports/api/download.ts`).
 */
export function buildStaticUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`
  return `${env.apiBaseUrl.replace(/\/$/, '')}${p}`
}

/**
 * Re-bases a stored-image URL against the API origin, but only when it needs it. The backend's
 * s3 driver (Cloudflare R2, used in dev) returns absolute presigned URLs; its local driver (used
 * in prod today) returns a bare `/uploads/<key>` path meant to be served by the API host, not the
 * SPA's own nginx — left untouched, the browser requests it from the frontend origin, whose
 * `try_files … /index.html` answers 200 with the index page instead of 404, so the `<img>` just
 * renders broken with no network error to see. `blob:`/`data:` URLs (staged-but-not-yet-uploaded
 * files from `ImageInput`) must also pass through untouched — they aren't backend paths at all.
 */
export function resolveStorageUrl(url: string): string {
  if (!url || /^(https?:|data:|blob:)/i.test(url)) return url
  return buildStaticUrl(url)
}
