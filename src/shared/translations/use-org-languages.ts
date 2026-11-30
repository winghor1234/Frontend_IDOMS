import { authStore } from '@/core/auth/auth-store'
import type { OrgLanguage } from '@/core/types/auth'
import { orgLanguages, uiLanguages } from '@/shared/translations/org-languages'

/**
 * The organization's CONTENT languages, subscribed so a component re-renders when Settings ▸
 * Language changes them.
 *
 * The React half of `org-languages.ts`, split the same way `use-base-locale.ts` is split from
 * `base-locale-request.ts`: hooks for components, plain functions for fetchers and template
 * builders that run outside the tree.
 *
 * Reads the `/me` snapshot on the auth store rather than fetching. Every screen that needs the
 * list is behind auth, so the value is already in memory, and a second request for it would be
 * one more thing to invalidate — the languages mutations invalidate `['me']`, which refreshes
 * this for free.
 */
export function useOrgLanguages(): readonly OrgLanguage[] {
  // Subscribe to `organization` (not the derived array) so the selector returns a stable
  // reference between renders — returning a fresh `.filter()` here would re-render every
  // consumer on every store touch.
  authStore((s) => s.organization)
  return orgLanguages()
}

/**
 * The organization's INTERFACE languages, subscribed the same way.
 *
 * Without the subscription the switcher would keep rendering the list it read on mount:
 * `setAuth` reseats the store when the languages mutations invalidate `['me']`, but a plain
 * `uiLanguages()` call is not a subscription, so nothing tells the component to look again.
 * Switching a language off in Settings ▸ Language then only took effect on a reload.
 */
export function useUiLanguages(): readonly OrgLanguage[] {
  authStore((s) => s.organization)
  return uiLanguages()
}
