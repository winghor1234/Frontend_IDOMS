import { authStore } from '@/core/auth/auth-store'

/**
 * Returns true if the org is entitled to the given feature.
 *
 * Backed by authStore.entitlements. `features` is a plain list of enabled
 * feature codes (nothing currently fetches it — see the `Entitlements` type
 * comment — so this returns false everywhere until that's wired up).
 */
export function useCan(featureCode: string): boolean {
  const features = authStore((s) => s.entitlements?.features ?? [])
  return features.includes(featureCode)
}

/**
 * Returns true if `currentCount + amount` is within the limit for
 * `limitKey` (e.g. `max_branches`, `max_users`). Returns true if no limit
 * is configured (treat as unlimited).
 *
 * NOTE: currentCount is passed in by the caller because the entitlements
 * payload doesn't carry live counts. Callers typically pair this with a
 * TanStack Query that fetches the current resource count.
 */
export function useWithinLimit(
  limitKey: string,
  currentCount: number,
  amount = 1
): boolean {
  const limit = authStore((s) => s.entitlements?.limits?.[limitKey])
  if (limit == null) return true
  return currentCount + amount <= limit
}

export interface LimitUsage {
  /** The cap for this key, or null when unlimited. */
  limit: number | null
  /** The org's current count for this key (0 when unlimited/unset). */
  used: number
  /** How many more can be added before hitting the cap (Infinity when unlimited). */
  remaining: number
  /** 0-100, clamped. Always 0 when unlimited. */
  percent: number
  isAtLimit: boolean
  /** True at 80%+ of the cap — the cue for a soft, pre-emptive warning. */
  isNearLimit: boolean
}

/**
 * Live usage for a limit key (e.g. `max_branches`, `max_users`), backed
 * by the `limits`/`usage` maps the entitlements payload already carries — no
 * extra fetch needed. Use this to render "3 of 5 used" readings and to decide
 * when to soft-warn (`isNearLimit`) or hard-block (`isAtLimit`) a create flow.
 */
export function useLimitUsage(limitKey: string): LimitUsage {
  const limit = authStore((s) => s.entitlements?.limits?.[limitKey] ?? null)
  const used = authStore((s) => s.entitlements?.usage?.[limitKey] ?? 0)

  if (limit == null) {
    return {
      limit: null,
      used,
      remaining: Infinity,
      percent: 0,
      isAtLimit: false,
      isNearLimit: false,
    }
  }

  const percent = Math.min(100, Math.round((used / limit) * 100))
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    percent,
    isAtLimit: used >= limit,
    isNearLimit: percent >= 80,
  }
}
