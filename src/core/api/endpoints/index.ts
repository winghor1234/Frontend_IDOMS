import { coreEndpoints } from './core'

/**
 * Every URL this app requests, in one place.
 *
 * Paths are relative to `/api/v1` and carry no query string; compose filters with `toQuery`.
 * Nothing outside this folder should contain a URL literal — `scripts/check-api-paths.mjs`
 * enforces that.
 *
 * Kept as a barrel over `core.ts` so call sites have one stable import —
 * `import { endpoints } from '@/core/api/endpoints'` — and a second file can be added here
 * (one per backend surface) without touching them.
 */
export const endpoints = coreEndpoints
